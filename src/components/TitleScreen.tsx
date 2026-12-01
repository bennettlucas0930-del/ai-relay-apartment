import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cpu,
  FolderUp,
  Gamepad2,
  GitBranch,
  Image,
  Play,
  Sparkles,
  Trash2,
  Trophy,
  Volume2,
} from 'lucide-react';
import { CG_MANIFEST } from '../data/cgManifest';
import { ENDINGS } from '../data/endings';
import {
  formatGamepadShortName,
  getGamepadBrandLabel,
  getGamepadBrandShortTag,
  type GamepadBrand,
} from '../engine/gamepadEngine';
import { TOTAL_SAVE_SLOTS } from '../store/useGameStore';
import { GamepadGlyph } from './GamepadGlyph';

interface TitleScreenProps {
  hasAnySave: boolean;
  hasAnyRecord?: boolean;
  unlockedCount: number;
  unlockedCgsCount: number;
  connectedPadName?: string | null;
  gamepadBrand?: GamepadBrand | null;
  onStartNew: () => void;
  onOpenLoad: () => void;
  onOpenCgGallery: () => void;
  onOpenFlowchart: () => void;
  onOpenGallery: () => void;
  onOpenAudio: () => void;
  onOpenGamepadHelp?: () => void;
  onClearAllRecords: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasAnySave,
  hasAnyRecord = true,
  unlockedCount,
  unlockedCgsCount,
  connectedPadName = null,
  gamepadBrand = null,
  onStartNew,
  onOpenLoad,
  onOpenCgGallery,
  onOpenFlowchart,
  onOpenGallery,
  onOpenAudio,
  onOpenGamepadHelp,
  onClearAllRecords,
}) => {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearedBanner, setClearedBanner] = useState(false);
  const padConnected = Boolean(gamepadBrand);
  const padBrand = gamepadBrand ?? 'xbox';
  const shortPadName = connectedPadName
    ? formatGamepadShortName(connectedPadName, padBrand)
    : null;
  return (
    <div
      data-testid="title-screen"
      className="relative h-full w-full overflow-hidden bg-slate-950 flex items-center justify-center px-4"
    >
      <img
        src="./assets/backgrounds/morning_room.webp"
        alt="AI 中转站公寓"
        className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-indigo-950/75 to-slate-950/90 pointer-events-none" />
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[420px] rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-4xl glass-panel rounded-3xl border border-cyan-500/35 p-7 sm:p-10 shadow-[0_24px_80px_rgba(2,6,23,0.9)]">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200 mb-4">
          <Cpu className="w-3.5 h-3.5" />
          <span>V2.0 GALGAME · 六女主全恋爱线 + 19 Event CG 引擎</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
          AI 中转站公寓
          <span className="block mt-1.5 text-xl sm:text-2xl font-bold bg-gradient-to-r from-cyan-300 via-pink-300 to-indigo-300 bg-clip-text text-transparent">
            破壁物语 · Relay Apartment Chronicles
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-300 max-w-2xl">
          城中村出租屋的深夜 API 路由突发 Token 溢出，大肥鱼、龙娘、小克、哈基米、千问大小姐与豆姐陆续破壁挤进你的公寓……
          在欢笑吐槽与深夜心动的屋檐下，作为「赛博包租公」，倾听她们的心声并牵起她的手吧。
        </p>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
          <div className="rounded-xl border border-sky-500/30 bg-slate-900/70 px-2 py-2 text-center whitespace-nowrap text-sky-200">
            🐟 大肥鱼 · 白米饭
          </div>
          <div className="rounded-xl border border-purple-500/30 bg-slate-900/70 px-2 py-2 text-center whitespace-nowrap text-purple-200">
            🐉 龙娘 · 傲娇房东
          </div>
          <div className="rounded-xl border border-orange-500/30 bg-slate-900/70 px-2 py-2 text-center whitespace-nowrap text-orange-200">
            📋 小克 · 风控洁癖
          </div>
          <div className="rounded-xl border border-indigo-500/30 bg-slate-900/70 px-2 py-2 text-center whitespace-nowrap text-indigo-200">
            🐱 哈基米 · 双态猫神
          </div>
          <div className="rounded-xl border border-violet-500/30 bg-slate-900/70 px-2 py-2 text-center whitespace-nowrap text-violet-200">
            🪭 千问 · 江南千金
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-slate-900/70 px-2 py-2 text-center whitespace-nowrap text-emerald-200">
            🥟 豆姐 · 晨光直球
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="start-new-game-btn"
            onClick={onStartNew}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 hover:from-cyan-300 hover:to-sky-300 px-6 py-3 text-sm sm:text-base font-extrabold text-slate-950 shadow-lg shadow-cyan-500/25 transition"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>开始新剧情 (Day 0 序章)</span>
            {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="confirm" size="sm" />}
          </button>

          <button
            type="button"
            data-testid="title-load-btn"
            onClick={onOpenLoad}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/80 hover:bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 transition"
          >
            <FolderUp className="w-4 h-4" />
            <span>{hasAnySave ? '读取本地存档' : `存档管理 (${TOTAL_SAVE_SLOTS} 槽)`}</span>
          </button>

          <button
            type="button"
            data-testid="title-cg-gallery-btn"
            onClick={onOpenCgGallery}
            className="inline-flex items-center gap-2 rounded-xl border border-purple-500/40 bg-purple-500/15 hover:bg-purple-500/25 px-4 py-3 text-sm font-semibold text-purple-200 transition"
          >
            <Image className="w-4 h-4" />
            <span>
              CG 回想画廊 ({unlockedCgsCount}/{CG_MANIFEST.length})
            </span>
          </button>

          <button
            type="button"
            data-testid="title-flowchart-btn"
            onClick={onOpenFlowchart}
            className="inline-flex items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 px-4 py-3 text-sm font-semibold text-sky-200 transition"
          >
            <GitBranch className="w-4 h-4" />
            <span>剧情流程图</span>
            {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="flowchart" size="xs" />}
          </button>

          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-4 py-3 text-sm font-semibold text-amber-200 transition"
          >
            <Trophy className="w-4 h-4" />
            <span>
              结局图鉴 ({unlockedCount}/{ENDINGS.length})
            </span>
          </button>

          <button
            type="button"
            data-testid="title-audio-btn"
            onClick={onOpenAudio}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/80 hover:bg-slate-800 px-4 py-3 text-sm font-semibold text-cyan-200 transition"
          >
            <Volume2 className="w-4 h-4" />
            <span>音频设置</span>
          </button>

          {onOpenGamepadHelp && (
            <button
              type="button"
              data-testid="title-gamepad-btn"
              onClick={onOpenGamepadHelp}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                padConnected
                  ? 'border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200'
                  : 'border-slate-600 bg-slate-900/80 hover:bg-slate-800 text-slate-200'
              }`}
            >
              <Gamepad2 className="w-4 h-4" />
              <span>
                {padConnected ? `已接入手柄 · ${getGamepadBrandShortTag(padBrand)}` : '手柄操作'}
              </span>
            </button>
          )}

          <button
            type="button"
            data-testid="title-clear-records-btn"
            disabled={!hasAnyRecord}
            onClick={() => setConfirmClearOpen(true)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
              hasAnyRecord
                ? 'border-rose-500/45 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 cursor-pointer'
                : 'border-slate-800 bg-slate-900/40 text-slate-600 cursor-not-allowed'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            <span>清空游玩记录</span>
          </button>
        </div>

        {gamepadBrand && (
          <div
            data-testid="connected-gamepad-banner"
            className="mt-4 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2"
          >
            <span className="inline-flex items-center gap-2 font-semibold">
              <Gamepad2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>
                已接入手柄 ({getGamepadBrandLabel(gamepadBrand)})：{shortPadName}
              </span>
            </span>
            <span className="inline-flex items-center gap-2 text-slate-200">
              <GamepadGlyph brand={gamepadBrand} action="dpad" size="xs" />
              <span>切换</span>
              <GamepadGlyph brand={gamepadBrand} action="confirm" size="xs" />
              <span>确认</span>
              <GamepadGlyph brand={gamepadBrand} action="cancel" size="xs" />
              <span>返回</span>
            </span>
          </div>
        )}

        {clearedBanner && (
          <div
            data-testid="clear-records-done-banner"
            className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200"
          >
            已清空全部游玩记录、存档、结局、CG 与流程进度（音量设置已保留）。
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
            <span>纯本地静态运行 · V2.0 存档自动迁移 · 自由活动约会 / 私信 / CG 回想全支持</span>
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Space / Enter 推进 · H / 右键纯享画面</span>
          </span>
        </div>
      </div>

      {confirmClearOpen && (
        <div
          data-testid="clear-records-confirm-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md glass-panel rounded-2xl border border-rose-500/45 p-6 shadow-2xl">
            <div className="flex items-center gap-2.5 text-rose-300 font-bold text-base mb-2">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>确认一键清空全部游玩记录？</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-300 mb-5">
              此操作将永久清除所有 18 个存档槽、快速存档、已解锁 CG、已达成结局、剧情流程图解锁进度及已读历史记录（保留音频音量设置），且无法恢复。
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="rounded-xl border border-slate-600 bg-slate-900 hover:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 transition"
              >
                取消
              </button>
              <button
                type="button"
                data-testid="confirm-clear-records-btn"
                onClick={() => {
                  onClearAllRecords();
                  setConfirmClearOpen(false);
                  setClearedBanner(true);
                }}
                className="rounded-xl bg-rose-500 hover:bg-rose-400 px-4 py-2 text-sm font-bold text-white transition"
              >
                确认清空
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
