import { describe, expect, it } from 'vitest';
import { evaluateCondition } from '../engine/conditionEvaluator';
import { applyStateEffect, checkGlobalIntercept } from '../engine/riskInterceptor';
import { resolveNodeTransition } from '../engine/storyRunner';
import { createInitialGameState, SCRIPT_REGISTRY } from '../scripts';

describe('Story Engine & Risk Interceptor', () => {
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
    expect(resolved.node.type).toBe('ending');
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

  it('verifies full Demo script graph connectivity and reachability of all 3+ core endings', () => {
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
        if (node.nextNodeId) {
          targets.push([node.nextSceneId ?? sceneId, node.nextNodeId]);
        }
      } else if (node.type === 'choice') {
        for (const opt of node.options) {
          targets.push([opt.nextSceneId ?? sceneId, opt.nextNodeId]);
        }
      } else if (node.type === 'branch') {
        for (const r of node.rules) {
          targets.push([r.nextSceneId ?? sceneId, r.nextNodeId]);
        }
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

    expect(reachedEndings.has('ending_deepseek_rice')).toBe(true);
    expect(reachedEndings.has('ending_team_overtime')).toBe(true);

    // Also verify risk_banned and bankrupt endings exist and are reachable via Day 2 risky choices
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
});
