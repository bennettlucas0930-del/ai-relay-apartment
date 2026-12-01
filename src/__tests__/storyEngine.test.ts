import { closeSync, existsSync, openSync, readSync, statSync } from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AffectionToast } from '../components/AffectionToast';
import { CgGalleryModal } from '../components/CgGalleryModal';
import { CharacterCodexModal } from '../components/CharacterCodexModal';
import { DialogueBox } from '../components/DialogueBox';
import { FlowchartModal } from '../components/FlowchartModal';
import { FreeActionHub } from '../components/FreeActionHub';
import { PhoneChatModal } from '../components/PhoneChatModal';
import { SaveLoadModal } from '../components/SaveLoadModal';
import { resolveEffectiveActorId, Stage } from '../components/Stage';
import { TitleScreen } from '../components/TitleScreen';
import { TopHud } from '../components/TopHud';
import { CG_BY_ID, CG_MANIFEST } from '../data/cgManifest';
import { CHARACTERS, HEROINE_IDS } from '../data/characters';
import { ENDINGS } from '../data/endings';
import { VOICE_MANIFEST } from '../data/voiceManifest';
import { BGM_TRACK_IDS, BGM_TRACK_MAP } from '../engine/audioManager';
import { evaluateCondition } from '../engine/conditionEvaluator';
import {
  applySoftComicBuffer,
  applyStateEffect,
  checkGlobalIntercept,
  RISK_BUFFER_RESET_VALUE,
  TOKEN_BUFFER_RESCUE_VALUE,
} from '../engine/riskInterceptor';
import { resolveNodeTransition } from '../engine/storyRunner';
import { createInitialGameState, SCRIPT_REGISTRY } from '../scripts';
import {
  migratePersistedStore,
  normalizeLegacyGameState,
  TOTAL_SAVE_SLOTS,
  useGameStore,
} from '../store/useGameStore';
import type { ScriptRegistry } from '../types/game';

