import React from 'react';
import { Heart, Lock, MapPin, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { evaluateCondition } from '../engine/conditionEvaluator';
import type { GamepadBrand } from '../engine/gamepadEngine';
import type { GameState, HubOption } from '../types/game';
import { GamepadGlyph } from './GamepadGlyph';

interface FreeActionHubProps {
  title: string;
  prompt: string;
  remainingActions?: number;
  options: HubOption[];
  gameState: GameState;
  gamepadBrand?: GamepadBrand | null;
  onSelect: (optionId: string) => void;
}

export const FreeActionHub: React.FC<FreeActionHubProps> = ({
  title,
  prompt,
  remainingActions,
  options,
  gameState,
  gamepadBrand = null,
  onSelect,
}) => {
  return (
    <div
      data-testid="free-action-hub"
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm px-4 py-16 overflow-y-auto"
    >
      <div className="w-full max-w-5xl glass-panel rounded-2xl border border-pink-400/35 p-5 sm:p-6 shadow-2xl my-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-pink-300">
            <Sparkles className="w-4 h-4" />
            <span>自由活动 · 邀约选择 ({title})</span>
          </div>
          {typeof remainingActions === 'number' && (
            <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-0.5 text-xs font-semibold text-cyan-200">
              剩余行动次数：{remainingActions}
            </span>
          )}
        </div>

        <h3 className="text-base sm:text-lg font-bold text-white mb-4">{prompt}</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {options.map((opt) => {
            const ch = CHARACTERS[opt.heroineId];
            const evalRes = evaluateCondition(gameState, opt.condition);
            const reason = opt.disabledReason && !evalRes.ok ? opt.disabledReason : evalRes.reason;
            const portrait =
              ch?.assets?.pngByExpression?.happy ?? ch?.assets?.pngByExpression?.normal;
            const aff = gameState.affection[opt.heroineId] ?? 0;
            const bond = gameState.bondRank?.[opt.heroineId] ?? 0;

            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`hub-opt-${opt.id}`}
                disabled={!evalRes.ok}
                onClick={() => evalRes.ok && onSelect(opt.id)}
                className={`group text-left rounded-xl border p-3.5 transition flex flex-col justify-between gap-2.5 ${
                  evalRes.ok
                    ? 'border-slate-700/80 bg-slate-900/90 hover:border-pink-400/60 hover:bg-slate-800/90 cursor-pointer shadow-lg'
                    : 'border-slate-800 bg-slate-900/40 text-slate-500 cursor-not-allowed opacity-70'
                }`}
              >
                <div className="flex items-start gap-3">
                  {portrait && (
                    <div
                      className="w-16 h-20 shrink-0 rounded-lg border bg-slate-950/80 overflow-hidden flex items-end justify-center"
                      style={{ borderColor: `${ch?.accentColor ?? '#38bdf8'}55` }}
                    >
                      <img
                        src={portrait}
                        alt={ch?.name ?? opt.heroineId}
                        className="h-20 w-auto object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-xs font-extrabold truncate"
                        style={{ color: ch?.accentColor ?? '#f472b6' }}
                      >
                        {ch?.name} · {ch?.alias.split(' / ')[0]}
                      </span>
                      {!evalRes.ok && <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                      <span className="inline-flex items-center gap-0.5 text-rose-300 font-semibold">
                        <Heart className="w-3 h-3 fill-current" />
                        {aff}
                      </span>
                      <span className="text-amber-300/90">· 羁绊 Lv.{bond}</span>
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-cyan-300/90">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{opt.location}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-white group-hover:text-pink-200 transition-colors">
                      {opt.title}
                    </div>
                    {opt.tag && (
                      <span className="rounded bg-pink-500/20 border border-pink-400/30 px-1.5 py-0.5 text-[10px] font-semibold text-pink-200 shrink-0">
                        {opt.tag}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-300/90 leading-relaxed line-clamp-2">
                    {opt.preview}
                  </p>
                  {!evalRes.ok && reason && (
                    <div className="mt-1.5 text-[11px] text-rose-300">不可选：{reason}</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {gamepadBrand && (
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-end gap-2 text-xs text-slate-300">
            <GamepadGlyph brand={gamepadBrand} action="dpad" size="xs" />
            <span>选择邀约对象</span>
            <GamepadGlyph brand={gamepadBrand} action="confirm" size="xs" />
            <span>确认出发</span>
          </div>
        )}
      </div>
    </div>
  );
};
