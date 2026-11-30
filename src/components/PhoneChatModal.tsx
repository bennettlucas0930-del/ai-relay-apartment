import React from 'react';
import { CheckCheck, MessageCircleHeart, Sparkles, X } from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import type { PhoneMessage } from '../types/game';

interface PhoneChatModalProps {
  open: boolean;
  messages: PhoneMessage[];
  onMarkRead: (messageId: string) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

export const PhoneChatModal: React.FC<PhoneChatModalProps> = ({
  open,
  messages,
  onMarkRead,
  onMarkAllRead,
  onClose,
}) => {
  if (!open) return null;

  const unreadCount = messages.filter((m) => !m.read).length;

  return (
    <div
      data-testid="phone-chat-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-xl max-h-[84vh] flex flex-col glass-panel rounded-2xl border border-pink-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <MessageCircleHeart className="w-5 h-5 text-pink-300" />
            <div>
              <h3 className="text-base font-bold text-white">
                站长手机 · 深夜私信与邀约 ({messages.length})
              </h3>
              <p className="text-[11px] text-slate-400">
                {unreadCount > 0 ? `还有 ${unreadCount} 条未读悄悄话` : '所有私信已阅读'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 rounded-lg border border-pink-500/40 bg-pink-500/15 hover:bg-pink-500/25 px-2.5 py-1 text-xs text-pink-200 transition"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>全部已读</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto space-y-3">
          {messages.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              夜深了，手机屏幕暂时安静。继续推进剧情与约会，女主们会发来深夜私信哦～
            </div>
          ) : (
            [...messages].reverse().map((msg) => {
              const ch = CHARACTERS[msg.senderId] ?? CHARACTERS.narrator;
              const portrait = ch.assets?.pngByExpression?.happy ?? ch.assets?.pngByExpression?.normal;
              return (
                <div
                  key={msg.id}
                  data-testid={`phone-msg-${msg.id}`}
                  onClick={() => !msg.read && onMarkRead(msg.id)}
                  className={`rounded-xl border p-3.5 transition ${
                    msg.read
                      ? 'border-slate-800 bg-slate-900/60'
                      : 'border-pink-400/50 bg-pink-950/20 cursor-pointer hover:bg-pink-950/30'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {portrait && (
                      <div className="w-11 h-11 rounded-full border border-slate-700 bg-slate-950 overflow-hidden shrink-0 flex items-start justify-center">
                        <img src={portrait} alt={ch.name} className="w-11 h-auto object-cover" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold" style={{ color: ch.accentColor }}>
                            {ch.name} · {ch.alias.split(' / ')[0]}
                          </span>
                          {!msg.read && (
                            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              未读
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          DAY {msg.day} {msg.timeLabel ? `· ${msg.timeLabel}` : ''}
                        </span>
                      </div>

                      {msg.title && (
                        <div className="mt-1 text-xs font-semibold text-white">{msg.title}</div>
                      )}

                      <div className="mt-1.5 rounded-xl rounded-tl-sm bg-slate-800/85 border border-slate-700/60 px-3 py-2 text-xs sm:text-sm text-slate-100 leading-relaxed">
                        {msg.text}
                      </div>

                      {msg.replyHint && (
                        <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-pink-300">
                          <Sparkles className="w-3 h-3" />
                          <span>{msg.replyHint}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
