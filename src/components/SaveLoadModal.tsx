import React from 'react';
import { RotateCcw, Trash2, X } from 'lucide-react';
import { TOTAL_SAVE_SLOTS } from '../store/useGameStore';
import type { SaveSlot } from '../types/game';

interface SaveLoadModalProps {
  mode: 'save' | 'load' | null;
  saveSlots: Record<number, SaveSlot>;
  quickSaveSlot?: SaveSlot | null;
  onSave: (slotId: number) => void;
  onLoad: (slotId: number) => void;
  onQuickLoad?: () => void;
  onDelete: (slotId: number) => void;
  onClose: () => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  mode,
  saveSlots,
  quickSaveSlot,
  onSave,
  onLoad,
  onQuickLoad,
  onDelete,
  onClose,
}) => {
  if (!mode) return null;

  const slots = Array.from({ length: TOTAL_SAVE_SLOTS }, (_, i) => i + 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[85vh] flex flex-col glass-panel rounded-2xl border border-cyan-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white">
              {mode === 'save'
                ? `保存进度到本地存档槽（共 ${TOTAL_SAVE_SLOTS} 槽）`
                : `从本地存档槽读取进度（共 ${TOTAL_SAVE_SLOTS} 槽）`}
            </h3>
            <p className="text-[11px] text-slate-400">支持 V1.0 存档自动向后兼容迁移</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3">
          {mode === 'load' && quickSaveSlot && onQuickLoad && (
            <div className="rounded-xl border border-sky-500/40 bg-sky-950/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-sky-300">⚡ 快速存档 (Quick Save)</span>
                  <span className="text-[11px] text-slate-400">{quickSaveSlot.savedAt}</span>
                </div>
                <div className="text-xs font-semibold text-white truncate mt-0.5">
                  {quickSaveSlot.chapterTitle} · DAY {quickSaveSlot.gameState.day}
                </div>
                <p className="text-xs text-slate-300 truncate">{quickSaveSlot.previewText}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onQuickLoad();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>读取快存</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {slots.map((slotId) => {
              const slot = saveSlots[slotId];
              return (
                <div
                  key={slotId}
                  className="rounded-xl border border-slate-700/70 bg-slate-900/80 p-3.5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-cyan-300">存档槽 #{slotId}</span>
                      {slot && <span className="text-[11px] text-slate-500">{slot.savedAt}</span>}
                    </div>
                    {slot ? (
                      <>
                        <div className="text-xs font-semibold text-white truncate">
                          {slot.chapterTitle}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-400">
                          DAY {slot.gameState.day} · Token {slot.gameState.tokens} · 风控 {slot.gameState.riskLevel}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-300 line-clamp-2">{slot.previewText}</p>
                      </>
                    ) : (
                      <div className="py-5 text-center text-xs text-slate-500">—— 空槽位 ——</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {mode === 'save' ? (
                      <button
                        type="button"
                        data-testid={`save-slot-${slotId}`}
                        onClick={() => onSave(slotId)}
                        className="flex-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition"
                      >
                        {slot ? '覆盖保存' : '写入存档'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`load-slot-${slotId}`}
                        disabled={!slot}
                        onClick={() => {
                          if (slot) {
                            onLoad(slotId);
                            onClose();
                          }
                        }}
                        className="flex-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 disabled:bg-slate-800 disabled:text-slate-600 px-3 py-1.5 text-xs font-bold text-white transition"
                      >
                        读取存档
                      </button>
                    )}
                    {slot && (
                      <button
                        type="button"
                        onClick={() => onDelete(slotId)}
                        className="rounded-lg border border-slate-700 hover:border-rose-500/60 hover:text-rose-300 p-1.5 text-slate-400 transition"
                        title="删除此存档"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
