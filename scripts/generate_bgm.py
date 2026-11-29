# -*- coding: utf-8 -*-
"""Generate 5 seamless-looping local story BGM tracks for 《AI 中转站公寓：破壁物语》."""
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

    for f in sorted(OUT_DIR.glob("*.mp3")):
        print("BGM_OK:", f.name, f.stat().st_size)


if __name__ == "__main__":
    main()
