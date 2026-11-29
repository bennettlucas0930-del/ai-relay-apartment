import React from 'react';
import { BookUser, Cpu, Home, ShieldAlert, Trophy, Volume2 } from 'lucide-react';
import type { GameState } from '../types/game';

interface TopHudProps {
  gameState: GameState;
  unlockedCount: number;
  totalEndings: number;
  onOpenCodex: () => void;
  onOpenGallery: () => void;
  onOpenAudio: () => void;
  onReturnTitle: () => void;
}

const TIME_LABEL: Record<GameState['timeSlot'], string> = {
  midnight: '凌晨 · 爆栈时分',
  morning: '清晨 · 合租早高峰',
  afternoon: '午后 · 接单攻坚',
  evening: '夜晚 · 宵夜复盘',
};

export const TopHud: React.FC<TopHudProps> = ({
  gameState,
  unlockedCount,
  totalEndings,
  onOpenCodex,
  onOpenGallery,
  onOpenAudio,
  onReturnTitle,
}) => {
  const riskColor =
    gameState.riskLevel >= 75
      ? 'bg-rose-500'
      : gameState.riskLevel >= 45
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  const tokenDanger = gameState.tokens <= 200;

  return (
    <header className="absolute top-0 inset-x-0 z-30 border-b border-cyan-500/20 bg-slate-950/80 backdrop-blur-md px-3 sm:px-6 py-2.5">
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
        {/* 左侧：中转站日期 + Token + 风控 */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2 rounded-lg bg-slate-900/90 border border-slate-700/70 px-2.5 py-1">
            <span className="text-xs font-bold text-cyan-300">DAY {gameState.day}</span>
            <span className="hidden md:inline text-[11px] text-slate-400">
              {TIME_LABEL[gameState.timeSlot]}
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
              tokenDanger
                ? 'border-rose-500/60 bg-rose-950/50 text-rose-200 animate-pulse'
                : 'border-cyan-500/30 bg-slate-900/90 text-cyan-200'
            }`}
            title="中转站剩余预算（归零将触发倒闭 Bad End）"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>Token: {gameState.tokens}</span>
          </div>

          <div
            className="flex items-center gap-2 rounded-lg border border-orange-500/30 bg-slate-900/90 px-2.5 py-1 min-w-[150px]"
            title="小克风控值（达到 100 将立刻触发永久封号 Bad End）"
          >
            <ShieldAlert
              className={`w-3.5 h-3.5 ${
                gameState.riskLevel >= 75 ? 'text-rose-400 animate-bounce' : 'text-orange-400'
              }`}
            />
            <div className="flex-1">
              <div className="flex justify-between text-[10px] leading-none mb-1">
                <span className="text-slate-300">风控值</span>
                <span className={gameState.riskLevel >= 75 ? 'text-rose-300 font-bold' : 'text-slate-200'}>
                  {gameState.riskLevel}/100
                </span>
              </div>
              <div className="h-1.5 w-24 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${riskColor}`}
                  style={{ width: `${Math.min(100, Math.max(0, gameState.riskLevel))}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：档案/好感、图鉴、返回标题 */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenCodex}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-950/40 hover:bg-cyan-900/50 px-2.5 py-1.5 text-xs font-medium text-cyan-100 transition"
          >
            <BookUser className="w-3.5 h-3.5" />
            <span>角色好感档案</span>
          </button>

          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-slate-900/90 hover:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">结局</span>
            <span>
              {unlockedCount}/{totalEndings}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAudio}
            data-testid="hud-audio-btn"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 hover:bg-slate-800 px-2.5 py-1.5 text-xs text-cyan-200 transition"
            title="声音与配音调节"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">声音</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 hover:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300 transition"
            title="返回标题界面"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
