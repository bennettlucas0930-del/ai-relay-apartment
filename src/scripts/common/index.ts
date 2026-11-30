import { day0Prologue } from '../day0_prologue';
import { day1Checkin } from '../day1_checkin';
import { day2LegacyCode } from '../day2_legacy_code';
import { day3TinyDragon } from '../day3_tiny_dragon';
import { day4AntarcticaCrisis } from '../day4_antarctica_crisis';
import { day5FinaleRoutes } from '../day5_finale_routes';
import type { SceneScript } from '../../types/game';

/**
 * 共通线剧本分片目录（Phase 2 兼容层保留 Day 0-5 可玩，Phase 3 将扩写 Day 0-12 + 8 Hubs）
 */
export const COMMON_SCRIPTS: SceneScript[] = [
  day0Prologue,
  day1Checkin,
  day2LegacyCode,
  day3TinyDragon,
  day4AntarcticaCrisis,
  day5FinaleRoutes,
];
