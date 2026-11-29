import React from 'react';
import { Lock, Trophy, X } from 'lucide-react';
import { ENDINGS } from '../data/endings';

interface EndingGalleryModalProps {
  open: boolean;
  unlockedEndings: string[];
  onClose: () => void;
}

export const EndingGalleryModal: React.FC<EndingGalleryModalProps> = ({
  open,
  unlockedEndings,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[82vh] flex flex-col glass-panel rounded-2xl border border-amber-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-300" />
            <h3 className="text-base font-bold text-white">
              结局图鉴 ({unlockedEndings.length}/{ENDINGS.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3">
          {ENDINGS.map((end) => {
            const unlocked = unlockedEndings.includes(end.id);
            return (
              <div
                key={end.id}
                className={`rounded-xl border p-4 ${
                  unlocked
                    ? 'border-cyan-500/40 bg-slate-900/85'
                    : 'border-slate-800 bg-slate-900/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm text-white">
                    {unlocked ? `《${end.title}》` : '？？？未解锁结局'}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      end.category === 'bad'
                        ? 'bg-rose-500/20 text-rose-300'
                        : end.category === 'true'
                          ? 'bg-cyan-500/20 text-cyan-200'
                          : 'bg-emerald-500/20 text-emerald-200'
                    }`}
                  >
                    {end.subtitle}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-400 flex items-center gap-1.5">
                  {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                  <span>解锁提示：{end.hint}</span>
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
