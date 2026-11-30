# -*- coding: utf-8 -*-
"""Generate 8 seamless-looping local story BGM tracks for 《AI 中转站公寓：破壁物语》."""
from __future__ import annotations

import shutil
import subprocess
import tempfile
from pathlib import Path
import numpy as np
import wave

SR = 44100
OUT_DIR = Path(r"d:\antigravity\ai-relay-apartment\public\audio\bgm")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def write_wav(path: Path, stereo: np.ndarray):
    clipped = np.clip(stereo, -0.95, 0.95)
    pcm = (clipped * 32767.0).astype(np.int16)
    interleaved = pcm.T.reshape(-1)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(interleaved.tobytes())


def encode_mp3(wav_path: Path, mp3_path: Path):
    subprocess.run(
        ["ffmpeg", "-y", "-i", str(wav_path), "-codec:a", "libmp3lame", "-b:a", "128k", str(mp3_path)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def render_chords_and_melody(
    duration: float,
    bpm: float,
    chords: list[list[float]],
    melody_notes: list[float],
    *,
    pad_gain: float = 0.14,
    lead_gain: float = 0.16,
    lead_harmonic: float = 0.25,
    pulse_hz: float = 0.0,
) -> np.ndarray:
    n = int(SR * duration)
    t = np.arange(n, dtype=np.float64) / SR
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)

    bar_sec = 4.0 * 60.0 / bpm
    for idx, t0 in enumerate(np.arange(0.0, duration, bar_sec)):
        chord = chords[idx % len(chords)]
        i0 = int(t0 * SR)
        i1 = min(n, int((t0 + bar_sec) * SR))
        if i1 <= i0:
            break
        local_t = t[i0:i1] - t0
        env = np.sin(np.pi * np.clip(local_t / bar_sec, 0.0, 1.0)) ** 0.7
        sig = np.zeros_like(local_t)
        for f in chord:
            sig += 0.35 * np.sin(2 * np.pi * f * local_t) + 0.12 * np.sin(4 * np.pi * f * local_t)
        left[i0:i1] += sig * env * pad_gain
        right[i0:i1] += sig * env * pad_gain * 0.96

    step_sec = (60.0 / bpm) / 2.0
    for idx, t0 in enumerate(np.arange(0.0, duration, step_sec)):
        freq = melody_notes[idx % len(melody_notes)]
        if freq <= 0:
            continue
        i0 = int(t0 * SR)
        i1 = min(n, int((t0 + step_sec * 1.6) * SR))
        if i1 <= i0:
            break
        lt = t[i0:i1] - t0
        env = np.exp(-lt * 4.5) * (1.0 - np.exp(-lt * 120.0))
        note = np.sin(2 * np.pi * freq * lt) + lead_harmonic * np.sin(4 * np.pi * freq * lt)
        pan = 0.5 + 0.2 * np.sin(idx * 0.7)
        left[i0:i1] += note * env * lead_gain * (1.0 - pan * 0.3)
        right[i0:i1] += note * env * lead_gain * (0.7 + pan * 0.3)

    if pulse_hz > 0:
        pulse = (np.sin(2 * np.pi * pulse_hz * t) > 0).astype(np.float64)
        sub = np.sin(2 * np.pi * 65.4 * t) * 0.14 * pulse * np.exp(-((t * pulse_hz) % 1.0) * 6.0)
        left += sub
        right += sub

    # Seamless crossfade at edges (0.5s)
    fade = int(SR * 0.5)
    win = np.linspace(0.0, 1.0, fade)
    left[:fade] *= win
    right[:fade] *= win
    left[-fade:] *= win[::-1]
    right[-fade:] *= win[::-1]
    return np.vstack([left, right])


def render_romantic_track(
    duration: float,
    bpm: float,
    chords: list[list[float]],
    bass_notes: list[float],
    melody_notes: list[float],
    arp_notes: list[float] | None = None,
    *,
    pad_gain: float = 0.13,
    piano_gain: float = 0.18,
    arp_gain: float = 0.06,
    rain_level: float = 0.0,
    seed: int = 42,
) -> np.ndarray:
    """Rich multi-layered romantic synthesis (warm pad + felt piano/EP + gentle arp + optional soft rain) with overlap loop."""
    tail_sec = 2.0
    total_n = int(SR * (duration + tail_sec))
    n = int(SR * duration)
    t = np.arange(total_n, dtype=np.float64) / SR
    left = np.zeros(total_n, dtype=np.float64)
    right = np.zeros(total_n, dtype=np.float64)

    bar_sec = 4.0 * 60.0 / bpm
    num_bars = int(round(duration / bar_sec))

    # 1. Lush stereo warm pad + warm sub-bass per bar
    for idx in range(num_bars):
        t0 = idx * bar_sec
        chord = chords[idx % len(chords)]
        bass = bass_notes[idx % len(bass_notes)]
        i0 = int(t0 * SR)
        i1 = min(total_n, int((t0 + bar_sec * 1.15) * SR))
        if i1 <= i0:
            break
        lt = t[i0:i1] - t0
        atk = np.clip(lt / 0.35, 0.0, 1.0)
        rel = np.clip((bar_sec * 1.15 - lt) / 0.45, 0.0, 1.0)
        env = (atk ** 0.8) * (rel ** 1.1)

        sig_l = np.zeros_like(lt)
        sig_r = np.zeros_like(lt)
        for ci, f in enumerate(chord):
            detune = 1.0 + (0.0018 if ci % 2 == 0 else -0.0018)
            sig_l += 0.28 * np.sin(2 * np.pi * f * lt) + 0.07 * np.sin(4 * np.pi * f * lt)
            sig_r += 0.28 * np.sin(2 * np.pi * (f * detune) * lt) + 0.07 * np.sin(4 * np.pi * (f * detune) * lt)
        if bass > 0:
            bass_env = np.exp(-lt * 0.9) * np.clip(lt / 0.03, 0.0, 1.0)
            b_wave = 0.26 * np.sin(2 * np.pi * bass * lt) + 0.08 * np.sin(4 * np.pi * bass * lt)
            sig_l += b_wave * bass_env
            sig_r += b_wave * bass_env
        left[i0:i1] += sig_l * env * pad_gain
        right[i0:i1] += sig_r * env * pad_gain

    # 2. Gentle felt-piano / electric-piano melody (eighth-note grid)
    step_sec = (60.0 / bpm) / 2.0
    num_steps = int(round(duration / step_sec))
    for idx in range(num_steps):
        freq = melody_notes[idx % len(melody_notes)]
        if freq <= 0:
            continue
        t0 = idx * step_sec
        note_dur = step_sec * 2.8
        i0 = int(t0 * SR)
        i1 = min(total_n, int((t0 + note_dur) * SR))
        if i1 <= i0:
            break
        lt = t[i0:i1] - t0
        env = np.exp(-lt * 2.6) * (1.0 - np.exp(-lt * 160.0))
        # Warm fundamental + gentle 2nd/3rd harmonics for felt piano timbre
        note = (
            0.72 * np.sin(2 * np.pi * freq * lt)
            + 0.22 * np.sin(4 * np.pi * freq * lt) * np.exp(-lt * 4.0)
            + 0.06 * np.sin(6 * np.pi * freq * lt) * np.exp(-lt * 7.0)
        )
        pan = 0.5 + 0.16 * np.sin(idx * 0.65)
        left[i0:i1] += note * env * piano_gain * (1.0 - pan * 0.25)
        right[i0:i1] += note * env * piano_gain * (0.75 + pan * 0.25)

    # 3. Optional delicate music-box / harp arpeggio sparkle
    if arp_notes:
        for idx in range(num_steps):
            freq = arp_notes[idx % len(arp_notes)]
            if freq <= 0:
                continue
            t0 = idx * step_sec
            i0 = int(t0 * SR)
            i1 = min(total_n, int((t0 + step_sec * 1.9) * SR))
            if i1 <= i0:
                break
            lt = t[i0:i1] - t0
            env = np.exp(-lt * 5.2) * (1.0 - np.exp(-lt * 200.0))
            sparkle = 0.8 * np.sin(2 * np.pi * freq * lt) + 0.2 * np.sin(4 * np.pi * freq * lt)
            pan = 0.35 if idx % 2 == 0 else 0.65
            left[i0:i1] += sparkle * env * arp_gain * (1.0 - pan * 0.35)
            right[i0:i1] += sparkle * env * arp_gain * (0.65 + pan * 0.35)

    # 4. Wrap tail back into head for truly seamless loop without volume dip
    tail_n = total_n - n
    left[:tail_n] += left[n:]
    right[:tail_n] += right[n:]
    out_l = left[:n]
    out_r = right[:n]

    # 5. Optional cozy soft rain texture (loop-safe smoothed brown/pink noise)
    if rain_level > 0.0:
        rng = np.random.default_rng(seed)
        white_l = rng.standard_normal(n)
        white_r = rng.standard_normal(n)
        # Simple circular moving-average lowpass for gentle window-rain hush
        k = 28
        kernel = np.ones(k) / k
        rain_l = np.convolve(np.concatenate([white_l[-k:], white_l]), kernel, mode="valid")[:n]
        rain_r = np.convolve(np.concatenate([white_r[-k:], white_r]), kernel, mode="valid")[:n]
        # Remove DC and normalize
        rain_l -= np.mean(rain_l)
        rain_r -= np.mean(rain_r)
        out_l += rain_l * rain_level
        out_r += rain_r * rain_level

    # Soft limiter to keep warm headroom
    peak = max(1e-6, float(np.max(np.abs([out_l, out_r]))))
    if peak > 0.88:
        scale = 0.88 / peak
        out_l *= scale
        out_r *= scale

    return np.vstack([out_l, out_r])


def main():
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)

        # 1. midnight_server: lo-fi warm night coding
        s1 = render_chords_and_melody(
            24.0, 80.0,
            [[220.0, 261.6, 329.6, 392.0], [174.6, 220.0, 261.6, 349.2], [196.0, 246.9, 293.7, 392.0]],
            [523.3, 0, 659.3, 587.3, 523.3, 0, 392.0, 440.0, 493.9, 0, 523.3, 392.0],
            pad_gain=0.14, lead_gain=0.14, lead_harmonic=0.15,
        )
        w1 = tmp_dir / "midnight_server.wav"
        write_wav(w1, s1)
        encode_mp3(w1, OUT_DIR / "midnight_server.mp3")

        # 2. daily_apartment: cheerful slice-of-life (reuse fish island warm kalimba if present)
        fish_bgm = Path(r"D:\deepseek\fish-island\web\assets\audio\island_default_bgm.mp3")
        if fish_bgm.is_file():
            shutil.copy2(fish_bgm, OUT_DIR / "daily_apartment.mp3")
        else:
            s2 = render_chords_and_melody(
                24.0, 108.0,
                [[261.6, 329.6, 392.0], [293.7, 349.2, 440.0], [329.6, 392.0, 493.9], [261.6, 329.6, 392.0]],
                [523.3, 659.3, 784.0, 659.3, 587.3, 698.5, 880.0, 784.0],
            )
            w2 = tmp_dir / "daily_apartment.wav"
            write_wav(w2, s2)
            encode_mp3(w2, OUT_DIR / "daily_apartment.mp3")

        # 3. crisis_shishan: brisk comedic debugging urgency
        s3 = render_chords_and_melody(
            20.0, 128.0,
            [[220.0, 261.6, 329.6], [196.0, 246.9, 293.7], [174.6, 220.0, 261.6], [164.8, 207.7, 246.9]],
            [440.0, 523.3, 493.9, 523.3, 587.3, 523.3, 493.9, 392.0],
            pad_gain=0.12, lead_gain=0.16, lead_harmonic=0.4, pulse_hz=2.13,
        )
        w3 = tmp_dir / "crisis_shishan.wav"
        write_wav(w3, s3)
        encode_mp3(w3, OUT_DIR / "crisis_shishan.mp3")

        # 4. sweet_ending: gentle emotional piano
        s4 = render_chords_and_melody(
            24.0, 76.0,
            [[261.6, 329.6, 392.0, 493.9], [220.0, 261.6, 329.6, 392.0], [174.6, 220.0, 261.6, 329.6], [196.0, 246.9, 293.7, 392.0]],
            [784.0, 659.3, 587.3, 523.3, 0, 587.3, 659.3, 784.0, 880.0, 784.0, 659.3, 523.3],
            pad_gain=0.16, lead_gain=0.15, lead_harmonic=0.1,
        )
        w4 = tmp_dir / "sweet_ending.wav"
        write_wav(w4, s4)
        encode_mp3(w4, OUT_DIR / "sweet_ending.mp3")

        # 5. risk_alarm: low ominous pulse + warning motif
        s5 = render_chords_and_melody(
            16.0, 120.0,
            [[110.0, 130.8, 164.8], [103.8, 130.8, 155.6]],
            [659.3, 0, 622.3, 0, 587.3, 0, 523.3, 0],
            pad_gain=0.18, lead_gain=0.16, lead_harmonic=0.35, pulse_hz=2.0,
        )
        w5 = tmp_dir / "risk_alarm.wav"
        write_wav(w5, s5)
        encode_mp3(w5, OUT_DIR / "risk_alarm.mp3")

        # 6. warm_date: 90 BPM, 32s (12 bars) — lighthearted breezy romantic date (Gmaj7 -> Em9 -> Cmaj7 -> D6)
        s6 = render_romantic_track(
            32.0,
            90.0,
            chords=[
                [196.0, 246.9, 293.7, 370.0],  # Gmaj7
                [164.8, 246.9, 293.7, 370.0],  # Em9
                [261.6, 329.6, 392.0, 493.9],  # Cmaj7
                [293.7, 370.0, 440.0, 493.9],  # D6
            ],
            bass_notes=[98.0, 82.4, 130.8, 146.8],
            melody_notes=[
                # Bar 1 (Gmaj7)
                587.3, 0, 659.3, 740.0, 784.0, 0, 659.3, 587.3,
                # Bar 2 (Em9)
                493.9, 0, 587.3, 659.3, 587.3, 0, 493.9, 0,
                # Bar 3 (Cmaj7)
                523.3, 0, 587.3, 659.3, 784.0, 0, 659.3, 523.3,
                # Bar 4 (D6)
                587.3, 0, 659.3, 740.0, 587.3, 0, 440.0, 0,
            ],
            arp_notes=[
                392.0, 493.9, 587.3, 740.0, 587.3, 493.9, 392.0, 493.9,
                329.6, 493.9, 587.3, 740.0, 587.3, 493.9, 329.6, 493.9,
                523.3, 659.3, 784.0, 987.8, 784.0, 659.3, 523.3, 659.3,
                587.3, 740.0, 880.0, 987.8, 880.0, 740.0, 587.3, 440.0,
            ],
            pad_gain=0.13,
            piano_gain=0.20,
            arp_gain=0.055,
        )
        w6 = tmp_dir / "warm_date.wav"
        write_wav(w6, s6)
        encode_mp3(w6, OUT_DIR / "warm_date.mp3")

        # 7. heart_confession: 72 BPM, 40s (12 bars) — heartfelt tender confession (Fmaj7 -> G6 -> Em7 -> Am9 -> Dm7 -> G13 -> Cmaj9 -> Cmaj7)
        s7 = render_romantic_track(
            40.0,
            72.0,
            chords=[
                [174.6, 220.0, 261.6, 329.6],  # Fmaj7
                [196.0, 246.9, 293.7, 329.6],  # G6
                [164.8, 196.0, 246.9, 293.7],  # Em7
                [220.0, 261.6, 329.6, 392.0],  # Am7
                [146.8, 220.0, 261.6, 329.6],  # Dm9
                [196.0, 246.9, 329.6, 349.2],  # G13
                [261.6, 329.6, 392.0, 493.9],  # Cmaj7
                [261.6, 293.7, 329.6, 392.0],  # Cadd9
            ],
            bass_notes=[87.3, 98.0, 82.4, 110.0, 73.4, 98.0, 130.8, 130.8],
            melody_notes=[
                # Fmaj7
                659.3, 0, 698.5, 659.3, 523.3, 0, 440.0, 0,
                # G6
                587.3, 0, 659.3, 587.3, 493.9, 0, 392.0, 0,
                # Em7
                493.9, 0, 587.3, 659.3, 784.0, 0, 659.3, 0,
                # Am7
                880.0, 0, 784.0, 659.3, 523.3, 0, 440.0, 0,
                # Dm9
                587.3, 0, 659.3, 698.5, 659.3, 0, 587.3, 0,
                # G13
                523.3, 0, 587.3, 659.3, 587.3, 0, 493.9, 0,
                # Cmaj7
                523.3, 0, 659.3, 784.0, 1046.5, 0, 987.8, 784.0,
                # Cadd9
                659.3, 0, 587.3, 523.3, 587.3, 0, 523.3, 0,
            ],
            arp_notes=[
                349.2, 440.0, 523.3, 659.3, 523.3, 440.0, 349.2, 0,
                392.0, 493.9, 587.3, 659.3, 587.3, 493.9, 392.0, 0,
                329.6, 392.0, 493.9, 587.3, 493.9, 392.0, 329.6, 0,
                440.0, 523.3, 659.3, 784.0, 659.3, 523.3, 440.0, 0,
                293.7, 349.2, 440.0, 523.3, 440.0, 349.2, 293.7, 0,
                392.0, 493.9, 587.3, 698.5, 587.3, 493.9, 392.0, 0,
                523.3, 659.3, 784.0, 987.8, 784.0, 659.3, 523.3, 0,
                523.3, 587.3, 659.3, 784.0, 659.3, 587.3, 523.3, 0,
            ],
            pad_gain=0.16,
            piano_gain=0.22,
            arp_gain=0.05,
        )
        w7 = tmp_dir / "heart_confession.wav"
        write_wav(w7, s7)
        encode_mp3(w7, OUT_DIR / "heart_confession.mp3")

        # 8. rainy_melancholy: 60 BPM, 32s (8 bars) — rainy-night vulnerability & gentle comfort (Am9 -> Fmaj7 -> Dm9 -> E7sus4/E7)
        s8 = render_romantic_track(
            32.0,
            60.0,
            chords=[
                [220.0, 261.6, 329.6, 493.9],  # Am9
                [174.6, 220.0, 261.6, 329.6],  # Fmaj7
                [146.8, 220.0, 261.6, 329.6],  # Dm9
                [164.8, 246.9, 293.7, 329.6],  # Em7/E7sus
            ],
            bass_notes=[110.0, 87.3, 73.4, 82.4],
            melody_notes=[
                # Am9
                659.3, 0, 587.3, 523.3, 493.9, 0, 0, 0,
                # Fmaj7
                523.3, 0, 493.9, 440.0, 329.6, 0, 0, 0,
                # Dm9
                587.3, 0, 523.3, 440.0, 349.2, 0, 440.0, 0,
                # Em7
                493.9, 0, 523.3, 493.9, 392.0, 0, 329.6, 0,
            ],
            arp_notes=[
                440.0, 0, 523.3, 0, 659.3, 0, 493.9, 0,
                349.2, 0, 440.0, 0, 523.3, 0, 329.6, 0,
                293.7, 0, 349.2, 0, 440.0, 0, 523.3, 0,
                329.6, 0, 392.0, 0, 493.9, 0, 392.0, 0,
            ],
            pad_gain=0.14,
            piano_gain=0.19,
            arp_gain=0.04,
            rain_level=0.08,
            seed=2026,
        )
        w8 = tmp_dir / "rainy_melancholy.wav"
        write_wav(w8, s8)
        encode_mp3(w8, OUT_DIR / "rainy_melancholy.mp3")

    for f in sorted(OUT_DIR.glob("*.mp3")):
        print("BGM_OK:", f.name, f.stat().st_size)


if __name__ == "__main__":
    main()
