import { evaluateCondition } from './conditionEvaluator';
import {
  applySoftComicBuffer,
  applyStateEffect,
  checkGlobalIntercept,
  type SoftBufferNotice,
} from './riskInterceptor';
import type {
  GameState,
  PhoneMessage,
  ScriptRegistry,
  StageActor,
  StateEffect,
  StoryNode,
} from '../types/game';

const MAX_BRANCH_HOPS = 12;

export interface ResolvedTransition {
  nextState: GameState;
  node: StoryNode;
  interceptedBy?: 'risk_banned' | 'bankrupt';
  softNotices: SoftBufferNotice[];
}

export function getNodeFromRegistry(
  registry: ScriptRegistry,
  sceneId: string,
  nodeId: string,
): { scene: ScriptRegistry[string]; node: StoryNode } {
  const scene = registry[sceneId];
  if (!scene) {
    throw new Error(`Unknown sceneId: ${sceneId}`);
  }
  const node = scene.nodes.find((n) => n.id === nodeId);
  if (!node) {
    throw new Error(`Unknown nodeId "${nodeId}" in scene "${sceneId}"`);
  }
  return { scene, node };
}

function pickWeightedRule(
  state: GameState,
  rules: Extract<StoryNode, { type: 'branch' }>['rules'],
  rng: () => number,
): { nextSceneId?: string; nextNodeId: string } | null {
  const eligible = rules.filter((r) => evaluateCondition(state, r.condition).ok);
  if (eligible.length === 0) {
    return null;
  }
  const totalWeight = eligible.reduce((acc, r) => acc + Math.max(0.01, r.weight ?? 1), 0);
  let cursor = rng() * totalWeight;
  for (const rule of eligible) {
    cursor -= Math.max(0.01, rule.weight ?? 1);
    if (cursor <= 0) {
      return rule;
    }
  }
  return eligible[eligible.length - 1];
}

function mergeUniqueStrings(list: string[] | undefined, item?: string | null): string[] {
  const base = list ? [...list] : [];
  if (item && !base.includes(item)) {
    base.push(item);
  }
  return base;
}

function mergeUnlockMessages(
  existing: PhoneMessage[] | undefined,
  incoming: PhoneMessage[] | undefined,
): PhoneMessage[] {
  const base = existing ? [...existing] : [];
  if (!incoming || incoming.length === 0) {
    return base;
  }
  const seen = new Set(base.map((m) => m.id));
  for (const msg of incoming) {
    if (!seen.has(msg.id)) {
      seen.add(msg.id);
      base.push({ ...msg, read: msg.read ?? false });
    }
  }
  return base;
}

export function resolveVisualUpdate(
  state: GameState,
  sceneId: string,
  node: StoryNode,
  registry: ScriptRegistry,
): {
  backgroundId: string;
  stageActors: StageActor[];
  day: number;
  activeCgId: string | null;
  activeBgmOverride: string | null;
  unlockedCgs: string[];
  unlockedScenes: string[];
  messages: PhoneMessage[];
} {
  const scene = registry[sceneId];
  let backgroundId = state.backgroundId;
  if ('backgroundId' in node && node.backgroundId) {
    backgroundId = node.backgroundId;
  } else if (scene && state.currentSceneId !== sceneId) {
    backgroundId = scene.defaultBackgroundId;
  }

  let stageActors: StageActor[] =
    'actors' in node && node.actors
      ? node.actors.map((actor) => ({ ...actor }))
      : state.stageActors.map((actor) => ({ ...actor }));

  // 自动同步单句 dialogue / thinking 的 expression 到舞台对应发言角色（兼容 chatgpt_mini 映射至 chatgpt 站位）
  if ((node.type === 'dialogue' || node.type === 'thinking') && node.expression) {
    const targetSpeaker = node.speaker;
    const exp = node.expression;
    stageActors = stageActors.map((actor) => {
      const matches =
        actor.characterId === targetSpeaker ||
        (targetSpeaker === 'chatgpt_mini' && actor.characterId === 'chatgpt');
      return matches ? { ...actor, expression: exp } : actor;
    });
  }

  // 处理全屏 CG 切入/退出/沿用规则
  let activeCgId: string | null = state.activeCgId ?? null;
  let unlockedCgs = state.unlockedCgs ? [...state.unlockedCgs] : [];
  if ('cgId' in node) {
    if (typeof node.cgId === 'string') {
      activeCgId = node.cgId;
      unlockedCgs = mergeUniqueStrings(unlockedCgs, node.cgId);
    } else if (node.cgId === null) {
      activeCgId = null;
    }
  }

  // 处理 BGM 覆盖规则（进入 ending 时默认清零，防止全局风控/破产拦截继承恋爱向 BGM）
  let activeBgmOverride: string | null = state.activeBgmOverride ?? null;
  if ('bgmOverride' in node) {
    if (typeof node.bgmOverride === 'string') {
      activeBgmOverride = node.bgmOverride;
    } else if (node.bgmOverride === null) {
      activeBgmOverride = null;
    }
  } else if (node.type === 'ending') {
    activeBgmOverride = null;
  }

  const unlockedScenes = mergeUniqueStrings(state.unlockedScenes, sceneId);
  const messages = mergeUnlockMessages(state.messages, node.unlockMessages);
  const day = scene ? Math.max(state.day, scene.day) : state.day;

  return {
    backgroundId,
    stageActors,
    day,
    activeCgId,
    activeBgmOverride,
    unlockedCgs,
    unlockedScenes,
    messages,
  };
}

