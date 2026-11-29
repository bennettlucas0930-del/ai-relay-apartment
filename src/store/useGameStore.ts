import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CHARACTERS } from '../data/characters';
import {
  DEFAULT_AUDIO_SETTINGS,
  type AudioChannelSettings,
} from '../engine/audioManager';
import { getNodeFromRegistry, resolveNodeTransition } from '../engine/storyRunner';
import { createInitialGameState, SCRIPT_REGISTRY } from '../scripts';
import type { GameState, LogEntry, SaveSlot, StoryNode } from '../types/game';

export const TOTAL_SAVE_SLOTS = 6;

interface GameStoreState {
  view: 'title' | 'game';
  gameState: GameState;
  historyLog: LogEntry[];
  saveSlots: Record<number, SaveSlot>;
  unlockedEndings: string[];
  autoPlay: boolean;
  skipMode: boolean;
  textSpeedMs: number;
  audioSettings: AudioChannelSettings;
  lastInterceptReason: 'risk_banned' | 'bankrupt' | null;

  getCurrentNode: () => StoryNode;
  setView: (view: 'title' | 'game') => void;
  startNewGame: () => void;
  advance: () => void;
  selectChoice: (optionId: string) => void;
  saveToSlot: (slotId: number) => void;
  loadFromSlot: (slotId: number) => boolean;
  deleteSlot: (slotId: number) => void;
  toggleAuto: () => void;
  toggleSkip: () => void;
  stopPlaybackModes: () => void;
  setTextSpeedMs: (ms: number) => void;
  updateAudioSettings: (patch: Partial<AudioChannelSettings>) => void;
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
  if (node.type === 'ending') return `[结局] ${node.title}`;
  return '';
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      view: 'title',
      gameState: createInitialGameState(),
      historyLog: [],
      saveSlots: {},
      unlockedEndings: [],
      autoPlay: false,
      skipMode: false,
      textSpeedMs: 24,
      audioSettings: { ...DEFAULT_AUDIO_SETTINGS },
      lastInterceptReason: null,

      getCurrentNode: () => {
        const { gameState } = get();
        return getNodeFromRegistry(
          SCRIPT_REGISTRY,
          gameState.currentSceneId,
          gameState.currentNodeId,
        ).node;
      },

      setView: (view) => set({ view, autoPlay: false, skipMode: false }),

      startNewGame: () => {
        const initState = createInitialGameState();
        const { node } = getNodeFromRegistry(
          SCRIPT_REGISTRY,
          initState.currentSceneId,
          initState.currentNodeId,
        );
        const firstLog = buildLogEntry(node, initState.day);
        set({
          view: 'game',
          gameState: initState,
          historyLog: firstLog ? [firstLog] : [],
          autoPlay: false,
          skipMode: false,
          lastInterceptReason: null,
        });
      },

      advance: () => {
        const { gameState, historyLog, unlockedEndings } = get();
        const current = getNodeFromRegistry(
          SCRIPT_REGISTRY,
          gameState.currentSceneId,
          gameState.currentNodeId,
        ).node;

        if (current.type === 'choice' || current.type === 'ending') {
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

        const targetSceneId = current.nextSceneId ?? gameState.currentSceneId;
        const resolved = resolveNodeTransition(
          gameState,
          targetSceneId,
          current.nextNodeId,
          SCRIPT_REGISTRY,
          current.effect,
        );

        const nextLog = buildLogEntry(resolved.node, resolved.nextState.day);
        const updatedHistory = nextLog ? [...historyLog, nextLog].slice(-200) : historyLog;
        const nextUnlocked =
          resolved.node.type === 'ending' && !unlockedEndings.includes(resolved.node.endingId)
            ? [...unlockedEndings, resolved.node.endingId]
            : unlockedEndings;
        const shouldStop =
          resolved.node.type === 'choice' || resolved.node.type === 'ending';

        set({
          gameState: resolved.nextState,
          historyLog: updatedHistory,
          unlockedEndings: nextUnlocked,
          autoPlay: shouldStop ? false : get().autoPlay,
          skipMode: shouldStop ? false : get().skipMode,
          lastInterceptReason: resolved.interceptedBy ?? null,
        });
      },

      selectChoice: (optionId: string) => {
        const { gameState, historyLog, unlockedEndings } = get();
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

        const choiceLog: LogEntry = {
          id: `${Date.now()}-choice`,
          speaker: 'player',
          speakerName: '站长（选择）',
          text: `▶ ${opt.text}`,
          day: gameState.day,
        };

        const targetSceneId = opt.nextSceneId ?? gameState.currentSceneId;
        const resolved = resolveNodeTransition(
          gameState,
          targetSceneId,
          opt.nextNodeId,
          SCRIPT_REGISTRY,
          opt.effect,
        );

        const nextLog = buildLogEntry(resolved.node, resolved.nextState.day);
        const appended = nextLog ? [choiceLog, nextLog] : [choiceLog];
        const nextUnlocked =
          resolved.node.type === 'ending' && !unlockedEndings.includes(resolved.node.endingId)
            ? [...unlockedEndings, resolved.node.endingId]
            : unlockedEndings;

        set({
          gameState: resolved.nextState,
          historyLog: [...historyLog, ...appended].slice(-200),
          unlockedEndings: nextUnlocked,
          autoPlay: false,
          skipMode: false,
          lastInterceptReason: resolved.interceptedBy ?? null,
        });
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
        set({
          view: 'game',
          gameState: JSON.parse(JSON.stringify(slot.gameState)),
          historyLog: [...slot.historyLog],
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

      toggleAuto: () =>
        set((s) => ({ autoPlay: !s.autoPlay, skipMode: false })),

      toggleSkip: () =>
        set((s) => ({ skipMode: !s.skipMode, autoPlay: false })),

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
      partialize: (state) => ({
        saveSlots: state.saveSlots,
        unlockedEndings: state.unlockedEndings,
        textSpeedMs: state.textSpeedMs,
        audioSettings: state.audioSettings,
      }),
    },
  ),
);
