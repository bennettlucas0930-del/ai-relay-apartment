import { endingsScript } from '../endings_script';
import { epilogueChatgpt } from './epilogue_chatgpt';
import { epilogueClaude } from './epilogue_claude';
import { epilogueDeepseek } from './epilogue_deepseek';
import { epilogueDoubao } from './epilogue_doubao';
import { epilogueGemini } from './epilogue_gemini';
import { epilogueQwen } from './epilogue_qwen';
import { epilogueTrueMiracle } from './epilogue_true_miracle';
import type { SceneScript } from '../../types/game';

/**
 * 恋人后日谈与全员合租奇迹终章分片目录（Phase 5：6 女主 Day 23–25 后日谈 + 全员奇迹线 + 17 结局）
 */
export const EPILOGUE_SCRIPTS: SceneScript[] = [
  epilogueDeepseek,
  epilogueChatgpt,
  epilogueClaude,
  epilogueGemini,
  epilogueQwen,
  epilogueDoubao,
  epilogueTrueMiracle,
  endingsScript,
];
