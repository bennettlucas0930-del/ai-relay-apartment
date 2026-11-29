import React from 'react';
import { BACKGROUNDS } from '../data/backgrounds';
import { CharacterRenderer } from './CharacterRenderer';
import type { CharacterId, GameState, StageActor } from '../types/game';

interface StageProps {
  backgroundId: string;
  actors: StageActor[];
  activeSpeaker?: CharacterId;
  hasThinking?: boolean;
  gameState: GameState;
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
  hasThinking = false,
  gameState,
}) => {
  const bg = BACKGROUNDS[backgroundId] ?? BACKGROUNDS.midnight_room;
  const effectiveSpeaker = activeSpeaker
    ? resolveEffectiveActorId(activeSpeaker, gameState)
    : undefined;

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-b ${bg.gradientClass} transition-colors duration-700`}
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
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(2,6,23,0.45) 0%, rgba(2,6,23,0.08) 38%, rgba(2,6,23,0.55) 78%, rgba(2,6,23,0.88) 100%)',
        }}
      />

      {/* 场景徽标 */}
      <div className="absolute top-16 left-4 sm:left-6 z-10 pointer-events-none">
        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-500/40 bg-slate-950/75 px-3 py-1 backdrop-blur-md shadow">
          <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-xs font-medium text-slate-100">{bg.name}</span>
          <span className="hidden sm:inline text-[11px] text-slate-300/90">· {bg.subtitle}</span>
        </div>
      </div>

      {/* 角色舞台站位区（同屏支持 1–3 人，高亮发言者；thinking 展开时自动上抬避让名牌） */}
      <div
        className={`relative z-10 h-full w-full flex items-end justify-center gap-3 sm:gap-10 px-4 transition-all duration-300 ${
          hasThinking ? 'pb-72 sm:pb-76' : 'pb-48 sm:pb-52'
        }`}
      >
        {actors.slice(0, 3).map((actor) => {
          const effId = resolveEffectiveActorId(actor.characterId, gameState);
          const isSpeaking = Boolean(effectiveSpeaker && effectiveSpeaker === effId);
          return (
            <div key={`${actor.characterId}-${actor.slot}`} className={SLOT_ORDER[actor.slot]}>
              <CharacterRenderer
                characterId={effId}
                expression={effId === 'chatgpt_mini' ? 'panic' : actor.expression}
                isSpeaking={isSpeaking}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