describe('Story Engine, V2.0 Galgame Skeleton & Offline Asset Verification', () => {
  it('evaluates token, risk, affection, bond and flag conditions with reasons', () => {
    const base = createInitialGameState();
    expect(evaluateCondition(base, { tokensMin: 500 }).ok).toBe(true);

    const failTokens = evaluateCondition(base, { tokensMin: 1500 });
    expect(failTokens.ok).toBe(false);
    expect(failTokens.reason).toContain('Token');

    const failRisk = evaluateCondition({ ...base, riskLevel: 85 }, { riskLevelMax: 75 });
    expect(failRisk.ok).toBe(false);
    expect(failRisk.reason).toContain('风控');

    const failAff = evaluateCondition(base, { affectionMin: { deepseek: 50 } });
    expect(failAff.ok).toBe(false);
    expect(failAff.reason).toContain('大肥鱼');

    const failBond = evaluateCondition(base, { bondMin: { qwen: 2 } });
    expect(failBond.ok).toBe(false);
    expect(failBond.reason).toContain('羁绊');
  });

  it('transforms chatgpt into tiny dumb dragon (chatgpt_mini) when tokens <= 300 or flag is active', () => {
    expect(resolveEffectiveActorId('chatgpt', { tokens: 800, flags: {} })).toBe('chatgpt');
    expect(resolveEffectiveActorId('chatgpt', { tokens: 250, flags: {} })).toBe('chatgpt_mini');
    expect(
      resolveEffectiveActorId('chatgpt', { tokens: 900, flags: { chatgpt_out_of_quota: true } }),
    ).toBe('chatgpt_mini');
    expect(
      resolveEffectiveActorId('deepseek', { tokens: 100, flags: { chatgpt_out_of_quota: true } }),
    ).toBe('deepseek');
  });

  it('softens daily risk/token extremes into comic rescue buffer and reserves Bad Ends for explicit reckless flags', () => {
    // 1. 日常没有作死标记时，风控到 100 / Token 到 0 不会强行踢进 Bad End，而是喜剧救场
    const dailyHighRisk = { ...createInitialGameState(), riskLevel: 50 };
    const dailyRiskTransition = resolveNodeTransition(
      dailyHighRisk,
      'day1_checkin',
      'd1_dragon_talk',
      SCRIPT_REGISTRY,
      { riskDelta: 60 },
    );
    expect(dailyRiskTransition.interceptedBy).toBeUndefined();
    expect(dailyRiskTransition.nextState.currentSceneId).toBe('day1_checkin');
    expect(dailyRiskTransition.nextState.riskLevel).toBe(RISK_BUFFER_RESET_VALUE);
    expect(dailyRiskTransition.nextState.flags.comic_risk_rescue).toBe(true);
    expect(dailyRiskTransition.softNotices).toHaveLength(1);

    const dailyZeroToken = { ...createInitialGameState(), tokens: 100 };
    const dailyTokenTransition = resolveNodeTransition(
      dailyZeroToken,
      'day1_checkin',
      'd1_dragon_talk',
      SCRIPT_REGISTRY,
      { tokensDelta: -500 },
    );
    expect(dailyTokenTransition.interceptedBy).toBeUndefined();
    expect(dailyTokenTransition.nextState.tokens).toBe(TOKEN_BUFFER_RESCUE_VALUE);
    expect(dailyTokenTransition.nextState.flags.comic_token_rescue).toBe(true);
    expect(dailyTokenTransition.softNotices[0].kind).toBe('token_rescue');

    // 2. 显式作死分支（越狱冒充签名 / 天价乱外包）仍正确进入 Bad End
    const recklessRiskState = { ...createInitialGameState(), riskLevel: 30 };
    const resolvedBan = resolveNodeTransition(
      recklessRiskState,
      'day2_legacy_code',
      'd2_jailbreak_after',
      SCRIPT_REGISTRY,
      { riskDelta: 85, setFlags: { tried_jailbreak_impersonate: true } },
    );
    expect(resolvedBan.nextState.riskLevel).toBe(100);
    expect(resolvedBan.interceptedBy).toBe('risk_banned');
    expect(resolvedBan.nextState.currentSceneId).toBe('endings');
    expect(resolvedBan.nextState.currentNodeId).toBe('ending_account_banned');

    const recklessBankruptState = applyStateEffect(
      { ...createInitialGameState(), tokens: 100 },
      { tokensDelta: -300, setFlags: { bankrupt_outsource_overload: true } },
    );
    expect(recklessBankruptState.tokens).toBe(0);
    const intercept = checkGlobalIntercept(
      recklessBankruptState,
      'day2_legacy_code',
      'd2_resolve_branch',
      'branch',
    );
    expect(intercept?.reason).toBe('bankrupt');
    expect(intercept?.nodeId).toBe('ending_relay_bankrupt');

    // 3. applySoftComicBuffer 不会覆盖显式 ending 节点
    const endingState = applySoftComicBuffer({ ...createInitialGameState(), tokens: 0 }, 'ending');
    expect(endingState.notices).toHaveLength(0);
  });

  it('migrates V1.0 saves safely (adds qwen/doubao, bondRank, unlockedCgs and falls back invalid scenes)', () => {
    const legacyV1GameState = {
      day: 3,
      timeSlot: 'afternoon',
      tokens: 680,
      riskLevel: 42,
      affection: {
        deepseek: 35,
        chatgpt: 20,
        claude: 15,
        gemini: 12,
      },
      flags: { fed_white_rice_day0: true },
      currentSceneId: 'removed_v1_scene',
      currentNodeId: 'nonexistent_node',
      backgroundId: 'unknown_bg',
      stageActors: [{ characterId: 'deepseek', slot: 'center', expression: 'happy' }],
    };

    const normalized = normalizeLegacyGameState(legacyV1GameState, SCRIPT_REGISTRY);
    expect(normalized.affection.deepseek).toBe(35);
    expect(normalized.affection.qwen).toBe(5);
    expect(normalized.affection.doubao).toBe(5);
    expect(normalized.bondRank.qwen).toBe(0);
    expect(normalized.bondRank.doubao).toBe(0);
    expect(normalized.unlockedCgs).toEqual([]);
    expect(normalized.activeCgId).toBeNull();
    expect(normalized.activeBgmOverride).toBeNull();
    expect(normalized.messages).toEqual([]);
    expect(normalized.readNodeKeys).toEqual([]);
    expect(normalized.activeRoute).toBe('common');
    // 无效旧场景安全回退到可运行入口
    expect(normalized.currentSceneId).toBe('day0_prologue');
    expect(normalized.currentNodeId).toBe('d0_start');
    expect(normalized.backgroundId).toBe('midnight_room');

    // 测试 persist v1 -> v2 全量存档槽迁移
    const migratedStore = migratePersistedStore(
      {
        saveSlots: {
          1: {
            slotId: 1,
            savedAt: '2026-01-01 12:00:00',
            chapterTitle: 'Day 2',
            previewText: '旧版存档测试',
            gameState: {
              ...legacyV1GameState,
              currentSceneId: 'day2_legacy_code',
              currentNodeId: 'd2_start',
            },
            historyLog: [],
          },
        },
        unlockedEndings: ['ending_deepseek_rice'],
      },
      0,
    );

    const slots = migratedStore.saveSlots as Record<number, { gameState: ReturnType<typeof createInitialGameState> }>;
    expect(slots[1].gameState.currentSceneId).toBe('day2_legacy_code');
    expect(slots[1].gameState.affection.qwen).toBe(5);
    expect(slots[1].gameState.affection.doubao).toBe(5);
    expect(migratedStore.unlockedScenes).toContain('day2_legacy_code');
  });

  it('runs end-to-end Phase 2 skeleton loop: expression sync -> thinking -> hub -> cgId enter/exit -> bgmOverride -> unlockMessages -> ending', () => {
    const skeletonRegistry: ScriptRegistry = {
      skel_test: {
        id: 'skel_test',
        chapterTitle: '骨架闭环验证剧本',
        day: 4,
        defaultBackgroundId: 'morning_room',
        entryNodeId: 's_1_dialogue',
        nodes: [
          {
            id: 's_1_dialogue',
            type: 'dialogue',
            speaker: 'qwen',
            expression: 'shy',
            actors: [{ characterId: 'qwen', slot: 'center', expression: 'normal' }],
            text: '这杯江南明前茶，是专门留给站长你的。',
            nextNodeId: 's_2_thinking',
          },
          {
            id: 's_2_thinking',
            type: 'thinking',
            speaker: 'deepseek',
            expression: 'panic',
            durationSec: 12,
            actors: [
              { characterId: 'qwen', slot: 'left', expression: 'happy' },
              { characterId: 'deepseek', slot: 'right', expression: 'normal' },
            ],
            thought: '千问大小姐怎么突然主动给站长泡茶啦？！',
            replyText: '咳咳，站长你也别光喝茶，先选今天跟谁出门吧！',
            nextNodeId: 's_3_hub',
          },
          {
            id: 's_3_hub',
            type: 'hub',
            title: '傍晚自由活动',
            prompt: '今天傍晚你想约谁？',
            remainingActions: 1,
            options: [
              {
                id: 'hub_doubao',
                heroineId: 'doubao',
                title: '早市与江边散步',
                location: '江边步道',
                preview: '和清爽短发的豆姐并肩散步。',
                effect: {
                  affectionDelta: { doubao: 15 },
                  bondDelta: { doubao: 1 },
                  activeRoute: 'doubao',
                },
                nextNodeId: 's_4_cg_enter',
              },
            ],
          },
          {
            id: 's_4_cg_enter',
            type: 'dialogue',
            speaker: 'doubao',
            expression: 'happy',
            cgId: 'cg_01',
            cgTransition: 'flash',
            bgmOverride: 'sweet_ending',
            unlockMessages: [
              {
                id: 'msg_doubao_1',
                senderId: 'doubao',
                title: '明早记得吃早饭',
                text: '站长，明早我给你留了刚出锅的大肉包！',
                day: 4,
                timeLabel: '22:15',
              },
            ],
            text: '来，趁热把这半个肉包吃掉！',
            nextNodeId: 's_5_cg_keep',
          },
          {
            id: 's_5_cg_keep',
            type: 'narration',
            text: '暖金色的晨光洒在她清爽的短发上。',
            nextNodeId: 's_6_cg_exit',
          },
          {
            id: 's_6_cg_exit',
            type: 'dialogue',
            speaker: 'doubao',
            expression: 'shy',
            cgId: null,
            bgmOverride: null,
            actors: [{ characterId: 'doubao', slot: 'center', expression: 'shy' }],
            text: '好啦，我们回公寓准备今晚的复盘吧！',
            nextNodeId: 's_7_ending',
          },
          {
            id: 's_7_ending',
            type: 'ending',
            endingId: 'ending_skeleton_ok',
            category: 'true',
            title: '骨架闭环验证成功',
            subtitle: 'Test True End',
            summary: '7 节点骨架完整跑通全部 V2.0 Galgame 状态流转。',
          },
        ],
      },
    };

    const init = createInitialGameState();

    // 1. dialogue 自动同步 expression 到 stageActors
    const r1 = resolveNodeTransition(init, 'skel_test', 's_1_dialogue', skeletonRegistry);
    expect(r1.node.id).toBe('s_1_dialogue');
    expect(r1.nextState.stageActors[0].expression).toBe('shy');

    // 2. thinking 自动同步 deepseek expression
    const r2 = resolveNodeTransition(r1.nextState, 'skel_test', 's_2_thinking', skeletonRegistry);
    expect(r2.node.type).toBe('thinking');
    const dsActor = r2.nextState.stageActors.find((a) => a.characterId === 'deepseek');
    expect(dsActor?.expression).toBe('panic');

    // 3. hub 自由活动节点与好感/羁绊/路线写入
    const r3 = resolveNodeTransition(r2.nextState, 'skel_test', 's_3_hub', skeletonRegistry);
    expect(r3.node.type).toBe('hub');
    const hubOpt = r3.node.type === 'hub' ? r3.node.options[0] : undefined;
    expect(hubOpt).toBeDefined();

    // 4. 选择 hub 选项 -> 切入 cgId + bgmOverride + unlockMessages
    const r4 = resolveNodeTransition(
      r3.nextState,
      'skel_test',
      hubOpt!.nextNodeId,
      skeletonRegistry,
      hubOpt!.effect,
    );
    expect(r4.nextState.affection.doubao).toBe(20);
    expect(r4.nextState.bondRank.doubao).toBe(1);
    expect(r4.nextState.activeRoute).toBe('doubao');
    expect(r4.nextState.activeCgId).toBe('cg_01');
    expect(r4.nextState.unlockedCgs).toContain('cg_01');
    expect(r4.nextState.activeBgmOverride).toBe('sweet_ending');
    expect(r4.nextState.messages).toHaveLength(1);
    expect(r4.nextState.messages[0].id).toBe('msg_doubao_1');

    // 5. cgId: undefined 沿用当前 CG 与 BGM
    const r5 = resolveNodeTransition(r4.nextState, 'skel_test', 's_5_cg_keep', skeletonRegistry);
    expect(r5.nextState.activeCgId).toBe('cg_01');
    expect(r5.nextState.activeBgmOverride).toBe('sweet_ending');

    // 6. cgId: null / bgmOverride: null 退回立绘舞台与默认 BGM
    const r6 = resolveNodeTransition(r5.nextState, 'skel_test', 's_6_cg_exit', skeletonRegistry);
    expect(r6.nextState.activeCgId).toBeNull();
    expect(r6.nextState.activeBgmOverride).toBeNull();
    expect(r6.nextState.unlockedCgs).toContain('cg_01');

    // 7. ending 收束
    const r7 = resolveNodeTransition(r6.nextState, 'skel_test', 's_7_ending', skeletonRegistry);
    expect(r7.node.type).toBe('ending');
    expect(r7.nextState.unlockedScenes).toContain('skel_test');
  });

  it('resolves Gemini weighted_random dual states across seeded rng values', () => {
    const base = createInitialGameState();
    const hiss = resolveNodeTransition(base, 'day1_checkin', 'd1_gemini_roll', SCRIPT_REGISTRY, undefined, () => 0.1);
    const scholar = resolveNodeTransition(base, 'day1_checkin', 'd1_gemini_roll', SCRIPT_REGISTRY, undefined, () => 0.9);
    expect(hiss.nextState.currentNodeId).toBe('d1_gemini_hiss');
    expect(scholar.nextState.currentNodeId).toBe('d1_gemini_scholar');
  });

  it('verifies full script graph connectivity (supporting choice and hub) and reachability of all endings', () => {
    const startKey = 'day0_prologue:d0_start';
    const visited = new Set<string>([startKey]);
    const queue: Array<[string, string]> = [['day0_prologue', 'd0_start']];
    const reachedEndings = new Set<string>();

    while (queue.length > 0) {
      const [sceneId, nodeId] = queue.shift()!;
      const scene = SCRIPT_REGISTRY[sceneId];
      expect(scene).toBeDefined();
      const node = scene.nodes.find((n) => n.id === nodeId);
      expect(node).toBeDefined();
      if (!node) continue;

      if (node.type === 'ending') {
        reachedEndings.add(node.endingId);
        continue;
      }

      const targets: Array<[string, string]> = [];
      if (node.type === 'narration' || node.type === 'dialogue' || node.type === 'thinking') {
        if (node.nextNodeId) targets.push([node.nextSceneId ?? sceneId, node.nextNodeId]);
      } else if (node.type === 'choice' || node.type === 'hub') {
        for (const opt of node.options) targets.push([opt.nextSceneId ?? sceneId, opt.nextNodeId]);
      } else if (node.type === 'branch') {
        for (const r of node.rules) targets.push([r.nextSceneId ?? sceneId, r.nextNodeId]);
        targets.push([node.fallbackSceneId ?? sceneId, node.fallbackNodeId]);
      }

      for (const [ts, tn] of targets) {
        const key = `${ts}:${tn}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push([ts, tn]);
        }
      }
    }

    for (const meta of ENDINGS.filter((e) => e.category !== 'bad')) {
      expect(reachedEndings.has(meta.id)).toBe(true);
    }

    const riskBanCheck = resolveNodeTransition(
      { ...createInitialGameState(), riskLevel: 30 },
      'day2_legacy_code',
      'd2_jailbreak_after',
      SCRIPT_REGISTRY,
      { riskDelta: 85, setFlags: { tried_jailbreak_impersonate: true } },
    );
    expect(riskBanCheck.nextState.currentNodeId).toBe('ending_account_banned');

    const bankruptCheck = resolveNodeTransition(
      { ...createInitialGameState(), tokens: 1000 },
      'day2_legacy_code',
      'd2_resolve_branch',
      SCRIPT_REGISTRY,
      { tokensDelta: -2000, setFlags: { bankrupt_outsource_overload: true } },
    );
    expect(bankruptCheck.nextState.currentNodeId).toBe('ending_relay_bankrupt');
  });

  it('verifies ALL AI-girl lines (P0 + P1 across all 36 scenes) have generated offline .ogg voice files (>1KB) and 100% bidirectional manifest-disk consistency', () => {
    const requiredKeys: string[] = [];
    for (const [sceneId, scene] of Object.entries(SCRIPT_REGISTRY)) {
      for (const node of scene.nodes) {
        if ((node.type === 'dialogue' || node.type === 'thinking') && node.speaker !== 'player' && node.speaker !== 'narrator') {
          requiredKeys.push(`${sceneId}:${node.id}`);
        }
      }
    }
    expect(requiredKeys.length).toBeGreaterThanOrEqual(1600);
    expect(Object.keys(VOICE_MANIFEST).length).toBe(requiredKeys.length);

    const vorbisMarker = Buffer.from('\x01vorbis', 'latin1');
    const headerBuf = Buffer.alloc(64);
    const requiredSet = new Set(requiredKeys);
    for (const key of requiredKeys) {
      const relUrl = VOICE_MANIFEST[key];
      expect(relUrl, `Missing voiceManifest entry for ${key}`).toBeTruthy();
      const absPath = path.resolve(process.cwd(), 'public', relUrl.replace(/^\.\//, ''));
      expect(existsSync(absPath), `Missing .ogg file: ${absPath}`).toBe(true);
      expect(statSync(absPath).size, `Invalid/empty .ogg file: ${absPath}`).toBeGreaterThan(1000);

      const fd = openSync(absPath, 'r');
      const nRead = readSync(fd, headerBuf, 0, 64, 0);
      closeSync(fd);
      expect(headerBuf.subarray(0, 4).toString('ascii'), `Invalid OggS magic: ${absPath}`).toBe('OggS');
      const vIdx = headerBuf.subarray(0, nRead).indexOf(vorbisMarker);
      expect(vIdx, `Missing Vorbis ID header: ${absPath}`).toBeGreaterThanOrEqual(0);
      const sampleRate = headerBuf.readUInt32LE(vIdx + 12);
      expect(sampleRate, `Unexpected sample rate (${sampleRate}Hz) in ${absPath}`).toBe(16000);
    }

    for (const [key, relUrl] of Object.entries(VOICE_MANIFEST)) {
      expect(requiredSet.has(key), `Orphaned VOICE_MANIFEST key not in SCRIPT_REGISTRY: ${key}`).toBe(true);
      const absPath = path.resolve(process.cwd(), 'public', relUrl.replace(/^\.\//, ''));
      expect(existsSync(absPath), `Orphaned VOICE_MANIFEST entry ${key} -> ${absPath}`).toBe(true);
    }
  });

  it('verifies 6-heroine roster, 30 heroine expression sprites, support sprites, and 19 CG assets on disk', () => {
    expect(HEROINE_IDS).toEqual(['deepseek', 'chatgpt', 'claude', 'gemini', 'qwen', 'doubao']);

    const init = createInitialGameState();
    let spriteCount = 0;
    for (const hid of HEROINE_IDS) {
      expect(typeof init.affection[hid]).toBe('number');
      const ch = CHARACTERS[hid];
      expect(ch).toBeDefined();
      const expMap = ch.assets?.pngByExpression;
      expect(expMap).toBeDefined();
      for (const exp of ['normal', 'happy', 'shy', 'angry', 'sad'] as const) {
        const relUrl = expMap?.[exp];
        expect(relUrl, `Missing expression ${exp} for ${hid}`).toBeTruthy();
        expect(relUrl!.startsWith('./assets/')).toBe(true);
        const absPath = path.resolve(process.cwd(), 'public', relUrl!.replace(/^\.\//, ''));
        expect(existsSync(absPath), `Missing expression PNG: ${absPath}`).toBe(true);
        spriteCount += 1;
      }
    }
    expect(spriteCount).toBe(30);

    for (const sid of ['chatgpt_mini', 'kimi', 'grok'] as const) {
      const relUrl = CHARACTERS[sid].assets?.pngByExpression?.normal;
      expect(relUrl).toBeTruthy();
      const absPath = path.resolve(process.cwd(), 'public', relUrl!.replace(/^\.\//, ''));
      expect(existsSync(absPath), `Missing support PNG: ${absPath}`).toBe(true);
    }

    for (const hid of HEROINE_IDS) {
      expect(CHARACTERS[hid].role).toBe('main_heroine');
    }
    expect(CHARACTERS.qwen.bio).not.toContain('和风');
    expect(CHARACTERS.qwen.badgeText).not.toContain('和风');

    expect(CG_MANIFEST).toHaveLength(19);
    for (let i = 1; i <= 19; i++) {
      const id = `cg_${String(i).padStart(2, '0')}`;
      const meta = CG_BY_ID[id];
      expect(meta, `Missing CG_BY_ID entry for ${id}`).toBeDefined();
      expect(meta.imagePath).toBe(`./assets/cg/${id}.webp`);
      const absPath = path.resolve(process.cwd(), 'public', meta.imagePath.replace(/^\.\//, ''));
      expect(existsSync(absPath), `Missing CG webp: ${absPath}`).toBe(true);
    }
  });

  it('supports 18 save slots, quickSave/quickLoad, readNodeKeys tracking, and flowchart scene jumping in useGameStore', () => {
    expect(TOTAL_SAVE_SLOTS).toBe(18);
    const store = useGameStore.getState();
    store.startNewGame();

    expect(useGameStore.getState().isCurrentNodeRead()).toBe(false);
    useGameStore.getState().advance();
    expect(useGameStore.getState().gameState.currentNodeId).toBe('d0_overflow');
    expect(useGameStore.getState().gameState.readNodeKeys).toContain('day0_prologue:d0_start');

    useGameStore.getState().quickSave();
    useGameStore.getState().saveToSlot(18);
    useGameStore.getState().advance();
    expect(useGameStore.getState().gameState.currentNodeId).toBe('d0_deepseek_pop');

    expect(useGameStore.getState().quickLoad()).toBe(true);
    expect(useGameStore.getState().gameState.currentNodeId).toBe('d0_overflow');

    // 重新开局后，之前已读的 d0_start 应该可被 Skip 已读识别
    useGameStore.getState().startNewGame();
    expect(useGameStore.getState().isCurrentNodeRead()).toBe(true);

    // 读档槽 #18 可正常恢复
    expect(useGameStore.getState().loadFromSlot(18)).toBe(true);
    expect(useGameStore.getState().gameState.currentNodeId).toBe('d0_overflow');

    // Flowchart 跳转验证（含从高天数回跳与从 Bad End 脱困）
    expect(useGameStore.getState().jumpToScene('day12_confession_eve')).toBe(true);
    expect(useGameStore.getState().gameState.day).toBe(12);
    expect(useGameStore.getState().jumpToScene('day1_checkin')).toBe(true);
    expect(useGameStore.getState().gameState.currentSceneId).toBe('day1_checkin');
    expect(useGameStore.getState().gameState.day).toBe(1);
    expect(useGameStore.getState().jumpToScene('nonexistent_scene')).toBe(false);

    // Bad End 状态下通过 Flowchart 回跳不应再次被拦截
    useGameStore.setState((s) => ({
      gameState: {
        ...s.gameState,
        riskLevel: 100,
        tokens: 0,
        flags: { tried_jailbreak_impersonate: true, bankrupt_outsource_overload: true },
      },
    }));
    expect(useGameStore.getState().jumpToScene('day1_checkin')).toBe(true);
    expect(useGameStore.getState().gameState.currentSceneId).toBe('day1_checkin');
    expect(useGameStore.getState().gameState.riskLevel).toBe(65);
    expect(useGameStore.getState().gameState.tokens).toBe(300);
  });

  it('does not hijack ending nodes in checkGlobalIntercept and syncs chatgpt_mini expression to chatgpt actor', () => {
    const riskBanOnEnding = checkGlobalIntercept(
      {
        ...createInitialGameState(),
        riskLevel: 100,
        flags: { tried_jailbreak_impersonate: true },
      },
      'endings',
      'ending_deepseek_rice',
      'ending',
    );
    expect(riskBanOnEnding).toBeNull();

    const miniRegistry: ScriptRegistry = {
      mini_test: {
        id: 'mini_test',
        chapterTitle: 'Mini Test',
        day: 3,
        defaultBackgroundId: 'morning_room',
        entryNodeId: 'm1',
        nodes: [
          {
            id: 'm1',
            type: 'dialogue',
            speaker: 'chatgpt_mini',
            expression: 'sleepy',
            text: '龙龙困了呀',
          },
        ],
      },
    };
    const stateWithDragon = {
      ...createInitialGameState(),
      stageActors: [{ characterId: 'chatgpt' as const, slot: 'center' as const, expression: 'normal' as const }],
      flags: { chatgpt_out_of_quota: true },
    };
    const res = resolveNodeTransition(stateWithDragon, 'mini_test', 'm1', miniRegistry);
    expect(res.nextState.stageActors[0].expression).toBe('sleepy');
  });

  it('renders all Phase 2 V2.0 Galgame UI components cleanly via SSR without throwing', () => {
    const state = {
      ...createInitialGameState(),
      activeCgId: 'cg_01',
      unlockedCgs: ['cg_01'],
      unlockedScenes: ['day0_prologue', 'day1_checkin'],
      messages: [
        {
          id: 'm1',
          senderId: 'doubao' as const,
          title: '早安',
          text: '记得吃大肉包！',
          day: 1,
          read: false,
        },
      ],
    };

    const titleHtml = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        hasAnySave: true,
        unlockedCount: 1,
        unlockedCgsCount: 1,
        onStartNew: () => {},
        onOpenLoad: () => {},
        onOpenCgGallery: () => {},
        onOpenFlowchart: () => {},
        onOpenGallery: () => {},
        onOpenAudio: () => {},
        onClearAllRecords: () => {},
      }),
    );
    expect(titleHtml).toContain('CG 回想画廊 (1/19)');
    expect(titleHtml).toContain('清空游玩记录');

    const stageHtml = renderToStaticMarkup(
      React.createElement(Stage, {
        backgroundId: 'morning_room',
        actors: [{ characterId: 'qwen', slot: 'center', expression: 'happy' }],
        activeSpeaker: 'qwen',
        speakerExpression: 'happy',
        gameState: state,
        activeCgId: 'cg_01',
        cgTransition: 'flash',
        uiHidden: true,
        onRestoreUi: () => {},
      }),
    );
    expect(stageHtml).toContain('data-testid="stage-cg-layer"');
    expect(stageHtml).toContain('data-testid="ui-hidden-hint"');

    const dlgHtml = renderToStaticMarkup(
      React.createElement(DialogueBox, {
        nodeKey: 'day0_prologue:d0_start',
        speaker: 'qwen',
        text: '测试对话文本',
        textSpeedMs: 24,
        autoPlay: false,
        skipMode: false,
        isNodeRead: false,
        hasVoice: true,
        hasQuickSave: true,
        onToggleAuto: () => {},
        onToggleSkip: () => {},
        onStopSkip: () => {},
        onReplayVoice: () => {},
        onToggleHideUi: () => {},
        onQuickSave: () => {},
        onQuickLoad: () => {},
        onOpenLog: () => {},
        onOpenSave: () => {},
        onOpenLoad: () => {},
        onAdvance: () => {},
      }),
    );
    expect(dlgHtml).toContain('Skip已读');
    expect(dlgHtml).toContain('NEW');

    const hubHtml = renderToStaticMarkup(
      React.createElement(FreeActionHub, {
        title: '傍晚自由活动',
        prompt: '你想约谁？',
        remainingActions: 1,
        gameState: state,
        options: [
          {
            id: 'opt_qwen',
            heroineId: 'qwen',
            title: '江南茶楼',
            location: '城郊茶楼',
            preview: '听雨品茗',
            nextNodeId: 'n1',
          },
        ],
        onSelect: () => {},
      }),
    );
    expect(hubHtml).toContain('data-testid="free-action-hub"');
    expect(hubHtml).toContain('江南茶楼');

    const cgModalHtml = renderToStaticMarkup(
      React.createElement(CgGalleryModal, {
        open: true,
        unlockedCgs: ['cg_01'],
        onClose: () => {},
      }),
    );
    expect(cgModalHtml).toContain('data-testid="cg-gallery-modal"');

    const phoneHtml = renderToStaticMarkup(
      React.createElement(PhoneChatModal, {
        open: true,
        messages: state.messages,
        onMarkRead: () => {},
        onMarkAllRead: () => {},
        onClose: () => {},
      }),
    );
    expect(phoneHtml).toContain('data-testid="phone-chat-modal"');
    expect(phoneHtml).toContain('记得吃大肉包');

    const flowchartHtml = renderToStaticMarkup(
      React.createElement(FlowchartModal, {
        open: true,
        currentSceneId: 'day13_confession_fork',
        unlockedScenes: [
          'day0_prologue',
          'day13_confession_fork',
          'route_deepseek',
          'route_chatgpt',
          'route_claude',
          'route_gemini',
          'route_qwen',
          'route_doubao',
          'epilogue_deepseek',
          'epilogue_chatgpt',
          'epilogue_claude',
          'epilogue_gemini',
          'epilogue_qwen',
          'epilogue_doubao',
          'epilogue_true_miracle',
        ],
        onJumpToScene: () => {},
        onClose: () => {},
      }),
    );
    expect(flowchartHtml).toContain('data-testid="flowchart-modal"');
    expect(flowchartHtml).toContain('flowchart-node-day13_confession_fork');
    expect(flowchartHtml).toContain('flowchart-node-route_deepseek');
    expect(flowchartHtml).toContain('flowchart-node-route_chatgpt');
    expect(flowchartHtml).toContain('flowchart-node-route_claude');
    expect(flowchartHtml).toContain('flowchart-node-route_gemini');
    expect(flowchartHtml).toContain('flowchart-node-route_qwen');
    expect(flowchartHtml).toContain('flowchart-node-route_doubao');
    expect(flowchartHtml).toContain('flowchart-node-epilogue_deepseek');
    expect(flowchartHtml).toContain('flowchart-node-epilogue_chatgpt');
    expect(flowchartHtml).toContain('flowchart-node-epilogue_claude');
    expect(flowchartHtml).toContain('flowchart-node-epilogue_gemini');
    expect(flowchartHtml).toContain('flowchart-node-epilogue_qwen');
    expect(flowchartHtml).toContain('flowchart-node-epilogue_doubao');
    expect(flowchartHtml).toContain('flowchart-node-epilogue_true_miracle');
    expect(flowchartHtml).toContain('跳转到此章节');

    const codexHtml = renderToStaticMarkup(
      React.createElement(CharacterCodexModal, {
        open: true,
        gameState: state,
        onClose: () => {},
      }),
    );
    expect(codexHtml).toContain('codex-heroine-qwen');
    expect(codexHtml).toContain('codex-heroine-doubao');
    expect(codexHtml).toContain('codex-support-kimi');
    expect(codexHtml).toContain('codex-support-grok');

    const hudHtml = renderToStaticMarkup(
      React.createElement(TopHud, {
        gameState: state,
        unlockedEndingsCount: 0,
        totalEndings: ENDINGS.length,
        unlockedCgsCount: 1,
        onOpenCodex: () => {},
        onOpenPhone: () => {},
        onOpenCgGallery: () => {},
        onOpenFlowchart: () => {},
        onOpenGallery: () => {},
        onOpenAudio: () => {},
        onReturnTitle: () => {},
      }),
    );
    expect(hudHtml).toContain('data-testid="phone-unread-badge"');

    const toastHtml = renderToStaticMarkup(
      React.createElement(AffectionToast, {
        toasts: [{ id: 't1', kind: 'affection', heroineId: 'qwen', title: '千问好感 +10' }],
        onDismiss: () => {},
      }),
    );
    expect(toastHtml).toContain('千问好感 +10');

    const saveModalHtml = renderToStaticMarkup(
      React.createElement(SaveLoadModal, {
        mode: 'save',
        saveSlots: {},
        onSave: () => {},
        onLoad: () => {},
        onDelete: () => {},
        onClose: () => {},
      }),
    );
    expect(saveModalHtml).toContain('共 18 槽');
    expect(saveModalHtml).toContain('save-slot-18');
  });

  it('verifies P3.1 Hub #1/#2, Day 3 tiny-dragon recovery, Day 4 cg_01 & balcony routing, and Day 2 jailbreak survive branch', () => {
    // 1. Day 2 low-risk jailbreak survive path goes to d2_jailbreak_survive rather than d2_win_local
    const lowRiskState = { ...createInitialGameState(), riskLevel: 8 };
    const afterJailbreak = resolveNodeTransition(
      lowRiskState,
      'day2_legacy_code',
      'd2_jailbreak_after',
      SCRIPT_REGISTRY,
      { riskDelta: 85, setFlags: { tried_jailbreak_impersonate: true } },
    );
    expect(afterJailbreak.node.id).toBe('d2_jailbreak_after');
    const afterSurvive = resolveNodeTransition(
      afterJailbreak.nextState,
      'day2_legacy_code',
      'd2_resolve_branch',
      SCRIPT_REGISTRY,
    );
    expect(afterSurvive.node.id).toBe('d2_jailbreak_survive');
    const afterApology = resolveNodeTransition(
      afterSurvive.nextState,
      'day2_legacy_code',
      'd2_win_banter',
      SCRIPT_REGISTRY,
      afterSurvive.node.type === 'dialogue' ? afterSurvive.node.effect : undefined,
    );
    expect(afterApology.node.id).toBe('d2_win_banter');
    expect(afterApology.nextState.flags.tried_jailbreak_impersonate).toBe(false);

    // 2. Day 3 d3_tiny_nap -> d3_afternoon_balcony clears chatgpt_out_of_quota and refreshes tokens > 300
    const tinyNapNode = SCRIPT_REGISTRY.day3_tiny_dragon.nodes.find((n) => n.id === 'd3_tiny_nap');
    expect(tinyNapNode?.type).toBe('dialogue');
    const tinyState = {
      ...createInitialGameState(),
      tokens: 260,
      flags: { chatgpt_out_of_quota: true, kept_tiny_dragon_nap: true },
    };
    const afternoonBalcony = resolveNodeTransition(
      tinyState,
      'day3_tiny_dragon',
      'd3_afternoon_balcony',
      SCRIPT_REGISTRY,
      tinyNapNode?.type === 'dialogue' ? tinyNapNode.effect : undefined,
    );
    expect(afternoonBalcony.nextState.flags.chatgpt_out_of_quota).toBe(false);
    expect(afternoonBalcony.nextState.tokens).toBe(440);
    expect(resolveEffectiveActorId('chatgpt', afternoonBalcony.nextState)).toBe('chatgpt');

    // 3. Day 4 cg_01 enter & exit
    const cgEnter = resolveNodeTransition(
      createInitialGameState(),
      'day4_antarctica_crisis',
      'd4_cg_doubao_bun',
      SCRIPT_REGISTRY,
    );
    expect(cgEnter.nextState.activeCgId).toBe('cg_01');
    expect(cgEnter.nextState.unlockedCgs).toContain('cg_01');
    expect(cgEnter.nextState.activeBgmOverride).toBe('sweet_ending');

    const cgExit = resolveNodeTransition(
      cgEnter.nextState,
      'day4_antarctica_crisis',
      'd4_cg_exit_market',
      SCRIPT_REGISTRY,
    );
    expect(cgExit.nextState.activeCgId).toBeNull();
    expect(cgExit.nextState.activeBgmOverride).toBeNull();

    // 4. Hub #2 dated heroine determines Day 4 balcony scene even if Qwen/Doubao affection >= 38
    for (const hid of HEROINE_IDS) {
      const hub2State = {
        ...createInitialGameState(),
        affection: { deepseek: 80, chatgpt: 45, claude: 45, gemini: 45, qwen: 60, doubao: 60 },
        flags: { [`hub2_dated_${hid}`]: true },
      };
      const res = resolveNodeTransition(
        hub2State,
        'day4_antarctica_crisis',
        'd4_balcony_branch',
        SCRIPT_REGISTRY,
      );
      expect(res.node.id).toBe(`d4_balcony_${hid}`);
    }
  });

  it('verifies P3.2 Day 5-8 common route, cg_02/cg_05 enter & exit, Day 8 tiny-dragon shrink/recovery, and Hub #3-#5 routing', () => {
    // 1. Day 4 -> Day 5 transition
    const d4EndNode = SCRIPT_REGISTRY.day4_antarctica_crisis.nodes.find((n) => n.id === 'd4_to_day5');
    expect(d4EndNode?.type).toBe('narration');
    const toDay5 = resolveNodeTransition(
      { ...createInitialGameState(), day: 4 },
      'day5_typhoon_blackout',
      'd5t_start',
      SCRIPT_REGISTRY,
      d4EndNode?.type === 'narration' ? d4EndNode.effect : undefined,
    );
    expect(toDay5.nextState.day).toBe(5);
    expect(toDay5.nextState.currentSceneId).toBe('day5_typhoon_blackout');

    // 2. Hub #3 routing across all 6 heroines
    for (const hid of HEROINE_IDS) {
      const hub3State = {
        ...createInitialGameState(),
        day: 5,
        flags: { [`hub3_dated_${hid}`]: true },
      };
      const res = resolveNodeTransition(hub3State, 'day5_typhoon_blackout', 'd5t_night_branch', SCRIPT_REGISTRY);
      expect(res.node.id).toBe(`d5t_gn_${hid}`);
    }

    // 3. Day 6 cg_02 enter & exit + Hub #4 routing
    const cg02Enter = resolveNodeTransition(
      { ...createInitialGameState(), day: 6 },
      'day6_skybridge_sausage',
      'd6_cg_deepseek_sausage',
      SCRIPT_REGISTRY,
    );
    expect(cg02Enter.nextState.activeCgId).toBe('cg_02');
    expect(cg02Enter.nextState.unlockedCgs).toContain('cg_02');
    expect(cg02Enter.nextState.activeBgmOverride).toBe('sweet_ending');
    expect(cg02Enter.nextState.messages.some((m) => m.id === 'msg_d6_deepseek_cg')).toBe(true);

    const cg02Exit = resolveNodeTransition(
      cg02Enter.nextState,
      'day6_skybridge_sausage',
      'd6_cg_exit_skybridge',
      SCRIPT_REGISTRY,
    );
    expect(cg02Exit.nextState.activeCgId).toBeNull();
    expect(cg02Exit.nextState.activeBgmOverride).toBeNull();

    for (const hid of HEROINE_IDS) {
      const hub4State = {
        ...createInitialGameState(),
        day: 6,
        flags: { [`hub4_dated_${hid}`]: true },
      };
      const res = resolveNodeTransition(hub4State, 'day6_skybridge_sausage', 'd6_night_branch', SCRIPT_REGISTRY);
      expect(res.node.id).toBe(`d6_gn_${hid}`);
    }

    // 4. Day 7 cg_05 enter & exit + both supermarket cart branches converge cleanly to checkout
    const d7CartAfter1 = SCRIPT_REGISTRY.day7_stargazing_cat.nodes.find((n) => n.id === 'd7_cart_after_1');
    expect(d7CartAfter1?.type === 'dialogue' ? d7CartAfter1.nextNodeId : '').toBe('d7_checkout_chaos_1');

    const cg05Enter = resolveNodeTransition(
      { ...createInitialGameState(), day: 7 },
      'day7_stargazing_cat',
      'd7_cg_gemini_stargazing',
      SCRIPT_REGISTRY,
    );
    expect(cg05Enter.nextState.activeCgId).toBe('cg_05');
    expect(cg05Enter.nextState.unlockedCgs).toContain('cg_05');
    expect(cg05Enter.nextState.activeBgmOverride).toBe('sweet_ending');
    expect(cg05Enter.nextState.messages.some((m) => m.id === 'msg_d7_gemini_cg')).toBe(true);

    const cg05Exit = resolveNodeTransition(
      cg05Enter.nextState,
      'day7_stargazing_cat',
      'd7_cg_exit_rooftop',
      SCRIPT_REGISTRY,
    );
    expect(cg05Exit.nextState.activeCgId).toBeNull();
    expect(cg05Exit.nextState.activeBgmOverride).toBeNull();

    // 5. Day 8 tiny-dragon shrink & recovery using actual sequential advance semantics (even from low tokens) + Hub #5 routing + finale handoff
    const d8StartNode = SCRIPT_REGISTRY.day8_dragon_crumble.nodes.find((n) => n.id === 'd8_start');
    const shrinkRes = resolveNodeTransition(
      { ...createInitialGameState(), day: 8, tokens: 600 },
      'day8_dragon_crumble',
      'd8_discover_tiny',
      SCRIPT_REGISTRY,
      d8StartNode?.type === 'narration' ? d8StartNode.effect : undefined,
    );
    expect(shrinkRes.nextState.flags.chatgpt_out_of_quota).toBe(true);
    expect(resolveEffectiveActorId('chatgpt', shrinkRes.nextState)).toBe('chatgpt_mini');

    const d8BridgeNode = SCRIPT_REGISTRY.day8_dragon_crumble.nodes.find((n) => n.id === 'd8_comfort_bridge');
    const recoverRes = resolveNodeTransition(
      { ...shrinkRes.nextState, tokens: 50 },
      'day8_dragon_crumble',
      'd8_quota_arrive',
      SCRIPT_REGISTRY,
      d8BridgeNode?.type === 'dialogue' ? d8BridgeNode.effect : undefined,
    );
    expect(recoverRes.nextState.flags.chatgpt_out_of_quota).toBe(false);
    expect(recoverRes.nextState.flags.day8_dragon_mask_melted).toBe(true);
    expect(recoverRes.nextState.tokens).toBeGreaterThan(300);
    expect(resolveEffectiveActorId('chatgpt', recoverRes.nextState)).toBe('chatgpt');

    for (const hid of HEROINE_IDS) {
      const hub5State = {
        ...createInitialGameState(),
        day: 8,
        flags: { [`hub5_dated_${hid}`]: true },
      };
      const res = resolveNodeTransition(hub5State, 'day8_dragon_crumble', 'd8_night_branch', SCRIPT_REGISTRY);
      expect(res.node.id).toBe(`d8_gn_${hid}`);
    }

    const d8Exit = resolveNodeTransition(
      { ...createInitialGameState(), day: 8 },
      'day8_dragon_crumble',
      'd8_to_next',
      SCRIPT_REGISTRY,
    );
    expect(d8Exit.nextState.currentSceneId).toBe('day8_dragon_crumble');
    const d8ExitNode = SCRIPT_REGISTRY.day8_dragon_crumble.nodes.find((n) => n.id === 'd8_to_next');
    const toDay9 = resolveNodeTransition(
      d8Exit.nextState,
      'day9_dragon_dessert',
      'd9_start',
      SCRIPT_REGISTRY,
      d8ExitNode?.type === 'narration' ? d8ExitNode.effect : undefined,
    );
    expect(toDay9.nextState.currentSceneId).toBe('day9_dragon_dessert');
    expect(toDay9.nextState.day).toBe(9);
    expect(toDay9.nextState.timeSlot).toBe('morning');
  });

  it('verifies P3.3 Day 9-12 common route, cg_03/cg_04/cg_06 enter & exit, Hub #6-#8 routing, and jumpToScene state cleanup', () => {
    // 1. Day 9 cg_03 enter & exit + Hub #6 routing -> Day 10
    const cg03Enter = resolveNodeTransition(
      { ...createInitialGameState(), day: 9 },
      'day9_dragon_dessert',
      'd9_cg_chatgpt_pudding',
      SCRIPT_REGISTRY,
    );
    expect(cg03Enter.nextState.activeCgId).toBe('cg_03');
    expect(cg03Enter.nextState.unlockedCgs).toContain('cg_03');
    expect(cg03Enter.nextState.activeBgmOverride).toBe('sweet_ending');
    expect(cg03Enter.nextState.messages.some((m) => m.id === 'msg_d9_chatgpt_cg')).toBe(true);

    const cg03Exit = resolveNodeTransition(
      cg03Enter.nextState,
      'day9_dragon_dessert',
      'd9_cg_exit_dessert',
      SCRIPT_REGISTRY,
    );
    expect(cg03Exit.nextState.activeCgId).toBeNull();
    expect(cg03Exit.nextState.activeBgmOverride).toBeNull();

    for (const hid of HEROINE_IDS) {
      const hub6State = {
        ...createInitialGameState(),
        day: 9,
        flags: { [`hub6_dated_${hid}`]: true },
      };
      const res = resolveNodeTransition(hub6State, 'day9_dragon_dessert', 'd9_night_branch', SCRIPT_REGISTRY);
      expect(res.node.id).toBe(`d9_gn_${hid}`);
    }

    const d9ToD10Node = SCRIPT_REGISTRY.day9_dragon_dessert.nodes.find((n) => n.id === 'd9_to_day10');
    const toDay10 = resolveNodeTransition(
      { ...createInitialGameState(), day: 9 },
      'day10_rain_festival',
      'd10_start',
      SCRIPT_REGISTRY,
      d9ToD10Node?.type === 'narration' ? d9ToD10Node.effect : undefined,
    );
    expect(toDay10.nextState.day).toBe(10);
    expect(toDay10.nextState.timeSlot).toBe('morning');

    // 2. Day 10 cg_04 & cg_06 enter & exit + Hub #7 routing -> Day 11
    const cg04Enter = resolveNodeTransition(
      toDay10.nextState,
      'day10_rain_festival',
      'd10_cg_claude_umbrella',
      SCRIPT_REGISTRY,
    );
    expect(cg04Enter.nextState.activeCgId).toBe('cg_04');
    expect(cg04Enter.nextState.unlockedCgs).toContain('cg_04');
    expect(cg04Enter.nextState.activeBgmOverride).toBe('sweet_ending');
    expect(cg04Enter.nextState.messages.some((m) => m.id === 'msg_d10_claude_cg')).toBe(true);

    const cg04Exit = resolveNodeTransition(
      cg04Enter.nextState,
      'day10_rain_festival',
      'd10_cg_exit_umbrella',
      SCRIPT_REGISTRY,
    );
    expect(cg04Exit.nextState.activeCgId).toBeNull();
    expect(cg04Exit.nextState.activeBgmOverride).toBeNull();

    const cg06Enter = resolveNodeTransition(
      cg04Exit.nextState,
      'day10_rain_festival',
      'd10_cg_qwen_teahouse',
      SCRIPT_REGISTRY,
    );
    expect(cg06Enter.nextState.activeCgId).toBe('cg_06');
    expect(cg06Enter.nextState.unlockedCgs).toContain('cg_06');
    expect(cg06Enter.nextState.activeBgmOverride).toBe('sweet_ending');
    expect(cg06Enter.nextState.messages.some((m) => m.id === 'msg_d10_qwen_cg')).toBe(true);

    const cg06Exit = resolveNodeTransition(
      cg06Enter.nextState,
      'day10_rain_festival',
      'd10_cg_exit_teahouse',
      SCRIPT_REGISTRY,
    );
    expect(cg06Exit.nextState.activeCgId).toBeNull();
    expect(cg06Exit.nextState.activeBgmOverride).toBeNull();

    for (const hid of HEROINE_IDS) {
      const hub7State = {
        ...createInitialGameState(),
        day: 10,
        flags: { [`hub7_dated_${hid}`]: true },
      };
      const res = resolveNodeTransition(hub7State, 'day10_rain_festival', 'd10_night_branch', SCRIPT_REGISTRY);
      expect(res.node.id).toBe(`d10_gn_${hid}`);
    }

    const d10ToD11Node = SCRIPT_REGISTRY.day10_rain_festival.nodes.find((n) => n.id === 'd10_to_day11');
    const toDay11 = resolveNodeTransition(
      { ...createInitialGameState(), day: 10 },
      'day11_jealous_hotpot',
      'd11_start',
      SCRIPT_REGISTRY,
      d10ToD11Node?.type === 'narration' ? d10ToD11Node.effect : undefined,
    );
    expect(toDay11.nextState.day).toBe(11);

    // 3. Day 11 Hub #8 routing -> Day 12
    for (const hid of HEROINE_IDS) {
      const hub8State = {
        ...createInitialGameState(),
        day: 11,
        flags: { [`hub8_dated_${hid}`]: true },
      };
      const res = resolveNodeTransition(hub8State, 'day11_jealous_hotpot', 'd11_night_branch', SCRIPT_REGISTRY);
      expect(res.node.id).toBe(`d11_gn_${hid}`);
    }

    const d11ToD12Node = SCRIPT_REGISTRY.day11_jealous_hotpot.nodes.find((n) => n.id === 'd11_to_day12');
    const toDay12 = resolveNodeTransition(
      { ...createInitialGameState(), day: 11 },
      'day12_confession_eve',
      'd12_start',
      SCRIPT_REGISTRY,
      d11ToD12Node?.type === 'narration' ? d11ToD12Node.effect : undefined,
    );
    expect(toDay12.nextState.day).toBe(12);

    // 4. Day 12 6-heroine midnight phone invites & clean handoff to day13_confession_fork
    const inv1 = resolveNodeTransition(toDay12.nextState, 'day12_confession_eve', 'd12_phone_invite_1', SCRIPT_REGISTRY);
    const inv2 = resolveNodeTransition(inv1.nextState, 'day12_confession_eve', 'd12_phone_invite_2', SCRIPT_REGISTRY);
    for (const hid of HEROINE_IDS) {
      expect(inv2.nextState.messages.some((m) => m.id === `msg_d12_invite_${hid}`)).toBe(true);
    }
    const handoff = resolveNodeTransition(inv2.nextState, 'day12_confession_eve', 'd12_finale_handoff', SCRIPT_REGISTRY);
    expect(handoff.nextState.activeCgId).toBeNull();
    expect(handoff.nextState.activeBgmOverride).toBeNull();
    const d12HandoffNode = SCRIPT_REGISTRY.day12_confession_eve.nodes.find((n) => n.id === 'd12_finale_handoff');
    const toDay13 = resolveNodeTransition(
      handoff.nextState,
      'day13_confession_fork',
      'd13_start',
      SCRIPT_REGISTRY,
      d12HandoffNode?.type === 'narration' ? d12HandoffNode.effect : undefined,
    );
    expect(toDay13.nextState.currentSceneId).toBe('day13_confession_fork');
    expect(toDay13.nextState.day).toBe(13);
    expect(toDay13.nextState.timeSlot).toBe('morning');

    // 5. jumpToScene resets chatgpt_out_of_quota, restores safeTokens > 300 outside tiny-dragon scenes, and computes timeSlot appropriately
    useGameStore.getState().startNewGame();
    useGameStore.setState((s) => ({
      gameState: {
        ...s.gameState,
        day: 8,
        timeSlot: 'evening',
        tokens: 800,
        flags: { ...s.gameState.flags, chatgpt_out_of_quota: true },
      },
    }));
    expect(useGameStore.getState().jumpToScene('day9_dragon_dessert')).toBe(true);
    const afterJumpD9 = useGameStore.getState().gameState;
    expect(afterJumpD9.flags.chatgpt_out_of_quota).toBe(false);
    expect(afterJumpD9.timeSlot).toBe('morning');
    expect(afterJumpD9.day).toBe(9);
    expect(resolveEffectiveActorId('chatgpt', afterJumpD9)).toBe('chatgpt');

    // Low tokens (<= 300) + chatgpt_out_of_quota from Day 8 jumping into Day 9 must NOT leave tiny dumb dragon active
    useGameStore.setState((s) => ({
      gameState: {
        ...s.gameState,
        day: 8,
        tokens: 250,
        flags: { ...s.gameState.flags, chatgpt_out_of_quota: true },
      },
    }));
    expect(useGameStore.getState().jumpToScene('day9_dragon_dessert')).toBe(true);
    const afterLowTokenJump = useGameStore.getState().gameState;
    expect(afterLowTokenJump.flags.chatgpt_out_of_quota).toBe(false);
    expect(afterLowTokenJump.tokens).toBeGreaterThan(300);
    expect(resolveEffectiveActorId('chatgpt', afterLowTokenJump)).toBe('chatgpt');

    expect(useGameStore.getState().jumpToScene('hub6_events')).toBe(true);
    expect(useGameStore.getState().gameState.timeSlot).toBe('evening');

    expect(useGameStore.getState().jumpToScene('day0_prologue')).toBe(true);
    expect(useGameStore.getState().gameState.timeSlot).toBe('midnight');
  });

  it('walks end-to-end Hub #6-#8 options for all 6 heroines and completes full Day 0-12 playthrough without leaks', () => {
    const walkHub = (
      hubSceneId: string,
      hubNodeId: string,
      expectedReturnScene: string,
      expectedReturnNode: string,
      day: number,
    ) => {
      const hubNode = SCRIPT_REGISTRY[hubSceneId].nodes.find((n) => n.id === hubNodeId);
      expect(hubNode?.type).toBe('hub');
      if (!hubNode || hubNode.type !== 'hub') return;

      for (const opt of hubNode.options) {
        let cur = resolveNodeTransition(
          { ...createInitialGameState(), day, timeSlot: 'evening' },
          opt.nextSceneId ?? hubSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );
        let guard = 0;
        while (
          guard < 40 &&
          !(cur.nextState.currentSceneId === expectedReturnScene && cur.nextState.currentNodeId === expectedReturnNode)
        ) {
          guard += 1;
          const n = cur.node;
          if (n.type === 'choice') {
            const firstOpt = n.options[0];
            cur = resolveNodeTransition(
              cur.nextState,
              firstOpt.nextSceneId ?? cur.nextState.currentSceneId,
              firstOpt.nextNodeId,
              SCRIPT_REGISTRY,
              firstOpt.effect,
            );
          } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
            expect(n.nextNodeId).toBeTruthy();
            cur = resolveNodeTransition(
              cur.nextState,
              n.nextSceneId ?? cur.nextState.currentSceneId,
              n.nextNodeId!,
              SCRIPT_REGISTRY,
              n.effect,
            );
          } else {
            break;
          }
        }
        expect(cur.nextState.currentSceneId).toBe(expectedReturnScene);
        expect(cur.nextState.currentNodeId).toBe(expectedReturnNode);
        expect(cur.nextState.activeCgId).toBeNull();
        expect(cur.nextState.activeBgmOverride).toBeNull();

        // Advance past night_return into night_branch -> heroine-specific goodnight
        const retNode = cur.node;
        expect(retNode.type).toBe('narration');
        if (retNode.type === 'narration' && retNode.nextNodeId) {
          const gn = resolveNodeTransition(
            cur.nextState,
            retNode.nextSceneId ?? cur.nextState.currentSceneId,
            retNode.nextNodeId,
            SCRIPT_REGISTRY,
            retNode.effect,
          );
          expect(gn.node.id.endsWith(`_gn_${opt.heroineId}`)).toBe(true);
        }
      }
    };

    walkHub('day9_dragon_dessert', 'd9_hub6', 'day9_dragon_dessert', 'd9_night_return', 9);
    walkHub('day10_rain_festival', 'd10_hub7', 'day10_rain_festival', 'd10_night_return', 10);
    walkHub('day11_jealous_hotpot', 'd11_hub8', 'day11_jealous_hotpot', 'd11_night_return', 11);

    // Full Day 0 -> Day 12 -> Day 13 -> route_qwen (Day 14-22) -> Ending simulation
    let cur = resolveNodeTransition(createInitialGameState(), 'day0_prologue', 'd0_start', SCRIPT_REGISTRY);
    let steps = 0;
    while (steps < 2000 && cur.node.type !== 'ending') {
      steps += 1;
      const n = cur.node;
      if (n.type === 'hub') {
        expect(cur.nextState.activeCgId).toBeNull();
        expect(cur.nextState.activeBgmOverride).toBeNull();
        const opt = n.options.find((o) => o.heroineId === 'qwen') ?? n.options[0];
        cur = resolveNodeTransition(
          cur.nextState,
          opt.nextSceneId ?? cur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
          () => 0.5,
        );
      } else if (n.type === 'choice') {
        const opt =
          n.options.find((o) => o.id === 'd13_opt_qwen') ??
          n.options.find(
            (o) => !o.id.includes('jailbreak') && !o.id.includes('outsource') && !o.id.includes('refuse'),
          ) ??
          n.options[0];
        cur = resolveNodeTransition(
          cur.nextState,
          opt.nextSceneId ?? cur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
          () => 0.5,
        );
      } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        expect(n.nextNodeId).toBeTruthy();
        cur = resolveNodeTransition(
          cur.nextState,
          n.nextSceneId ?? cur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
          () => 0.5,
        );
      } else {
        break;
      }
    }

    expect(cur.node.type).toBe('ending');
    if (cur.node.type === 'ending') {
      expect(cur.node.endingId).toBe('ending_qwen_jiangnan');
    }
    expect(cur.nextState.day).toBe(25);
    expect(cur.nextState.activeCgId).toBeNull();
    expect(cur.nextState.activeBgmOverride).toBeNull();
    expect(cur.nextState.unlockedCgs).toEqual(
      expect.arrayContaining(['cg_01', 'cg_02', 'cg_03', 'cg_04', 'cg_05', 'cg_06', 'cg_11', 'cg_17']),
    );
  });

  it('verifies P4.1-P4.2 Day 13 branching (all 6 heroines, highest-affection guide, cold-boss lonely branch), full DeepSeek & ChatGPT Day 14-22 routes (cg_07/cg_08, tiny-dragon recovery), and 0 off-stage speakers', () => {
    // 1. Day 13 cold/low affection (< 45 for all heroines) routes via d13_rooftop_gate -> d13_lonely_precheck -> Bad End cleanly
    const coldState = {
      ...createInitialGameState(),
      day: 13,
      affection: { deepseek: 20, chatgpt: 15, claude: 10, gemini: 10, qwen: 10, doubao: 10 },
    };
    const coldGate = resolveNodeTransition(coldState, 'day13_confession_fork', 'd13_rooftop_gate', SCRIPT_REGISTRY);
    expect(coldGate.node.id).toBe('d13_lonely_precheck');
    let coldCur = coldGate;
    for (let i = 0; i < 15 && coldCur.node.type !== 'ending'; i += 1) {
      const n = coldCur.node;
      if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        coldCur = resolveNodeTransition(
          coldCur.nextState,
          n.nextSceneId ?? coldCur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
        );
      } else break;
    }
    expect(coldCur.node.type).toBe('ending');
    if (coldCur.node.type === 'ending') {
      expect(coldCur.node.endingId).toBe('ending_lonely_boss');
    }
    expect(coldCur.nextState.activeCgId).toBeNull();
    expect(coldCur.nextState.activeBgmOverride).toBeNull();

    // 2. Day 13 highest-affection/bond guided branch routes accurately to focused heroine
    const dsFocusedState = {
      ...createInitialGameState(),
      day: 13,
      affection: { deepseek: 85, chatgpt: 50, claude: 50, gemini: 50, qwen: 50, doubao: 50 },
      bondRank: { deepseek: 6, chatgpt: 2, claude: 1, gemini: 1, qwen: 1, doubao: 1 },
      flags: { hub8_dated_deepseek: true },
    };
    const dsGuided = resolveNodeTransition(dsFocusedState, 'day13_confession_fork', 'd13_highest_branch', SCRIPT_REGISTRY);
    expect(dsGuided.node.id).toBe('d13_accept_deepseek');

    const cgptFocusedState = {
      ...createInitialGameState(),
      day: 13,
      affection: { deepseek: 50, chatgpt: 88, claude: 50, gemini: 50, qwen: 50, doubao: 50 },
      bondRank: { deepseek: 2, chatgpt: 6, claude: 1, gemini: 1, qwen: 1, doubao: 1 },
      flags: { hub8_dated_chatgpt: true },
    };
    const cgptGuided = resolveNodeTransition(cgptFocusedState, 'day13_confession_fork', 'd13_highest_branch', SCRIPT_REGISTRY);
    expect(cgptGuided.node.id).toBe('d13_accept_chatgpt');

    const doubaoFocusedState = {
      ...createInitialGameState(),
      day: 13,
      affection: { deepseek: 55, chatgpt: 50, claude: 48, gemini: 45, qwen: 46, doubao: 90 },
      bondRank: { deepseek: 1, chatgpt: 1, claude: 0, gemini: 0, qwen: 0, doubao: 4 },
    };
    const doubaoGuided = resolveNodeTransition(doubaoFocusedState, 'day13_confession_fork', 'd13_highest_branch', SCRIPT_REGISTRY);
    expect(doubaoGuided.node.id).toBe('d13_accept_doubao');

    const qwenPreCheckState = {
      ...createInitialGameState(),
      day: 13,
      affection: { deepseek: 55, chatgpt: 50, claude: 48, gemini: 45, qwen: 91, doubao: 50 },
      bondRank: { deepseek: 1, chatgpt: 1, claude: 0, gemini: 0, qwen: 4, doubao: 0 },
    };
    const qwenPreCheck = resolveNodeTransition(qwenPreCheckState, 'day13_confession_fork', 'd13_highest_branch', SCRIPT_REGISTRY);
    expect(qwenPreCheck.node.id).toBe('d13_accept_qwen');

    // 3. Full walkthrough of DeepSeek Day 14-22 route from Day 13 choice -> cg_07 -> clean exit -> ending_deepseek_rice
    let dsCur = resolveNodeTransition(
      dsFocusedState,
      'day13_confession_fork',
      'd13_confession_choice',
      SCRIPT_REGISTRY,
    );
    expect(dsCur.node.type).toBe('choice');
    const dsOpt = dsCur.node.type === 'choice' ? dsCur.node.options.find((o) => o.id === 'd13_opt_deepseek') : undefined;
    expect(dsOpt).toBeDefined();
    dsCur = resolveNodeTransition(
      dsCur.nextState,
      dsOpt!.nextSceneId ?? dsCur.nextState.currentSceneId,
      dsOpt!.nextNodeId,
      SCRIPT_REGISTRY,
      dsOpt!.effect,
    );

    const dsVisitedDays = new Set<number>();
    let sawCg07DuringWalk = false;
    let exitedCg07Cleanly = false;
    for (let step = 0; step < 500 && dsCur.node.type !== 'ending'; step += 1) {
      dsVisitedDays.add(dsCur.nextState.day);
      if (dsCur.nextState.activeCgId === 'cg_07') {
        sawCg07DuringWalk = true;
        expect(dsCur.nextState.activeBgmOverride).toBe('heart_confession');
      } else if (sawCg07DuringWalk && dsCur.nextState.activeCgId === null) {
        exitedCg07Cleanly = true;
        expect(dsCur.nextState.activeBgmOverride).toBeNull();
      }
      if (dsCur.node.id === 'ds_d14_evening_1' || dsCur.node.id === 'ds_d15_evening_cook' || dsCur.node.id === 'ds_d16_evening_peace') {
        expect(dsCur.nextState.timeSlot, `Expected evening at ${dsCur.node.id}`).toBe('evening');
      }
      if (dsCur.node.id === 'ds_d17_afternoon_prep' || dsCur.node.id === 'ds_d21_afternoon_home') {
        expect(dsCur.nextState.timeSlot, `Expected afternoon at ${dsCur.node.id}`).toBe('afternoon');
      }
      const n = dsCur.node;
      if (n.type === 'choice') {
        const opt = n.options[0];
        dsCur = resolveNodeTransition(
          dsCur.nextState,
          opt.nextSceneId ?? dsCur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );
      } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        dsCur = resolveNodeTransition(
          dsCur.nextState,
          n.nextSceneId ?? dsCur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
        );
      } else break;
    }
    expect(dsCur.node.type).toBe('ending');
    if (dsCur.node.type === 'ending') {
      expect(dsCur.node.endingId).toBe('ending_deepseek_rice');
    }
    expect(sawCg07DuringWalk).toBe(true);
    expect(exitedCg07Cleanly).toBe(true);
    expect(dsCur.nextState.unlockedCgs).toContain('cg_07');
    expect(dsCur.nextState.messages.some((m) => m.id === 'msg_ds_d20_cg07')).toBe(true);
    expect(dsCur.nextState.activeCgId).toBeNull();
    expect(dsCur.nextState.activeBgmOverride).toBeNull();
    for (let d = 14; d <= 22; d += 1) {
      expect(dsVisitedDays.has(d), `DeepSeek route missing day ${d}`).toBe(true);
    }

    // 4. Full walkthrough of ChatGPT Day 14-22 route from Day 13 choice -> Day 18 tiny-dragon shrink & recovery -> cg_08 -> clean exit -> ending_chatgpt_empire
    let cgptCur = resolveNodeTransition(
      cgptFocusedState,
      'day13_confession_fork',
      'd13_confession_choice',
      SCRIPT_REGISTRY,
    );
    const cgptOpt =
      cgptCur.node.type === 'choice' ? cgptCur.node.options.find((o) => o.id === 'd13_opt_chatgpt') : undefined;
    expect(cgptOpt).toBeDefined();
    cgptCur = resolveNodeTransition(
      cgptCur.nextState,
      cgptOpt!.nextSceneId ?? cgptCur.nextState.currentSceneId,
      cgptOpt!.nextNodeId,
      SCRIPT_REGISTRY,
      cgptOpt!.effect,
    );

    const cgptVisitedDays = new Set<number>();
    let sawMiniDragon = false;
    let recoveredFromMiniDragon = false;
    let sawCg08DuringWalk = false;
    let exitedCg08Cleanly = false;
    for (let step = 0; step < 500 && cgptCur.node.type !== 'ending'; step += 1) {
      cgptVisitedDays.add(cgptCur.nextState.day);
      if (cgptCur.node.id === 'cgpt_d16_start' || cgptCur.node.id === 'cgpt_d17_start' || cgptCur.node.id === 'cgpt_d22_start') {
        expect(cgptCur.nextState.timeSlot, `Expected morning at ${cgptCur.node.id}`).toBe('morning');
      }
      if (cgptCur.node.id === 'cgpt_d14_evening_1' || cgptCur.node.id === 'cgpt_d15_evening_back' || cgptCur.node.id === 'cgpt_d21_evening_walk') {
        expect(cgptCur.nextState.timeSlot, `Expected evening at ${cgptCur.node.id}`).toBe('evening');
      }
      if (cgptCur.node.id === 'cgpt_d18_rescue_dawn') {
        expect(cgptCur.nextState.flags.chatgpt_out_of_quota).toBe(false);
        expect(resolveEffectiveActorId('chatgpt', cgptCur.nextState)).toBe('chatgpt');
      }
      if (cgptCur.nextState.flags.chatgpt_out_of_quota) {
        sawMiniDragon = true;
        expect(resolveEffectiveActorId('chatgpt', cgptCur.nextState)).toBe('chatgpt_mini');
      } else if (sawMiniDragon && !recoveredFromMiniDragon && cgptCur.nextState.day >= 18) {
        recoveredFromMiniDragon = true;
        expect(resolveEffectiveActorId('chatgpt', cgptCur.nextState)).toBe('chatgpt');
      }
      if (cgptCur.nextState.activeCgId === 'cg_08') {
        sawCg08DuringWalk = true;
        expect(cgptCur.nextState.activeBgmOverride).toBe('heart_confession');
      } else if (sawCg08DuringWalk && cgptCur.nextState.activeCgId === null) {
        exitedCg08Cleanly = true;
        expect(cgptCur.nextState.activeBgmOverride).toBeNull();
      }
      const n = cgptCur.node;
      if (n.type === 'choice') {
        const opt = n.options[0];
        cgptCur = resolveNodeTransition(
          cgptCur.nextState,
          opt.nextSceneId ?? cgptCur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );
      } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        cgptCur = resolveNodeTransition(
          cgptCur.nextState,
          n.nextSceneId ?? cgptCur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
        );
      } else break;
    }
    expect(cgptCur.node.type).toBe('ending');
    if (cgptCur.node.type === 'ending') {
      expect(cgptCur.node.endingId).toBe('ending_chatgpt_empire');
    }
    expect(sawMiniDragon).toBe(true);
    expect(recoveredFromMiniDragon).toBe(true);
    expect(sawCg08DuringWalk).toBe(true);
    expect(exitedCg08Cleanly).toBe(true);
    expect(cgptCur.nextState.unlockedCgs).toContain('cg_08');
    expect(cgptCur.nextState.messages.some((m) => m.id === 'msg_cgpt_d20_cg08')).toBe(true);
    expect(cgptCur.nextState.activeCgId).toBeNull();
    expect(cgptCur.nextState.activeBgmOverride).toBeNull();
    for (let d = 14; d <= 22; d += 1) {
      expect(cgptVisitedDays.has(d), `ChatGPT route missing day ${d}`).toBe(true);
    }

    // 5. Zero off-stage speakers across Day 13 and all 6 heroine routes
    for (const sid of [
      'day13_confession_fork',
      'route_deepseek',
      'route_chatgpt',
      'route_claude',
      'route_gemini',
      'route_qwen',
      'route_doubao',
    ] as const) {
      const scene = SCRIPT_REGISTRY[sid];
      const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));
      const visited = new Set<string>();
      const queue: Array<[string, string[]]> = [[scene.entryNodeId, []]];
      while (queue.length > 0) {
        const [nid, actorIds] = queue.shift()!;
        const vKey = `${nid}:${actorIds.join(',')}`;
        if (visited.has(vKey)) continue;
        visited.add(vKey);
        const node = nodeMap.get(nid);
        expect(node, `Missing node ${sid}:${nid}`).toBeDefined();
        if (!node) continue;
        const nextActors = 'actors' in node && node.actors ? node.actors.map((a) => a.characterId) : actorIds;
        if ((node.type === 'dialogue' || node.type === 'thinking') && node.speaker !== 'player' && node.speaker !== 'narrator') {
          const eff = node.speaker === 'chatgpt_mini' ? 'chatgpt' : node.speaker;
          expect(nextActors, `Off-stage speaker ${node.speaker} at ${sid}:${nid}`).toContain(eff);
        }
        const targets: string[] = [];
        if ((node.type === 'narration' || node.type === 'dialogue' || node.type === 'thinking') && node.nextNodeId) {
          if (!node.nextSceneId || node.nextSceneId === sid) targets.push(node.nextNodeId);
        } else if (node.type === 'choice' || node.type === 'hub') {
          for (const opt of node.options) {
            if (!opt.nextSceneId || opt.nextSceneId === sid) targets.push(opt.nextNodeId);
          }
        } else if (node.type === 'branch') {
          for (const r of node.rules) {
            if (!r.nextSceneId || r.nextSceneId === sid) targets.push(r.nextNodeId);
          }
          if (!node.fallbackSceneId || node.fallbackSceneId === sid) targets.push(node.fallbackNodeId);
        }
        for (const t of targets) queue.push([t, nextActors]);
      }
    }

    // 6. Flowchart jumpToScene works cleanly for Day 13 and all 6 heroine routes
    expect(useGameStore.getState().jumpToScene('day13_confession_fork')).toBe(true);
    expect(useGameStore.getState().gameState.day).toBe(13);
    expect(useGameStore.getState().gameState.timeSlot).toBe('morning');
    expect(useGameStore.getState().gameState.activeRoute).toBe('common');
    expect(useGameStore.getState().jumpToScene('route_deepseek')).toBe(true);
    expect(useGameStore.getState().gameState.day).toBe(14);
    expect(useGameStore.getState().gameState.activeRoute).toBe('deepseek');
    expect(useGameStore.getState().jumpToScene('route_chatgpt')).toBe(true);
    expect(useGameStore.getState().gameState.day).toBe(14);
    expect(useGameStore.getState().gameState.activeRoute).toBe('chatgpt');
    expect(resolveEffectiveActorId('chatgpt', useGameStore.getState().gameState)).toBe('chatgpt');
    expect(useGameStore.getState().jumpToScene('route_claude')).toBe(true);
    expect(useGameStore.getState().gameState.day).toBe(14);
    expect(useGameStore.getState().gameState.timeSlot).toBe('morning');
    expect(useGameStore.getState().gameState.activeRoute).toBe('claude');
    expect(useGameStore.getState().jumpToScene('route_gemini')).toBe(true);
    expect(useGameStore.getState().gameState.day).toBe(14);
    expect(useGameStore.getState().gameState.timeSlot).toBe('morning');
    expect(useGameStore.getState().gameState.activeRoute).toBe('gemini');
    expect(useGameStore.getState().jumpToScene('route_qwen')).toBe(true);
    expect(useGameStore.getState().gameState.day).toBe(14);
    expect(useGameStore.getState().gameState.timeSlot).toBe('morning');
    expect(useGameStore.getState().gameState.activeRoute).toBe('qwen');
    expect(useGameStore.getState().jumpToScene('route_doubao')).toBe(true);
    expect(useGameStore.getState().gameState.day).toBe(14);
    expect(useGameStore.getState().gameState.timeSlot).toBe('morning');
    expect(useGameStore.getState().gameState.activeRoute).toBe('doubao');
  });

  it('verifies P4.3 Day 13 -> Claude (cg_09) & Gemini (cg_10) Day 14-22 routes, exact HUD day/timeSlot transitions, and Day 22 future choices', () => {
    // 1. Day 13 highest-affection guide for Claude & Gemini
    const claudeFocusedState = {
      ...createInitialGameState(),
      day: 13,
      timeSlot: 'evening' as const,
      affection: { deepseek: 50, chatgpt: 50, claude: 86, gemini: 50, qwen: 50, doubao: 50 },
      bondRank: { deepseek: 1, chatgpt: 1, claude: 5, gemini: 1, qwen: 1, doubao: 1 },
      flags: { hub8_dated_claude: true },
    };
    const clGuided = resolveNodeTransition(claudeFocusedState, 'day13_confession_fork', 'd13_highest_branch', SCRIPT_REGISTRY);
    expect(clGuided.node.id).toBe('d13_accept_claude');

    const geminiFocusedState = {
      ...createInitialGameState(),
      day: 13,
      timeSlot: 'evening' as const,
      affection: { deepseek: 50, chatgpt: 50, claude: 50, gemini: 89, qwen: 50, doubao: 50 },
      bondRank: { deepseek: 1, chatgpt: 1, claude: 1, gemini: 5, qwen: 1, doubao: 1 },
      flags: { hub8_dated_gemini: true },
    };
    const gmGuided = resolveNodeTransition(geminiFocusedState, 'day13_confession_fork', 'd13_highest_branch', SCRIPT_REGISTRY);
    expect(gmGuided.node.id).toBe('d13_accept_gemini');

    // 2. Full walkthrough of Claude Day 14-22 route from Day 13 choice -> cg_09 -> clean exit -> ending_claude_sanctuary
    let clCur = resolveNodeTransition(
      claudeFocusedState,
      'day13_confession_fork',
      'd13_confession_choice',
      SCRIPT_REGISTRY,
    );
    const clOpt = clCur.node.type === 'choice' ? clCur.node.options.find((o) => o.id === 'd13_opt_claude') : undefined;
    expect(clOpt).toBeDefined();
    clCur = resolveNodeTransition(
      clCur.nextState,
      clOpt!.nextSceneId ?? clCur.nextState.currentSceneId,
      clOpt!.nextNodeId,
      SCRIPT_REGISTRY,
      clOpt!.effect,
    );

    const clVisitedDays = new Set<number>();
    let sawCg09 = false;
    let exitedCg09Cleanly = false;
    for (let step = 0; step < 500 && clCur.node.type !== 'ending'; step += 1) {
      if (clCur.nextState.currentSceneId === 'route_claude') {
        clVisitedDays.add(clCur.nextState.day);
      }
      if (clCur.node.id === 'cl_d14_start' || clCur.node.id === 'cl_d18_start' || clCur.node.id === 'cl_d22_start') {
        expect(clCur.nextState.timeSlot, `Expected morning at ${clCur.node.id}`).toBe('morning');
      }
      if (
        clCur.node.id === 'cl_d14_afternoon_book' ||
        clCur.node.id === 'cl_d16_balcony_chase' ||
        clCur.node.id === 'cl_d20_afternoon_unpack_1' ||
        clCur.node.id === 'cl_d20_cg_exit' ||
        clCur.node.id === 'cl_d22_afternoon_review'
      ) {
        expect(clCur.nextState.timeSlot, `Expected afternoon at ${clCur.node.id}`).toBe('afternoon');
      }
      if (
        clCur.node.id === 'cl_d14_evening_1' ||
        clCur.node.id === 'cl_d15_walk_home_4' ||
        clCur.node.id === 'cl_d18_vuln_scene' ||
        clCur.node.id === 'cl_d21_evening_1' ||
        clCur.node.id === 'cl_d22_evening_1'
      ) {
        expect(clCur.nextState.timeSlot, `Expected evening at ${clCur.node.id}`).toBe('evening');
      }
      if (clCur.nextState.activeCgId === 'cg_09') {
        sawCg09 = true;
        expect(clCur.nextState.activeBgmOverride).toBe('heart_confession');
      } else if (sawCg09 && clCur.nextState.activeCgId === null) {
        exitedCg09Cleanly = true;
        expect(clCur.nextState.activeBgmOverride).toBeNull();
      }
      const n = clCur.node;
      if (n.type === 'choice') {
        const opt = n.id === 'cl_d22_choice' ? n.options[1] : n.options[0];
        clCur = resolveNodeTransition(
          clCur.nextState,
          opt.nextSceneId ?? clCur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );
      } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        clCur = resolveNodeTransition(
          clCur.nextState,
          n.nextSceneId ?? clCur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
        );
      } else break;
    }
    expect(clCur.node.type).toBe('ending');
    if (clCur.node.type === 'ending') {
      expect(clCur.node.endingId).toBe('ending_claude_literary');
    }
    expect(sawCg09).toBe(true);
    expect(exitedCg09Cleanly).toBe(true);
    expect(clCur.nextState.activeRoute).toBe('claude');
    expect(clCur.nextState.unlockedCgs).toEqual(expect.arrayContaining(['cg_09', 'cg_15']));
    expect(clCur.nextState.messages.some((m) => m.id === 'msg_cl_d20_cg09')).toBe(true);
    expect(clCur.nextState.messages.some((m) => m.id === 'msg_cl_d24_cg15')).toBe(true);
    expect(clCur.nextState.flags.route_claude_completed).toBe(true);
    expect(clCur.nextState.flags.cl_prefer_literary).toBe(true);
    expect(clCur.nextState.activeCgId).toBeNull();
    expect(clCur.nextState.activeBgmOverride).toBeNull();
    for (let d = 14; d <= 22; d += 1) {
      expect(clVisitedDays.has(d), `Claude route missing day ${d}`).toBe(true);
    }

    // 3. Full walkthrough of Gemini Day 14-22 route from Day 13 choice -> cg_10 -> clean exit -> ending_gemini_constellation
    let gmCur = resolveNodeTransition(
      geminiFocusedState,
      'day13_confession_fork',
      'd13_confession_choice',
      SCRIPT_REGISTRY,
    );
    const gmOpt = gmCur.node.type === 'choice' ? gmCur.node.options.find((o) => o.id === 'd13_opt_gemini') : undefined;
    expect(gmOpt).toBeDefined();
    gmCur = resolveNodeTransition(
      gmCur.nextState,
      gmOpt!.nextSceneId ?? gmCur.nextState.currentSceneId,
      gmOpt!.nextNodeId,
      SCRIPT_REGISTRY,
      gmOpt!.effect,
    );

    const gmVisitedDays = new Set<number>();
    let sawCg10 = false;
    let exitedCg10Cleanly = false;
    for (let step = 0; step < 500 && gmCur.node.type !== 'ending'; step += 1) {
      if (gmCur.nextState.currentSceneId === 'route_gemini') {
        gmVisitedDays.add(gmCur.nextState.day);
      }
      if (gmCur.node.id === 'gm_d14_start' || gmCur.node.id === 'gm_d18_start' || gmCur.node.id === 'gm_d22_start') {
        expect(gmCur.nextState.timeSlot, `Expected morning at ${gmCur.node.id}`).toBe('morning');
      }
      if (
        gmCur.node.id === 'gm_d14_afternoon_cafe_1' ||
        gmCur.node.id === 'gm_d17_afternoon_prep' ||
        gmCur.node.id === 'gm_d20_cg_exit' ||
        gmCur.node.id === 'gm_d21_afternoon_cafe_1'
      ) {
        expect(gmCur.nextState.timeSlot, `Expected afternoon at ${gmCur.node.id}`).toBe('afternoon');
      }
      if (
        gmCur.node.id === 'gm_d14_evening_1' ||
        gmCur.node.id === 'gm_d18_afternoon_player_watch' ||
        gmCur.node.id === 'gm_d18_vuln_scene' ||
        gmCur.node.id === 'gm_d21_afternoon_home_1' ||
        gmCur.node.id === 'gm_d22_evening_1'
      ) {
        expect(gmCur.nextState.timeSlot, `Expected evening at ${gmCur.node.id}`).toBe('evening');
      }
      if (gmCur.nextState.activeCgId === 'cg_10') {
        sawCg10 = true;
        expect(gmCur.nextState.activeBgmOverride).toBe('heart_confession');
      } else if (sawCg10 && gmCur.nextState.activeCgId === null) {
        exitedCg10Cleanly = true;
        expect(gmCur.nextState.activeBgmOverride).toBeNull();
      }
      const n = gmCur.node;
      if (n.type === 'choice') {
        const opt = n.id === 'gm_d22_choice' ? n.options[1] : n.options[0];
        gmCur = resolveNodeTransition(
          gmCur.nextState,
          opt.nextSceneId ?? gmCur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );
      } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        gmCur = resolveNodeTransition(
          gmCur.nextState,
          n.nextSceneId ?? gmCur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
        );
      } else break;
    }
    expect(gmCur.node.type).toBe('ending');
    if (gmCur.node.type === 'ending') {
      expect(gmCur.node.endingId).toBe('ending_gemini_cat_cafe');
    }
    expect(sawCg10).toBe(true);
    expect(exitedCg10Cleanly).toBe(true);
    expect(gmCur.nextState.activeRoute).toBe('gemini');
    expect(gmCur.nextState.unlockedCgs).toEqual(expect.arrayContaining(['cg_10', 'cg_16']));
    expect(gmCur.nextState.messages.some((m) => m.id === 'msg_gm_d20_cg10')).toBe(true);
    expect(gmCur.nextState.messages.some((m) => m.id === 'msg_gm_d24_cg16')).toBe(true);
    expect(gmCur.nextState.flags.route_gemini_completed).toBe(true);
    expect(gmCur.nextState.flags.gm_prefer_cat_cafe).toBe(true);
    expect(gmCur.nextState.activeCgId).toBeNull();
    expect(gmCur.nextState.activeBgmOverride).toBeNull();
    for (let d = 14; d <= 22; d += 1) {
      expect(gmVisitedDays.has(d), `Gemini route missing day ${d}`).toBe(true);
    }

    // 4. Exhaustive BFS over ALL choice branches in Claude & Gemini routes: day/timeSlot accuracy & zero CG/BGM leaks
    for (const [sid, routeId] of [
      ['route_claude', 'claude'],
      ['route_gemini', 'gemini'],
    ] as const) {
      const sc = SCRIPT_REGISTRY[sid];
      const init = resolveNodeTransition(
        {
          ...createInitialGameState(),
          day: 14,
          timeSlot: 'morning',
          activeRoute: routeId,
          currentSceneId: sid,
          currentNodeId: sc.entryNodeId,
        },
        sid,
        sc.entryNodeId,
        SCRIPT_REGISTRY,
      );
      const seen = new Set<string>();
      const queue = [init];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        const n = cur.node;
        const st = cur.nextState;
        if (st.currentSceneId !== sid) {
          expect(st.activeCgId, `CG leak exiting ${sid}`).toBeNull();
          expect(st.activeBgmOverride, `BGM leak exiting ${sid}`).toBeNull();
          expect(st.day, `Day at exit of ${sid}`).toBe(23);
          expect(st.timeSlot, `timeSlot at exit of ${sid}`).toBe('morning');
          continue;
        }
        const key = `${n.id}|${st.day}|${st.timeSlot}|${st.activeCgId}|${st.activeBgmOverride}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const dayMatch = n.id.match(/_d(\d+)_/);
        if (dayMatch) {
          expect(st.day, `Day mismatch at ${sid}:${n.id}`).toBe(Number(dayMatch[1]));
        }
        if (n.id.includes('_morning') || n.id.endsWith('_start')) {
          expect(st.timeSlot, `Expected morning at ${sid}:${n.id}`).toBe('morning');
        } else if (n.id.includes('_evening')) {
          expect(st.timeSlot, `Expected evening at ${sid}:${n.id}`).toBe('evening');
        } else if (n.id.includes('_afternoon') && !n.id.startsWith('gm_d18_afternoon_player_watch') && !n.id.startsWith('gm_d18_afternoon_doubao') && !n.id.startsWith('gm_d18_afternoon_claude') && !n.id.startsWith('gm_d21_afternoon_home_')) {
          expect(st.timeSlot, `Expected afternoon at ${sid}:${n.id}`).toBe('afternoon');
        }
        if (n.id.endsWith('_start')) {
          expect(st.activeCgId, `CG leak at day start ${sid}:${n.id}`).toBeNull();
          expect(st.activeBgmOverride, `BGM leak at day start ${sid}:${n.id}`).toBeNull();
        }

        if (n.type === 'choice') {
          for (const opt of n.options) {
            queue.push(
              resolveNodeTransition(
                st,
                opt.nextSceneId ?? st.currentSceneId,
                opt.nextNodeId,
                SCRIPT_REGISTRY,
                opt.effect,
              ),
            );
          }
        } else if ((n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') && n.nextNodeId) {
          queue.push(
            resolveNodeTransition(
              st,
              n.nextSceneId ?? st.currentSceneId,
              n.nextNodeId,
              SCRIPT_REGISTRY,
              n.effect,
            ),
          );
        }
      }
    }
  });

  it('verifies P4.4 Day 13 -> Qwen (cg_11) & Doubao (cg_12) Day 14-22 routes, exhaustive BFS over ALL choice branches, exact HUD day/timeSlot transitions, and official visual anchor discipline', () => {
    // 1. Day 13 highest-affection guide for Qwen & Doubao
    const qwenFocusedState = {
      ...createInitialGameState(),
      day: 13,
      timeSlot: 'evening' as const,
      affection: { deepseek: 50, chatgpt: 50, claude: 50, gemini: 50, qwen: 90, doubao: 50 },
      bondRank: { deepseek: 1, chatgpt: 1, claude: 1, gemini: 1, qwen: 5, doubao: 1 },
      flags: { hub8_dated_qwen: true },
    };
    const qwGuided = resolveNodeTransition(qwenFocusedState, 'day13_confession_fork', 'd13_highest_branch', SCRIPT_REGISTRY);
    expect(qwGuided.node.id).toBe('d13_accept_qwen');

    const doubaoFocusedState = {
      ...createInitialGameState(),
      day: 13,
      timeSlot: 'evening' as const,
      affection: { deepseek: 50, chatgpt: 50, claude: 50, gemini: 50, qwen: 50, doubao: 92 },
      bondRank: { deepseek: 1, chatgpt: 1, claude: 1, gemini: 1, qwen: 1, doubao: 5 },
      flags: { hub8_dated_doubao: true },
    };
    const dbGuided = resolveNodeTransition(doubaoFocusedState, 'day13_confession_fork', 'd13_highest_branch', SCRIPT_REGISTRY);
    expect(dbGuided.node.id).toBe('d13_accept_doubao');

    // 2. Full walkthrough of Qwen Day 14-22 route from Day 13 choice -> cg_11 -> clean exit -> ending_team_overtime
    let qwCur = resolveNodeTransition(
      qwenFocusedState,
      'day13_confession_fork',
      'd13_confession_choice',
      SCRIPT_REGISTRY,
    );
    const qwOpt = qwCur.node.type === 'choice' ? qwCur.node.options.find((o) => o.id === 'd13_opt_qwen') : undefined;
    expect(qwOpt).toBeDefined();
    qwCur = resolveNodeTransition(
      qwCur.nextState,
      qwOpt!.nextSceneId ?? qwCur.nextState.currentSceneId,
      qwOpt!.nextNodeId,
      SCRIPT_REGISTRY,
      qwOpt!.effect,
    );

    const qwVisitedDays = new Set<number>();
    let sawCg11 = false;
    let exitedCg11Cleanly = false;
    for (let step = 0; step < 500 && qwCur.node.type !== 'ending'; step += 1) {
      if (qwCur.nextState.currentSceneId === 'route_qwen') {
        qwVisitedDays.add(qwCur.nextState.day);
      }
      if (qwCur.nextState.activeCgId === 'cg_11') {
        sawCg11 = true;
        expect(qwCur.nextState.activeBgmOverride).toBe('heart_confession');
      } else if (sawCg11 && qwCur.nextState.activeCgId === null) {
        exitedCg11Cleanly = true;
        expect(qwCur.nextState.activeBgmOverride).toBeNull();
      }
      const n = qwCur.node;
      if (n.type === 'choice') {
        const opt = n.id === 'qw_d22_choice' ? n.options[1] : n.options[0];
        qwCur = resolveNodeTransition(
          qwCur.nextState,
          opt.nextSceneId ?? qwCur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );
      } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        qwCur = resolveNodeTransition(
          qwCur.nextState,
          n.nextSceneId ?? qwCur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
        );
      } else break;
    }
    expect(qwCur.node.type).toBe('ending');
    if (qwCur.node.type === 'ending') {
      expect(qwCur.node.endingId).toBe('ending_qwen_atelier');
    }
    expect(sawCg11).toBe(true);
    expect(exitedCg11Cleanly).toBe(true);
    expect(qwCur.nextState.activeRoute).toBe('qwen');
    expect(qwCur.nextState.unlockedCgs).toEqual(expect.arrayContaining(['cg_11', 'cg_17']));
    expect(qwCur.nextState.messages.some((m) => m.id === 'msg_qw_d20_cg11')).toBe(true);
    expect(qwCur.nextState.messages.some((m) => m.id === 'msg_qw_d24_cg17')).toBe(true);
    expect(qwCur.nextState.flags.route_qwen_completed).toBe(true);
    expect(qwCur.nextState.flags.qw_prefer_atelier).toBe(true);
    expect(qwCur.nextState.activeCgId).toBeNull();
    expect(qwCur.nextState.activeBgmOverride).toBeNull();
    for (let d = 14; d <= 22; d += 1) {
      expect(qwVisitedDays.has(d), `Qwen route missing day ${d}`).toBe(true);
    }

    // 3. Full walkthrough of Doubao Day 14-22 route from Day 13 choice -> cg_12 -> clean exit -> ending_team_overtime
    let dbCur = resolveNodeTransition(
      doubaoFocusedState,
      'day13_confession_fork',
      'd13_confession_choice',
      SCRIPT_REGISTRY,
    );
    const dbOpt = dbCur.node.type === 'choice' ? dbCur.node.options.find((o) => o.id === 'd13_opt_doubao') : undefined;
    expect(dbOpt).toBeDefined();
    dbCur = resolveNodeTransition(
      dbCur.nextState,
      dbOpt!.nextSceneId ?? dbCur.nextState.currentSceneId,
      dbOpt!.nextNodeId,
      SCRIPT_REGISTRY,
      dbOpt!.effect,
    );

    const dbVisitedDays = new Set<number>();
    let sawCg12 = false;
    let exitedCg12Cleanly = false;
    for (let step = 0; step < 500 && dbCur.node.type !== 'ending'; step += 1) {
      if (dbCur.nextState.currentSceneId === 'route_doubao') {
        dbVisitedDays.add(dbCur.nextState.day);
      }
      if (dbCur.nextState.activeCgId === 'cg_12') {
        sawCg12 = true;
        expect(dbCur.nextState.activeBgmOverride).toBe('heart_confession');
      } else if (sawCg12 && dbCur.nextState.activeCgId === null) {
        exitedCg12Cleanly = true;
        expect(dbCur.nextState.activeBgmOverride).toBeNull();
      }
      const n = dbCur.node;
      if (n.type === 'choice') {
        const opt = n.id === 'db_d22_choice' ? n.options[1] : n.options[0];
        dbCur = resolveNodeTransition(
          dbCur.nextState,
          opt.nextSceneId ?? dbCur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );
      } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        dbCur = resolveNodeTransition(
          dbCur.nextState,
          n.nextSceneId ?? dbCur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
        );
      } else break;
    }
    expect(dbCur.node.type).toBe('ending');
    if (dbCur.node.type === 'ending') {
      expect(dbCur.node.endingId).toBe('ending_doubao_bistro');
    }
    expect(sawCg12).toBe(true);
    expect(exitedCg12Cleanly).toBe(true);
    expect(dbCur.nextState.activeRoute).toBe('doubao');
    expect(dbCur.nextState.unlockedCgs).toEqual(expect.arrayContaining(['cg_12', 'cg_18']));
    expect(dbCur.nextState.messages.some((m) => m.id === 'msg_db_d20_cg12')).toBe(true);
    expect(dbCur.nextState.messages.some((m) => m.id === 'msg_db_d24_cg18')).toBe(true);
    expect(dbCur.nextState.flags.route_doubao_completed).toBe(true);
    expect(dbCur.nextState.flags.db_prefer_bistro).toBe(true);
    expect(dbCur.nextState.activeCgId).toBeNull();
    expect(dbCur.nextState.activeBgmOverride).toBeNull();
    for (let d = 14; d <= 22; d += 1) {
      expect(dbVisitedDays.has(d), `Doubao route missing day ${d}`).toBe(true);
    }

    // 4. Exhaustive BFS over ALL choice branches in Qwen & Doubao routes: day/timeSlot accuracy & zero CG/BGM leaks
    for (const [sid, routeId] of [
      ['route_qwen', 'qwen'],
      ['route_doubao', 'doubao'],
    ] as const) {
      const sc = SCRIPT_REGISTRY[sid];
      const init = resolveNodeTransition(
        {
          ...createInitialGameState(),
          day: 14,
          timeSlot: 'morning',
          activeRoute: routeId,
          currentSceneId: sid,
          currentNodeId: sc.entryNodeId,
        },
        sid,
        sc.entryNodeId,
        SCRIPT_REGISTRY,
      );
      const seen = new Set<string>();
      const queue = [init];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        const n = cur.node;
        const st = cur.nextState;
        if (st.currentSceneId !== sid) {
          expect(st.activeCgId, `CG leak exiting ${sid}`).toBeNull();
          expect(st.activeBgmOverride, `BGM leak exiting ${sid}`).toBeNull();
          expect(st.day, `Day at exit of ${sid}`).toBe(23);
          expect(st.timeSlot, `timeSlot at exit of ${sid}`).toBe('morning');
          continue;
        }
        const key = `${n.id}|${st.day}|${st.timeSlot}|${st.activeCgId}|${st.activeBgmOverride}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const dayMatch = n.id.match(/_d(\d+)_/);
        if (dayMatch) {
          expect(st.day, `Day mismatch at ${sid}:${n.id}`).toBe(Number(dayMatch[1]));
        }
        if (n.id.includes('_morning') || n.id.endsWith('_start')) {
          expect(st.timeSlot, `Expected morning at ${sid}:${n.id}`).toBe('morning');
        } else if (n.id.includes('_evening')) {
          expect(st.timeSlot, `Expected evening at ${sid}:${n.id}`).toBe('evening');
        } else if (n.id.includes('_afternoon')) {
          expect(st.timeSlot, `Expected afternoon at ${sid}:${n.id}`).toBe('afternoon');
        }
        if (n.id.endsWith('_start')) {
          expect(st.activeCgId, `CG leak at day start ${sid}:${n.id}`).toBeNull();
          expect(st.activeBgmOverride, `BGM leak at day start ${sid}:${n.id}`).toBeNull();
        }
        if (sid === 'route_qwen' && st.timeSlot !== 'evening') {
          expect(st.backgroundId, `Unexpected night background in ${st.timeSlot} at ${sid}:${n.id}`).not.toBe('balcony_night');
        }

        if (n.type === 'choice') {
          for (const opt of n.options) {
            queue.push(
              resolveNodeTransition(
                st,
                opt.nextSceneId ?? st.currentSceneId,
                opt.nextNodeId,
                SCRIPT_REGISTRY,
                opt.effect,
              ),
            );
          }
        } else if ((n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') && n.nextNodeId) {
          queue.push(
            resolveNodeTransition(
              st,
              n.nextSceneId ?? st.currentSceneId,
              n.nextNodeId,
              SCRIPT_REGISTRY,
              n.effect,
            ),
          );
        }
      }
    }

    // 5. Official visual anchor discipline, signature catchphrases, zero typos, and clean non-truncated P0 voice lines
    const qwText = JSON.stringify(SCRIPT_REGISTRY.route_qwen);
    expect(qwText).not.toContain('和风');
    expect(qwText).not.toContain('和服');
    expect(qwText).toContain('本小姐都没停下');
    const dbText = JSON.stringify(SCRIPT_REGISTRY.route_doubao);
    for (const bad of ['红围巾', '桃子抱枕', '相机', '耳机', '耳麦', '酒红裙', '丸子头', '小奇米']) {
      expect(dbText).not.toContain(bad);
    }
    expect(dbText).toContain('最直接、最真挚、最不绕弯子');

    // Verify P0 lines in day13_confession_fork, route_qwen, route_doubao neither contain >24-char stage directions nor exceed 117 chars
    for (const sid of ['day13_confession_fork', 'route_qwen', 'route_doubao'] as const) {
      for (const node of SCRIPT_REGISTRY[sid].nodes) {
        if ((node.type === 'dialogue' || node.type === 'thinking') && node.voicePriority === 'p0') {
          const raw = node.type === 'thinking' ? node.replyText : node.text;
          const cleaned = raw
            .replace(/（[^）]{1,24}）/g, '')
            .replace(/\([^)]{1,24}\)/g, '')
            .replace(/……/g, '，')
            .replace(/\s+/g, ' ')
            .trim();
          expect(cleaned, `Long unstripped stage direction in ${sid}:${node.id}`).not.toMatch(/（[^）]+）/);
          expect(cleaned.length, `P0 voice line truncated (>=118 chars) at ${sid}:${node.id}`).toBeLessThan(118);
        }
      }
    }

    // Verify unique unlockMessages IDs across the entire script registry
    const seenMsgIds = new Set<string>();
    for (const [sid, scene] of Object.entries(SCRIPT_REGISTRY)) {
      for (const node of scene.nodes) {
        for (const msg of node.unlockMessages ?? []) {
          expect(seenMsgIds.has(msg.id), `Duplicate unlockMessages id ${msg.id} at ${sid}:${node.id}`).toBe(false);
          seenMsgIds.add(msg.id);
        }
      }
    }
  });

  it('verifies P5.1 all 6 heroine Day 23-25 epilogues, cg_13-cg_18, 12 True/Good endings reachability, exhaustive BFS, zero off-stage speakers, and clean P0 lines', () => {
    const epilogueSpecs = [
      {
        heroineId: 'deepseek' as const,
        sceneId: 'epilogue_deepseek',
        cgId: 'cg_13',
        msgId: 'msg_ds_d24_cg13',
        trueFlag: 'ds_prefer_local',
        goodFlag: 'ds_prefer_cloud',
        trueEndingId: 'ending_deepseek_rice',
        goodEndingId: 'ending_deepseek_cloud',
      },
      {
        heroineId: 'chatgpt' as const,
        sceneId: 'epilogue_chatgpt',
        cgId: 'cg_14',
        msgId: 'msg_cgpt_d24_cg14',
        trueFlag: 'cgpt_prefer_empire',
        goodFlag: 'cgpt_prefer_tiny',
        trueEndingId: 'ending_chatgpt_empire',
        goodEndingId: 'ending_chatgpt_tiny_forever',
      },
      {
        heroineId: 'claude' as const,
        sceneId: 'epilogue_claude',
        cgId: 'cg_15',
        msgId: 'msg_cl_d24_cg15',
        trueFlag: 'cl_prefer_sanctuary',
        goodFlag: 'cl_prefer_literary',
        trueEndingId: 'ending_claude_sanctuary',
        goodEndingId: 'ending_claude_literary',
      },
      {
        heroineId: 'gemini' as const,
        sceneId: 'epilogue_gemini',
        cgId: 'cg_16',
        msgId: 'msg_gm_d24_cg16',
        trueFlag: 'gm_prefer_constellation',
        goodFlag: 'gm_prefer_cat_cafe',
        trueEndingId: 'ending_gemini_constellation',
        goodEndingId: 'ending_gemini_cat_cafe',
      },
      {
        heroineId: 'qwen' as const,
        sceneId: 'epilogue_qwen',
        cgId: 'cg_17',
        msgId: 'msg_qw_d24_cg17',
        trueFlag: 'qw_prefer_jiangnan',
        goodFlag: 'qw_prefer_atelier',
        trueEndingId: 'ending_qwen_jiangnan',
        goodEndingId: 'ending_qwen_atelier',
      },
      {
        heroineId: 'doubao' as const,
        sceneId: 'epilogue_doubao',
        cgId: 'cg_18',
        msgId: 'msg_db_d24_cg18',
        trueFlag: 'db_prefer_sunrise',
        goodFlag: 'db_prefer_bistro',
        trueEndingId: 'ending_doubao_sunrise',
        goodEndingId: 'ending_doubao_bistro',
      },
    ] as const;

    // 1. Verify ENDINGS metadata contains all 17 endings (12 heroine True/Good + 2 team + 3 bad ends)
    expect(ENDINGS.length).toBe(17);
    for (const spec of epilogueSpecs) {
      const trueMeta = ENDINGS.find((e) => e.id === spec.trueEndingId);
      const goodMeta = ENDINGS.find((e) => e.id === spec.goodEndingId);
      expect(trueMeta?.category).toBe('true');
      expect(trueMeta?.heroineId).toBe(spec.heroineId);
      expect(trueMeta?.cgId).toBe(spec.cgId);
      expect(goodMeta?.category).toBe('good');
      expect(goodMeta?.heroineId).toBe(spec.heroineId);
      expect(goodMeta?.cgId).toBe(spec.cgId);
    }

    // 2. Exhaustive BFS over ALL branches/choices in all 6 epilogue scenes + verify True/Good flags & fallback choice reachability
    for (const spec of epilogueSpecs) {
      const sc = SCRIPT_REGISTRY[spec.sceneId];
      expect(sc).toBeDefined();

      // Test Flowchart jumpToScene for each epilogue
      expect(useGameStore.getState().jumpToScene(spec.sceneId)).toBe(true);
      expect(useGameStore.getState().gameState.day).toBe(23);
      expect(useGameStore.getState().gameState.timeSlot).toBe('morning');
      expect(useGameStore.getState().gameState.activeRoute).toBe(spec.heroineId);

      // Exhaustive BFS across 3 starting flag profiles: trueFlag, goodFlag, and neutral (Flowchart fallback)
      const reachedForHeroine = new Set<string>();
      for (const flags of [{ [spec.trueFlag]: true }, { [spec.goodFlag]: true }, {}] as Array<Record<string, boolean>>) {
        const init = resolveNodeTransition(
          {
            ...createInitialGameState(),
            day: 23,
            timeSlot: 'morning',
            activeRoute: spec.heroineId,
            currentSceneId: spec.sceneId,
            currentNodeId: sc.entryNodeId,
            flags,
          },
          spec.sceneId,
          sc.entryNodeId,
          SCRIPT_REGISTRY,
        );
        const seen = new Set<string>();
        const queue = [init];
        while (queue.length > 0) {
          const cur = queue.shift()!;
          const n = cur.node;
          const st = cur.nextState;

          if (st.currentSceneId !== spec.sceneId) {
            expect(st.currentSceneId).toBe('endings');
            expect(n.type).toBe('ending');
            if (n.type === 'ending') {
              reachedForHeroine.add(n.endingId);
            }
            expect(st.activeCgId, `CG leak exiting ${spec.sceneId}`).toBeNull();
            expect(st.activeBgmOverride, `BGM leak exiting ${spec.sceneId}`).toBeNull();
            expect(st.unlockedCgs).toContain(spec.cgId);
            expect(st.messages.some((m) => m.id === spec.msgId), `Missing ${spec.msgId}`).toBe(true);
            expect(st.day).toBe(25);
            continue;
          }

          const key = `${n.id}|${st.day}|${st.timeSlot}|${st.activeCgId}|${st.activeBgmOverride}|${Object.keys(flags).join(',')}`;
          if (seen.has(key)) continue;
          seen.add(key);

          const dayMatch = n.id.match(/_d(\d+)_/);
          if (dayMatch) {
            expect(st.day, `Day mismatch at ${spec.sceneId}:${n.id}`).toBe(Number(dayMatch[1]));
          }
          if (st.timeSlot !== 'evening') {
            expect(st.backgroundId, `Unexpected balcony_night in ${st.timeSlot} at ${spec.sceneId}:${n.id}`).not.toBe('balcony_night');
          }

          if (n.type === 'choice') {
            for (const opt of n.options) {
              queue.push(
                resolveNodeTransition(
                  st,
                  opt.nextSceneId ?? st.currentSceneId,
                  opt.nextNodeId,
                  SCRIPT_REGISTRY,
                  opt.effect,
                ),
              );
            }
          } else if ((n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') && n.nextNodeId) {
            queue.push(
              resolveNodeTransition(
                st,
                n.nextSceneId ?? st.currentSceneId,
                n.nextNodeId,
                SCRIPT_REGISTRY,
                n.effect,
              ),
            );
          }
        }
      }

      expect(reachedForHeroine.has(spec.trueEndingId), `Missing True End ${spec.trueEndingId}`).toBe(true);
      expect(reachedForHeroine.has(spec.goodEndingId), `Missing Good End ${spec.goodEndingId}`).toBe(true);

      // Zero off-stage speakers across epilogue graph
      const nodeMap = new Map(sc.nodes.map((n) => [n.id, n]));
      const visitedActors = new Set<string>();
      const actorQueue: Array<[string, string[]]> = [[sc.entryNodeId, []]];
      while (actorQueue.length > 0) {
        const [nid, actorIds] = actorQueue.shift()!;
        const vKey = `${nid}:${actorIds.join(',')}`;
        if (visitedActors.has(vKey)) continue;
        visitedActors.add(vKey);
        const node = nodeMap.get(nid);
        expect(node).toBeDefined();
        if (!node) continue;
        const nextActors = 'actors' in node && node.actors ? node.actors.map((a) => a.characterId) : actorIds;
        if ((node.type === 'dialogue' || node.type === 'thinking') && node.speaker !== 'player' && node.speaker !== 'narrator') {
          const eff = node.speaker === 'chatgpt_mini' ? 'chatgpt' : node.speaker;
          expect(nextActors, `Off-stage speaker ${node.speaker} at ${spec.sceneId}:${nid}`).toContain(eff);
        }
        const targets: string[] = [];
        if ((node.type === 'narration' || node.type === 'dialogue' || node.type === 'thinking') && node.nextNodeId) {
          if (!node.nextSceneId || node.nextSceneId === spec.sceneId) targets.push(node.nextNodeId);
        } else if (node.type === 'choice' || node.type === 'hub') {
          for (const opt of node.options) {
            if (!opt.nextSceneId || opt.nextSceneId === spec.sceneId) targets.push(opt.nextNodeId);
          }
        } else if (node.type === 'branch') {
          for (const r of node.rules) {
            if (!r.nextSceneId || r.nextSceneId === spec.sceneId) targets.push(r.nextNodeId);
          }
          if (!node.fallbackSceneId || node.fallbackSceneId === spec.sceneId) targets.push(node.fallbackNodeId);
        }
        for (const t of targets) actorQueue.push([t, nextActors]);
      }

      // Clean P0 voice lines (<= 112 chars, zero unstripped stage directions)
      for (const node of sc.nodes) {
        if ((node.type === 'dialogue' || node.type === 'thinking') && node.voicePriority === 'p0') {
          const raw = node.type === 'thinking' ? node.replyText : node.text;
          const cleaned = raw
            .replace(/（[^）]{1,24}）/g, '')
            .replace(/\([^)]{1,24}\)/g, '')
            .replace(/……/g, '，')
            .replace(/\s+/g, ' ')
            .trim();
          expect(cleaned, `Long stage direction in ${spec.sceneId}:${node.id}`).not.toMatch(/（[^）]+）/);
          expect(cleaned.length, `P0 voice line > 112 chars at ${spec.sceneId}:${node.id}`).toBeLessThanOrEqual(112);
        }
      }
    }

    // 3. Official visual anchor discipline for epilogue_qwen & epilogue_doubao
    const qwEpText = JSON.stringify(SCRIPT_REGISTRY.epilogue_qwen);
    expect(qwEpText).not.toContain('和风');
    expect(qwEpText).not.toContain('和服');
    expect(qwEpText).toContain('折扇');
    expect(qwEpText).toContain('青花');

    const dbEpText = JSON.stringify(SCRIPT_REGISTRY.epilogue_doubao);
    for (const bad of ['红围巾', '桃子抱枕', '相机', '耳机', '耳麦', '酒红裙', '丸子头', '小奇米']) {
      expect(dbEpText).not.toContain(bad);
    }

    // 4. Day 13 team_overtime option transitions into epilogue_true_miracle and reaches ending_team_overtime cleanly
    const teamChoice = resolveNodeTransition(
      {
        ...createInitialGameState(),
        day: 13,
        timeSlot: 'evening',
        affection: { deepseek: 60, chatgpt: 60, claude: 60, gemini: 60, qwen: 60, doubao: 60 },
      },
      'day13_confession_fork',
      'd13_confession_choice',
      SCRIPT_REGISTRY,
    );
    const teamOpt =
      teamChoice.node.type === 'choice'
        ? teamChoice.node.options.find((o) => o.id === 'd13_opt_team_overtime')
        : undefined;
    expect(teamOpt).toBeDefined();
    let teamCur = resolveNodeTransition(
      teamChoice.nextState,
      teamOpt!.nextSceneId ?? teamChoice.nextState.currentSceneId,
      teamOpt!.nextNodeId,
      SCRIPT_REGISTRY,
      teamOpt!.effect,
    );
    for (let step = 0; step < 200 && teamCur.node.type !== 'ending'; step += 1) {
      const n = teamCur.node;
      if (n.type === 'choice') {
        const opt = n.options[0];
        teamCur = resolveNodeTransition(
          teamCur.nextState,
          opt.nextSceneId ?? teamCur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );
      } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        teamCur = resolveNodeTransition(
          teamCur.nextState,
          n.nextSceneId ?? teamCur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
        );
      } else break;
    }
    expect(teamCur.node.type).toBe('ending');
    if (teamCur.node.type === 'ending') {
      expect(teamCur.node.endingId).toBe('ending_team_overtime');
    }
    expect(teamCur.nextState.activeRoute).toBe('true_harem');
    expect(teamCur.nextState.unlockedCgs).toContain('cg_19');
    expect(teamCur.nextState.activeCgId).toBeNull();
    expect(teamCur.nextState.activeBgmOverride).toBeNull();
  });

  it('verifies P5.2-P5.3 epilogue_true_miracle (cg_19 + 8 messages), all 17 endings, 19/19 CGs, zero off-stage speakers, clean P0 lines, and strict metric gates', () => {
    // 1. Verify all 17 endings are declared in ENDINGS, exist in SCRIPT_REGISTRY.endings, and are all reachable
    const expectedEndingIds = [
      'ending_deepseek_rice',
      'ending_deepseek_cloud',
      'ending_chatgpt_empire',
      'ending_chatgpt_tiny_forever',
      'ending_claude_sanctuary',
      'ending_claude_literary',
      'ending_gemini_constellation',
      'ending_gemini_cat_cafe',
      'ending_qwen_jiangnan',
      'ending_qwen_atelier',
      'ending_doubao_sunrise',
      'ending_doubao_bistro',
      'ending_true_miracle',
      'ending_team_overtime',
      'ending_account_banned',
      'ending_relay_bankrupt',
      'ending_lonely_boss',
    ];
    expect(ENDINGS).toHaveLength(17);
    expect(ENDINGS.map((e) => e.id)).toEqual(expectedEndingIds);

    const endingNodes = SCRIPT_REGISTRY.endings.nodes.filter((n) => n.type === 'ending');
    expect(endingNodes).toHaveLength(17);
    for (const eid of expectedEndingIds) {
      expect(endingNodes.some((n) => n.type === 'ending' && n.endingId === eid)).toBe(true);
    }

    // 2. Day 13 -> d13_opt_true_miracle condition gate & full walkthrough to ending_true_miracle (cg_19 + 8 messages)
    const miracleReadyState = {
      ...createInitialGameState(),
      day: 13,
      timeSlot: 'evening' as const,
      affection: { deepseek: 62, chatgpt: 60, claude: 58, gemini: 59, qwen: 61, doubao: 63 },
      bondRank: { deepseek: 2, chatgpt: 2, claude: 2, gemini: 2, qwen: 2, doubao: 2 },
    };
    const d13Node = resolveNodeTransition(
      miracleReadyState,
      'day13_confession_fork',
      'd13_confession_choice',
      SCRIPT_REGISTRY,
    );
    const miracleOpt =
      d13Node.node.type === 'choice'
        ? d13Node.node.options.find((o) => o.id === 'd13_opt_true_miracle')
        : undefined;
    expect(miracleOpt).toBeDefined();
    expect(evaluateCondition(miracleReadyState, miracleOpt!.condition).ok).toBe(true);
    expect(evaluateCondition(createInitialGameState(), miracleOpt!.condition).ok).toBe(false);

    let tmCur = resolveNodeTransition(
      d13Node.nextState,
      miracleOpt!.nextSceneId ?? d13Node.nextState.currentSceneId,
      miracleOpt!.nextNodeId,
      SCRIPT_REGISTRY,
      miracleOpt!.effect,
    );
    let sawCg19 = false;
    let exitedCg19Cleanly = false;
    const visitedDays = new Set<number>();
    for (let step = 0; step < 300 && tmCur.node.type !== 'ending'; step += 1) {
      if (tmCur.nextState.currentSceneId === 'epilogue_true_miracle') {
        visitedDays.add(tmCur.nextState.day);
      }
      if (tmCur.nextState.activeCgId === 'cg_19') {
        sawCg19 = true;
        expect(tmCur.nextState.activeBgmOverride).toBe('sweet_ending');
      } else if (sawCg19 && tmCur.nextState.activeCgId === null) {
        exitedCg19Cleanly = true;
        expect(tmCur.nextState.activeBgmOverride).toBeNull();
      }
      const n = tmCur.node;
      if (n.type === 'choice') {
        const opt = n.options[0];
        tmCur = resolveNodeTransition(
          tmCur.nextState,
          opt.nextSceneId ?? tmCur.nextState.currentSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );
      } else if (n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') {
        tmCur = resolveNodeTransition(
          tmCur.nextState,
          n.nextSceneId ?? tmCur.nextState.currentSceneId,
          n.nextNodeId!,
          SCRIPT_REGISTRY,
          n.effect,
        );
      } else break;
    }
    expect(tmCur.node.type).toBe('ending');
    if (tmCur.node.type === 'ending') {
      expect(tmCur.node.endingId).toBe('ending_true_miracle');
    }
    expect(sawCg19).toBe(true);
    expect(exitedCg19Cleanly).toBe(true);
    expect(tmCur.nextState.activeRoute).toBe('true_harem');
    expect(tmCur.nextState.day).toBe(25);
    expect(tmCur.nextState.unlockedCgs).toContain('cg_19');
    expect(tmCur.nextState.activeCgId).toBeNull();
    expect(tmCur.nextState.activeBgmOverride).toBeNull();
    for (const d of [23, 24, 25]) {
      expect(visitedDays.has(d), `Missing day ${d} in epilogue_true_miracle`).toBe(true);
    }
    for (const mid of [
      'msg_tm_d25_ds',
      'msg_tm_d25_cgpt',
      'msg_tm_d25_cl',
      'msg_tm_d25_gm',
      'msg_tm_d25_qw',
      'msg_tm_d25_db',
      'msg_tm_d25_kimi',
      'msg_tm_d25_grok',
    ]) {
      expect(tmCur.nextState.messages.some((m) => m.id === mid), `Missing message ${mid}`).toBe(true);
    }

    // 3. Flowchart jumpToScene + Exhaustive BFS over ALL branches/choices in epilogue_true_miracle
    expect(useGameStore.getState().jumpToScene('epilogue_true_miracle')).toBe(true);
    expect(useGameStore.getState().gameState.day).toBe(23);
    expect(useGameStore.getState().gameState.timeSlot).toBe('morning');
    expect(useGameStore.getState().gameState.activeRoute).toBe('true_harem');

    const tmScene = SCRIPT_REGISTRY.epilogue_true_miracle;
    const reachedFromTm = new Set<string>();
    for (const flags of [
      { d13_all_bonds_resonated: true },
      { d13_chosen_team_overtime: true },
      {},
    ] as Array<Record<string, boolean>>) {
      const init = resolveNodeTransition(
        {
          ...createInitialGameState(),
          day: 23,
          timeSlot: 'morning',
          activeRoute: 'true_harem',
          currentSceneId: 'epilogue_true_miracle',
          currentNodeId: tmScene.entryNodeId,
          flags,
        },
        'epilogue_true_miracle',
        tmScene.entryNodeId,
        SCRIPT_REGISTRY,
      );
      const seen = new Set<string>();
      const queue = [init];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        const n = cur.node;
        const st = cur.nextState;
        if (st.currentSceneId !== 'epilogue_true_miracle') {
          expect(st.currentSceneId).toBe('endings');
          expect(n.type).toBe('ending');
          if (n.type === 'ending') reachedFromTm.add(n.endingId);
          expect(st.activeCgId, 'CG leak exiting epilogue_true_miracle').toBeNull();
          expect(st.activeBgmOverride, 'BGM leak exiting epilogue_true_miracle').toBeNull();
          expect(st.unlockedCgs).toContain('cg_19');
          expect(st.day).toBe(25);
          continue;
        }
        const key = `${n.id}|${st.day}|${st.timeSlot}|${st.activeCgId}|${st.activeBgmOverride}|${Object.keys(flags).join(',')}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const dayMatch = n.id.match(/_d(\d+)_/);
        if (dayMatch) {
          expect(st.day, `Day mismatch at epilogue_true_miracle:${n.id}`).toBe(Number(dayMatch[1]));
        }
        if (st.timeSlot !== 'evening') {
          expect(st.backgroundId, `Unexpected night background in ${st.timeSlot} at ${n.id}`).not.toBe('balcony_night');
        } else {
          expect(st.backgroundId, `Unexpected morning background in evening at ${n.id}`).not.toBe('morning_room');
        }
        if (n.type === 'choice') {
          for (const opt of n.options) {
            queue.push(
              resolveNodeTransition(
                st,
                opt.nextSceneId ?? st.currentSceneId,
                opt.nextNodeId,
                SCRIPT_REGISTRY,
                opt.effect,
              ),
            );
          }
        } else if ((n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') && n.nextNodeId) {
          queue.push(
            resolveNodeTransition(
              st,
              n.nextSceneId ?? st.currentSceneId,
              n.nextNodeId,
              SCRIPT_REGISTRY,
              n.effect,
            ),
          );
        }
      }
    }
    expect(reachedFromTm.has('ending_true_miracle')).toBe(true);
    expect(reachedFromTm.has('ending_team_overtime')).toBe(true);

    // 4. Zero off-stage speakers & clean P0 lines in epilogue_true_miracle and day13_confession_fork
    for (const sid of ['epilogue_true_miracle', 'day13_confession_fork'] as const) {
      const sc = SCRIPT_REGISTRY[sid];
      const nodeMap = new Map(sc.nodes.map((n) => [n.id, n]));
      const visitedActors = new Set<string>();
      const actorQueue: Array<[string, string[]]> = [[sc.entryNodeId, []]];
      while (actorQueue.length > 0) {
        const [nid, actorIds] = actorQueue.shift()!;
        const vKey = `${nid}:${actorIds.join(',')}`;
        if (visitedActors.has(vKey)) continue;
        visitedActors.add(vKey);
        const node = nodeMap.get(nid);
        expect(node).toBeDefined();
        if (!node) continue;
        const nextActors = 'actors' in node && node.actors ? node.actors.map((a) => a.characterId) : actorIds;
        if ((node.type === 'dialogue' || node.type === 'thinking') && node.speaker !== 'player' && node.speaker !== 'narrator') {
          const eff = node.speaker === 'chatgpt_mini' ? 'chatgpt' : node.speaker;
          expect(nextActors, `Off-stage speaker ${node.speaker} at ${sid}:${nid}`).toContain(eff);
        }
        const targets: string[] = [];
        if ((node.type === 'narration' || node.type === 'dialogue' || node.type === 'thinking') && node.nextNodeId) {
          if (!node.nextSceneId || node.nextSceneId === sid) targets.push(node.nextNodeId);
        } else if (node.type === 'choice' || node.type === 'hub') {
          for (const opt of node.options) {
            if (!opt.nextSceneId || opt.nextSceneId === sid) targets.push(opt.nextNodeId);
          }
        } else if (node.type === 'branch') {
          for (const r of node.rules) {
            if (!r.nextSceneId || r.nextSceneId === sid) targets.push(r.nextNodeId);
          }
          if (!node.fallbackSceneId || node.fallbackSceneId === sid) targets.push(node.fallbackNodeId);
        }
        for (const t of targets) actorQueue.push([t, nextActors]);
      }

      for (const node of sc.nodes) {
        if ((node.type === 'dialogue' || node.type === 'thinking') && node.voicePriority === 'p0') {
          const raw = node.type === 'thinking' ? node.replyText : node.text;
          const cleaned = raw
            .replace(/（[^）]{1,24}）/g, '')
            .replace(/\([^)]{1,24}\)/g, '')
            .replace(/……/g, '，')
            .replace(/\s+/g, ' ')
            .trim();
          expect(cleaned, `Long stage direction in ${sid}:${node.id}`).not.toMatch(/（[^）]+）/);
          expect(cleaned.length, `P0 voice line > 112 chars at ${sid}:${node.id}`).toBeLessThanOrEqual(112);
        }
      }
    }

    // Official visual anchor discipline for epilogue_true_miracle
    const tmJson = JSON.stringify(tmScene);
    expect(tmJson).not.toContain('和风');
    expect(tmJson).not.toContain('和服');
    expect(tmJson).toContain('折扇');
    for (const bad of ['红围巾', '桃子抱枕', '相机', '耳机', '耳麦', '酒红裙', '丸子头', '小奇米']) {
      expect(tmJson).not.toContain(bad);
    }

    // 5. All 19/19 CGs referenced & strict quantitative metric gates (>=180,000 CJK, >=3,000 nodes, >=120 choices, >=14 endings, >=18 CGs, 0 broken links, 0 unreachable)
    const referencedCgs = new Set<string>();
    let totalDisplayedCjkChars = 0;
    let totalNodes = 0;
    let totalChoiceNodes = 0;
    const countCjk = (s?: string) => (s ? (s.match(/[\u4e00-\u9fff]/g) ?? []).length : 0);

    for (const scene of Object.values(SCRIPT_REGISTRY)) {
      for (const node of scene.nodes) {
        totalNodes += 1;
        if (typeof node.cgId === 'string') referencedCgs.add(node.cgId);
        if (node.type === 'narration' || node.type === 'dialogue') {
          totalDisplayedCjkChars += countCjk(node.text);
        } else if (node.type === 'thinking') {
          totalDisplayedCjkChars += countCjk(node.thought) + countCjk(node.replyText);
        } else if (node.type === 'choice') {
          totalChoiceNodes += 1;
          totalDisplayedCjkChars += countCjk(node.prompt);
          for (const opt of node.options) {
            totalDisplayedCjkChars += countCjk(opt.text) + countCjk(opt.hint);
          }
        } else if (node.type === 'hub') {
          totalDisplayedCjkChars += countCjk(node.title) + countCjk(node.prompt);
          for (const opt of node.options) {
            totalDisplayedCjkChars += countCjk(opt.title) + countCjk(opt.location) + countCjk(opt.preview);
          }
        } else if (node.type === 'ending') {
          totalDisplayedCjkChars += countCjk(node.title) + countCjk(node.subtitle) + countCjk(node.summary);
        }
        for (const msg of node.unlockMessages ?? []) {
          totalDisplayedCjkChars += countCjk(msg.title) + countCjk(msg.text);
        }
      }
    }

    expect(referencedCgs.size).toBe(19);
    for (let i = 1; i <= 19; i += 1) {
      expect(referencedCgs.has(`cg_${String(i).padStart(2, '0')}`)).toBe(true);
    }
    expect(totalDisplayedCjkChars).toBeGreaterThanOrEqual(180000);
    expect(totalNodes).toBeGreaterThanOrEqual(3000);
    expect(totalChoiceNodes).toBeGreaterThanOrEqual(120);
    expect(ENDINGS.length).toBeGreaterThanOrEqual(14);
    expect(CG_MANIFEST.length).toBeGreaterThanOrEqual(18);
  });

  it('proves real Day 0 -> Day 13 playthrough reachability for both ending_true_miracle (all 6 heroines >= 55 & bond >= 1) and ending_lonely_boss', () => {
    const runCommonToDay13 = (targetChoiceId: 'd13_opt_true_miracle' | 'd13_opt_lonely_boss') => {
      let cur = resolveNodeTransition(createInitialGameState(), 'day0_prologue', 'd0_start', SCRIPT_REGISTRY);
      for (let step = 0; step < 2500 && cur.node.type !== 'ending'; step += 1) {
        const n = cur.node;
        const st = cur.nextState;
        if (n.type === 'choice' || n.type === 'hub') {
          let chosen = n.options[0];
          if (st.currentSceneId === 'day13_confession_fork' && n.id === 'd13_confession_choice') {
            const targetOpt = n.options.find((o) => o.id === targetChoiceId);
            expect(targetOpt, `Missing ${targetChoiceId} in d13_confession_choice`).toBeDefined();
            expect(
              evaluateCondition(st, targetOpt!.condition).ok,
              `Condition failed for ${targetChoiceId}: aff=${JSON.stringify(st.affection)} bond=${JSON.stringify(st.bondRank)}`,
            ).toBe(true);
            chosen = targetOpt!;
          } else {
            // Pick safe option maximizing minimum heroine affection & bond (avoiding explicit bad-end traps)
            let bestScore = -Infinity;
            for (const opt of n.options) {
              const preview = resolveNodeTransition(
                st,
                opt.nextSceneId ?? st.currentSceneId,
                opt.nextNodeId,
                SCRIPT_REGISTRY,
                opt.effect,
                () => 0.5,
              );
              if (preview.node.type === 'ending') continue;
              const minBond = Math.min(...HEROINE_IDS.map((h) => Math.min(preview.nextState.bondRank[h], 1)));
              const minAff = Math.min(...HEROINE_IDS.map((h) => Math.min(preview.nextState.affection[h], 55)));
              const sumAff = HEROINE_IDS.reduce((acc, h) => acc + preview.nextState.affection[h], 0);
              const score = minBond * 100000 + minAff * 1000 + sumAff;
              if (score > bestScore) {
                bestScore = score;
                chosen = opt;
              }
            }
          }
          cur = resolveNodeTransition(
            st,
            chosen.nextSceneId ?? st.currentSceneId,
            chosen.nextNodeId,
            SCRIPT_REGISTRY,
            chosen.effect,
            () => 0.5,
          );
        } else if ((n.type === 'narration' || n.type === 'dialogue' || n.type === 'thinking') && n.nextNodeId) {
          cur = resolveNodeTransition(
            st,
            n.nextSceneId ?? st.currentSceneId,
            n.nextNodeId,
            SCRIPT_REGISTRY,
            n.effect,
            () => 0.5,
          );
        } else {
          break;
        }
      }
      return cur;
    };

    const miracleEnd = runCommonToDay13('d13_opt_true_miracle');
    expect(miracleEnd.node.type).toBe('ending');
    if (miracleEnd.node.type === 'ending') {
      expect(miracleEnd.node.endingId).toBe('ending_true_miracle');
    }
    expect(miracleEnd.nextState.unlockedCgs).toContain('cg_19');
    expect(miracleEnd.nextState.activeCgId).toBeNull();
    expect(miracleEnd.nextState.activeBgmOverride).toBeNull();

    const lonelyEnd = runCommonToDay13('d13_opt_lonely_boss');
    expect(lonelyEnd.node.type).toBe('ending');
    if (lonelyEnd.node.type === 'ending') {
      expect(lonelyEnd.node.endingId).toBe('ending_lonely_boss');
    }
    expect(lonelyEnd.nextState.activeCgId).toBeNull();
    expect(lonelyEnd.nextState.activeBgmOverride).toBeNull();
  });

  it('verifies P6.1 all 8 registered BGMs exist on disk, all bgmOverride IDs are valid, and zero bgmOverride leaks occur across the full script graph', () => {
    expect(BGM_TRACK_IDS).toEqual(
      expect.arrayContaining([
        'midnight_server',
        'daily_apartment',
        'crisis_shishan',
        'sweet_ending',
        'risk_alarm',
        'warm_date',
        'heart_confession',
        'rainy_melancholy',
      ]),
    );
    for (const bgmId of BGM_TRACK_IDS) {
      const meta = BGM_TRACK_MAP[bgmId];
      expect(meta.url).toBe(`./audio/bgm/${bgmId}.mp3`);
      const absPath = path.resolve(process.cwd(), 'public', meta.url.replace(/^\.\//, ''));
      expect(existsSync(absPath), `Missing BGM file: ${absPath}`).toBe(true);
      expect(statSync(absPath).size, `Empty BGM file: ${absPath}`).toBeGreaterThan(10000);
    }

    const usedOverrides = new Set<string>();
    for (const [sid, scene] of Object.entries(SCRIPT_REGISTRY)) {
      for (const node of scene.nodes) {
        if (typeof node.bgmOverride === 'string') {
          expect(
            BGM_TRACK_IDS.includes(node.bgmOverride as (typeof BGM_TRACK_IDS)[number]),
            `Unregistered bgmOverride "${node.bgmOverride}" at ${sid}:${node.id}`,
          ).toBe(true);
          usedOverrides.add(node.bgmOverride);
        }
      }
    }
    expect(usedOverrides.has('warm_date')).toBe(true);
    expect(usedOverrides.has('heart_confession')).toBe(true);
    expect(usedOverrides.has('rainy_melancholy')).toBe(true);

    // Static graph state-tracking BFS across ALL nodes from day0_prologue:d0_start:
    // activeBgmOverride must NEVER leak into any hub, ending, or across scene boundaries.
    const visited = new Set<string>();
    const queue: Array<{ sceneId: string; nodeId: string; bgm: string | null }> = [
      { sceneId: 'day0_prologue', nodeId: 'd0_start', bgm: null },
    ];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const scene = SCRIPT_REGISTRY[cur.sceneId];
      const node = scene?.nodes.find((n) => n.id === cur.nodeId);
      expect(node, `Missing node ${cur.sceneId}:${cur.nodeId}`).toBeDefined();
      if (!node) continue;

      let nextBgm = cur.bgm;
      if ('bgmOverride' in node) {
        if (typeof node.bgmOverride === 'string') nextBgm = node.bgmOverride;
        else if (node.bgmOverride === null) nextBgm = null;
      }

      if (node.type === 'hub') {
        expect(nextBgm, `bgmOverride leaked into hub at ${cur.sceneId}:${cur.nodeId}`).toBeNull();
      }
      if (node.type === 'ending') {
        expect(nextBgm, `bgmOverride leaked into ending at ${cur.sceneId}:${cur.nodeId}`).toBeNull();
        continue;
      }

      const key = `${cur.sceneId}:${cur.nodeId}|${nextBgm ?? ''}`;
      if (visited.has(key)) continue;
      visited.add(key);

      const edges: Array<[string, string]> = [];
      if (node.type === 'narration' || node.type === 'dialogue' || node.type === 'thinking') {
        if (node.nextNodeId) edges.push([node.nextSceneId ?? cur.sceneId, node.nextNodeId]);
      } else if (node.type === 'choice' || node.type === 'hub') {
        for (const opt of node.options) edges.push([opt.nextSceneId ?? cur.sceneId, opt.nextNodeId]);
      } else if (node.type === 'branch') {
        for (const r of node.rules) edges.push([r.nextSceneId ?? cur.sceneId, r.nextNodeId]);
        edges.push([node.fallbackSceneId ?? cur.sceneId, node.fallbackNodeId]);
      }

      for (const [ts, tn] of edges) {
        if (ts !== cur.sceneId) {
          const targetNode = SCRIPT_REGISTRY[ts]?.nodes.find((n) => n.id === tn);
          const clearsAtTarget = targetNode && 'bgmOverride' in targetNode && targetNode.bgmOverride === null;
          if (!clearsAtTarget) {
            expect(
              nextBgm,
              `bgmOverride "${nextBgm}" leaked across scene boundary ${cur.sceneId}:${cur.nodeId} -> ${ts}:${tn}`,
            ).toBeNull();
          }
        }
        queue.push({ sceneId: ts, nodeId: tn, bgm: nextBgm });
      }
    }

    // Global-intercept Bad Ends (risk_banned & bankrupt) must clear any active bgmOverride
    const midDateState = {
      ...createInitialGameState(),
      activeBgmOverride: 'warm_date',
    };
    const riskIntercept = resolveNodeTransition(
      midDateState,
      'day2_legacy_code',
      'd2_resolve_branch',
      SCRIPT_REGISTRY,
      { riskDelta: 100, setFlags: { tried_jailbreak_impersonate: true } },
    );
    expect(riskIntercept.node.type).toBe('ending');
    expect(riskIntercept.nextState.activeBgmOverride).toBeNull();

    const bankruptIntercept = resolveNodeTransition(
      { ...createInitialGameState(), activeBgmOverride: 'rainy_melancholy' },
      'day2_legacy_code',
      'd2_resolve_branch',
      SCRIPT_REGISTRY,
      { tokensDelta: -2000, setFlags: { bankrupt_outsource_overload: true } },
    );
    expect(bankruptIntercept.node.type).toBe('ending');
    expect(bankruptIntercept.nextState.activeBgmOverride).toBeNull();
  });

  it('hides choice consequences before selection, emits choice_result toast after selection, and supports clearAllPlayRecords', async () => {
    const React = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { ChoiceOverlay } = await import('../components/ChoiceOverlay');
    const { useGameStore } = await import('../store/useGameStore');

    // 1. ChoiceOverlay must NOT reveal opt.hint before the player selects
    const choiceScene = SCRIPT_REGISTRY.day0_prologue;
    const choiceNode = choiceScene.nodes.find((n) => n.id === 'd0_choice_feed');
    expect(choiceNode?.type).toBe('choice');
    if (choiceNode?.type === 'choice') {
      const markup = renderToStaticMarkup(
        React.createElement(ChoiceOverlay, {
          prompt: choiceNode.prompt,
          options: choiceNode.options,
          gameState: createInitialGameState(),
          onSelect: () => undefined,
        }),
      );
      expect(markup).toContain(choiceNode.options[0].text);
      expect(choiceNode.options[0].hint).toBeTruthy();
      expect(markup).not.toContain(choiceNode.options[0].hint!);
    }

    // 2. Selecting a choice reveals the exact outcome via choice_result toast afterwards
    useGameStore.getState().startNewGame();
    useGameStore.setState((s) => ({
      gameState: {
        ...s.gameState,
        currentSceneId: 'day0_prologue',
        currentNodeId: 'd0_choice_feed',
      },
      toasts: [],
    }));
    useGameStore.getState().selectChoice('d0_opt_rice');
    const toastsAfterChoice = useGameStore.getState().toasts;
    const resultToast = toastsAfterChoice.find((t) => t.kind === 'choice_result');
    expect(resultToast).toBeDefined();
    expect(resultToast?.title).toBe('选择结果');
    expect(resultToast?.subtitle).toContain('Token -60');
    expect(resultToast?.subtitle).toContain('大肥鱼 好感 +15');

    // 3. clearAllPlayRecords resets saves/unlocks/history while preserving audioSettings
    useGameStore.getState().updateAudioSettings({ masterVolume: 0.42, bgmMuted: true });
    useGameStore.getState().saveToSlot(1);
    useGameStore.getState().quickSave();
    useGameStore.setState((s) => ({
      unlockedEndings: ['ending_deepseek_rice'],
      unlockedCgs: ['cg_01', 'cg_07'],
      unlockedScenes: ['day0_prologue', 'day1_checkin'],
      knownReadNodeKeys: ['day0_prologue:d0_start'],
      historyLog: [
        ...s.historyLog,
        { id: 'test-log', speaker: 'narrator', speakerName: '旁白', text: '测试记录', day: 0 },
      ],
    }));

    useGameStore.getState().clearAllPlayRecords();
    const cleared = useGameStore.getState();
    expect(cleared.view).toBe('title');
    expect(cleared.saveSlots).toEqual({});
    expect(cleared.quickSaveSlot).toBeNull();
    expect(cleared.unlockedEndings).toEqual([]);
    expect(cleared.unlockedCgs).toEqual([]);
    expect(cleared.unlockedScenes).toEqual(['day0_prologue']);
    expect(cleared.knownReadNodeKeys).toEqual([]);
    expect(cleared.historyLog).toEqual([]);
    expect(cleared.gameState.day).toBe(0);
    expect(cleared.gameState.currentSceneId).toBe('day0_prologue');
    expect(cleared.audioSettings.masterVolume).toBe(0.42);
    expect(cleared.audioSettings.bgmMuted).toBe(true);
  });

  it('supports PC gamepad brand detection, fallback to Xbox, Nintendo swap, and vendor-matched inline glyph SSR', async () => {
    const React = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const {
      getGamepadDirection,
      diffPressedButtons,
      findBestDirectionalCandidate,
      detectGamepadBrand,
      getButtonIndexToAction,
      GAMEPAD_BINDINGS,
    } = await import('../engine/gamepadEngine');
    const { GamepadHelpModal } = await import('../components/GamepadHelpModal');
    const { TitleScreen } = await import('../components/TitleScreen');
    const { DialogueBox } = await import('../components/DialogueBox');

    // 1. D-Pad takes priority and left stick honors deadzone
    const emptyBtns = Array.from({ length: 16 }, () => ({ pressed: false }));
    expect(getGamepadDirection([0.1, -0.2], emptyBtns)).toBeNull();
    expect(getGamepadDirection([0.8, 0.1], emptyBtns)).toBe('right');
    expect(getGamepadDirection([0.0, -0.7], emptyBtns)).toBe('up');
    const dpadLeft = emptyBtns.map((b, i) => (i === 14 ? { pressed: true } : b));
    expect(getGamepadDirection([0.9, 0.0], dpadLeft)).toBe('left');

    // 2. Rising-edge button detection
    expect(diffPressedButtons([false, true, false], [true, true, true])).toEqual([0, 2]);
    expect(diffPressedButtons([true, false], [true, false])).toEqual([]);

    // 3. Spatial grid navigation prefers aligned row/col neighbor
    const current = { left: 100, top: 100, width: 120, height: 60 };
    const candidates = [
      { id: 'right-aligned', rect: { left: 260, top: 105, width: 120, height: 60 } },
      { id: 'right-diagonal', rect: { left: 240, top: 260, width: 120, height: 60 } },
      { id: 'down-aligned', rect: { left: 102, top: 210, width: 120, height: 60 } },
    ];
    expect(findBestDirectionalCandidate(current, candidates, 'right')?.id).toBe('right-aligned');
    expect(findBestDirectionalCandidate(current, candidates, 'down')?.id).toBe('down-aligned');
    expect(findBestDirectionalCandidate(current, candidates, 'up')).toBeNull();

    // 4. Vendor detection & fallback to Xbox for unknown controllers
    expect(detectGamepadBrand('Xbox 360 Controller (XInput STANDARD GAMEPAD)')).toBe('xbox');
    expect(detectGamepadBrand('DualSense Wireless Controller (Vendor: 054c Product: 0ce6)')).toBe('playstation');
    expect(detectGamepadBrand('Nintendo Switch Pro Controller (Vendor: 057e Product: 2009)')).toBe('nintendo');
    expect(detectGamepadBrand('Flydigi Vader Generic USB Gamepad')).toBe('xbox');
    expect(detectGamepadBrand('')).toBe('xbox');

    // 5. Nintendo physical A(1)/B(0) and X(3)/Y(2) mapping vs Xbox standard
    const xboxMap = getButtonIndexToAction('xbox');
    const nintendoMap = getButtonIndexToAction('nintendo');
    expect(xboxMap[0]).toBe('confirm');
    expect(xboxMap[1]).toBe('cancel');
    expect(nintendoMap[1]).toBe('confirm');
    expect(nintendoMap[0]).toBe('cancel');
    expect(nintendoMap[3]).toBe('log');
    expect(nintendoMap[2]).toBe('hide_ui');

    // 6. GamepadHelpModal, TitleScreen, and DialogueBox SSR vendor glyphs
    const helpHtml = renderToStaticMarkup(
      React.createElement(GamepadHelpModal, {
        open: true,
        connectedPadName: 'DualSense Wireless Controller',
        gamepadBrand: 'playstation',
        onClose: () => undefined,
      }),
    );
    expect(helpHtml).toContain('DualSense Wireless Controller');
    expect(helpHtml).toContain('data-gamepad-brand="playstation"');
    expect(helpHtml).toContain(GAMEPAD_BINDINGS[1].actionLabel);

    const titleUnknownFallbackHtml = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        hasAnySave: false,
        unlockedCount: 0,
        unlockedCgsCount: 0,
        connectedPadName: 'Unknown Generic USB Pad',
        gamepadBrand: 'xbox',
        onStartNew: () => undefined,
        onOpenLoad: () => undefined,
        onOpenCgGallery: () => undefined,
        onOpenFlowchart: () => undefined,
        onOpenGallery: () => undefined,
        onOpenAudio: () => undefined,
        onOpenGamepadHelp: () => undefined,
        onClearAllRecords: () => undefined,
      }),
    );
    expect(titleUnknownFallbackHtml).toContain('connected-gamepad-banner');
    expect(titleUnknownFallbackHtml).toContain('data-gamepad-brand="xbox"');
    expect(titleUnknownFallbackHtml).toContain('已接入手柄 · Xbox');

    const dialogueNsHtml = renderToStaticMarkup(
      React.createElement(DialogueBox, {
        nodeKey: 'day0_prologue:n1',
        speaker: 'deepseek',
        text: '测试 Switch 手柄按钮图案显示。',
        textSpeedMs: 0,
        autoPlay: false,
        skipMode: false,
        isNodeRead: false,
        hasVoice: true,
        hasQuickSave: false,
        gamepadBrand: 'nintendo',
        onToggleAuto: () => undefined,
        onToggleSkip: () => undefined,
        onStopSkip: () => undefined,
        onReplayVoice: () => undefined,
        onToggleHideUi: () => undefined,
        onQuickSave: () => undefined,
        onQuickLoad: () => undefined,
        onOpenLog: () => undefined,
        onOpenSave: () => undefined,
        onOpenLoad: () => undefined,
        onAdvance: () => undefined,
      }),
    );
    expect(dialogueNsHtml).toContain('data-gamepad-brand="nintendo"');
    expect(dialogueNsHtml).toContain('>ZL<');
    expect(dialogueNsHtml).toContain('>ZR<');
  });
});
