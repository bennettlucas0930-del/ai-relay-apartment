import { day0Prologue } from './day0_prologue';
import { day1Checkin } from './day1_checkin';
import { day2RiceAndFan } from './day2_rice_and_fan';
import { day3TinyDragon } from './day3_tiny_dragon';
import { day4MorningMarket } from './day4_morning_market';
import { hub1Events } from './hub1_events';
import { hub2Events } from './hub2_events';
import { day5FinaleRoutes } from '../day5_finale_routes';
import type { SceneScript } from '../../types/game';

/**
 * 共通线剧本分片目录（P3.1 已扩写 Day 0-4 + Hub #1–#2；保留 day5_finale_routes 作为临时衔接出口直至 P3.2）
 */
export const COMMON_SCRIPTS: SceneScript[] = [
  day0Prologue,
  day1Checkin,
  day2RiceAndFan,
  hub1Events,
  day3TinyDragon,
  day4MorningMarket,
  hub2Events,
  day5FinaleRoutes,
];
