import { day0Prologue } from './day0_prologue';
import { day1Checkin } from './day1_checkin';
import { day2LegacyCode } from './day2_legacy_code';
import { endingsScript } from './endings_script';
import type { GameState, ScriptRegistry } from '../types/game';

/**
 * 剧本注册表：
 * 后续扩充 Day 3 ~ Day 24（10h+ 主线与四女主个人线）仅需在此注册新章节文件，无需改动引擎代码。
 */
export const SCRIPT_REGISTRY: ScriptRegistry = {
  [day0Prologue.id]: day0Prologue,
  [day1Checkin.id]: day1Checkin,
  [day2LegacyCode.id]: day2LegacyCode,
  [endingsScript.id]: endingsScript,
};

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
    },
    flags: {},
    currentSceneId: 'day0_prologue',
    currentNodeId: 'd0_start',
    backgroundId: 'midnight_room',
    stageActors: [],
  };
}
