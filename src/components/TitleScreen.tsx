import React from 'react';
import { BookOpen, Cpu, FolderUp, Play, Sparkles, Trophy, Volume2 } from 'lucide-react';
import { ENDINGS } from '../data/endings';

interface TitleScreenProps {
  hasAnySave: boolean;
  unlockedCount: number;
  onStartNew: () => void;
  onOpenLoad: () => void;
  onOpenGallery: () => void;
  onOpenAudio: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasAnySave,
  unlockedCount,
  onStartNew,
  onOpenLoad,
  onOpenGallery,
  onOpenAudio,
}) => {
  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950 flex items-center justify-center px-4">
      <img
        src="./assets/backgrounds/morning_room.webp"
        alt="AI 中转站公寓"
        className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/85 via-indigo-950/75 to-slate-950/90 pointer-events-none" />
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[720px] h-[420px] rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-3xl glass-panel rounded-3xl border border-cyan-500/35 p-7 sm:p-10 shadow-[0_24px_80px_rgba(2,6,23,0.9)]">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200 mb-4">
          <Cpu className="w-3.5 h-3.5" />
          <span>DATA-DRIVEN CYBER GALGAME · 10h+ 可扩展剧本框架</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
          AI 中转站公寓
          <span className="block mt-1.5 text-xl sm:text-2xl font-bold bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-300 bg-clip-text text-transparent">
            破壁物语 · Relay Apartment Chronicles
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-300 max-w-2xl">
          城中村出租屋的深夜 API 路由突发 Token 溢出，头顶不锈钢铁盆的蓝色大肥鱼率先破屏而出，紧接着龙娘、小克、哈基米与客串众模型陆续挤进你的机房……
          在这个预算与风控值双线拉扯的合租日常里，作为「赛博包租公」，你能守住钱包与账号吗？
        </p>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-xl border border-sky-500/30 bg-slate-900/70 px-3 py-2 text-sky-200">
            🐟 大肥鱼 · 第一女主
          </div>
          <div className="rounded-xl border border-purple-500/30 bg-slate-900/70 px-3 py-2 text-purple-200">
            🐉 龙娘 · 防御性驾驶
          </div>
          <div className="rounded-xl border border-orange-500/30 bg-slate-900/70 px-3 py-2 text-orange-200">
            📋 小克 · 风控洁癖
          </div>
          <div className="rounded-xl border border-indigo-500/30 bg-slate-900/70 px-3 py-2 text-indigo-200">
            🐱 哈基米 · 双态随机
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
          </button>

          <button
            type="button"
            data-testid="title-load-btn"
            onClick={onOpenLoad}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/80 hover:bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-100 transition"
          >
            <FolderUp className="w-4 h-4" />
            <span>{hasAnySave ? '读取本地存档' : '存档管理 (6 槽)'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-5 py-3 text-sm font-semibold text-amber-200 transition"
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
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
            <span>纯本地静态运行 · Zustand localStorage 持久化存档 · 引擎剧本彻底分离</span>
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Space / Enter 推进剧情</span>
          </span>
        </div>
      </div>
    </div>
  );
};
