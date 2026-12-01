import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Image, Lock, Sparkles, X } from 'lucide-react';
import { CG_MANIFEST, type CgMeta } from '../data/cgManifest';
import { CHARACTERS, HEROINE_IDS } from '../data/characters';
import type { GamepadBrand } from '../engine/gamepadEngine';
import type { MainHeroineId } from '../types/game';
import { GamepadGlyph } from './GamepadGlyph';

interface CgGalleryModalProps {
  open: boolean;
  unlockedCgs: string[];
  onClose: () => void;
  gamepadBrand?: GamepadBrand | null;
}

type FilterKey = 'all_filter' | MainHeroineId | 'all';

export const CgGalleryModal: React.FC<CgGalleryModalProps> = ({
  open,
  unlockedCgs,
  onClose,
  gamepadBrand = null,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all_filter');
  const [previewCg, setPreviewCg] = useState<CgMeta | null>(null);

  useEffect(() => {
    if (!open) {
      setPreviewCg(null);
    }
  }, [open]);

  const filteredCgs = useMemo(() => {
    if (filter === 'all_filter') return CG_MANIFEST;
    return CG_MANIFEST.filter((cg) => cg.heroineId === filter);
  }, [filter]);

  const unlockedList = useMemo(
    () => filteredCgs.filter((cg) => unlockedCgs.includes(cg.id)),
    [filteredCgs, unlockedCgs],
  );

  if (!open) return null;

  const currentIdx = previewCg ? unlockedList.findIndex((c) => c.id === previewCg.id) : -1;

  return (
    <div
      data-testid="cg-gallery-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col glass-panel rounded-2xl border border-purple-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Image className="w-5 h-5 text-purple-300" />
            <div>
              <h3 className="text-base font-bold text-white">
                Event CG 回想画廊 ({unlockedCgs.length}/{CG_MANIFEST.length})
              </h3>
              <p className="text-[11px] text-slate-400">
                收录 6 位女主约会/告白/后日谈及全员真结局七头身精绘纪念 CG
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPreviewCg(null);
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 角色筛选栏 */}
        <div className="px-5 py-2.5 border-b border-slate-800/80 flex flex-wrap gap-1.5 bg-slate-950/40">
          <button
            type="button"
            onClick={() => setFilter('all_filter')}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              filter === 'all_filter'
                ? 'bg-purple-500 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            全部 ({CG_MANIFEST.length})
          </button>
          {HEROINE_IDS.map((hid) => (
            <button
              key={hid}
              type="button"
              onClick={() => setFilter(hid)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                filter === hid
                  ? 'bg-purple-500 text-white'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {CHARACTERS[hid].alias.split(' / ')[0]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              filter === 'all'
                ? 'bg-purple-500 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            全员群像
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredCgs.map((cg) => {
              const isUnlocked = unlockedCgs.includes(cg.id);
              const ownerLabel =
                cg.heroineId === 'all'
                  ? '全员群像'
                  : CHARACTERS[cg.heroineId]?.alias.split(' / ')[0] ?? cg.heroineId;

              return (
                <div
                  key={cg.id}
                  data-testid={`cg-card-${cg.id}`}
                  role={isUnlocked ? 'button' : undefined}
                  tabIndex={isUnlocked ? 0 : -1}
                  data-gamepad-focusable={isUnlocked ? 'true' : undefined}
                  onClick={() => isUnlocked && setPreviewCg(cg)}
                  onKeyDown={(e) => {
                    if (isUnlocked && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      setPreviewCg(cg);
                    }
                  }}
                  className={`rounded-xl border overflow-hidden transition ${
                    isUnlocked
                      ? 'border-purple-400/45 bg-slate-900/90 hover:border-pink-400 cursor-pointer shadow-lg'
                      : 'border-slate-800 bg-slate-900/50 opacity-75'
                  }`}
                >
                  <div className="relative aspect-video bg-slate-950 flex items-center justify-center overflow-hidden">
                    {isUnlocked ? (
                      <img
                        src={cg.imagePath}
                        alt={cg.title}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-slate-500">
                        <Lock className="w-6 h-6" />
                        <span className="text-[11px]">未解锁 ({cg.id})</span>
                      </div>
                    )}
                    <span className="absolute top-2 left-2 rounded-md bg-slate-950/80 border border-slate-700/70 px-2 py-0.5 text-[10px] font-semibold text-purple-200">
                      {ownerLabel}
                    </span>
                  </div>
                  <div className="p-3">
                    <div className="text-xs font-bold text-white truncate">
                      {isUnlocked ? cg.title : '？？？未解锁记忆画面'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{cg.chapterHint}</div>
                    {isUnlocked && (
                      <p className="mt-1 text-[11px] text-slate-300 line-clamp-2">{cg.description}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 全屏大图预览 */}
      {previewCg && (
        <div
          data-testid="cg-lightbox"
          onClick={() => setPreviewCg(null)}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-slate-950/95 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl max-h-full flex flex-col items-center"
          >
            <div className="w-full flex items-center justify-between mb-2 shrink-0">
              <div className="flex items-center gap-2 text-sm font-bold text-pink-200">
                <Sparkles className="w-4 h-4" />
                <span>{previewCg.title}</span>
                <span className="text-xs font-normal text-slate-400">· {previewCg.chapterHint}</span>
              </div>
              <button
                type="button"
                data-testid="cg-lightbox-close"
                onClick={() => setPreviewCg(null)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-white transition"
              >
                {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="cancel" size="xs" />}
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative w-full max-h-[calc(100vh-8.5rem)] aspect-video rounded-2xl overflow-hidden border border-purple-400/40 bg-black shadow-2xl">
              <img
                src={previewCg.imagePath}
                alt={previewCg.title}
                className="w-full h-full object-contain"
              />
              {unlockedList.length > 1 && (
                <>
                  <button
                    type="button"
                    data-testid="cg-lightbox-prev"
                    onClick={() => {
                      const prevIdx = (currentIdx - 1 + unlockedList.length) % unlockedList.length;
                      setPreviewCg(unlockedList[prevIdx]);
                    }}
                    className="inline-flex items-center gap-1 absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-950/75 hover:bg-slate-900 p-2 text-white border border-slate-700"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="auto_or_prev" size="xs" />}
                  </button>
                  <button
                    type="button"
                    data-testid="cg-lightbox-next"
                    onClick={() => {
                      const nextIdx = (currentIdx + 1) % unlockedList.length;
                      setPreviewCg(unlockedList[nextIdx]);
                    }}
                    className="inline-flex items-center gap-1 absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-950/75 hover:bg-slate-900 p-2 text-white border border-slate-700"
                  >
                    {gamepadBrand && <GamepadGlyph brand={gamepadBrand} action="skip_or_next" size="xs" />}
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <p className="mt-2.5 text-xs sm:text-sm text-slate-300 text-center max-w-2xl shrink-0">
              {previewCg.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
