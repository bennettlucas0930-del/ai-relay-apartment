import React from 'react';
import {
  BookUser,
  Cpu,
  Gamepad2,
  GitBranch,
  Home,
  Image,
  MessageCircleHeart,
  ShieldAlert,
  Trophy,
  Volume2,
} from 'lucide-react';
import { CG_MANIFEST } from '../data/cgManifest';
import {
  formatGamepadShortName,
  getGamepadBrandShortTag,
  type GamepadBrand,
} from '../engine/gamepadEngine';
import type { GameState } from '../types/game';
import { GamepadGlyph } from './GamepadGlyph';

interface TopHudProps {
  gameState: GameState;
  unlockedEndingsCount: number;
  totalEndings: number;
  unlockedCgsCount: number;
  connectedPadName?: string | null;
  gamepadBrand?: GamepadBrand | null;
  onOpenCodex: () => void;
  onOpenPhone: () => void;
  onOpenCgGallery: () => void;
  onOpenFlowchart: () => void;
  onOpenGallery: () => void;
  onOpenAudio: () => void;
  onOpenGamepadHelp?: () => void;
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
  unlockedEndingsCount,
  totalEndings,
  unlockedCgsCount,
  connectedPadName = null,
  gamepadBrand = null,
  onOpenCodex,
  onOpenPhone,
  onOpenCgGallery,
  onOpenFlowchart,
  onOpenGallery,
  onOpenAudio,
  onOpenGamepadHelp,
  onReturnTitle,
}) => {
  const padConnected = Boolean(gamepadBrand);
  const padShortName = connectedPadName && gamepadBrand
    ? formatGamepadShortName(connectedPadName, gamepadBrand)
    : null;
  const riskColor =
    gameState.riskLevel >= 75
      ? 'bg-rose-500'
      : gameState.riskLevel >= 45
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  const tokenDanger = gameState.tokens <= 200;
  const unreadMessagesCount = (gameState.messages ?? []).filter((m) => !m.read).length;

  return (
    <header className="absolute top-0 inset-x-0 z-30 border-b border-cyan-500/20 bg-slate-950/80 backdrop-blur-md px-3 sm:px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        {/* 左侧：中转站日期 + Token + 风控 */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 rounded-lg bg-slate-900/90 border border-slate-700/70 px-2.5 py-1">
            <span className="text-xs font-bold text-cyan-300">DAY {gameState.day}</span>
            <span className="hidden md:inline text-[11px] text-slate-400">
              {TIME_LABEL[gameState.timeSlot]}
            </span>
          </div>

          <div
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
              tokenDanger
                ? 'border-amber-500/60 bg-amber-950/40 text-amber-200'
                : 'border-cyan-500/30 bg-slate-900/90 text-cyan-200'
            }`}
            title="中转站剩余活力预算（日常偏低时触发千姐/豆姐喜剧救场；仅极端作死分支会破产）"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            <span>Token: {gameState.tokens}</span>
          </div>

          <div
            className="flex items-center gap-2 rounded-lg border border-orange-500/30 bg-slate-900/90 px-2.5 py-1 min-w-[140px]"
            title="小克风控警戒值（日常满值将触发千姐/豆姐缓冲救场；仅作死越狱分支触发封号）"
          >
            <ShieldAlert
              className={`w-3.5 h-3.5 ${
                gameState.riskLevel >= 75 ? 'text-rose-400 animate-pulse' : 'text-orange-400'
              }`}
            />
            <div className="flex-1">
              <div className="flex justify-between text-[10px] leading-none mb-1">
                <span className="text-slate-300">风控警戒</span>
                <span className={gameState.riskLevel >= 75 ? 'text-rose-300 font-bold' : 'text-slate-200'}>
                  {gameState.riskLevel}/100
                </span>
              </div>
              <div className="h-1.5 w-20 sm:w-24 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${riskColor}`}
                  style={{ width: `${Math.min(100, Math.max(0, gameState.riskLevel))}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：档案/好感、私信、CG画廊、流程图、结局、音频、返回标题 */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenCodex}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-950/40 hover:bg-cyan-900/50 px-2.5 py-1.5 text-xs font-medium text-cyan-100 transition"
          >
            <BookUser className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">女主档案</span>
          </button>

          <button
            type="button"
            data-testid="hud-phone-btn"
            onClick={onOpenPhone}
            className="relative inline-flex items-center gap-1.5 rounded-lg border border-pink-500/35 bg-pink-950/35 hover:bg-pink-900/50 px-2.5 py-1.5 text-xs font-medium text-pink-100 transition"
            title="手机私信与约会邀约"
          >
            <MessageCircleHeart className="w-3.5 h-3.5 text-pink-300" />
            <span className="hidden sm:inline">私信</span>
            {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="phone" size="xs" />}
            {unreadMessagesCount > 0 && (
              <span
                data-testid="phone-unread-badge"
                className="inline-flex items-center justify-center min-w-[16px] h-4 rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white"
              >
                {unreadMessagesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="hud-cg-btn"
            onClick={onOpenCgGallery}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/35 bg-slate-900/90 hover:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-purple-200 transition"
            title="Event CG 回想画廊"
          >
            <Image className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">CG</span>
            <span>
              {unlockedCgsCount}/{CG_MANIFEST.length}
            </span>
          </button>

          <button
            type="button"
            data-testid="hud-flowchart-btn"
            onClick={onOpenFlowchart}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 hover:bg-slate-800 px-2.5 py-1.5 text-xs text-sky-200 transition"
            title="Day 0–25 章节流程图"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">流程图</span>
            {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="flowchart" size="xs" />}
          </button>

          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-slate-900/90 hover:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>
              {unlockedEndingsCount}/{totalEndings}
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
          </button>

          {onOpenGamepadHelp && (
            <button
              type="button"
              onClick={onOpenGamepadHelp}
              data-testid="hud-gamepad-btn"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                padConnected
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                  : 'border-slate-700 bg-slate-900/90 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
              title={
                padConnected
                  ? `已接入手柄：${padShortName ?? ''}（点击查看键位）`
                  : 'PC 手柄键位指南'
              }
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              {gamepadBrand && (
                <span className="font-bold text-[10px]">{getGamepadBrandShortTag(gamepadBrand)}</span>
              )}
            </button>
          )}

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
