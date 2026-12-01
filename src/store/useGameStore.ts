import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BACKGROUNDS } from '../data/backgrounds';
import { CHARACTERS, HEROINE_IDS } from '../data/characters';
import {
  DEFAULT_AUDIO_SETTINGS,
  type AudioChannelSettings,
} from '../engine/audioManager';
import {
  detectGamepadBrand,
  formatGamepadShortName,
  getGamepadBrandLabel,
  type GamepadBrand,
} from '../engine/gamepadEngine';
import type { SoftBufferNotice } from '../engine/riskInterceptor';
import {
  getNodeFromRegistry,
  resolveNodeTransition,
  resolveVisualUpdate,
} from '../engine/storyRunner';
import { createInitialGameState, SCRIPT_REGISTRY } from '../scripts';
import type {
  ActiveRouteId,
  ChoiceOption,
  GameState,
  LogEntry,
  MainHeroineId,
  PhoneMessage,
  SaveSlot,
  ScriptRegistry,
  StageActor,
  StateEffect,
  StoryNode,
  TimeSlot,
} from '../types/game';

export const TOTAL_SAVE_SLOTS = 18;

export interface GameToastItem {
  id: string;
  kind: 'affection' | 'bond' | 'rescue' | 'message' | 'choice_result' | 'gamepad';
  heroineId?: MainHeroineId;
  title: string;
  subtitle?: string;
}

interface GameStoreState {
  view: 'title' | 'game';
  gameState: GameState;
  historyLog: LogEntry[];
  saveSlots: Record<number, SaveSlot>;
  quickSaveSlot: SaveSlot | null;
  unlockedEndings: string[];
  unlockedCgs: string[];
  unlockedScenes: string[];
  knownReadNodeKeys: string[];
  autoPlay: boolean;
  skipMode: boolean;
  textSpeedMs: number;
  audioSettings: AudioChannelSettings;
  lastInterceptReason: 'risk_banned' | 'bankrupt' | null;
  toasts: GameToastItem[];

  getCurrentNode: () => StoryNode;
  isCurrentNodeRead: () => boolean;
  setView: (view: 'title' | 'game') => void;
  startNewGame: () => void;
  clearAllPlayRecords: () => void;
  notifyGamepadConnected: (padName: string, brand?: GamepadBrand) => void;
  advance: () => void;
  selectChoice: (optionId: string) => void;
  selectHubOption: (optionId: string) => void;
  jumpToScene: (sceneId: string, nodeId?: string) => boolean;
  saveToSlot: (slotId: number) => void;
  loadFromSlot: (slotId: number) => boolean;
  deleteSlot: (slotId: number) => void;
  quickSave: () => void;
  quickLoad: () => boolean;
  markMessageRead: (messageId: string) => void;
  markAllMessagesRead: () => void;
  dismissToast: (toastId: string) => void;
  toggleAuto: () => void;
  toggleSkip: () => void;
  stopSkip: () => void;
  stopPlaybackModes: () => void;
  setTextSpeedMs: (ms: number) => void;
  updateAudioSettings: (patch: Partial<AudioChannelSettings>) => void;
}

function makeHeroineRecord(
  raw: unknown,
  defaultVal: number,
): Record<MainHeroineId, number> {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out = {} as Record<MainHeroineId, number>;
  for (const hid of HEROINE_IDS) {
    const v = src[hid];
    out[hid] = typeof v === 'number' && Number.isFinite(v) ? v : defaultVal;
  }
  return out;
}

/**
 * V1.0 -> V2.0 存档归一化容错：
 * - 自动补齐千问/豆包默认好感 5、羁绊等级 0、CG/场景/私信/已读状态
 * - 若旧存档指向已重命名/不存在的 sceneId 或 nodeId，安全回退至入口而不崩溃
 */
