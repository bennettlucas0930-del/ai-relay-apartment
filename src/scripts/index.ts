import { day0Prologue } from './day0_prologue';
import { day1Checkin } from './day1_checkin';
import { day2LegacyCode } from './day2_legacy_code';
import { day3TinyDragon } from './day3_tiny_dragon';
import { day4AntarcticaCrisis } from './day4_antarctica_crisis';
import { day5FinaleRoutes } from './day5_finale_routes';
import { endingsScript } from './endings_script';
import type { GameState, ScriptRegistry } from '../types/game';

/**
 * 剧本注册表（Day 0 ~ Day 5 + 7 个完整结局）：
 * 引擎与剧本彻底分离，后续继续追加 DLC/番外章节仅需在此注册新文件。
 */
export const SCRIPT_REGISTRY: ScriptRegistry = {
  [day0Prologue.id]: day0Prologue,
  [day1Checkin.id]: day1Checkin,
  [day2LegacyCode.id]: day2LegacyCode,
  [day3TinyDragon.id]: day3TinyDragon,
  [day4AntarcticaCrisis.id]: day4AntarcticaCrisis,
  [day5FinaleRoutes.id]: day5FinaleRoutes,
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
      qwen: 5,
      doubao: 5,
    },
    flags: {},
    currentSceneId: 'day0_prologue',
    currentNodeId: 'd0_start',
    backgroundId: 'midnight_room',
    stageActors: [],
  };
}
