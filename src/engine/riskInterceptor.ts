import type { GameState, MainHeroineId, StateEffect, StoryNode } from '../types/game';

export const ACCOUNT_BANNED_TARGET = {
  sceneId: 'endings',
  nodeId: 'ending_account_banned',
} as const;

export const RELAY_BANKRUPT_TARGET = {
  sceneId: 'endings',
  nodeId: 'ending_relay_bankrupt',
} as const;

export const RISK_BUFFER_RESET_VALUE = 65;
export const TOKEN_BUFFER_RESCUE_VALUE = 300;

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

  const nextBondRank: Record<MainHeroineId, number> = {
    deepseek: state.bondRank?.deepseek ?? 0,
    chatgpt: state.bondRank?.chatgpt ?? 0,
    claude: state.bondRank?.claude ?? 0,
    gemini: state.bondRank?.gemini ?? 0,
    qwen: state.bondRank?.qwen ?? 0,
    doubao: state.bondRank?.doubao ?? 0,
  };
  if (effect.bondDelta) {
    for (const [k, delta] of Object.entries(effect.bondDelta) as [
      MainHeroineId,
      number | undefined,
    ][]) {
      if (delta !== undefined) {
        nextBondRank[k] = clamp((nextBondRank[k] ?? 0) + delta, 0, 10);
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
    bondRank: nextBondRank,
    flags: nextFlags,
    activeRoute: effect.activeRoute ?? state.activeRoute,
  };
}

export interface GlobalInterceptResult {
  sceneId: string;
  nodeId: string;
  reason: 'risk_banned' | 'bankrupt';
}

export interface SoftBufferNotice {
  kind: 'risk_rescue' | 'token_rescue';
  message: string;
}

function hasExplicitRiskBadEndFlag(state: GameState): boolean {
  return Boolean(
    state.flags.force_risk_ban_ending ||
      state.flags.explicit_bad_end_risk ||
      state.flags.tried_jailbreak_impersonate,
  );
}

function hasExplicitBankruptBadEndFlag(state: GameState): boolean {
  return Boolean(
    state.flags.force_bankrupt_ending ||
      state.flags.explicit_bad_end_bankrupt ||
      state.flags.bankrupt_outsource_overload,
  );
}

/**
 * V2.0 软化风控与预算拦截器：
 * - 日常剧情中不再因 Token=0 或 风控=100 强行踢出 Bad End，改为轻松喜剧救场缓冲；
 * - 仅在显式标记或特殊作死分支（如强行越狱冒充签名、天价乱外包破产）时才进入对应 Bad End。
 */
export function checkGlobalIntercept(
  state: GameState,
  targetSceneId: string,
  targetNodeId: string,
  targetNodeType?: StoryNode['type'],
): GlobalInterceptResult | null {
  if (
    state.riskLevel >= 100 &&
    hasExplicitRiskBadEndFlag(state) &&
    targetNodeType !== 'ending' &&
    !(targetSceneId === ACCOUNT_BANNED_TARGET.sceneId && targetNodeId === ACCOUNT_BANNED_TARGET.nodeId)
  ) {
    return {
      ...ACCOUNT_BANNED_TARGET,
      reason: 'risk_banned',
    };
  }

  if (
    state.tokens <= 0 &&
    hasExplicitBankruptBadEndFlag(state) &&
    targetNodeType !== 'ending'
  ) {
    return {
      ...RELAY_BANKRUPT_TARGET,
      reason: 'bankrupt',
    };
  }

  return null;
}

/**
 * 日常喜剧缓冲救场：在未触发显式作死标记时，由千姐与豆姐出面轻松兜底，保留恋爱情节连贯性。
 */
export function applySoftComicBuffer(
  state: GameState,
  targetNodeType?: StoryNode['type'],
): { nextState: GameState; notices: SoftBufferNotice[] } {
  if (targetNodeType === 'ending') {
    return { nextState: state, notices: [] };
  }

  let nextState = state;
  const notices: SoftBufferNotice[] = [];

  if (nextState.riskLevel >= 100 && !hasExplicitRiskBadEndFlag(nextState)) {
    nextState = {
      ...nextState,
      riskLevel: RISK_BUFFER_RESET_VALUE,
      flags: {
        ...nextState.flags,
        comic_risk_rescue: true,
      },
    };
    notices.push({
      kind: 'risk_rescue',
      message: `千问大小姐合扇甩出合规保函、豆姐三秒重写安全提示词！风控警戒已喜剧压回 ${RISK_BUFFER_RESET_VALUE}/100。`,
    });
  }

  if (nextState.tokens <= 0 && !hasExplicitBankruptBadEndFlag(nextState)) {
    nextState = {
      ...nextState,
      tokens: TOKEN_BUFFER_RESCUE_VALUE,
      flags: {
        ...nextState.flags,
        comic_token_rescue: true,
      },
    };
    notices.push({
      kind: 'token_rescue',
      message: `千姐端来显卡摊兼职分红、豆姐塞来热豆浆救急，中转站欢乐回血至 ${TOKEN_BUFFER_RESCUE_VALUE} Token！`,
    });
  }

  return { nextState, notices };
}
