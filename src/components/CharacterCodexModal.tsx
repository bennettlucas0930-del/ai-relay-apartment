import React from 'react';
import { Heart, Sparkles, X } from 'lucide-react';
import { CHARACTERS, HEROINE_IDS } from '../data/characters';
import type { CharacterId, GameState } from '../types/game';

interface CharacterCodexModalProps {
  open: boolean;
  gameState: GameState;
  onClose: () => void;
}

const SUPPORT_IDS: CharacterId[] = ['kimi', 'grok'];

export const CharacterCodexModal: React.FC<CharacterCodexModalProps> = ({
  open,
  gameState,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[86vh] flex flex-col glass-panel rounded-2xl border border-cyan-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-white">公寓住户档案与好感羁绊面板</h3>
            <p className="text-xs text-slate-400">
              六位可攻略女主（好感度 / 羁绊等级）+ 两位群像挚友完整档案
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-3 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              <span>六位可攻略女主（Main Heroines）</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {HEROINE_IDS.map((hid) => {
                const ch = CHARACTERS[hid];
                const aff = gameState.affection[hid] ?? 0;
                const bond = gameState.bondRank?.[hid] ?? 0;
                const portrait = ch.assets?.pngByExpression?.normal;
                return (
                  <div
                    key={hid}
                    data-testid={`codex-heroine-${hid}`}
                    className="rounded-xl border border-slate-700/70 bg-slate-900/80 p-4 flex gap-3.5"
                  >
                    {portrait && (
                      <div className="w-16 h-24 shrink-0 rounded-lg border border-slate-700/60 bg-slate-950/80 overflow-hidden flex items-end justify-center">
                        <img
                          src={portrait}
                          alt={ch.name}
                          className="h-24 w-auto object-contain"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-sm truncate" style={{ color: ch.accentColor }}>
                            {ch.name} · {ch.alias}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 truncate">{ch.badgeText}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-400/30 px-2 py-0.5 text-xs font-bold text-rose-300">
                            <Heart className="w-3 h-3 fill-current" />
                            <span>{aff}</span>
                          </span>
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>Lv.{bond}</span>
                          </span>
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
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">{ch.bio}</p>
                      <div className="mt-2 text-[11px] text-slate-400">
                        标志道具：<span className="text-slate-200">{ch.signatureProp}</span>
                      </div>
                      {ch.catchphrases[0] && (
                        <div className="mt-1.5 text-[11px] italic text-slate-400/90 line-clamp-2">
                          “{ch.catchphrases[0]}”
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              两位群像挚友（Best-Friend Ensemble）
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SUPPORT_IDS.map((sid) => {
                const ch = CHARACTERS[sid];
                const portrait = ch.assets?.pngByExpression?.normal;
                return (
                  <div
                    key={sid}
                    data-testid={`codex-support-${sid}`}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs flex gap-3"
                  >
                    {portrait && (
                      <div className="w-14 h-20 shrink-0 rounded-lg border border-slate-700/60 bg-slate-950/70 overflow-hidden flex items-end justify-center">
                        <img
                          src={portrait}
                          alt={ch.name}
                          className="h-20 w-auto object-contain"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-bold" style={{ color: ch.accentColor }}>
                        {ch.name} ({ch.alias}) ·{' '}
                        <span className="text-slate-400 font-normal">{ch.badgeText}</span>
                      </div>
                      <p className="mt-1 text-slate-300 leading-relaxed">{ch.bio}</p>
                      <div className="mt-1.5 text-[11px] text-slate-400">
                        标志道具：<span className="text-slate-200">{ch.signatureProp}</span>
                      </div>
                      {ch.catchphrases[0] && (
                        <div className="mt-1 text-[11px] italic text-slate-400/90">
                          “{ch.catchphrases[0]}”
                        </div>
                      )}
                    </div>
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
