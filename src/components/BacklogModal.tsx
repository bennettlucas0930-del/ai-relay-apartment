import React from 'react';
import { BrainCircuit, X } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import type { LogEntry } from '../types/game';

interface BacklogModalProps {
  open: boolean;
  historyLog: LogEntry[];
  onClose: () => void;
}

export const BacklogModal: React.FC<BacklogModalProps> = ({ open, historyLog, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[80vh] flex flex-col glass-panel rounded-2xl border border-cyan-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <h3 className="text-base font-bold text-white">历史对话回看 ({historyLog.length} 条)</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto space-y-3">
          {historyLog.length === 0 ? (
            <div className="text-center text-sm text-slate-500 py-8">暂无对话记录</div>
          ) : (
            historyLog.map((entry) => {
              const color = CHARACTERS[entry.speaker]?.accentColor ?? '#94a3b8';
              return (
                <div key={entry.id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold" style={{ color }}>
                      {entry.speakerName}
                    </span>
                    <span className="text-slate-500">Day {entry.day}</span>
                  </div>
                  {entry.thought && (
                    <div className="mb-1.5 rounded-lg bg-slate-950/70 border border-slate-700/60 px-2.5 py-1.5 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1 text-sky-400 mr-1">
                        <BrainCircuit className="w-3 h-3" />
                        思考 {entry.thoughtDurationSec ?? 10}s：
                      </span>
                      {entry.thought}
                    </div>
                  )}
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{entry.text}</p>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