/**
 * 解析一次节点推进或选项跳转，统一执行：
 * 1. StateEffect 结算（token/risk/affection/bond/flags）
 * 2. 软化风控拦截器校验（仅显式作死分支触发 Bad End，日常满风控/零 Token 触发喜剧缓冲救场）
 * 3. branch 条件或哈基米概率权重自动展开（带防死循环上限）
 * 4. 视觉/CG/BGM/私信状态同步
 */
export function resolveNodeTransition(
  prevState: GameState,
  targetSceneId: string,
  targetNodeId: string,
  registry: ScriptRegistry,
  pendingEffect?: StateEffect,
  rng: () => number = Math.random,
): ResolvedTransition {
  let workingState = applyStateEffect(prevState, pendingEffect);
  let curSceneId = targetSceneId;
  let curNodeId = targetNodeId;
  let interceptedBy: 'risk_banned' | 'bankrupt' | undefined;
  const softNotices: SoftBufferNotice[] = [];

  for (let hop = 0; hop < MAX_BRANCH_HOPS; hop += 1) {
    const { node } = getNodeFromRegistry(registry, curSceneId, curNodeId);
    const intercept = checkGlobalIntercept(workingState, curSceneId, curNodeId, node.type);
    if (intercept) {
      curSceneId = intercept.sceneId;
      curNodeId = intercept.nodeId;
      interceptedBy = intercept.reason;
      const redirected = getNodeFromRegistry(registry, curSceneId, curNodeId).node;
      const visuals = resolveVisualUpdate(workingState, curSceneId, redirected, registry);
      return {
        nextState: {
          ...workingState,
          ...visuals,
          currentSceneId: curSceneId,
          currentNodeId: curNodeId,
        },
        node: redirected,
        interceptedBy,
        softNotices,
      };
    }

    const buffered = applySoftComicBuffer(workingState, node.type);
    workingState = buffered.nextState;
    if (buffered.notices.length > 0) {
      softNotices.push(...buffered.notices);
    }

    if (node.type !== 'branch') {
      const visuals = resolveVisualUpdate(workingState, curSceneId, node, registry);
      return {
        nextState: {
          ...workingState,
          ...visuals,
          currentSceneId: curSceneId,
          currentNodeId: curNodeId,
        },
        node,
        interceptedBy,
        softNotices,
      };
    }

    if (node.mode === 'weighted_random') {
      const picked = pickWeightedRule(workingState, node.rules, rng);
      curSceneId = picked?.nextSceneId ?? node.fallbackSceneId ?? curSceneId;
      curNodeId = picked?.nextNodeId ?? node.fallbackNodeId;
    } else {
      const matched = node.rules.find((r) => evaluateCondition(workingState, r.condition).ok);
      curSceneId = matched?.nextSceneId ?? node.fallbackSceneId ?? curSceneId;
      curNodeId = matched?.nextNodeId ?? node.fallbackNodeId;
    }
  }

  throw new Error(`Exceeded max branch hops (${MAX_BRANCH_HOPS}) at ${curSceneId}:${curNodeId}`);
}
