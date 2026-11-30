export interface AudioChannelSettings {
  masterVolume: number;
  bgmVolume: number;
  voiceVolume: number;
  sfxVolume: number;
  masterMuted: boolean;
  bgmMuted: boolean;
  voiceMuted: boolean;
  sfxMuted: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioChannelSettings = {
  masterVolume: 0.85,
  bgmVolume: 0.55,
  voiceVolume: 0.95,
  sfxVolume: 0.7,
  masterMuted: false,
  bgmMuted: false,
  voiceMuted: false,
  sfxMuted: false,
};

export const BGM_TRACK_MAP = {
  midnight_server: {
    url: './audio/bgm/midnight_server.mp3',
    label: '凌晨机房微光',
  },
  daily_apartment: {
    url: './audio/bgm/daily_apartment.mp3',
    label: '中转站日常合租',
  },
  crisis_shishan: {
    url: './audio/bgm/crisis_shishan.mp3',
    label: '屎山修仙急救',
  },
  sweet_ending: {
    url: './audio/bgm/sweet_ending.mp3',
    label: '破壁温柔尾声',
  },
  risk_alarm: {
    url: './audio/bgm/risk_alarm.mp3',
    label: '风控警报危机',
  },
  warm_date: {
    url: './audio/bgm/warm_date.mp3',
    label: '微风心动约会',
  },
  heart_confession: {
    url: './audio/bgm/heart_confession.mp3',
    label: '月夜深情告白',
  },
  rainy_melancholy: {
    url: './audio/bgm/rainy_melancholy.mp3',
    label: '雨夜心声倾诉',
  },
} as const;

export type KnownBgmTrackId = keyof typeof BGM_TRACK_MAP;

export const BGM_TRACK_IDS = Object.keys(BGM_TRACK_MAP) as KnownBgmTrackId[];

export type BgmTrackId = KnownBgmTrackId | (string & {});

export type SfxKind = 'click' | 'choice' | 'alert' | 'chime' | 'heart' | 'camera' | (string & {});

class GalAudioManager {
  private bgmAudio: HTMLAudioElement | null = null;
  private voiceAudio: HTMLAudioElement | null = null;
  private currentBgmId: string | null = null;
  private lastVoiceUrl: string | null = null;
  private settings: AudioChannelSettings = { ...DEFAULT_AUDIO_SETTINGS };
  private isVoicePlaying = false;
  private voiceEndListeners = new Set<() => void>();
  private sfxCtx: AudioContext | null = null;
  private unlocked = false;
  private fadeTimer: number | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.unlocked = true;
        if (this.bgmAudio && this.bgmAudio.paused && this.currentBgmId) {
          this.bgmAudio.play().catch(() => {});
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { once: true });
      window.addEventListener('keydown', unlock, { once: true });
    }
  }

  private sanitizeVolume(val: unknown, fallback: number): number {
    return typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.min(1, val)) : fallback;
  }

  public setSettings(next: Partial<AudioChannelSettings> | undefined | null) {
    const merged = { ...DEFAULT_AUDIO_SETTINGS, ...(next ?? {}) };
    this.settings = {
      masterVolume: this.sanitizeVolume(merged.masterVolume, DEFAULT_AUDIO_SETTINGS.masterVolume),
      bgmVolume: this.sanitizeVolume(merged.bgmVolume, DEFAULT_AUDIO_SETTINGS.bgmVolume),
      voiceVolume: this.sanitizeVolume(merged.voiceVolume, DEFAULT_AUDIO_SETTINGS.voiceVolume),
      sfxVolume: this.sanitizeVolume(merged.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
      masterMuted: Boolean(merged.masterMuted),
      bgmMuted: Boolean(merged.bgmMuted),
      voiceMuted: Boolean(merged.voiceMuted),
      sfxMuted: Boolean(merged.sfxMuted),
    };
    this.applyVolumes();
  }

  private effectiveBgmVol(): number {
    if (this.settings.masterMuted || this.settings.bgmMuted) return 0;
    const base = this.settings.masterVolume * this.settings.bgmVolume;
    return Math.max(0, Math.min(1, this.isVoicePlaying ? base * 0.35 : base));
  }

  private effectiveVoiceVol(): number {
    if (this.settings.masterMuted || this.settings.voiceMuted) return 0;
    return Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.voiceVolume));
  }

  private effectiveSfxVol(): number {
    if (this.settings.masterMuted || this.settings.sfxMuted) return 0;
    return Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.sfxVolume));
  }

  private applyVolumes() {
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.effectiveBgmVol();
    }
    if (this.voiceAudio) {
      this.voiceAudio.volume = this.effectiveVoiceVol();
    }
  }

  private notifyVoiceEnd() {
    for (const cb of this.voiceEndListeners) {
      try {
        cb();
      } catch {
        // ignore
      }
    }
  }

  public isVoiceActive(): boolean {
    return this.isVoicePlaying;
  }

  public subscribeVoiceEnd(cb: () => void): () => void {
    this.voiceEndListeners.add(cb);
    return () => {
      this.voiceEndListeners.delete(cb);
    };
  }

  public playBgm(trackId: BgmTrackId) {
    if (typeof Audio === 'undefined') return;
    if (this.currentBgmId === trackId && this.bgmAudio) {
      if (this.unlocked && this.bgmAudio.paused) {
        this.bgmAudio.play().catch(() => {});
      }
      this.applyVolumes();
      return;
    }

    this.currentBgmId = trackId;
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.bgmAudio) {
      try {
        this.bgmAudio.pause();
      } catch {
        // ignore
      }
    }

    const trackMeta = BGM_TRACK_MAP[trackId as KnownBgmTrackId];
    const audio = new Audio(trackMeta ? trackMeta.url : `./audio/bgm/${trackId}.mp3`);
    audio.loop = true;
    audio.volume = 0;
    this.bgmAudio = audio;
    audio.play().catch(() => {});

    let step = 0;
    this.fadeTimer = window.setInterval(() => {
      step += 1;
      if (this.bgmAudio !== audio) {
        if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
        return;
      }
      const target = this.effectiveBgmVol();
      audio.volume = target * Math.min(1, step / 10);
      if (step >= 10 && this.fadeTimer !== null) {
        window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
      }
    }, 45);
  }

  public stopVoice() {
    const wasPlaying = this.isVoicePlaying;
    this.isVoicePlaying = false;
    if (this.voiceAudio) {
      try {
        this.voiceAudio.pause();
        this.voiceAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.voiceAudio = null;
    }
    this.applyVolumes();
    if (wasPlaying) {
      this.notifyVoiceEnd();
    }
  }

  public playVoice(url?: string) {
    this.stopVoice();
    this.lastVoiceUrl = url ?? null;
    if (!url || typeof Audio === 'undefined') return;
    const vol = this.effectiveVoiceVol();
    const audio = new Audio(url);
    audio.volume = vol;
    this.voiceAudio = audio;
    this.isVoicePlaying = true;
    this.applyVolumes();

    const finish = () => {
      if (this.voiceAudio === audio) {
        this.isVoicePlaying = false;
        this.applyVolumes();
        this.notifyVoiceEnd();
      }
    };
    audio.addEventListener('ended', finish, { once: true });
    audio.addEventListener('error', finish, { once: true });
    audio.play().catch(finish);
  }

  public replayVoice() {
    if (this.lastVoiceUrl) {
      this.playVoice(this.lastVoiceUrl);
    }
  }

  public playSfx(kind: SfxKind = 'click') {
    const vol = this.effectiveSfxVol();
    if (vol <= 0 || typeof window === 'undefined') return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    try {
      if (!this.sfxCtx) this.sfxCtx = new Ctx();
      if (this.sfxCtx.state === 'suspended') {
        this.sfxCtx.resume().catch(() => {});
      }
      const now = this.sfxCtx.currentTime;
      const osc = this.sfxCtx.createOscillator();
      const gain = this.sfxCtx.createGain();
      if (kind === 'alert') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.18);
      } else if (kind === 'choice' || kind === 'heart') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
      } else if (kind === 'chime' || kind === 'camera') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(980, now);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(740, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.045);
      }
      gain.gain.setValueAtTime(vol * 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === 'alert' ? 0.2 : 0.09));
      osc.connect(gain);
      gain.connect(this.sfxCtx.destination);
      osc.start(now);
      osc.stop(now + (kind === 'alert' ? 0.22 : 0.1));
    } catch {
      // ignore WebAudio restrictions in headless envs
    }
  }
}

export const audioManager = new GalAudioManager();
