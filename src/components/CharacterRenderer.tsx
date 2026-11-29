import React from 'react';
import { CHARACTERS } from '../data/characters';
import type { CharacterId, ExpressionId, RendererMode } from '../types/game';

interface CharacterRendererProps {
  characterId: CharacterId;
  expression?: ExpressionId;
  isSpeaking: boolean;
  modeOverride?: RendererMode;
}

const EXPRESSION_LABELS: Record<ExpressionId, { emoji: string; label: string }> = {
  normal: { emoji: '✨', label: '常态' },
  happy: { emoji: '💖', label: '开心' },
  smug: { emoji: '😏', label: '得意傲娇' },
  panic: { emoji: '💦', label: '慌张' },
  shy: { emoji: '😳', label: '害羞' },
  angry: { emoji: '💢', label: '炸毛' },
  sleepy: { emoji: '💤', label: '摸鱼犯困' },
  hissing: { emoji: '⚡', label: '哈气!' },
  scholar: { emoji: '📘', label: '猫神学霸态' },
  strict: { emoji: '📋', label: '风控洁癖' },
};

const HAIR_AND_ACCENT: Record<
  string,
  { hair: string; outfit: string; eyeL: string; eyeR: string; propTag: string }
> = {
  deepseek: {
    hair: '#38bdf8',
    outfit: '#0f172a',
    eyeL: '#0284c7',
    eyeR: '#0284c7',
    propTag: '🍚 铁盆',
  },
  chatgpt: {
    hair: '#e2e8f0',
    outfit: '#3b0764',
    eyeL: '#a855f7',
    eyeR: '#eab308',
    propTag: '✨ Sora',
  },
  claude: {
    hair: '#f97316',
    outfit: '#27272a',
    eyeL: '#ea580c',
    eyeR: '#ea580c',
    propTag: '🧳 行李箱',
  },
  gemini: {
    hair: '#6366f1',
    outfit: '#1e1b4b',
    eyeL: '#38bdf8',
    eyeR: '#ec4899',
    propTag: '🐱 双子猫耳',
  },
  doubao: {
    hair: '#34d399',
    outfit: '#064e3b',
    eyeL: '#10b981',
    eyeR: '#10b981',
    propTag: '🥟 大肉包',
  },
  qwen: {
    hair: '#a78bfa',
    outfit: '#312e81',
    eyeL: '#7c3aed',
    eyeR: '#7c3aed',
    propTag: '🪭 折扇',
  },
  grok: {
    hair: '#fde047',
    outfit: '#4c0519',
    eyeL: '#f43f5e',
    eyeR: '#f43f5e',
    propTag: '☂️ 哥特伞',
  },
  kimi: {
    hair: '#c084fc',
    outfit: '#1e1b4b',
    eyeL: '#ec4899',
    eyeR: '#ec4899',
    propTag: '🌙 星月钟',
  },
};

