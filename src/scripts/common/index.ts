import { day0Prologue } from './day0_prologue';
import { day1Checkin } from './day1_checkin';
import { day2RiceAndFan } from './day2_rice_and_fan';
import { day3TinyDragon } from './day3_tiny_dragon';
import { day4MorningMarket } from './day4_morning_market';
import { day5TyphoonBlackout } from './day5_typhoon_blackout';
import { day6SkybridgeSausage } from './day6_skybridge_sausage';
import { day7StargazingCat } from './day7_stargazing_cat';
import { day8DragonCrumble } from './day8_dragon_crumble';
import { day9DragonDessert } from './day9_dragon_dessert';
import { day10RainFestival } from './day10_rain_festival';
import { day11JealousHotpot } from './day11_jealous_hotpot';
import { day12ConfessionEve } from './day12_confession_eve';
import { hub1Events } from './hub1_events';
import { hub2Events } from './hub2_events';
import { hub3Events } from './hub3_events';
import { hub4Events } from './hub4_events';
import { hub5Events } from './hub5_events';
import { hub6Events } from './hub6_events';
import { hub7Events } from './hub7_events';
import { hub8Events } from './hub8_events';
import type { SceneScript } from '../../types/game';

/**
 * 共通线剧本分片目录（Day 0–12 + Hub #1–#8 完整闭环，无临时过渡节点）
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
  hub5Events,
  day8DragonCrumble,
  hub6Events,
  day9DragonDessert,
  day10RainFestival,
  hub7Events,
  day11JealousHotpot,
  hub8Events,
  day12ConfessionEve,
];
