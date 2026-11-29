import React from 'react';
import { Heart, X } from 'lucide-react';
import { CHARACTERS, HEROINE_IDS } from '../data/characters';
import type { CharacterId, GameState } from '../types/game';

interface CharacterCodexModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
}

const SUPPORT_IDS: CharacterId[] = ['doubao', 'qwen', 'grok', 'kimi'];

export const CharacterCodexModal: React.FC<CharacterCodexModalProps> = ({
  open,
  gameState,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[85vh] flex flex-col glass-panel rounded-2xl border border-cyan-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-white">公寓住户档案与好感度面板</h3>
            <p className="text-xs text-slate-400">四位核心女主好感度将影响关键分支与结局走向</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {HEROINE_IDS.map((hid) => {
              const ch = CHARACTERS[hid];
              const aff = gameState.affection[hid] ?? 0;
              return (
                <div
                  key={hid}
                  className="rounded-xl border border-slate-700/70 bg-slate-900/80 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm" style={{ color: ch.accentColor }}>
                        {ch.name} · {ch.alias}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{ch.badgeText}</div>
                    </div>
                    <div className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-400/30 px-2 py-0.5 text-xs font-bold text-rose-300">
                      <Heart className="w-3 h-3 fill-current" />
                      <span>{aff}</span>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, aff)}%`,
                        backgroundColor: ch.accentColor,
                      }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{ch.bio}</p>
                  <div className="mt-2 text-[11px] text-slate-400">
                    标志道具：<span className="text-slate-200">{ch.signatureProp}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              客串配角 NPC
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SUPPORT_IDS.map((sid) => {
                const ch = CHARACTERS[sid];
                return (
                  <div
                    key={sid}
                    className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs"
                  >
                    <div className="font-bold" style={{ color: ch.accentColor }}>
                      {ch.name} ({ch.alias}) · <span className="text-slate-400 font-normal">{ch.badgeText}</span>
                    </div>
                    <p className="mt-1 text-slate-400 leading-relaxed">{ch.bio}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
