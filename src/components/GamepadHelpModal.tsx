import React from 'react';
import { Gamepad2, X } from 'lucide-react';
import { GAMEPAD_BINDINGS } from '../engine/gamepadEngine';

interface GamepadHelpModalProps {
  open: boolean;
  connectedPadName: string | null;
  onClose: () => void;
}

export const GamepadHelpModal: React.FC<GamepadHelpModalProps> = ({
  open,
  connectedPadName,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      data-testid="gamepad-help-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col glass-panel rounded-2xl border border-cyan-500/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <Gamepad2 className="w-5 h-5 text-cyan-300" />
            <div>
              <h2 className="text-base font-bold text-white">PC 手柄操控指南 (XInput / PlayStation / Pro)</h2>
              <p className="text-xs text-slate-400">
                {connectedPadName
                  ? `已连接控制器：${connectedPadName}`
                  : '当前未检测到已连接手柄（插上 USB 或蓝牙手柄按任意键即自动激活）'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {GAMEPAD_BINDINGS.map((b) => (
              <div
                key={b.buttonLabel}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-xs font-bold text-cyan-200">
                    {b.buttonLabel}
                  </span>
                  <span className="text-[11px] text-slate-400">{b.psLabel}</span>
                </div>
                <div className="text-xs font-bold text-white mt-0.5">{b.actionLabel}</div>
                <p className="text-[11px] leading-relaxed text-slate-300">{b.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
