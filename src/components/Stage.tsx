import React from 'react';
import { BACKGROUNDS } from '../data/backgrounds';
import { CharacterRenderer } from './CharacterRenderer';
import type { CharacterId, StageActor } from '../types/game';

interface StageProps {
  backgroundId: string;
  actors: StageActor[];
  activeSpeaker?: CharacterId;
  hasThinking?: boolean;
}

const SLOT_ORDER: Record<StageActor['slot'], string> = {
  left: 'order-1',
  center: 'order-2',
  right: 'order-3',
};

export const Stage: React.FC<StageProps> = ({
  backgroundId,
  actors,
  activeSpeaker,
  hasThinking = false,
}) => {
  const bg = BACKGROUNDS[backgroundId] ?? BACKGROUNDS.midnight_room;

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-b ${bg.gradientClass} transition-colors duration-700`}
    >
      {/* 赛博网格与环境光晕 */}
      <div className="absolute inset-0 cyber-grid-bg pointer-events-none" />
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-700"
        style={{
          background: `radial-gradient(ellipse at 50% 42%, ${bg.ambientTone}, transparent 70%)`,
        }}
      />

      {/* 场景徽标 */}
      <div className="absolute top-16 left-4 sm:left-6 z-10 pointer-events-none">
        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-700/60 bg-slate-950/65 px-3 py-1 backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-xs font-medium text-slate-200">{bg.name}</span>
          <span className="hidden sm:inline text-[11px] text-slate-400">· {bg.subtitle}</span>
        </div>
      </div>

      {/* 角色舞台站位区（同屏支持 1–3 人，高亮发言者；thinking 展开时自动上抬避让名牌） */}
      <div
        className={`relative z-10 h-full w-full flex items-end justify-center gap-3 sm:gap-10 px-4 transition-all duration-300 ${
          hasThinking ? 'pb-72 sm:pb-80' : 'pb-48 sm:pb-56'
        }`}
      >
        {actors.slice(0, 3).map((actor) => {
          const isSpeaking = Boolean(activeSpeaker && activeSpeaker === actor.characterId);
          return (
            <div key={`${actor.characterId}-${actor.slot}`} className={SLOT_ORDER[actor.slot]}>
              <CharacterRenderer
                characterId={actor.characterId}
                expression={actor.expression}
                isSpeaking={isSpeaking}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
