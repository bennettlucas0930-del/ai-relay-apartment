import { evaluateCondition } from './conditionEvaluator';
import { applyStateEffect, checkGlobalIntercept } from './riskInterceptor';
import type {
  GameState,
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

function resolveVisualUpdate(
  state: GameState,
  sceneId: string,
  node: StoryNode,
  registry: ScriptRegistry,
): { backgroundId: string; stageActors: StageActor[]; day: number } {
  const scene = registry[sceneId];
  let backgroundId = state.backgroundId;
  if ('backgroundId' in node && node.backgroundId) {
    backgroundId = node.backgroundId;
  } else if (scene && state.currentSceneId !== sceneId) {
    backgroundId = scene.defaultBackgroundId;
  }

  let stageActors = state.stageActors;
  if ('actors' in node && node.actors) {
    stageActors = node.actors;
  }

  const day = scene ? Math.max(state.day, scene.day) : state.day;
  return { backgroundId, stageActors, day };
}

/**
 * 解析一次节点推进或选项跳转，统一执行：
 * 1. StateEffect 结算（token/risk/affection/flags）
 * 2. 风控全局拦截器校验（riskLevel >= 100 优先截断）
 * 3. branch 条件或哈基米概率权重自动展开（带防死循环上限）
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
      };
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
