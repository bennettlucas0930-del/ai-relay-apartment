export type MainHeroineId = 'deepseek' | 'chatgpt' | 'claude' | 'gemini' | 'qwen' | 'doubao';
export type SupportNpcId = 'grok' | 'kimi';
export type TransformedFormId = 'chatgpt_mini';
export type CharacterId = MainHeroineId | SupportNpcId | TransformedFormId | 'narrator' | 'player';

export type ExpressionId =
  | 'normal'
  | 'happy'
  | 'smug'
  | 'panic'
  | 'shy'
  | 'angry'
  | 'sad'
  | 'sleepy'
  | 'hissing'
  | 'scholar'
  | 'strict';

export type StageSlot = 'left' | 'center' | 'right';
export type RendererMode = 'stylized_svg' | 'static_png' | 'live2d';
export type TimeSlot = 'midnight' | 'morning' | 'afternoon' | 'evening';

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  alias: string;
  role: 'main_heroine' | 'sub_heroine' | 'support_npc' | 'system';
  accentColor: string;
  badgeText: string;
  signatureProp: string;
  bio: string;
  catchphrases: string[];
  rendererMode: RendererMode;
  assets?: {
    pngByExpression?: Partial<Record<ExpressionId, string>>;
    live2dModelUrl?: string;
  };
}

export interface StageActor {
  characterId: CharacterId;
  slot: StageSlot;
  expression: ExpressionId;
}

export interface GameState {
  day: number;
  timeSlot: TimeSlot;
  tokens: number;
  riskLevel: number;
  affection: Record<MainHeroineId, number>;
  flags: Record<string, boolean>;
  currentSceneId: string;
  currentNodeId: string;
  backgroundId: string;
  stageActors: StageActor[];
}

export interface ConditionSpec {
  tokensMin?: number;
  tokensMax?: number;
  riskLevelMin?: number;
  riskLevelMax?: number;
  affectionMin?: Partial<Record<MainHeroineId, number>>;
  requiredFlags?: string[];
  forbiddenFlags?: string[];
}

export interface StateEffect {
  tokensDelta?: number;
  riskDelta?: number;
  affectionDelta?: Partial<Record<MainHeroineId, number>>;
  setFlags?: Record<string, boolean>;
  dayDelta?: number;
  timeSlot?: TimeSlot;
}

export interface ChoiceOption {
  id: string;
  text: string;
  hint?: string;
  condition?: ConditionSpec;
  disabledReason?: string;
  effect?: StateEffect;
  nextNodeId: string;
  nextSceneId?: string;
}

export interface BranchRule {
  condition?: ConditionSpec;
  weight?: number;
  nextNodeId: string;
  nextSceneId?: string;
}

export type StoryNode =
  | {
      id: string;
      type: 'narration';
      text: string;
      backgroundId?: string;
      actors?: StageActor[];
      effect?: StateEffect;
      nextNodeId?: string;
      nextSceneId?: string;
    }
  | {
      id: string;
      type: 'dialogue';
      speaker: CharacterId;
      expression?: ExpressionId;
      text: string;
      backgroundId?: string;
      actors?: StageActor[];
      effect?: StateEffect;
      nextNodeId?: string;
      nextSceneId?: string;
    }
  | {
      id: string;
      type: 'thinking';
      speaker: 'deepseek';
      durationSec: number;
      thought: string;
      replyText: string;
      expression?: ExpressionId;
      backgroundId?: string;
      actors?: StageActor[];
      effect?: StateEffect;
      nextNodeId?: string;
      nextSceneId?: string;
    }
  | {
      id: string;
      type: 'choice';
      prompt: string;
      speaker?: CharacterId;
      backgroundId?: string;
      actors?: StageActor[];
      options: ChoiceOption[];
    }
  | {
      id: string;
      type: 'branch';
      mode: 'first_match' | 'weighted_random';
      rules: BranchRule[];
      fallbackNodeId: string;
      fallbackSceneId?: string;
    }
  | {
      id: string;
      type: 'ending';
      endingId: string;
      category: 'true' | 'good' | 'bad';
      title: string;
      subtitle: string;
      summary: string;
      backgroundId?: string;
      actors?: StageActor[];
    };

export interface SceneScript {
  id: string;
  chapterTitle: string;
  day: number;
  defaultBackgroundId: string;
  entryNodeId: string;
  nodes: StoryNode[];
}

export type ScriptRegistry = Record<string, SceneScript>;

export interface LogEntry {
  id: string;
  speaker: CharacterId;
  speakerName: string;
  text: string;
  thought?: string;
  thoughtDurationSec?: number;
  day: number;
}

export interface SaveSlot {
  slotId: number;
  savedAt: string;
  chapterTitle: string;
  previewText: string;
  gameState: GameState;
  historyLog: LogEntry[];
}

export interface EndingMeta {
  id: string;
  category: 'true' | 'good' | 'bad';
  title: string;
  subtitle: string;
  hint: string;
}
