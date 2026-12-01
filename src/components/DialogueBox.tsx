import React, { useEffect, useState } from 'react';
import {
  EyeOff,
  FastForward,
  FolderDown,
  FolderUp,
  History,
  Pause,
  Play,
  RotateCcw,
  Save,
  Volume2,
} from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { audioManager } from '../engine/audioManager';
import type { GamepadBrand } from '../engine/gamepadEngine';
import type { CharacterId } from '../types/game';
import { GamepadGlyph } from './GamepadGlyph';
import { ThinkingPanel } from './ThinkingPanel';

interface DialogueBoxProps {
  nodeKey: string;
  speaker: CharacterId;
  text: string;
  thinking?: { durationSec: number; thought: string };
  textSpeedMs: number;
  autoPlay: boolean;
  skipMode: boolean;
  isNodeRead: boolean;
  hasVoice: boolean;
  hasQuickSave: boolean;
  gamepadBrand?: GamepadBrand | null;
  onToggleAuto: () => void;
  onToggleSkip: () => void;
  onStopSkip: () => void;
  onReplayVoice: () => void;
  onToggleHideUi: () => void;
  onQuickSave: () => void;
  onQuickLoad: () => void;
  onOpenLog: () => void;
  onOpenSave: () => void;
  onOpenLoad: () => void;
  onAdvance: () => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  nodeKey,
  speaker,
  text,
  thinking,
  textSpeedMs,
  autoPlay,
  skipMode,
  isNodeRead,
  hasVoice,
  hasQuickSave,
  gamepadBrand = null,
  onToggleAuto,
  onToggleSkip,
  onStopSkip,
  onReplayVoice,
  onToggleHideUi,
  onQuickSave,
  onQuickLoad,
  onOpenLog,
  onOpenSave,
  onOpenLoad,
  onAdvance,
}) => {
  const [typingState, setTypingState] = useState<{ key: string; count: number }>({
    key: nodeKey,
    count: skipMode && isNodeRead ? text.length : 0,
  });

  const shownCount =
    typingState.key === nodeKey
      ? typingState.count
      : skipMode && isNodeRead
        ? text.length
        : 0;
  const isDone = shownCount >= text.length;

  // Skip Read：遇到未读句自动暂停 Skip，仅跳过已读句子（且同节点切换时不重置已打字进度）
  useEffect(() => {
    if (skipMode && !isNodeRead) {
      onStopSkip();
      setTypingState((prev) =>
        prev.key === nodeKey ? prev : { key: nodeKey, count: 0 },
      );
      return;
    }
    setTypingState((prev) => {
      if (skipMode && isNodeRead) {
        return { key: nodeKey, count: text.length };
      }
      return prev.key === nodeKey ? prev : { key: nodeKey, count: 0 };
    });
  }, [nodeKey, text.length, skipMode, isNodeRead, onStopSkip]);

  useEffect(() => {
    if (isDone) return;
    const timer = window.setInterval(() => {
      setTypingState((prev) => {
        const baseCount = prev.key === nodeKey ? prev.count : 0;
        if (baseCount + 1 >= text.length) {
          window.clearInterval(timer);
          return { key: nodeKey, count: text.length };
        }
        return { key: nodeKey, count: baseCount + 1 };
      });
    }, Math.max(8, textSpeedMs));
    return () => window.clearInterval(timer);
  }, [isDone, nodeKey, text.length, textSpeedMs]);

  useEffect(() => {
    if (!isDone) return;

    if (skipMode && isNodeRead) {
      const t = window.setTimeout(onAdvance, 120);
      return () => window.clearTimeout(t);
    }

    if (autoPlay) {
      // 若当前有语音正在播放，等待语音播完再延迟 450ms 推进；否则使用文本字数回退计时
      if (hasVoice && audioManager.isVoiceActive()) {
        let timerId: number | null = null;
        const scheduleAfterVoice = () => {
          if (timerId !== null) return;
          timerId = window.setTimeout(onAdvance, 450);
        };
        const unsubscribe = audioManager.subscribeVoiceEnd(scheduleAfterVoice);
        const safetyTimer = window.setTimeout(scheduleAfterVoice, 25000);
        return () => {
          unsubscribe();
          window.clearTimeout(safetyTimer);
          if (timerId !== null) window.clearTimeout(timerId);
        };
      }

      const fallbackDelay = Math.min(4200, Math.max(1400, text.length * 55));
      let unsubLateVoice: (() => void) | null = null;
      let lateTimer: number | null = null;
      const t = window.setTimeout(() => {
        if (audioManager.isVoiceActive()) {
          unsubLateVoice = audioManager.subscribeVoiceEnd(() => {
            if (lateTimer !== null) return;
            lateTimer = window.setTimeout(onAdvance, 450);
          });
        } else {
          onAdvance();
        }
      }, fallbackDelay);
      return () => {
        window.clearTimeout(t);
        if (unsubLateVoice) unsubLateVoice();
        if (lateTimer !== null) window.clearTimeout(lateTimer);
      };
    }
  }, [isDone, skipMode, isNodeRead, autoPlay, hasVoice, text.length, nodeKey, onAdvance]);

  const handleBoxClick = () => {
    if (!isDone) {
      setTypingState({ key: nodeKey, count: text.length });
      return;
    }
    onAdvance();
  };

  const char = CHARACTERS[speaker] ?? CHARACTERS.narrator;
  const visibleText = text.slice(0, shownCount);

  return (
    <div className="absolute inset-x-0 bottom-0 z-30 px-3 sm:px-6 pb-4 pointer-events-none">
      <div className="max-w-5xl mx-auto pointer-events-auto">
        {thinking && <ThinkingPanel durationSec={thinking.durationSec} thought={thinking.thought} />}

        <div
          data-testid="dialogue-box"
          onClick={handleBoxClick}
          className="glass-panel rounded-2xl border border-cyan-500/30 shadow-[0_12px_40px_rgba(2,6,23,0.85)] px-5 py-4 sm:px-7 sm:py-5 cursor-pointer select-none"
        >
          {/* 顶部说话人、已读状态与系统功能栏 */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              {speaker === 'narrator' ? (
                <span className="inline-flex items-center rounded-md bg-slate-800/90 border border-slate-600/50 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                  旁白
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-0.5 text-xs sm:text-sm font-bold tracking-wide"
                  style={{
                    borderColor: `${char.accentColor}88`,
                    backgroundColor: `${char.accentColor}1f`,
                    color: char.accentColor,
                  }}
                >
                  <span>{char.name}</span>
                  {char.alias && (
                    <span className="text-[11px] font-normal text-slate-200/90">
                      · {char.alias.split(' / ')[0]}
                    </span>
                  )}
                </span>
              )}

              <span
                data-testid="read-status-badge"
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                  isNodeRead
                    ? 'border-slate-600/60 bg-slate-800/70 text-slate-300'
                    : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                }`}
              >
                {isNodeRead ? '已读' : 'NEW'}
              </span>
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              {hasVoice && (
                <button
                  type="button"
                  data-testid="replay-voice-btn"
                  onClick={onReplayVoice}
                  title="重播当前角色语音"
                  className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-950/50 hover:bg-cyan-900/60 px-2 py-1 text-[11px] text-cyan-200 transition"
                >
                  <Volume2 className="w-3 h-3" />
                  <span>重播</span>
                  {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="replay_voice" size="xs" />}
                </button>
              )}

              <button
                type="button"
                data-testid="auto-btn"
                onClick={onToggleAuto}
                title="自动播放（等待当前语音播完再推进）"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border transition ${
                  autoPlay
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>Auto</span>
                {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="auto_or_prev" size="xs" />}
              </button>

              <button
                type="button"
                data-testid="skip-btn"
                onClick={onToggleSkip}
                title="仅跳过已读剧情，遇到未读自动暂停"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border transition ${
                  skipMode
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <FastForward className="w-3 h-3" />
                <span>Skip已读</span>
                {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="skip_or_next" size="xs" />}
              </button>

              <button
                type="button"
                data-testid="hide-ui-btn"
                onClick={onToggleHideUi}
                title="隐藏界面纯享立绘与 CG (快捷键 H / 右键)"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/80 hover:bg-slate-800 px-2 py-1 text-[11px] text-slate-300 transition"
              >
                <EyeOff className="w-3 h-3" />
                <span>隐藏</span>
                {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="hide_ui" size="xs" />}
              </button>

              <button
                type="button"
                onClick={onOpenLog}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/80 hover:bg-slate-800 px-2 py-1 text-[11px] text-slate-300 transition"
              >
                <History className="w-3 h-3" />
                <span>Log</span>
                {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="log" size="xs" />}
              </button>

              <button
                type="button"
                data-testid="quick-save-btn"
                onClick={onQuickSave}
                title="快速存档 (Q.Save)"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/80 hover:bg-slate-800 px-2 py-1 text-[11px] text-emerald-300 transition"
              >
                <Save className="w-3 h-3" />
                <span className="hidden sm:inline">Q.Save</span>
                {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="quick_save" size="xs" />}
              </button>

              <button
                type="button"
                data-testid="quick-load-btn"
                disabled={!hasQuickSave}
                onClick={onQuickLoad}
                title="快速读档 (Q.Load)"
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/80 hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed px-2 py-1 text-[11px] text-sky-300 transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Q.Load</span>
              </button>

              <button
                type="button"
                onClick={onOpenSave}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/80 hover:bg-slate-800 px-2 py-1 text-[11px] text-slate-300 transition"
              >
                <FolderDown className="w-3 h-3" />
                <span>Save</span>
              </button>

              <button
                type="button"
                onClick={onOpenLoad}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/80 hover:bg-slate-800 px-2 py-1 text-[11px] text-slate-300 transition"
              >
                <FolderUp className="w-3 h-3" />
                <span>Load</span>
              </button>
            </div>
          </div>

          {/* 正文打字机区域 */}
          <p className="min-h-[4.2rem] text-sm sm:text-base leading-relaxed text-slate-100 whitespace-pre-wrap">
            {visibleText}
            {!isDone && <span className="inline-block w-1.5 h-4 ml-0.5 bg-cyan-400 animate-pulse align-middle" />}
          </p>

          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 gap-2">
            <span>右键 / H 键纯享画面</span>
            <span className="inline-flex items-center gap-1.5">
              {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="confirm" size="xs" />}
              <span>{isDone ? '点击对话框或按 Space / Enter 继续 ▾' : '点击快进当前句 ▸'}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
