import React from 'react';
import { Award, RotateCcw, ShieldX, Sparkles, Trophy } from 'lucide-react';
import type { GamepadBrand } from '../engine/gamepadEngine';
import type { StoryNode } from '../types/game';
import { GamepadGlyph } from './GamepadGlyph';

interface EndingCardProps {
  node: Extract<StoryNode, { type: 'ending' }>;
  interceptReason?: 'risk_banned' | 'bankrupt' | null;
  gamepadBrand?: GamepadBrand | null;
  onRestart: () => void;
  onOpenGallery: () => void;
  onOpenLoad: () => void;
}

export const EndingCard: React.FC<EndingCardProps> = ({
  node,
  interceptReason,
  gamepadBrand = null,
  onRestart,
  onOpenGallery,
  onOpenLoad,
}) => {
  const isBad = node.category === 'bad';
  const badgeStyle =
    node.category === 'true'
      ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
      : node.category === 'good'
        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
        : 'border-rose-400/60 bg-rose-500/20 text-rose-200';

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 backdrop-blur-md px-4">
      <div
        data-testid="ending-card"
        className={`w-full max-w-xl glass-panel rounded-2xl border p-6 sm:p-8 shadow-2xl ${
          isBad ? 'border-rose-500/50' : 'border-cyan-400/50'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${badgeStyle}`}>
            {isBad ? <ShieldX className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{node.subtitle}</span>
          </span>
          <span className="text-xs text-slate-400">结局已收录图鉴</span>
        </div>

        {interceptReason === 'risk_banned' && (
          <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
            ⚡ 触发全局风控熔断拦截器（风控值 ≥ 100）：当前剧情已被强制中止！
          </div>
        )}
        {interceptReason === 'bankrupt' && (
          <div className="mb-3 rounded-lg border border-amber-500/40 bg-amber-950/60 px-3 py-2 text-xs text-amber-200">
            💸 触发预算熔断拦截器（Token ≤ 0）：中转站因欠费停机！
          </div>
        )}

        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <Award className={`w-6 h-6 ${isBad ? 'text-rose-400' : 'text-amber-300'}`} />
          <span>《{node.title}》</span>
        </h2>

        <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-200">{node.summary}</p>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>重新开局</span>
            {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="confirm" size="xs" />}
          </button>
          <button
            type="button"
            onClick={onOpenLoad}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800/90 hover:bg-slate-700 px-4 py-2.5 text-sm font-medium text-slate-100 transition"
          >
            <span>读取分支存档</span>
          </button>
          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-2.5 text-sm font-medium text-amber-200 transition"
          >
            <Trophy className="w-4 h-4" />
            <span>结局图鉴</span>
          </button>
        </div>
      </div>
    </div>
  );
};
