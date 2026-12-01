import React from 'react';
import { BACKGROUNDS } from '../data/backgrounds';
import { CG_BY_ID } from '../data/cgManifest';
import type { GamepadBrand } from '../engine/gamepadEngine';
import type { CharacterId, ExpressionId, GameState, StageActor } from '../types/game';
import { CharacterRenderer } from './CharacterRenderer';
import { GamepadGlyph } from './GamepadGlyph';

interface StageProps {
  backgroundId: string;
  actors: StageActor[];
  activeSpeaker?: CharacterId;
  speakerExpression?: ExpressionId;
  hasThinking?: boolean;
  gameState: GameState;
  activeCgId?: string | null;
  cgTransition?: 'fade' | 'flash';
  uiHidden?: boolean;
  gamepadBrand?: GamepadBrand | null;
  onRestoreUi?: () => void;
}

const SLOT_ORDER: Record<StageActor['slot'], string> = {
  left: 'order-1',
  center: 'order-2',
  right: 'order-3',
};

export function resolveEffectiveActorId(
  actorId: CharacterId,
  gameState: Pick<GameState, 'tokens' | 'flags'>,
): CharacterId {
  if (
    actorId === 'chatgpt' &&
    (gameState.tokens <= 300 || Boolean(gameState.flags.chatgpt_out_of_quota))
  ) {
    return 'chatgpt_mini';
  }
  return actorId;
}

export const Stage: React.FC<StageProps> = ({
  backgroundId,
  actors,
  activeSpeaker,
  speakerExpression,
  hasThinking = false,
  gameState,
  activeCgId,
  cgTransition = 'fade',
  uiHidden = false,
  gamepadBrand = null,
  onRestoreUi,
}) => {
  const bg = BACKGROUNDS[backgroundId] ?? BACKGROUNDS.midnight_room;
  const effectiveSpeaker = activeSpeaker
    ? resolveEffectiveActorId(activeSpeaker, gameState)
    : undefined;

  const resolvedCgId = activeCgId !== undefined ? activeCgId : (gameState.activeCgId ?? null);
  const activeCg = resolvedCgId ? CG_BY_ID[resolvedCgId] : undefined;

  return (
    <div
      onClick={() => {
        if (uiHidden && onRestoreUi) {
          onRestoreUi();
        }
      }}
      className={`relative w-full h-full overflow-hidden bg-gradient-to-b ${bg.gradientClass} transition-colors duration-700 ${
        uiHidden ? 'cursor-pointer' : ''
      }`}
    >
      {/* 精绘二次元场景背景图 */}
      <img
        key={bg.id}
        src={bg.imageUrl}
        alt={bg.name}
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover object-center opacity-95 transition-opacity duration-700 select-none"
      />

      {/* 暗角与底部对话可读性渐层遮罩 */}
      {!activeCg && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(2,6,23,0.45) 0%, rgba(2,6,23,0.08) 38%, rgba(2,6,23,0.55) 78%, rgba(2,6,23,0.88) 100%)',
          }}
        />
      )}

      {/* 场景徽标（纯享模式下自动隐藏） */}
      {!uiHidden && !activeCg && (
        <div className="absolute top-16 left-4 sm:left-6 z-10 pointer-events-none">
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-500/40 bg-slate-950/75 px-3 py-1 backdrop-blur-md shadow">
            <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-xs font-medium text-slate-100">{bg.name}</span>
            <span className="hidden sm:inline text-[11px] text-slate-300/90">· {bg.subtitle}</span>
          </div>
        </div>
      )}

      {/* 全屏 Event CG 演出层（激活时平滑覆盖舞台立绘） */}
      {activeCg ? (
        <div
          key={activeCg.id}
          data-testid="stage-cg-layer"
          data-cg-id={activeCg.id}
          className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950 animate-cg-fade"
        >
          <img
            src={activeCg.imagePath}
            alt={activeCg.title}
            draggable={false}
            className="w-full h-full object-cover object-center select-none"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: uiHidden
                ? 'linear-gradient(180deg, rgba(2,6,23,0.08) 0%, rgba(2,6,23,0) 60%, rgba(2,6,23,0.22) 100%)'
                : 'linear-gradient(180deg, rgba(2,6,23,0.45) 0%, rgba(2,6,23,0.04) 35%, rgba(2,6,23,0.35) 72%, rgba(2,6,23,0.82) 100%)',
            }}
          />
          {cgTransition === 'flash' && (
            <div className="absolute inset-0 bg-white pointer-events-none animate-cg-flash" />
          )}
          {!uiHidden && (
            <div className="absolute top-16 left-4 sm:left-6 z-20 pointer-events-none">
              <div className="inline-flex items-center gap-2 rounded-lg border border-pink-400/50 bg-slate-950/80 px-3 py-1 backdrop-blur-md shadow-lg">
                <span className="h-2 w-2 rounded-full bg-pink-400 animate-ping" />
                <span className="text-xs font-bold text-pink-200">EVENT CG · {activeCg.title}</span>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* 角色舞台站位区（同屏支持 1–3 人，高亮发言者；thinking 展开时自动上抬避让名牌） */
        <div
          className={`relative z-10 h-full w-full flex items-end justify-center gap-3 sm:gap-10 px-4 transition-all duration-300 ${
            uiHidden ? 'pb-8 sm:pb-12' : hasThinking ? 'pb-72 sm:pb-76' : 'pb-48 sm:pb-52'
          }`}
        >
          {actors.slice(0, 3).map((actor) => {
            const effId = resolveEffectiveActorId(actor.characterId, gameState);
            const isSpeaking = Boolean(effectiveSpeaker && effectiveSpeaker === effId);
            const isSpeakerMatch =
              actor.characterId === activeSpeaker ||
              (activeSpeaker === 'chatgpt_mini' && actor.characterId === 'chatgpt');
            const resolvedExpression =
              effId === 'chatgpt_mini'
                ? 'panic'
                : isSpeaking && speakerExpression && isSpeakerMatch
                  ? speakerExpression
                  : actor.expression;

            return (
              <div key={`${actor.characterId}-${actor.slot}`} className={SLOT_ORDER[actor.slot]}>
                <CharacterRenderer
                  characterId={effId}
                  expression={resolvedExpression}
                  isSpeaking={isSpeaking}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* 纯享模式底部极简恢复提示 */}
      {uiHidden && (
        <div
          data-testid="ui-hidden-hint"
          className="absolute bottom-3 right-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-slate-500/40 bg-slate-950/65 px-3 py-1 text-[11px] text-slate-300/85 backdrop-blur-md pointer-events-none"
        >
          <span>纯享欣赏模式 · 左键 / 右键 / H 键</span>
          {gamepadBrand && (
            <>
              <span>/</span>
              <GamepadGlyph brand={gamepadBrand} action="hide_ui" size="xs" />
              <span>恢复界面</span>
            </>
          )}
          {!gamepadBrand && <span>恢复界面</span>}
        </div>
      )}
    </div>
  );
};
