import React, { useEffect, useState } from 'react';
import { FastForward, FolderDown, FolderUp, History, Play, Pause } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import type { CharacterId } from '../types/game';
import { ThinkingPanel } from './ThinkingPanel';

interface DialogueBoxProps {
  nodeKey: string;
  speaker: CharacterId;
  text: string;
  thinking?: { durationSec: number; thought: string };
  textSpeedMs: number;
  autoPlay: boolean;
  skipMode: boolean;
  onToggleAuto: () => void;
  onToggleSkip: () => void;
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
  onToggleAuto,
  onToggleSkip,
  onOpenLog,
  onOpenSave,
  onOpenLoad,
  onAdvance,
}) => {
  const [shownCount, setShownCount] = useState(0);
  const isDone = shownCount >= text.length;

  useEffect(() => {
    setShownCount(skipMode ? text.length : 0);
  }, [nodeKey, text, skipMode]);

  useEffect(() => {
    if (isDone) return;
    const timer = window.setInterval(() => {
      setShownCount((prev) => {
        if (prev + 1 >= text.length) {
          window.clearInterval(timer);
          return text.length;
        }
        return prev + 1;
      });
    }, Math.max(8, textSpeedMs));
    return () => window.clearInterval(timer);
  }, [isDone, text, textSpeedMs]);

  useEffect(() => {
    if (!isDone) return;
    if (skipMode) {
      const t = window.setTimeout(onAdvance, 140);
      return () => window.clearTimeout(t);
    }
    if (autoPlay) {
      const delay = Math.min(4200, Math.max(1400, text.length * 55));
      const t = window.setTimeout(onAdvance, delay);
      return () => window.clearTimeout(t);
    }
  }, [isDone, skipMode, autoPlay, text.length, onAdvance]);

  const handleBoxClick = () => {
    if (!isDone) {
      setShownCount(text.length);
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
          {/* 顶部说话人与系统功能栏 */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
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

            <div
              className="flex flex-wrap items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={onToggleAuto}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border transition ${
                  autoPlay
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>Auto</span>
              </button>
              <button
                type="button"
                onClick={onToggleSkip}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] border transition ${
                  skipMode
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <FastForward className="w-3 h-3" />
                <span>Skip</span>
              </button>
              <button
                type="button"
                onClick={onOpenLog}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/80 hover:bg-slate-800 px-2 py-1 text-[11px] text-slate-300 transition"
              >
                <History className="w-3 h-3" />
                <span>Log</span>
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

          <div className="mt-2 flex justify-end text-[11px] text-slate-400">
            {isDone ? '点击对话框或按 Space / Enter 继续 ▾' : '点击快进当前句 ▸'}
          </div>
        </div>
      </div>
    </div>
  );
};
