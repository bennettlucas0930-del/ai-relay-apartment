import React, { useEffect } from 'react';
import { CheckCircle2, Gamepad2, Heart, MessageCircleHeart, ShieldCheck, Sparkles } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import type { GameToastItem } from '../store/useGameStore';

interface AffectionToastProps {
  toasts: GameToastItem[];
  onDismiss: (id: string) => void;
}

export const AffectionToast: React.FC<AffectionToastProps> = ({ toasts, onDismiss }) => {
  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) =>
      window.setTimeout(() => onDismiss(t.id), t.kind === 'choice_result' ? 4200 : 2800),
    );
    return () => {
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
    };
  }, [toasts, onDismiss]);

  if (toasts.length === 0) return null;

  return (
    <div
      data-testid="affection-toast-stack"
      className="fixed top-16 right-4 z-40 flex flex-col gap-2 pointer-events-none max-w-xs w-full"
    >
      {toasts.map((toast) => {
        const ch = toast.heroineId ? CHARACTERS[toast.heroineId] : undefined;
        const accent =
          toast.kind === 'choice_result' ? '#22d3ee' : (ch?.accentColor ?? '#f472b6');
        return (
          <div
            key={toast.id}
            data-testid={toast.kind === 'choice_result' ? 'choice-result-toast' : undefined}
            onClick={() => onDismiss(toast.id)}
            className="pointer-events-auto rounded-xl border bg-slate-950/90 backdrop-blur-md px-3.5 py-2.5 shadow-xl flex items-center gap-2.5 cursor-pointer animate-cg-fade"
            style={{ borderColor: `${accent}66` }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${accent}22`, color: accent }}
            >
              {toast.kind === 'choice_result' ? (
                <CheckCircle2 className="w-4 h-4 text-cyan-300" />
              ) : toast.kind === 'gamepad' ? (
                <Gamepad2 className="w-4 h-4 text-emerald-300" />
              ) : toast.kind === 'affection' ? (
                <Heart className="w-4 h-4 fill-current" />
              ) : toast.kind === 'bond' ? (
                <Sparkles className="w-4 h-4" />
              ) : toast.kind === 'message' ? (
                <MessageCircleHeart className="w-4 h-4" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-white truncate">{toast.title}</div>
              {toast.subtitle && (
                <div className="text-[11px] text-slate-300 line-clamp-3">{toast.subtitle}</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