export function normalizeLegacyGameState(
  rawState: unknown,
  registry: ScriptRegistry = SCRIPT_REGISTRY,
): GameState {
  const base = createInitialGameState();
  const src = (rawState && typeof rawState === 'object' ? rawState : {}) as Record<string, unknown>;

  const rawSceneId = typeof src.currentSceneId === 'string' ? src.currentSceneId : base.currentSceneId;
  const sceneExists = Boolean(registry[rawSceneId]);
  const safeSceneId = sceneExists ? rawSceneId : base.currentSceneId;
  const targetScene = registry[safeSceneId];

  const rawNodeId = typeof src.currentNodeId === 'string' ? src.currentNodeId : base.currentNodeId;
  const nodeExists = Boolean(targetScene?.nodes.some((n) => n.id === rawNodeId));
  const safeNodeId = nodeExists
    ? rawNodeId
    : targetScene?.entryNodeId ?? base.currentNodeId;

  const rawBgId = typeof src.backgroundId === 'string' ? src.backgroundId : '';
  const safeBgId = BACKGROUNDS[rawBgId]
    ? rawBgId
    : targetScene?.defaultBackgroundId ?? base.backgroundId;

  const rawAffection = makeHeroineRecord(src.affection, 5);
  if (typeof (src.affection as Record<string, unknown> | undefined)?.deepseek !== 'number') {
    rawAffection.deepseek = base.affection.deepseek;
  }

  const rawBondRank = makeHeroineRecord(src.bondRank, 0);
  const rawFlags =
    src.flags && typeof src.flags === 'object'
      ? { ...(src.flags as Record<string, boolean>) }
      : {};

  const rawActors = Array.isArray(src.stageActors)
    ? (src.stageActors as StageActor[])
    : [];

  const unlockedCgs = Array.isArray(src.unlockedCgs)
    ? Array.from(new Set(src.unlockedCgs.filter((x): x is string => typeof x === 'string')))
    : [];

  const unlockedScenesRaw = Array.isArray(src.unlockedScenes)
    ? src.unlockedScenes.filter((x): x is string => typeof x === 'string')
    : [];
  if (!unlockedScenesRaw.includes(safeSceneId)) {
    unlockedScenesRaw.push(safeSceneId);
  }

  const messages: PhoneMessage[] = Array.isArray(src.messages)
    ? (src.messages as PhoneMessage[]).filter(
        (m) => m && typeof m.id === 'string' && typeof m.text === 'string',
      )
    : [];

  const readNodeKeys = Array.isArray(src.readNodeKeys)
    ? Array.from(new Set(src.readNodeKeys.filter((x): x is string => typeof x === 'string')))
    : [];

  const validRoutes: ActiveRouteId[] = [...HEROINE_IDS, 'common', 'true_harem'];
  const activeRoute =
    typeof src.activeRoute === 'string' && validRoutes.includes(src.activeRoute as ActiveRouteId)
      ? (src.activeRoute as ActiveRouteId)
      : 'common';

  return {
    day: typeof src.day === 'number' && Number.isFinite(src.day) ? Math.max(0, src.day) : base.day,
    timeSlot:
      src.timeSlot === 'midnight' ||
      src.timeSlot === 'morning' ||
      src.timeSlot === 'afternoon' ||
      src.timeSlot === 'evening'
        ? src.timeSlot
        : base.timeSlot,
    tokens: typeof src.tokens === 'number' && Number.isFinite(src.tokens) ? Math.max(0, src.tokens) : base.tokens,
    riskLevel:
      typeof src.riskLevel === 'number' && Number.isFinite(src.riskLevel)
        ? Math.max(0, Math.min(100, src.riskLevel))
        : base.riskLevel,
    affection: rawAffection,
    bondRank: rawBondRank,
    flags: rawFlags,
    currentSceneId: safeSceneId,
    currentNodeId: safeNodeId,
    backgroundId: safeBgId,
    stageActors: rawActors,
    activeCgId: typeof src.activeCgId === 'string' ? src.activeCgId : null,
    activeBgmOverride: typeof src.activeBgmOverride === 'string' ? src.activeBgmOverride : null,
    unlockedCgs,
    unlockedScenes: Array.from(new Set(unlockedScenesRaw)),
    messages,
    activeRoute,
    readNodeKeys,
  };
}

function normalizeSaveSlot(rawSlot: unknown, fallbackSlotId: number): SaveSlot | null {
  if (!rawSlot || typeof rawSlot !== 'object') return null;
  const s = rawSlot as Record<string, unknown>;
  const gameState = normalizeLegacyGameState(s.gameState);
  const historyLog = Array.isArray(s.historyLog) ? (s.historyLog as LogEntry[]) : [];
  return {
    slotId: typeof s.slotId === 'number' ? s.slotId : fallbackSlotId,
    savedAt: typeof s.savedAt === 'string' ? s.savedAt : '旧版存档',
    chapterTitle:
      typeof s.chapterTitle === 'string'
        ? s.chapterTitle
        : SCRIPT_REGISTRY[gameState.currentSceneId]?.chapterTitle ?? gameState.currentSceneId,
    previewText: typeof s.previewText === 'string' ? s.previewText : '',
    gameState,
    historyLog,
  };
}

