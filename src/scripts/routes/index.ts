import { day13ConfessionFork } from './day13_confession_fork';
import { routeChatgpt } from './chatgpt_route';
import { routeClaude } from './claude_route';
import { routeDeepseek } from './deepseek_route';
import { routeDoubao } from './doubao_route';
import { routeGemini } from './gemini_route';
import { routeQwen } from './qwen_route';
import type { SceneScript } from '../../types/game';

/**
 * 个人恋爱线剧本分片目录（Phase 4 完成：Day 13 天台分歧 + 6 大女主 Day 14-22 全部个人线）
 */
export const ROUTE_SCRIPTS: SceneScript[] = [
  day13ConfessionFork,
  routeDeepseek,
  routeChatgpt,
  routeClaude,
  routeGemini,
  routeQwen,
  routeDoubao,
];
