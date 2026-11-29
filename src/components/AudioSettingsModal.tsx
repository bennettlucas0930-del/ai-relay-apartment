import React from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { audioManager, DEFAULT_AUDIO_SETTINGS, type AudioChannelSettings } from '../engine/audioManager';

interface AudioSettingsModalProps {
  open: boolean;
  settings: AudioChannelSettings;
  onChange: (patch: Partial<AudioChannelSettings>) => void;
  onClose: () => void;
}

const CHANNELS: Array<{
  label: string;
  desc: string;
  volKey: 'masterVolume' | 'bgmVolume' | 'voiceVolume' | 'sfxVolume';
  muteKey: 'masterMuted' | 'bgmMuted' | 'voiceMuted' | 'sfxMuted';
}> = [
  { label: '总音量', desc: '全局主控音量倍率', volKey: 'masterVolume', muteKey: 'masterMuted' },
  { label: '剧情 BGM', desc: '情景音乐（角色说话时自动轻度闪避）', volKey: 'bgmVolume', muteKey: 'bgmMuted' },
  { label: '角色语音', desc: '@冬冰 风格离线预生成声线配音', volKey: 'voiceVolume', muteKey: 'voiceMuted' },
  { label: '交互音效', desc: '点击推进、分支抉择与警报提示音', volKey: 'sfxVolume', muteKey: 'sfxMuted' },
];

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({
  open,
  settings,
  onChange,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md glass-panel rounded-2xl border border-cyan-500/35 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-cyan-300" />
            <h3 className="text-base font-bold text-white">音频与配音调节</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {CHANNELS.map((ch) => {
            const volPct = Math.round((settings[ch.volKey] ?? 1) * 100);
            const muted = Boolean(settings[ch.muteKey]);
            return (
              <div
                key={ch.volKey}
                className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div>
                    <div className="text-sm font-semibold text-white">{ch.label}</div>
                    <div className="text-[11px] text-slate-400">{ch.desc}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-cyan-300 w-9 text-right">
                      {muted ? '静音' : `${volPct}%`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChange({ [ch.muteKey]: !muted })}
                      className={`rounded-lg p-1.5 border transition ${
                        muted
                          ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                          : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                      title={muted ? '取消静音' : '静音'}
                    >
                      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volPct}
                  onChange={(e) =>
                    onChange({ [ch.volKey]: Number(e.target.value) / 100, [ch.muteKey]: false })
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            );
          })}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onChange({ ...DEFAULT_AUDIO_SETTINGS })}
              className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs text-slate-300 transition"
            >
              恢复默认音量
            </button>
            <button
              type="button"
              onClick={() => audioManager.playSfx('choice')}
              className="rounded-lg bg-cyan-500 hover:bg-cyan-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition"
            >
              测试提示音
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
