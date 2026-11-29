import type { GameState, MainHeroineId, StateEffect, StoryNode } from '../types/game';

export const ACCOUNT_BANNED_TARGET = {
  sceneId: 'endings',
  nodeId: 'ending_account_banned',
} as const;

export const RELAY_BANKRUPT_TARGET = {
  sceneId: 'endings',
  nodeId: 'ending_relay_bankrupt',
} as const;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function applyStateEffect(state: GameState, effect?: StateEffect): GameState {
  if (!effect) {
    return state;
  }

  const nextAffection: Record<MainHeroineId, number> = { ...state.affection };
  if (effect.affectionDelta) {
    for (const [k, delta] of Object.entries(effect.affectionDelta) as [
      MainHeroineId,
      number | undefined,
    ][]) {
      if (delta !== undefined) {
        nextAffection[k] = clamp((nextAffection[k] ?? 0) + delta, 0, 100);
      }
    }
  }

  const nextFlags = effect.setFlags ? { ...state.flags, ...effect.setFlags } : state.flags;

  return {
    ...state,
    day: Math.max(0, state.day + (effect.dayDelta ?? 0)),
    timeSlot: effect.timeSlot ?? state.timeSlot,
    tokens: Math.max(0, state.tokens + (effect.tokensDelta ?? 0)),
    riskLevel: clamp(state.riskLevel + (effect.riskDelta ?? 0), 0, 100),
    affection: nextAffection,
    flags: nextFlags,
  };
}

export interface GlobalInterceptResult {
  sceneId: string;
  nodeId: string;
  reason: 'risk_banned' | 'bankrupt';
}

/**
 * 风控与预算全局拦截器：
 * - 最高优先级：riskLevel >= 100 立即截断当前流程并跳转《账号已被永久停用》Bad End。
 * - 次高优先级：tokens <= 0 且目标不是结局节点时，跳转《中转站倒闭》Bad End。
 */
export function checkGlobalIntercept(
  state: GameState,
  targetSceneId: string,
  targetNodeId: string,
  targetNodeType?: StoryNode['type'],
): GlobalInterceptResult | null {
  if (
    state.riskLevel >= 100 &&
    !(targetSceneId === ACCOUNT_BANNED_TARGET.sceneId && targetNodeId === ACCOUNT_BANNED_TARGET.nodeId)
  ) {
    return {
      ...ACCOUNT_BANNED_TARGET,
      reason: 'risk_banned',
    };
  }

  if (state.tokens <= 0 && targetNodeType !== 'ending') {
    return {
      ...RELAY_BANKRUPT_TARGET,
      reason: 'bankrupt',
    };
  }

  return null;
}