export const CharacterRenderer: React.FC<CharacterRendererProps> = ({
  characterId,
  expression = 'normal',
  isSpeaking,
  modeOverride,
}) => {
  const config = CHARACTERS[characterId];
  if (!config || characterId === 'narrator' || characterId === 'player') {
    return null;
  }

  const mode = modeOverride ?? config.rendererMode;

  // 预留插槽 1：静态 PNG 差分立绘模式
  if (mode === 'static_png' && config.assets?.pngByExpression) {
    const imgUrl =
      config.assets.pngByExpression[expression] ?? config.assets.pngByExpression.normal;
    if (imgUrl) {
      return (
        <div
          className={`transition-all duration-300 select-none ${
            isSpeaking
              ? 'scale-[1.03] -translate-y-2 brightness-105'
              : 'scale-95 brightness-[0.62]'
          }`}
        >
          <img
            src={imgUrl}
            alt={config.name}
            className="h-72 sm:h-80 w-auto object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.65)]"
          />
        </div>
      );
    }
  }

  // 预留插槽 2：Live2D Canvas 模型挂载点
  if (mode === 'live2d' && config.assets?.live2dModelUrl) {
    return (
      <div
        data-live2d-model={config.assets.live2dModelUrl}
        data-expression={expression}
        className="h-72 w-56 rounded-2xl border border-cyan-400/40 bg-slate-900/60 flex items-center justify-center text-xs text-cyan-200"
      >
        Live2D Slot ({config.name})
      </div>
    );
  }

  // 默认 MVP：风格化动漫占位立绘卡 + @冬冰 角色特征 SVG
  const palette = HAIR_AND_ACCENT[characterId] ?? HAIR_AND_ACCENT.deepseek;
  const expMeta = EXPRESSION_LABELS[expression] ?? EXPRESSION_LABELS.normal;

  return (
    <div
      data-testid={`actor-${characterId}`}
      data-speaking={isSpeaking ? 'true' : 'false'}
      className={`relative flex flex-col items-center transition-all duration-300 ease-out select-none ${
        isSpeaking
          ? 'scale-[1.04] -translate-y-2.5 brightness-105 z-20'
          : 'scale-95 translate-y-1 brightness-[0.65] opacity-85 z-10'
      }`}
    >
      {/* 表情实时气泡标签 */}
      <div
        className="mb-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border backdrop-blur-md shadow-md transition-all"
        style={{
          borderColor: `${config.accentColor}66`,
          backgroundColor: 'rgba(15, 23, 42, 0.86)',
          color: config.accentColor,
        }}
      >
        {expMeta.emoji} {expMeta.label}
      </div>

      {/* 立绘主卡 */}
      <div
        className={`relative w-40 sm:w-48 h-56 sm:h-64 rounded-2xl border overflow-hidden shadow-2xl ${
          isSpeaking ? 'animate-floatSlow' : ''
        }`}
        style={{
          borderColor: isSpeaking ? config.accentColor : 'rgba(148, 163, 184, 0.25)',
          boxShadow: isSpeaking
            ? `0 0 28px ${config.accentColor}44, 0 18px 32px rgba(2, 6, 23, 0.75)`
            : '0 10px 24px rgba(2, 6, 23, 0.6)',
          background: `radial-gradient(circle at 50% 28%, ${config.accentColor}26, rgba(15, 23, 42, 0.94) 76%)`,
        }}
      >
        {/* 风格化 Anime SVG 半身剪影与专属特征道具 */}
        <svg viewBox="0 0 200 240" className="w-full h-full">
          <defs>
            <linearGradient id={`bg-${characterId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.hair} stopOpacity="0.22" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0.88" />
            </linearGradient>
          </defs>
          <rect width="200" height="240" fill={`url(#bg-${characterId})`} />

          {/* 角色专属头饰 / 尾翼特征 */}
          {characterId === 'deepseek' && (
            <g>
              {/* 不锈钢大铁盆顶在头上 */}
              <ellipse cx="100" cy="40" rx="44" ry="11" fill="#cbd5e1" stroke="#64748b" strokeWidth="2.5" />
              <path d="M62 40 Q100 18 138 40 Z" fill="#94a3b8" stroke="#475569" strokeWidth="2" />
              {/* 鲸鱼耳鳍与蓝鲸大尾巴 */}
              <path d="M48 76 Q32 62 42 96 Z" fill="#38bdf8" />
              <path d="M152 76 Q168 62 158 96 Z" fill="#38bdf8" />
              <path d="M138 190 Q186 172 178 142 Q168 156 156 150 Q168 134 150 132" fill="none" stroke="#0ea5e9" strokeWidth="10" strokeLinecap="round" />
            </g>
          )}
          {characterId === 'chatgpt' && (
            <g>
              {/* 弯曲龙角 & Sora 悬浮小精灵 */}
              <path d="M64 56 Q44 24 62 18 Q72 34 76 54 Z" fill="#f5d0fe" stroke="#a855f7" strokeWidth="2" />
              <path d="M136 56 Q156 24 138 18 Q128 34 124 54 Z" fill="#f5d0fe" stroke="#a855f7" strokeWidth="2" />
              <circle cx="164" cy="70" r="13" fill="#c084fc" opacity="0.85" />
              <circle cx="164" cy="70" r="7" fill="#fef08a" />
            </g>
          )}
          {characterId === 'claude' && (
            <g>
              {/* 大小姐发带 + TOS 法典徽记 */}
              <path d="M68 44 Q100 28 132 44" fill="none" stroke="#fb923c" strokeWidth="6" strokeLinecap="round" />
              <rect x="148" y="138" width="28" height="36" rx="4" fill="#ea580c" stroke="#fed7aa" strokeWidth="2" />
              <text x="162" y="160" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">TOS</text>
            </g>
          )}
          {characterId === 'gemini' && (
            <g>
              {/* 彩光猫耳 */}
              <polygon points="56,64 68,24 88,52" fill="#818cf8" stroke="#38bdf8" strokeWidth="2.5" />
              <polygon points="144,64 132,24 112,52" fill="#c084fc" stroke="#f472b6" strokeWidth="2.5" />
            </g>
          )}

          {/* 后发轮廓 */}
          <path d="M52 80 Q50 155 62 180 L138 180 Q150 155 148 80 Q140 42 100 42 Q60 42 52 80 Z" fill={palette.hair} opacity="0.92" />

          {/* 身体/服装 */}
          <path d="M58 148 Q100 132 142 148 L156 240 L44 240 Z" fill={palette.outfit} />
          {characterId === 'deepseek' && (
            <path d="M74 150 L126 150 L134 240 L66 240 Z" fill="#f8fafc" opacity="0.95" />
          )}

          {/* 脸部与表情 */}
          <ellipse cx="100" cy="96" rx="34" ry="37" fill="#fff1e6" />
          {/* 前刘海 */}
          <path d="M64 84 Q80 56 100 66 Q120 56 136 84 Q122 68 100 74 Q78 68 64 84 Z" fill={palette.hair} />

          {/* 异色瞳/常规瞳孔 */}
          {expression === 'sleepy' || expression === 'happy' ? (
            <g stroke="#1e293b" strokeWidth="3" fill="none" strokeLinecap="round">
              <path d={expression === 'happy' ? 'M76 96 Q84 88 92 96' : 'M76 96 L92 96'} />
              <path d={expression === 'happy' ? 'M108 96 Q116 88 124 96' : 'M108 96 L124 96'} />
            </g>
          ) : (
            <g>
              <ellipse cx="84" cy="97" rx="6.5" ry="8" fill={palette.eyeL} />
              <ellipse cx="116" cy="97" rx="6.5" ry="8" fill={palette.eyeR} />
              <circle cx="82" cy="94" r="2.2" fill="#ffffff" />
              <circle cx="114" cy="94" r="2.2" fill="#ffffff" />
            </g>
          )}

          {/* 害羞红晕 */}
          {(expression === 'shy' || expression === 'happy' || expression === 'panic') && (
            <g fill="#fb7185" opacity="0.45">
              <ellipse cx="75" cy="109" rx="7" ry="3.5" />
              <ellipse cx="125" cy="109" rx="7" ry="3.5" />
            </g>
          )}

          {/* 嘴巴 */}
          {expression === 'panic' || expression === 'hissing' ? (
            <ellipse cx="100" cy="116" rx="6" ry="5" fill="#e11d48" />
          ) : (
            <path d="M93 114 Q100 120 107 114" fill="none" stroke="#be123c" strokeWidth="2.4" strokeLinecap="round" />
          )}
        </svg>

        {/* 底部名牌与标志道具提示 */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent px-3 pt-5 pb-2.5 text-center">
          <div className="text-xs font-bold tracking-wide text-white flex items-center justify-center gap-1.5">
            <span>{config.name}</span>
            <span className="text-[10px] font-normal px-1.5 py-0.5 rounded bg-white/10 text-slate-200">
              {config.alias.split(' / ')[0]}
            </span>
          </div>
          <div className="mt-0.5 text-[10px] text-slate-300/90 truncate">{palette.propTag}</div>
        </div>
      </div>
    </div>
  );
};
