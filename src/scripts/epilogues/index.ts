import { endingsScript } from '../endings_script';
import { epilogueChatgpt } from './epilogue_chatgpt';
import { epilogueClaude } from './epilogue_claude';
import { epilogueDeepseek } from './epilogue_deepseek';
import { epilogueDoubao } from './epilogue_doubao';
import { epilogueGemini } from './epilogue_gemini';
import { epilogueQwen } from './epilogue_qwen';
import type { SceneScript } from '../../types/game';

/**
 * 恋人后日谈与结局汇流分片目录（Phase 5.1：6 女主 Day 23–25 后日谈 + 12 True/Good 结局）
 */
export const EPILOGUE_SCRIPTS: SceneScript[] = [
  epilogueDeepseek,
  epilogueChatgpt,
  epilogueClaude,
  epilogueGemini,
  epilogueQwen,
  epilogueDoubao,
  endingsScript,
];
