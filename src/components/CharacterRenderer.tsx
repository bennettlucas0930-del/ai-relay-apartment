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
  sad: { emoji: '💧', label: '委屈落泪' },
  sleepy: { emoji: '💤', label: '摸鱼犯困' },
  hissing: { emoji: '⚡', label: '哈气!' },
  scholar: { emoji: '📘', label: '猫神学霸态' },
  strict: { emoji: '📋', label: '风控洁癖' },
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
  const expMeta = EXPRESSION_LABELS[expression] ?? EXPRESSION_LABELS.normal;
  const isMini = characterId === 'chatgpt_mini';

  // 预留 Live2D Canvas 模型挂载点
  if (mode === 'live2d' && config.assets?.live2dModelUrl) {
    return (
      <div
        data-live2d-model={config.assets.live2dModelUrl}
        data-expression={expression}
        className="h-80 w-60 rounded-2xl border border-cyan-400/40 bg-slate-900/60 flex items-center justify-center text-xs text-cyan-200"
      >
        Live2D Slot ({config.name})
      </div>
    );
  }

  const imgUrl =
    config.assets?.pngByExpression?.[expression] ?? config.assets?.pngByExpression?.normal;

  return (
    <div
      data-testid={`actor-${characterId}`}
      data-speaking={isSpeaking ? 'true' : 'false'}
      className={`relative flex flex-col items-center transition-all duration-300 ease-out select-none ${
        isSpeaking
          ? `${isMini ? 'scale-95' : 'scale-[1.06]'} -translate-y-3 brightness-105 z-20`
          : `${isMini ? 'scale-[0.82]' : 'scale-95'} translate-y-1 brightness-[0.62] opacity-85 z-10`
      }`}
    >
      {/* 表情实时气泡 + 特殊状态提示 */}
      <div
        className="mb-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border backdrop-blur-md shadow-lg transition-all flex items-center gap-1"
        style={{
          borderColor: `${config.accentColor}88`,
          backgroundColor: 'rgba(15, 23, 42, 0.85)',
          color: config.accentColor,
        }}
      >
        <span>{isMini ? '🥣 额度耗尽 · 小小蠢龙娘' : `${expMeta.emoji} ${expMeta.label}`}</span>
      </div>

      {/* 高清透明立绘本体（无外框遮挡，带说话发光与动态效果） */}
      <div className={`relative flex items-end justify-center ${isSpeaking ? 'animate-floatSlow' : ''}`}>
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={config.name}
            draggable={false}
            className={`${
              isMini ? 'h-48 sm:h-60' : 'h-60 sm:h-80'
            } w-auto object-contain transition-all duration-300`}
            style={{
              filter: isSpeaking
                ? `drop-shadow(0 0 18px ${config.accentColor}66) drop-shadow(0 16px 26px rgba(2,6,23,0.78))`
                : 'drop-shadow(0 12px 20px rgba(2,6,23,0.72))',
            }}
          />
        ) : null}

        {/* 动态情绪装饰角标 */}
        {(expression === 'panic' || expression === 'angry' || expression === 'hissing') && (
          <span
            className="absolute top-3 right-2 text-lg sm:text-xl animate-bounce pointer-events-none"
            aria-hidden="true"
          >
            {expression === 'panic' ? '💦' : expression === 'angry' ? '💢' : '⚡'}
          </span>
        )}
      </div>

      {/* 极简半透明角色名牌 */}
      <div
        className="-mt-2 px-3 py-0.5 rounded-full border backdrop-blur-md shadow-md text-[11px] font-bold text-white flex items-center gap-1.5"
        style={{
          borderColor: isSpeaking ? config.accentColor : 'rgba(148,163,184,0.35)',
          backgroundColor: 'rgba(9, 14, 29, 0.88)',
        }}
      >
        <span>{config.name}</span>
        <span className="text-[10px] font-normal text-slate-300">
          {config.alias.split(' / ')[0]}
        </span>
      </div>
    </div>
  );
};
