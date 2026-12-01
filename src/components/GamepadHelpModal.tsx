import React, { useEffect, useState } from 'react';
import { Gamepad2, X } from 'lucide-react';
import {
  formatGamepadShortName,
  GAMEPAD_BINDINGS,
  getGamepadBrandLabel,
  type GamepadBrand,
} from '../engine/gamepadEngine';
import { GamepadGlyph } from './GamepadGlyph';

interface GamepadHelpModalProps {
  open: boolean;
  connectedPadName: string | null;
  gamepadBrand: GamepadBrand | null;
  onClose: () => void;
}

const BRAND_TABS: Array<{ id: GamepadBrand; label: string }> = [
  { id: 'xbox', label: 'Xbox (默认/通用)' },
  { id: 'playstation', label: 'PlayStation' },
  { id: 'nintendo', label: 'Nintendo Switch' },
];

export const GamepadHelpModal: React.FC<GamepadHelpModalProps> = ({
  open,
  connectedPadName,
  gamepadBrand,
  onClose,
}) => {
  const [previewBrand, setPreviewBrand] = useState<GamepadBrand>(gamepadBrand ?? 'xbox');

  useEffect(() => {
    if (open) {
      setPreviewBrand(gamepadBrand ?? 'xbox');
    }
  }, [open, gamepadBrand]);

  if (!open) return null;

  const detectedBrand = gamepadBrand ?? 'xbox';
  const shortPadName = connectedPadName
    ? formatGamepadShortName(connectedPadName, detectedBrand)
    : null;

  return (
    <div
      data-testid="gamepad-help-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col glass-panel rounded-2xl border border-cyan-500/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 shrink-0 gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Gamepad2 className="w-5 h-5 text-cyan-300 shrink-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-white">PC 手柄操控指南</h2>
                {gamepadBrand && (
                  <span className="rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                    已识别：{getGamepadBrandLabel(gamepadBrand)}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate">
                {shortPadName
                  ? `当前设备：${shortPadName}（未知第三方手柄默认采用 Xbox 键位图案）`
                  : '当前未检测到已连接手柄（插上 USB 或蓝牙手柄按任意键即自动激活并匹配对应键标）'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 pb-2 border-b border-slate-800/70 flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-xs text-slate-400">按键图案预览：</span>
          {BRAND_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPreviewBrand(tab.id)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                previewBrand === tab.id
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {GAMEPAD_BINDINGS.map((b) => (
              <div
                key={b.action}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 flex items-start gap-3"
              >
                <GamepadGlyph brand={previewBrand} action={b.action} size="md" className="mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white">{b.actionLabel}</div>
                  <p className="text-[11px] leading-relaxed text-slate-300 mt-0.5">{b.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
