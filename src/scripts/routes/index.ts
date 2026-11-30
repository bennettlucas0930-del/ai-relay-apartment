import { day13ConfessionFork } from './day13_confession_fork';
import { routeChatgpt } from './chatgpt_route';
import { routeClaude } from './claude_route';
import { routeDeepseek } from './deepseek_route';
import { routeGemini } from './gemini_route';
import type { SceneScript } from '../../types/game';

/**
 * 个人恋爱线剧本分片目录（Phase 4：已实装 Day 13 天台分歧 + DeepSeek/ChatGPT/Claude/Gemini Day 14-22 个人线）
 */
export const ROUTE_SCRIPTS: SceneScript[] = [
  day13ConfessionFork,
  routeDeepseek,
  routeChatgpt,
  routeClaude,
  routeGemini,
];
