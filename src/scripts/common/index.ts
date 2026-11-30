import { day0Prologue } from './day0_prologue';
import { day1Checkin } from './day1_checkin';
import { day2RiceAndFan } from './day2_rice_and_fan';
import { day3TinyDragon } from './day3_tiny_dragon';
import { day4MorningMarket } from './day4_morning_market';
import { day5TyphoonBlackout } from './day5_typhoon_blackout';
import { day6SkybridgeSausage } from './day6_skybridge_sausage';
import { day7StargazingCat } from './day7_stargazing_cat';
import { day8DragonCrumble } from './day8_dragon_crumble';
import { hub1Events } from './hub1_events';
import { hub2Events } from './hub2_events';
import { hub3Events } from './hub3_events';
import { hub4Events } from './hub4_events';
import { hub5Events } from './hub5_events';
import { day5FinaleRoutes } from '../day5_finale_routes';
import type { SceneScript } from '../../types/game';

/**
 * 共通线剧本分片目录（P3.2 已扩写 Day 0-8 + Hub #1–#5；保留 day5_finale_routes 作为临时衔接出口直至 P3.3）
 */
export const COMMON_SCRIPTS: SceneScript[] = [
  day0Prologue,
  day1Checkin,
  day2RiceAndFan,
  hub1Events,
  day3TinyDragon,
  day4MorningMarket,
  hub2Events,
  day5TyphoonBlackout,
  hub3Events,
  day6SkybridgeSausage,
  hub4Events,
  day7StargazingCat,
  day8DragonCrumble,
  hub5Events,
  day5FinaleRoutes,
];