export function migratePersistedStore(
  persistedState: unknown,
  _version: number,
): Record<string, unknown> {
  const src = (persistedState && typeof persistedState === 'object' ? persistedState : {}) as Record<
    string,
    unknown
  >;

  const rawSlots =
    src.saveSlots && typeof src.saveSlots === 'object'
      ? (src.saveSlots as Record<string, unknown>)
      : {};
  const saveSlots: Record<number, SaveSlot> = {};
  const extraUnlockedCgs = new Set<string>(
    Array.isArray(src.unlockedCgs)
      ? src.unlockedCgs.filter((x): x is string => typeof x === 'string')
      : [],
  );
  const extraUnlockedScenes = new Set<string>(
    Array.isArray(src.unlockedScenes)
      ? src.unlockedScenes.filter((x): x is string => typeof x === 'string')
      : ['day0_prologue'],
  );

  for (const [key, val] of Object.entries(rawSlots)) {
    const slotNum = Number(key);
    if (!Number.isFinite(slotNum)) continue;
    const normalized = normalizeSaveSlot(val, slotNum);
    if (normalized) {
      saveSlots[slotNum] = normalized;
      normalized.gameState.unlockedCgs.forEach((cg) => extraUnlockedCgs.add(cg));
      normalized.gameState.unlockedScenes.forEach((sc) => extraUnlockedScenes.add(sc));
    }
  }

  const quickSaveSlot = src.quickSaveSlot
    ? normalizeSaveSlot(src.quickSaveSlot, 0)
    : null;

  return {
    saveSlots,
    quickSaveSlot,
    unlockedEndings: Array.isArray(src.unlockedEndings)
      ? Array.from(new Set(src.unlockedEndings.filter((x): x is string => typeof x === 'string')))
      : [],
    unlockedCgs: Array.from(extraUnlockedCgs),
    unlockedScenes: Array.from(extraUnlockedScenes),
    knownReadNodeKeys: Array.isArray(src.knownReadNodeKeys)
      ? Array.from(new Set(src.knownReadNodeKeys.filter((x): x is string => typeof x === 'string')))
      : [],
    textSpeedMs:
      typeof src.textSpeedMs === 'number' && Number.isFinite(src.textSpeedMs)
        ? src.textSpeedMs
        : 24,
    audioSettings: {
      ...DEFAULT_AUDIO_SETTINGS,
      ...(src.audioSettings && typeof src.audioSettings === 'object'
        ? (src.audioSettings as Partial<AudioChannelSettings>)
        : {}),
    },
  };
}

function buildLogEntry(node: StoryNode, day: number): LogEntry | null {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  if (node.type === 'narration') {
    return {
      id,
      speaker: 'narrator',
      speakerName: '旁白',
      text: node.text,
      day,
    };
  }
  if (node.type === 'dialogue') {
    const ch = CHARACTERS[node.speaker];
    return {
      id,
      speaker: node.speaker,
      speakerName: ch ? `${ch.name} (${ch.alias.split(' / ')[0]})` : node.speaker,
      text: node.text,
      day,
    };
  }
  if (node.type === 'thinking') {
    const ch = CHARACTERS[node.speaker];
    return {
      id,
      speaker: node.speaker,
      speakerName: ch ? `${ch.name} (${ch.alias.split(' / ')[0]})` : node.speaker,
      text: node.replyText,
      thought: node.thought,
      thoughtDurationSec: node.durationSec,
      day,
    };
  }
  return null;
}

function getPreviewText(node: StoryNode): string {
  if (node.type === 'narration' || node.type === 'dialogue') return node.text.slice(0, 44);
  if (node.type === 'thinking') return node.replyText.slice(0, 44);
  if (node.type === 'choice') return `[分支选择] ${node.prompt.slice(0, 36)}`;
  if (node.type === 'hub') return `[自由活动] ${node.title.slice(0, 36)}`;
  if (node.type === 'ending') return `[结局] ${node.title}`;
  return '';
}

function collectToasts(
  effect: StateEffect | undefined,
  softNotices: SoftBufferNotice[],
  newMessagesCount: number,
): GameToastItem[] {
  const items: GameToastItem[] = [];
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  if (effect?.affectionDelta) {
    for (const [hid, delta] of Object.entries(effect.affectionDelta) as [
      MainHeroineId,
      number | undefined,
    ][]) {
      if (delta && delta > 0) {
        const ch = CHARACTERS[hid];
        const shortName = ch ? ch.alias.split(' / ')[0] : hid;
        items.push({
          id: `${stamp}-aff-${hid}`,
          kind: 'affection',
          heroineId: hid,
          title: `${shortName} 好感 +${delta}`,
          subtitle: ch?.name,
        });
      }
    }
  }

  if (effect?.bondDelta) {
    for (const [hid, delta] of Object.entries(effect.bondDelta) as [
      MainHeroineId,
      number | undefined,
    ][]) {
      if (delta && delta > 0) {
        const ch = CHARACTERS[hid];
        const shortName = ch ? ch.alias.split(' / ')[0] : hid;
        items.push({
          id: `${stamp}-bond-${hid}`,
          kind: 'bond',
          heroineId: hid,
          title: `${shortName} 羁绊 +${delta}`,
          subtitle: '心意更进一步',
        });
      }
    }
  }

  for (const notice of softNotices) {
    items.push({
      id: `${stamp}-rescue-${notice.kind}`,
      kind: 'rescue',
      title: notice.kind === 'risk_rescue' ? '千姐 & 豆姐风控救场！' : '千姐 & 豆姐算力救急！',
      subtitle: notice.message,
    });
  }

  if (newMessagesCount > 0) {
    items.push({
      id: `${stamp}-msg`,
      kind: 'message',
      title: `收到 ${newMessagesCount} 条新私信`,
      subtitle: '点击顶部手机图标查看女主悄悄话',
    });
  }

  return items;
}

