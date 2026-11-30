#!/usr/bin/env node
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { build } from 'esbuild';

const ROOT_DIR = process.cwd();
const STRICT_MODE = process.argv.includes('--strict');
const JSON_MODE = process.argv.includes('--json');

function countCjkChars(str) {
  if (!str || typeof str !== 'string') return 0;
  const matches = str.match(/[\u4e00-\u9fff]/g);
  return matches ? matches.length : 0;
}

function getDisplayedTextForNode(node) {
  const parts = [];
  if (node.type === 'narration' || node.type === 'dialogue') {
    parts.push(node.text);
  } else if (node.type === 'thinking') {
    parts.push(node.thought, node.replyText);
  } else if (node.type === 'choice') {
    parts.push(node.prompt);
    for (const opt of node.options ?? []) {
      parts.push(opt.text, opt.hint);
    }
  } else if (node.type === 'hub') {
    parts.push(node.title, node.prompt);
    for (const opt of node.options ?? []) {
      parts.push(opt.title, opt.location, opt.preview);
    }
  } else if (node.type === 'ending') {
    parts.push(node.title, node.subtitle, node.summary);
  }
  if (Array.isArray(node.unlockMessages)) {
    for (const msg of node.unlockMessages) {
      parts.push(msg.title, msg.text);
    }
  }
  return parts.filter(Boolean).join('');
}

