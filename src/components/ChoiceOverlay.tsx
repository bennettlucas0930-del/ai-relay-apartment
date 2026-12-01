import React from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { evaluateCondition } from '../engine/conditionEvaluator';
import type { GamepadBrand } from '../engine/gamepadEngine';
import type { ChoiceOption, GameState } from '../types/game';
import { GamepadGlyph } from './GamepadGlyph';

interface ChoiceOverlayProps {
  prompt: string;
  options: ChoiceOption[];
  gameState: GameState;
  gamepadBrand?: GamepadBrand | null;
  onSelect: (optionId: string) => void;
}

export const ChoiceOverlay: React.FC<ChoiceOverlayProps> = ({
  prompt,
  options,
  gameState,
  gamepadBrand = null,
  onSelect,
}) => {
  return (
    <div
      data-testid="choice-overlay"
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm px-4"
    >
      <div className="w-full max-w-2xl glass-panel rounded-2xl border border-cyan-500/40 p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-2">
          <Sparkles className="w-4 h-4" />
          <span>关键分支决策</span>
        </div>
        <h3 className="text-base sm:text-lg font-bold text-white mb-4">{prompt}</h3>

        <div className="space-y-2.5">
          {options.map((opt) => {
            const evalRes = evaluateCondition(gameState, opt.condition);
            const reason = opt.disabledReason && !evalRes.ok ? opt.disabledReason : evalRes.reason;

            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`choice-${opt.id}`}
                disabled={!evalRes.ok}
                onClick={() => evalRes.ok && onSelect(opt.id)}
                className={`w-full text-left rounded-xl border px-4 py-3 transition ${
                  evalRes.ok
                    ? 'border-cyan-400/40 bg-slate-900/90 hover:bg-cyan-950/60 hover:border-cyan-300 text-white cursor-pointer'
                    : 'border-slate-700/60 bg-slate-900/45 text-slate-500 cursor-not-allowed'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold">{opt.text}</span>
                  {!evalRes.ok && <Lock className="w-4 h-4 text-rose-400/80 shrink-0 mt-0.5" />}
                </div>
                {!evalRes.ok && reason && (
                  <div className="mt-1 text-xs text-rose-300/90">不可选原因：{reason}</div>
                )}
              </button>
            );
          })}
        </div>

        {gamepadBrand && (
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-end gap-2 text-xs text-slate-300">
            <GamepadGlyph brand={gamepadBrand} action="dpad" size="xs" />
            <span>切换选项</span>
            <GamepadGlyph brand={gamepadBrand} action="confirm" size="xs" />
            <span>确认选择</span>
          </div>
        )}
      </div>
    </div>
  );
};