function buildChoiceResultToast(opt: ChoiceOption): GameToastItem {
  const parts: string[] = [];
  const effect = opt.effect;
  let primaryHeroine: MainHeroineId | undefined;

  if (effect?.tokensDelta) {
    parts.push(`Token ${effect.tokensDelta > 0 ? `+${effect.tokensDelta}` : effect.tokensDelta}`);
  }
  if (effect?.riskDelta) {
    parts.push(`风控 ${effect.riskDelta > 0 ? `+${effect.riskDelta}` : effect.riskDelta}`);
  }
  if (effect?.affectionDelta) {
    for (const [hid, delta] of Object.entries(effect.affectionDelta) as [
      MainHeroineId,
      number | undefined,
    ][]) {
      if (delta && delta !== 0) {
        if (!primaryHeroine && delta > 0) primaryHeroine = hid;
        const ch = CHARACTERS[hid];
        const shortName = ch ? ch.alias.split(' / ')[0] : hid;
        parts.push(`${shortName} 好感 ${delta > 0 ? `+${delta}` : delta}`);
      }
    }
  }
  if (effect?.bondDelta) {
    for (const [hid, delta] of Object.entries(effect.bondDelta) as [
      MainHeroineId,
      number | undefined,
    ][]) {
      if (delta && delta !== 0) {
        if (!primaryHeroine && delta > 0) primaryHeroine = hid;
        const ch = CHARACTERS[hid];
        const shortName = ch ? ch.alias.split(' / ')[0] : hid;
        parts.push(`${shortName} 羁绊 ${delta > 0 ? `+${delta}` : delta}`);
      }
    }
  }

  const summary =
    parts.length > 0
      ? parts.join(' · ')
      : opt.hint?.trim() || '剧情分支已推进';

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-choice-result`,
    kind: 'choice_result',
    heroineId: primaryHeroine,
    title: '选择结果',
    subtitle: summary,
  };
}

function mergeStrings(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b]));
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      view: 'title',
      gameState: createInitialGameState(),
      historyLog: [],
      saveSlots: {},
      quickSaveSlot: null,
      unlockedEndings: [],
      unlockedCgs: [],
      unlockedScenes: ['day0_prologue'],
      knownReadNodeKeys: [],
      autoPlay: false,
      skipMode: false,
      textSpeedMs: 24,
      audioSettings: { ...DEFAULT_AUDIO_SETTINGS },
      lastInterceptReason: null,
      toasts: [],

      getCurrentNode: () => {
        const { gameState } = get();
        return getNodeFromRegistry(
          SCRIPT_REGISTRY,
          gameState.currentSceneId,
          gameState.currentNodeId,
        ).node;
      },

      isCurrentNodeRead: () => {
        const { gameState, knownReadNodeKeys } = get();
        const key = `${gameState.currentSceneId}:${gameState.currentNodeId}`;
        return (
          knownReadNodeKeys.includes(key) ||
          gameState.readNodeKeys.includes(key)
        );
      },

      setView: (view) => set({ view, autoPlay: false, skipMode: false }),

      startNewGame: () => {
        const { unlockedCgs, unlockedScenes, knownReadNodeKeys } = get();
        const initState = createInitialGameState();
        const { node } = getNodeFromRegistry(
          SCRIPT_REGISTRY,
          initState.currentSceneId,
          initState.currentNodeId,
        );
        const visuals = resolveVisualUpdate(
          initState,
          initState.currentSceneId,
          node,
          SCRIPT_REGISTRY,
        );
        const mergedCgs = mergeStrings(unlockedCgs, visuals.unlockedCgs);
        const mergedScenes = mergeStrings(unlockedScenes, visuals.unlockedScenes);
        const firstLog = buildLogEntry(node, visuals.day);
        set({
          view: 'game',
          gameState: {
            ...initState,
            ...visuals,
            unlockedCgs: mergedCgs,
            unlockedScenes: mergedScenes,
          },
          unlockedCgs: mergedCgs,
          unlockedScenes: mergedScenes,
          knownReadNodeKeys,
          historyLog: firstLog ? [firstLog] : [],
          autoPlay: false,
          skipMode: false,
          lastInterceptReason: null,
          toasts: [],
        });
      },

      clearAllPlayRecords: () => {
        const initState = createInitialGameState();
        const { node } = getNodeFromRegistry(
          SCRIPT_REGISTRY,
          initState.currentSceneId,
          initState.currentNodeId,
        );
        const visuals = resolveVisualUpdate(
          initState,
          initState.currentSceneId,
          node,
          SCRIPT_REGISTRY,
        );
        set({
          view: 'title',
          gameState: {
            ...initState,
            ...visuals,
            unlockedCgs: [],
            unlockedScenes: ['day0_prologue'],
            readNodeKeys: [],
          },
          historyLog: [],
          saveSlots: {},
          quickSaveSlot: null,
          unlockedEndings: [],
          unlockedCgs: [],
          unlockedScenes: ['day0_prologue'],
          knownReadNodeKeys: [],
          autoPlay: false,
          skipMode: false,
          lastInterceptReason: null,
          toasts: [],
        });
      },

      advance: () => {
        const {
          gameState,
          historyLog,
          unlockedEndings,
          unlockedCgs,
          unlockedScenes,
          knownReadNodeKeys,
          toasts,
        } = get();
        const current = getNodeFromRegistry(
          SCRIPT_REGISTRY,
          gameState.currentSceneId,
          gameState.currentNodeId,
        ).node;

        if (current.type === 'choice' || current.type === 'hub' || current.type === 'ending') {
          set({ autoPlay: false, skipMode: false });
          return;
        }
        if (current.type === 'branch') {
          return;
        }
        if (!current.nextNodeId) {
          set({ autoPlay: false, skipMode: false });
          return;
        }

        const leavingKey = `${gameState.currentSceneId}:${gameState.currentNodeId}`;
        const nextReadKeys = mergeStrings(gameState.readNodeKeys, [leavingKey]);
        const nextKnownRead = mergeStrings(knownReadNodeKeys, [leavingKey]);

        const prevMsgCount = gameState.messages.length;
        const targetSceneId = current.nextSceneId ?? gameState.currentSceneId;
        const resolved = resolveNodeTransition(
          { ...gameState, readNodeKeys: nextReadKeys },
          targetSceneId,
          current.nextNodeId,
          SCRIPT_REGISTRY,
          current.effect,
        );

        const nextLog = buildLogEntry(resolved.node, resolved.nextState.day);
        const updatedHistory = nextLog ? [...historyLog, nextLog].slice(-200) : historyLog;
        const nextUnlockedEndings =
          resolved.node.type === 'ending' && !unlockedEndings.includes(resolved.node.endingId)
            ? [...unlockedEndings, resolved.node.endingId]
            : unlockedEndings;
        const nextUnlockedCgs = mergeStrings(unlockedCgs, resolved.nextState.unlockedCgs);
        const nextUnlockedScenes = mergeStrings(unlockedScenes, resolved.nextState.unlockedScenes);

        const shouldStop =
          resolved.node.type === 'choice' ||
          resolved.node.type === 'hub' ||
          resolved.node.type === 'ending';

        const newMessagesCount = Math.max(0, resolved.nextState.messages.length - prevMsgCount);
        const newToasts = collectToasts(current.effect, resolved.softNotices, newMessagesCount);

        set({
          gameState: {
            ...resolved.nextState,
            unlockedCgs: nextUnlockedCgs,
            unlockedScenes: nextUnlockedScenes,
          },
          historyLog: updatedHistory,
          unlockedEndings: nextUnlockedEndings,
          unlockedCgs: nextUnlockedCgs,
          unlockedScenes: nextUnlockedScenes,
          knownReadNodeKeys: nextKnownRead,
          autoPlay: shouldStop ? false : get().autoPlay,
          skipMode: shouldStop ? false : get().skipMode,
          lastInterceptReason: resolved.interceptedBy ?? null,
          toasts: newToasts.length > 0 ? [...toasts, ...newToasts].slice(-5) : toasts,
        });
      },

      selectChoice: (optionId: string) => {
        const {
          gameState,
          historyLog,
          unlockedEndings,
          unlockedCgs,
          unlockedScenes,
          knownReadNodeKeys,
          toasts,
        } = get();
        const current = getNodeFromRegistry(
          SCRIPT_REGISTRY,
          gameState.currentSceneId,
          gameState.currentNodeId,
        ).node;

        if (current.type !== 'choice') {
          return;
        }
        const opt = current.options.find((o) => o.id === optionId);
        if (!opt) {
          return;
        }

        const leavingKey = `${gameState.currentSceneId}:${gameState.currentNodeId}`;
        const nextReadKeys = mergeStrings(gameState.readNodeKeys, [leavingKey]);
        const nextKnownRead = mergeStrings(knownReadNodeKeys, [leavingKey]);

        const choiceLog: LogEntry = {
          id: `${Date.now()}-choice`,
          speaker: 'player',
          speakerName: '站长（选择）',
          text: `▶ ${opt.text}`,
          day: gameState.day,
        };

        const prevMsgCount = gameState.messages.length;
        const targetSceneId = opt.nextSceneId ?? gameState.currentSceneId;
        const resolved = resolveNodeTransition(
          { ...gameState, readNodeKeys: nextReadKeys },
          targetSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );

        const nextLog = buildLogEntry(resolved.node, resolved.nextState.day);
        const appended = nextLog ? [choiceLog, nextLog] : [choiceLog];
        const nextUnlockedEndings =
          resolved.node.type === 'ending' && !unlockedEndings.includes(resolved.node.endingId)
            ? [...unlockedEndings, resolved.node.endingId]
            : unlockedEndings;
        const nextUnlockedCgs = mergeStrings(unlockedCgs, resolved.nextState.unlockedCgs);
        const nextUnlockedScenes = mergeStrings(unlockedScenes, resolved.nextState.unlockedScenes);

        const newMessagesCount = Math.max(0, resolved.nextState.messages.length - prevMsgCount);
        const choiceToast = buildChoiceResultToast(opt);
        const extraToasts = collectToasts(undefined, resolved.softNotices, newMessagesCount);
        const newToasts = [choiceToast, ...extraToasts];

        set({
          gameState: {
            ...resolved.nextState,
            unlockedCgs: nextUnlockedCgs,
            unlockedScenes: nextUnlockedScenes,
          },
          historyLog: [...historyLog, ...appended].slice(-200),
          unlockedEndings: nextUnlockedEndings,
          unlockedCgs: nextUnlockedCgs,
          unlockedScenes: nextUnlockedScenes,
          knownReadNodeKeys: nextKnownRead,
          autoPlay: false,
          skipMode: false,
          lastInterceptReason: resolved.interceptedBy ?? null,
          toasts: newToasts.length > 0 ? [...toasts, ...newToasts].slice(-5) : toasts,
        });
      },

      selectHubOption: (optionId: string) => {
        const {
          gameState,
          historyLog,
          unlockedEndings,
          unlockedCgs,
          unlockedScenes,
          knownReadNodeKeys,
          toasts,
        } = get();
        const current = getNodeFromRegistry(
          SCRIPT_REGISTRY,
          gameState.currentSceneId,
          gameState.currentNodeId,
        ).node;

        if (current.type !== 'hub') {
          return;
        }
        const opt = current.options.find((o) => o.id === optionId);
        if (!opt) {
          return;
        }

        const leavingKey = `${gameState.currentSceneId}:${gameState.currentNodeId}`;
        const nextReadKeys = mergeStrings(gameState.readNodeKeys, [leavingKey]);
        const nextKnownRead = mergeStrings(knownReadNodeKeys, [leavingKey]);

        const hubLog: LogEntry = {
          id: `${Date.now()}-hub`,
          speaker: 'player',
          speakerName: '站长（自由活动）',
          text: `♥ ${opt.title} · ${opt.location}`,
          day: gameState.day,
        };

        const prevMsgCount = gameState.messages.length;
        const targetSceneId = opt.nextSceneId ?? gameState.currentSceneId;
        const resolved = resolveNodeTransition(
          { ...gameState, readNodeKeys: nextReadKeys },
          targetSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );

        const nextLog = buildLogEntry(resolved.node, resolved.nextState.day);
        const appended = nextLog ? [hubLog, nextLog] : [hubLog];
        const nextUnlockedEndings =
          resolved.node.type === 'ending' && !unlockedEndings.includes(resolved.node.endingId)
            ? [...unlockedEndings, resolved.node.endingId]
            : unlockedEndings;
        const nextUnlockedCgs = mergeStrings(unlockedCgs, resolved.nextState.unlockedCgs);
        const nextUnlockedScenes = mergeStrings(unlockedScenes, resolved.nextState.unlockedScenes);

        const newMessagesCount = Math.max(0, resolved.nextState.messages.length - prevMsgCount);
        const newToasts = collectToasts(opt.effect, resolved.softNotices, newMessagesCount);

        set({
          gameState: {
            ...resolved.nextState,
            unlockedCgs: nextUnlockedCgs,
            unlockedScenes: nextUnlockedScenes,
          },
          historyLog: [...historyLog, ...appended].slice(-200),
          unlockedEndings: nextUnlockedEndings,
          unlockedCgs: nextUnlockedCgs,
          unlockedScenes: nextUnlockedScenes,
          knownReadNodeKeys: nextKnownRead,
          autoPlay: false,
          skipMode: false,
          lastInterceptReason: resolved.interceptedBy ?? null,
          toasts: newToasts.length > 0 ? [...toasts, ...newToasts].slice(-5) : toasts,
        });
      },

      jumpToScene: (sceneId: string, nodeId?: string) => {
        const scene = SCRIPT_REGISTRY[sceneId];
        if (!scene) return false;
        const targetNodeId = nodeId ?? scene.entryNodeId;
        const targetNode = scene.nodes.find((n) => n.id === targetNodeId);
        if (!targetNode) return false;

        const { gameState, unlockedCgs, unlockedScenes } = get();
        const nextFlags = { ...gameState.flags };
        nextFlags.chatgpt_out_of_quota = false;
        let safeRisk = gameState.riskLevel;
        let safeTokens = gameState.tokens;
        const isTinyDragonScene =
          sceneId === 'day3_tiny_dragon' || sceneId === 'day8_dragon_crumble';
        if (targetNode.type !== 'ending') {
          delete nextFlags.tried_jailbreak_impersonate;
          delete nextFlags.bankrupt_outsource_overload;
          delete nextFlags.force_risk_ban_ending;
          delete nextFlags.force_bankrupt_ending;
          delete nextFlags.explicit_bad_end_risk;
          delete nextFlags.explicit_bad_end_bankrupt;
          if (safeRisk >= 100) safeRisk = 65;
          if (safeTokens <= 0) safeTokens = 300;
          if (!isTinyDragonScene && sceneId !== 'day1_checkin' && safeTokens <= 300) {
            safeTokens = 450;
          }
        }

        const safeTimeSlot: TimeSlot =
          scene.day === 0
            ? 'midnight'
            : sceneId.startsWith('hub') || targetNode.type === 'hub'
              ? 'evening'
              : 'backgroundId' in targetNode && targetNode.backgroundId === 'balcony_night'
                ? 'evening'
                : 'morning';

        const safeActiveRoute: ActiveRouteId =
          sceneId === 'route_deepseek' || sceneId === 'epilogue_deepseek'
            ? 'deepseek'
            : sceneId === 'route_chatgpt' || sceneId === 'epilogue_chatgpt'
              ? 'chatgpt'
              : sceneId === 'route_claude' || sceneId === 'epilogue_claude'
                ? 'claude'
                : sceneId === 'route_gemini' || sceneId === 'epilogue_gemini'
                  ? 'gemini'
                  : sceneId === 'route_qwen' || sceneId === 'epilogue_qwen'
                    ? 'qwen'
                  : sceneId === 'route_doubao' || sceneId === 'epilogue_doubao'
                      ? 'doubao'
                      : sceneId === 'epilogue_true_miracle'
                        ? 'true_harem'
                        : sceneId.startsWith('day')
                          ? 'common'
                          : gameState.activeRoute;

        const resolved = resolveNodeTransition(
          {
            ...gameState,
            day: scene.day,
            timeSlot: safeTimeSlot,
            riskLevel: safeRisk,
            tokens: safeTokens,
            flags: nextFlags,
            activeRoute: safeActiveRoute,
            stageActors: targetNodeId === scene.entryNodeId ? [] : gameState.stageActors,
            activeCgId: null,
            activeBgmOverride: null,
          },
          sceneId,
          targetNodeId,
          SCRIPT_REGISTRY,
        );
        const firstLog = buildLogEntry(resolved.node, resolved.nextState.day);
        const nextUnlockedCgs = mergeStrings(unlockedCgs, resolved.nextState.unlockedCgs);
        const nextUnlockedScenes = mergeStrings(unlockedScenes, [sceneId, ...resolved.nextState.unlockedScenes]);

        set({
          view: 'game',
          gameState: {
            ...resolved.nextState,
            unlockedCgs: nextUnlockedCgs,
            unlockedScenes: nextUnlockedScenes,
          },
          unlockedCgs: nextUnlockedCgs,
          unlockedScenes: nextUnlockedScenes,
          historyLog: firstLog ? [firstLog] : [],
          autoPlay: false,
          skipMode: false,
          lastInterceptReason: resolved.interceptedBy ?? null,
          toasts: [],
        });
        return true;
      },

      saveToSlot: (slotId: number) => {
        const { gameState, historyLog, saveSlots } = get();
        const scene = SCRIPT_REGISTRY[gameState.currentSceneId];
        const currentNode = getNodeFromRegistry(
          SCRIPT_REGISTRY,
          gameState.currentSceneId,
          gameState.currentNodeId,
        ).node;

        const slot: SaveSlot = {
          slotId,
          savedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
          chapterTitle: scene?.chapterTitle ?? gameState.currentSceneId,
          previewText: getPreviewText(currentNode),
          gameState: JSON.parse(JSON.stringify(gameState)),
          historyLog: historyLog.slice(-120),
        };
        set({
          saveSlots: {
            ...saveSlots,
            [slotId]: slot,
          },
        });
      },

      loadFromSlot: (slotId: number) => {
        const slot = get().saveSlots[slotId];
        if (!slot) {
          return false;
        }
        const normalizedState = normalizeLegacyGameState(slot.gameState);
        const { unlockedCgs, unlockedScenes, knownReadNodeKeys } = get();
        const mergedCgs = mergeStrings(unlockedCgs, normalizedState.unlockedCgs);
        const mergedScenes = mergeStrings(unlockedScenes, normalizedState.unlockedScenes);
        const mergedRead = mergeStrings(knownReadNodeKeys, normalizedState.readNodeKeys);

        set({
          view: 'game',
          gameState: {
            ...normalizedState,
            unlockedCgs: mergedCgs,
            unlockedScenes: mergedScenes,
          },
          unlockedCgs: mergedCgs,
          unlockedScenes: mergedScenes,
          knownReadNodeKeys: mergedRead,
          historyLog: Array.isArray(slot.historyLog) ? [...slot.historyLog] : [],
          autoPlay: false,
          skipMode: false,
          lastInterceptReason: null,
        });
        return true;
      },

      deleteSlot: (slotId: number) => {
        const next = { ...get().saveSlots };
        delete next[slotId];
        set({ saveSlots: next });
      },

      quickSave: () => {
        const { gameState, historyLog } = get();
        const scene = SCRIPT_REGISTRY[gameState.currentSceneId];
        const currentNode = getNodeFromRegistry(
          SCRIPT_REGISTRY,
          gameState.currentSceneId,
          gameState.currentNodeId,
        ).node;

        const slot: SaveSlot = {
          slotId: 0,
          savedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
          chapterTitle: scene?.chapterTitle ?? gameState.currentSceneId,
          previewText: getPreviewText(currentNode),
          gameState: JSON.parse(JSON.stringify(gameState)),
          historyLog: historyLog.slice(-120),
        };
        set({ quickSaveSlot: slot });
      },

      quickLoad: () => {
        const slot = get().quickSaveSlot;
        if (!slot) return false;
        const normalizedState = normalizeLegacyGameState(slot.gameState);
        const { unlockedCgs, unlockedScenes, knownReadNodeKeys } = get();
        set({
          view: 'game',
          gameState: {
            ...normalizedState,
            unlockedCgs: mergeStrings(unlockedCgs, normalizedState.unlockedCgs),
            unlockedScenes: mergeStrings(unlockedScenes, normalizedState.unlockedScenes),
          },
          unlockedCgs: mergeStrings(unlockedCgs, normalizedState.unlockedCgs),
          unlockedScenes: mergeStrings(unlockedScenes, normalizedState.unlockedScenes),
          knownReadNodeKeys: mergeStrings(knownReadNodeKeys, normalizedState.readNodeKeys),
          historyLog: Array.isArray(slot.historyLog) ? [...slot.historyLog] : [],
          autoPlay: false,
          skipMode: false,
          lastInterceptReason: null,
        });
        return true;
      },

      markMessageRead: (messageId: string) =>
        set((s) => ({
          gameState: {
            ...s.gameState,
            messages: s.gameState.messages.map((m) =>
              m.id === messageId ? { ...m, read: true } : m,
            ),
          },
        })),

      markAllMessagesRead: () =>
        set((s) => ({
          gameState: {
            ...s.gameState,
            messages: s.gameState.messages.map((m) => ({ ...m, read: true })),
          },
        })),

      dismissToast: (toastId: string) =>
        set((s) => ({
          toasts: s.toasts.filter((t) => t.id !== toastId),
        })),

      notifyGamepadConnected: (padName: string, brand?: GamepadBrand) =>
        set((s) => {
          const resolvedBrand = brand ?? detectGamepadBrand(padName);
          const brandLabel = getGamepadBrandLabel(resolvedBrand);
          const shortName = formatGamepadShortName(padName, resolvedBrand);
          return {
            toasts: [
              ...s.toasts,
              {
                id: `${Date.now()}-gamepad-connected`,
                kind: 'gamepad' as const,
                title: `已接入 ${brandLabel} 手柄`,
                subtitle: `${shortName} · 已切换对应按键图标`,
              },
            ].slice(-5),
          };
        }),

      toggleAuto: () =>
        set((s) => ({ autoPlay: !s.autoPlay, skipMode: false })),

      toggleSkip: () =>
        set((s) => ({ skipMode: !s.skipMode, autoPlay: false })),

      stopSkip: () => set({ skipMode: false }),

      stopPlaybackModes: () => set({ autoPlay: false, skipMode: false }),

      setTextSpeedMs: (ms: number) => set({ textSpeedMs: ms }),

      updateAudioSettings: (patch: Partial<AudioChannelSettings>) =>
        set((s) => ({
          audioSettings: {
            ...DEFAULT_AUDIO_SETTINGS,
            ...s.audioSettings,
            ...patch,
          },
        })),
    }),
    {
      name: 'ai-relay-apartment-save-v1',
      version: 2,
      migrate: (persistedState, version) => migratePersistedStore(persistedState, version),
      partialize: (state) => ({
        saveSlots: state.saveSlots,
        quickSaveSlot: state.quickSaveSlot,
        unlockedEndings: state.unlockedEndings,
        unlockedCgs: state.unlockedCgs,
        unlockedScenes: state.unlockedScenes,
        knownReadNodeKeys: state.knownReadNodeKeys,
        textSpeedMs: state.textSpeedMs,
        audioSettings: state.audioSettings,
      }),
    },
  ),
);