async function loadGameData() {
  const entryCode = `
    export { SCRIPT_REGISTRY } from './src/scripts/index.ts';
    export { CHARACTERS, HEROINE_IDS } from './src/data/characters.ts';
    export { BACKGROUNDS } from './src/data/backgrounds.ts';
    export { CG_MANIFEST, CG_BY_ID } from './src/data/cgManifest.ts';
    export { ENDINGS } from './src/data/endings.ts';
    export { BGM_TRACK_IDS, BGM_TRACK_MAP } from './src/engine/audioManager.ts';
    export { VOICE_MANIFEST } from './src/data/voiceManifest.ts';
  `;

  const result = await build({
    stdin: {
      contents: entryCode,
      resolveDir: ROOT_DIR,
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });

  const jsCode = result.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(jsCode, 'utf8').toString('base64')}`;
  return import(dataUrl);
}

async function main() {
  const { SCRIPT_REGISTRY, CHARACTERS, HEROINE_IDS, BACKGROUNDS, CG_MANIFEST, CG_BY_ID, ENDINGS, BGM_TRACK_IDS, BGM_TRACK_MAP, VOICE_MANIFEST } =
    await loadGameData();

  const typeCounts = {
    narration: 0,
    dialogue: 0,
    thinking: 0,
    choice: 0,
    hub: 0,
    branch: 0,
    ending: 0,
  };

  let totalDisplayedCjkChars = 0;
  let totalNodes = 0;
  let totalChoiceOptions = 0;
  let totalHubOptions = 0;
  const referencedCgs = new Set();
  const referencedBgms = new Set();
  const sceneStats = [];
  const invalidMediaRefs = [];

  for (const [sceneId, scene] of Object.entries(SCRIPT_REGISTRY)) {
    if (!BACKGROUNDS[scene.defaultBackgroundId]) {
      invalidMediaRefs.push(`Scene ${sceneId} unknown defaultBackgroundId: ${scene.defaultBackgroundId}`);
    }
    let sceneChars = 0;
    for (const node of scene.nodes) {
      totalNodes += 1;
      if (node.type in typeCounts) typeCounts[node.type] += 1;
      if (node.type === 'choice') totalChoiceOptions += node.options.length;
      if (node.type === 'hub') totalHubOptions += node.options.length;
      if (typeof node.cgId === 'string') {
        referencedCgs.add(node.cgId);
        if (!CG_BY_ID[node.cgId]) {
          invalidMediaRefs.push(`Node ${sceneId}:${node.id} unknown cgId: ${node.cgId}`);
        }
      }
      if ('backgroundId' in node && node.backgroundId && !BACKGROUNDS[node.backgroundId]) {
        invalidMediaRefs.push(`Node ${sceneId}:${node.id} unknown backgroundId: ${node.backgroundId}`);
      }
      if ('speaker' in node && node.speaker && !CHARACTERS[node.speaker]) {
        invalidMediaRefs.push(`Node ${sceneId}:${node.id} unknown speaker: ${node.speaker}`);
      }
      if ('actors' in node && Array.isArray(node.actors)) {
        for (const actor of node.actors) {
          if (!CHARACTERS[actor.characterId]) {
            invalidMediaRefs.push(`Node ${sceneId}:${node.id} unknown actor: ${actor.characterId}`);
          }
        }
      }
      if (typeof node.bgmOverride === 'string') {
        referencedBgms.add(node.bgmOverride);
        if (!BGM_TRACK_IDS.includes(node.bgmOverride)) {
          invalidMediaRefs.push(`Node ${sceneId}:${node.id} unknown bgmOverride: ${node.bgmOverride}`);
        }
      }

      const chars = countCjkChars(getDisplayedTextForNode(node));
      sceneChars += chars;
      totalDisplayedCjkChars += chars;
    }
    sceneStats.push({
      sceneId,
      day: scene.day,
      nodes: scene.nodes.length,
      cjkChars: sceneChars,
    });
  }

  // Graph BFS from day0_prologue:d0_start
  const startKey = 'day0_prologue:d0_start';
  const visited = new Set([startKey]);
  const queue = [['day0_prologue', 'd0_start']];
  const brokenLinks = [];
  const reachedEndings = new Set();

  while (queue.length > 0) {
    const [sceneId, nodeId] = queue.shift();
    const scene = SCRIPT_REGISTRY[sceneId];
    if (!scene) {
      brokenLinks.push(`Missing scene: ${sceneId} (from BFS)`);
      continue;
    }
    const node = scene.nodes.find((n) => n.id === nodeId);
    if (!node) {
      brokenLinks.push(`Missing node: ${sceneId}:${nodeId}`);
      continue;
    }

    if (node.type === 'ending') {
      reachedEndings.add(node.endingId);
      continue;
    }

    const targets = [];
    if (node.type === 'narration' || node.type === 'dialogue' || node.type === 'thinking') {
      if (node.nextNodeId) targets.push([node.nextSceneId ?? sceneId, node.nextNodeId]);
    } else if (node.type === 'choice' || node.type === 'hub') {
      for (const opt of node.options) {
        targets.push([opt.nextSceneId ?? sceneId, opt.nextNodeId]);
      }
    } else if (node.type === 'branch') {
      for (const rule of node.rules) {
        targets.push([rule.nextSceneId ?? sceneId, rule.nextNodeId]);
      }
      targets.push([node.fallbackSceneId ?? sceneId, node.fallbackNodeId]);
    }

    for (const [ts, tn] of targets) {
      const targetScene = SCRIPT_REGISTRY[ts];
      const targetNode = targetScene?.nodes.find((n) => n.id === tn);
      if (!targetScene || !targetNode) {
        brokenLinks.push(`Broken edge ${sceneId}:${nodeId} -> ${ts}:${tn}`);
        continue;
      }
      const key = `${ts}:${tn}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push([ts, tn]);
      }
    }
  }

  // Unreachable nodes (excluding bad endings triggered by explicit flags/intercepts)
  const unreachableNodes = [];
  for (const [sceneId, scene] of Object.entries(SCRIPT_REGISTRY)) {
    for (const node of scene.nodes) {
      const key = `${sceneId}:${node.id}`;
      if (!visited.has(key)) {
        if (node.type === 'ending' && node.category === 'bad') continue;
        unreachableNodes.push(key);
      }
    }
  }

  // Disk asset checks
  const missingAssets = [];
  const checkPublicRel = (relUrl, label) => {
    if (!relUrl || typeof relUrl !== 'string') return;
    const abs = path.resolve(ROOT_DIR, 'public', relUrl.replace(/^\.\//, ''));
    if (!existsSync(abs)) {
      missingAssets.push(`${label}: ${relUrl}`);
    }
  };

  for (const [cid, ch] of Object.entries(CHARACTERS)) {
    const expMap = ch.assets?.pngByExpression;
    if (expMap) {
      for (const [exp, relUrl] of Object.entries(expMap)) {
        checkPublicRel(relUrl, `character ${cid}.${exp}`);
      }
    }
  }
  for (const [bgId, bg] of Object.entries(BACKGROUNDS)) {
    checkPublicRel(bg.imageUrl, `background ${bgId}`);
    referencedBgms.add(bg.bgmId);
  }
  for (const cg of CG_MANIFEST) {
    checkPublicRel(cg.imagePath, `cg ${cg.id}`);
  }
  for (const bgmId of BGM_TRACK_IDS) {
    checkPublicRel(BGM_TRACK_MAP[bgmId].url, `registered bgm ${bgmId}`);
  }
  for (const bgmId of referencedBgms) {
    checkPublicRel(`./audio/bgm/${bgmId}.mp3`, `bgm ${bgmId}`);
  }
  for (const [voiceKey, relUrl] of Object.entries(VOICE_MANIFEST)) {
    checkPublicRel(relUrl, `voice ${voiceKey}`);
  }
  for (const errRef of invalidMediaRefs) {
    missingAssets.push(errRef);
  }

  const report = {
    scenes: Object.keys(SCRIPT_REGISTRY).length,
    totalNodes,
    typeCounts,
    totalChoiceOptions,
    totalHubOptions,
    totalDisplayedCjkChars,
    endingsDeclared: ENDINGS.length,
    endingsReachedBfs: reachedEndings.size,
    cgTotal: CG_MANIFEST.length,
    cgReferencedInScripts: referencedCgs.size,
    heroinesCount: HEROINE_IDS.length,
    reachableNodes: visited.size,
    brokenLinks,
    unreachableNodes,
    missingAssets,
    sceneStats,
  };

  if (JSON_MODE) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('=== 《AI 中转站公寓：破壁物语》剧本与资产审计报告 ===');
    console.log(`场景数: ${report.scenes} | 总节点数: ${report.totalNodes} | 实际展示汉字数: ${report.totalDisplayedCjkChars.toLocaleString()}`);
    console.log(
      `节点构成: narration=${typeCounts.narration}, dialogue=${typeCounts.dialogue}, thinking=${typeCounts.thinking}, choice=${typeCounts.choice} (${totalChoiceOptions} 选项), hub=${typeCounts.hub} (${totalHubOptions} 选项), branch=${typeCounts.branch}, ending=${typeCounts.ending}`,
    );
    console.log(`BFS 可达节点: ${report.reachableNodes}/${report.totalNodes} | 已声明结局: ${report.endingsDeclared} (BFS 可达非拦截结局: ${report.endingsReachedBfs})`);
    console.log(`CG 清单总数: ${report.cgTotal} | 剧本已引用 CG: ${report.cgReferencedInScripts} | 女主总数: ${report.heroinesCount}`);
    console.log(`断链数: ${brokenLinks.length} | 孤立节点数: ${unreachableNodes.length} | 缺失磁盘资源数: ${missingAssets.length}`);

    if (brokenLinks.length > 0) {
      console.error('❌ 断链:', brokenLinks);
    }
    if (unreachableNodes.length > 0) {
      console.warn('⚠️ 孤立节点:', unreachableNodes);
    }
    if (missingAssets.length > 0) {
      console.error('❌ 缺失资源:', missingAssets);
    }
  }

  let failed = false;
  if (brokenLinks.length > 0 || missingAssets.length > 0) {
    failed = true;
  }

  if (STRICT_MODE) {
    const strictFailures = [];
    if (totalDisplayedCjkChars < 180000) strictFailures.push(`汉字 ${totalDisplayedCjkChars} < 180000`);
    if (totalNodes < 3000) strictFailures.push(`节点 ${totalNodes} < 3000`);
    if (typeCounts.choice < 120) strictFailures.push(`Choice 节点 ${typeCounts.choice} < 120`);
    if (ENDINGS.length < 14) strictFailures.push(`结局 ${ENDINGS.length} < 14`);
    if (CG_MANIFEST.length < 18) strictFailures.push(`CG ${CG_MANIFEST.length} < 18`);
    if (unreachableNodes.length > 0) strictFailures.push(`存在孤立节点 ${unreachableNodes.length}`);
    if (strictFailures.length > 0) {
      console.error('❌ --strict 验收门禁未通过:', strictFailures.join(' | '));
      failed = true;
    }
  }

  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error('Audit script failed:', err);
  process.exit(1);
});
