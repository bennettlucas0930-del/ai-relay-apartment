import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveEffectiveActorId } from '../components/Stage';
import { CG_BY_ID, CG_MANIFEST } from '../data/cgManifest';
import { CHARACTERS, HEROINE_IDS } from '../data/characters';
import { ENDINGS } from '../data/endings';
import { VOICE_MANIFEST } from '../data/voiceManifest';
import { evaluateCondition } from '../engine/conditionEvaluator';
import { applyStateEffect, checkGlobalIntercept } from '../engine/riskInterceptor';
import { resolveNodeTransition } from '../engine/storyRunner';
import { createInitialGameState, SCRIPT_REGISTRY } from '../scripts';

describe('Story Engine, Transformation & Offline Voice Pack', () => {
  it('evaluates token, risk, affection and flag conditions with reasons', () => {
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

  it('immediately intercepts to ending_account_banned when riskLevel reaches 100', () => {
    const state = { ...createInitialGameState(), riskLevel: 30 };
    const resolved = resolveNodeTransition(
      state,
      'day2_legacy_code',
      'd2_jailbreak_after',
      SCRIPT_REGISTRY,
      { riskDelta: 75 },
    );

    expect(resolved.nextState.riskLevel).toBe(100);
    expect(resolved.interceptedBy).toBe('risk_banned');
    expect(resolved.nextState.currentSceneId).toBe('endings');
    expect(resolved.nextState.currentNodeId).toBe('ending_account_banned');
  });

  it('intercepts to ending_relay_bankrupt when tokens drop to 0', () => {
    const state = { ...createInitialGameState(), tokens: 100 };
    const next = applyStateEffect(state, { tokensDelta: -300 });
    expect(next.tokens).toBe(0);

    const intercept = checkGlobalIntercept(next, 'day2_legacy_code', 'd2_resolve_branch', 'branch');
    expect(intercept?.reason).toBe('bankrupt');
    expect(intercept?.nodeId).toBe('ending_relay_bankrupt');
  });

  it('resolves Gemini weighted_random dual states across seeded rng values', () => {
    const base = createInitialGameState();
    const hiss = resolveNodeTransition(base, 'day1_checkin', 'd1_gemini_roll', SCRIPT_REGISTRY, undefined, () => 0.1);
    const scholar = resolveNodeTransition(base, 'day1_checkin', 'd1_gemini_roll', SCRIPT_REGISTRY, undefined, () => 0.9);
    expect(hiss.nextState.currentNodeId).toBe('d1_gemini_hiss');
    expect(scholar.nextState.currentNodeId).toBe('d1_gemini_scholar');
  });

  it('verifies full Day 0-5 script graph connectivity and reachability of all 7 endings', () => {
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
      } else if (node.type === 'choice') {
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

    // Verify 2 global bad endings are reachable via intercepts
    const riskBanCheck = resolveNodeTransition(
      { ...createInitialGameState(), riskLevel: 30 },
      'day2_legacy_code',
      'd2_jailbreak_after',
      SCRIPT_REGISTRY,
      { riskDelta: 85 },
    );
    expect(riskBanCheck.nextState.currentNodeId).toBe('ending_account_banned');

    const bankruptCheck = resolveNodeTransition(
      { ...createInitialGameState(), tokens: 1000 },
      'day2_legacy_code',
      'd2_resolve_branch',
      SCRIPT_REGISTRY,
      { tokensDelta: -2000 },
    );
    expect(bankruptCheck.nextState.currentNodeId).toBe('ending_relay_bankrupt');
  });

  it('verifies every dialogue/thinking AI-girl line has a generated offline .ogg voice file', () => {
    const spokenKeys: string[] = [];
    for (const [sceneId, scene] of Object.entries(SCRIPT_REGISTRY)) {
      for (const node of scene.nodes) {
        if ((node.type === 'dialogue' || node.type === 'thinking') && node.speaker !== 'player') {
          spokenKeys.push(`${sceneId}:${node.id}`);
        }
      }
    }
    expect(spokenKeys.length).toBeGreaterThan(25);
    for (const key of spokenKeys) {
      const relUrl = VOICE_MANIFEST[key];
      expect(relUrl, `Missing voiceManifest entry for ${key}`).toBeTruthy();
      const absPath = path.resolve(process.cwd(), 'public', relUrl.replace(/^\.\//, ''));
      expect(existsSync(absPath), `Missing .ogg file: ${absPath}`).toBe(true);
    }
  });

  it('verifies Phase 1 6-heroine roster, official qwen/doubao specs, expressions, and 19 CG assets on disk', () => {
    expect(HEROINE_IDS).toEqual(['deepseek', 'chatgpt', 'claude', 'gemini', 'qwen', 'doubao']);

    const init = createInitialGameState();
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
      }
    }

    expect(CHARACTERS.qwen.role).toBe('main_heroine');
    expect(CHARACTERS.doubao.role).toBe('main_heroine');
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
});
