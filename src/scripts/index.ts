import { COMMON_SCRIPTS } from './common';
import { EPILOGUE_SCRIPTS } from './epilogues';
import { ROUTE_SCRIPTS } from './routes';
import type { GameState, SceneScript, ScriptRegistry } from '../types/game';

const ALL_SCENES: SceneScript[] = [
  ...COMMON_SCRIPTS,
  ...ROUTE_SCRIPTS,
  ...EPILOGUE_SCRIPTS,
];

/**
 * 剧本注册表：引擎与剧本彻底分离，按 common / routes / epilogues 分目录汇总。
 */
export const SCRIPT_REGISTRY: ScriptRegistry = Object.fromEntries(
  ALL_SCENES.map((scene) => [scene.id, scene]),
);

export function createInitialGameState(): GameState {
  return {
    day: 0,
    timeSlot: 'midnight',
    tokens: 1000,
    riskLevel: 18,
    affection: {
      deepseek: 10,
      chatgpt: 5,
      claude: 5,
      gemini: 5,
      qwen: 5,
      doubao: 5,
    },
    bondRank: {
      deepseek: 0,
      chatgpt: 0,
      claude: 0,
      gemini: 0,
      qwen: 0,
      doubao: 0,
    },
    flags: {},
    currentSceneId: 'day0_prologue',
    currentNodeId: 'd0_start',
    backgroundId: 'midnight_room',
    stageActors: [],
    activeCgId: null,
    activeBgmOverride: null,
    unlockedCgs: [],
    unlockedScenes: ['day0_prologue'],
    messages: [],
    activeRoute: 'common',
    readNodeKeys: [],
  };
}
