# -*- coding: utf-8 -*-
"""Offline @冬冰 AI-girl voice pre-generator using Fish Island's GPT-SoVITS/Edge-TTS pipeline.

Recursively scans `src/scripts/**/*.ts` dialogue & thinking nodes via brace-balanced parsing,
synthesizes lines locally once, encodes compact `.ogg` files (`16kHz mono libvorbis q1`)
into `public/audio/voices/<sceneId>/<nodeId>.ogg`, and writes `src/data/voiceManifest.ts`.
"""
from __future__ import annotations

import argparse
import asyncio
import hashlib
import io
import json
import os
import re
import struct
import subprocess
import sys
import tempfile
import urllib.parse
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Optional

FISH_ISLAND_ROOT = r"D:\deepseek\fish-island"
if FISH_ISLAND_ROOT not in sys.path:
    sys.path.insert(0, FISH_ISLAND_ROOT)

PROJECT_DIR = Path(r"d:\antigravity\ai-relay-apartment")
SCRIPTS_DIR = PROJECT_DIR / "src" / "scripts"
VOICES_DIR = PROJECT_DIR / "public" / "audio" / "voices"
MANIFEST_TS = PROJECT_DIR / "src" / "data" / "voiceManifest.ts"
CACHE_INDEX = PROJECT_DIR / "public" / "audio" / "voices" / ".voice_hash_index.json"

SPEAKER_MAP = {
    "deepseek": "deepseek",
    "chatgpt": "chatgpt",
    "chatgpt_mini": "chatgpt",
    "claude": "claude",
    "gemini": "gemini",
    "doubao": "doubao",
    "qwen": "qwen",
    "kimi": "kimi",
    "grok": "glm",
}


def clean_spoken_text(raw: str) -> str:
    txt = raw or ""
    prev = None
    while prev != txt:
        prev = txt
        txt = re.sub(r"（[^（）]*）", "", txt)
        txt = re.sub(r"\([^()]*\)", "", txt)
    txt = re.sub(r"[🖐️😡🤚🍚🥣✨💖😏💦😳💢💤⚡📘📋🐱🐉🐟🪭🥟]", "", txt)
    txt = txt.replace("\\n", " ").replace("……", "，")
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt


def _clean_chunk(chunk: str) -> str:
    # Strip stray leading punctuation/closing-quotes while keeping opening quotes (“「『)
    c = re.sub(r"^[，,、；;：:。！？!?）”」』’\s]+", "", chunk or "").strip()
    if not re.search(r"[\u4e00-\u9fffA-Za-z0-9]", c):
        return ""
    return c


def split_tts_chunks(text: str, max_len: int = 115) -> list[str]:
    """Split long spoken lines on complete sentence punctuation without orphaning closing quotes or repeated marks."""
    cleaned = _clean_chunk(text)
    if not cleaned:
        return []
    if len(cleaned) <= max_len:
        return [cleaned]

    # Split after terminal punctuation (including repeated marks and closing quotes)
    parts = re.findall(r"[^。！？!?；;]*[。！？!?；;]+[”」』’]*|[^。！？!?；;]+$", cleaned)
    chunks: list[str] = []
    cur = ""
    for part in parts:
        p = _clean_chunk(part)
        if not p:
            continue
        if cur and len(cur) + len(p) <= max_len:
            cur += p
            continue
        if cur:
            chunks.append(cur)
            cur = ""
        if len(p) <= max_len:
            cur = p
        else:
            subparts = re.findall(r"[^，,、]*[，,、]+[”」』’]*|[^，,、]+$", p)
            for sp in subparts:
                s = _clean_chunk(sp)
                if not s:
                    continue
                if cur and len(cur) + len(s) <= max_len:
                    cur += s
                else:
                    if cur:
                        chunks.append(cur)
                        cur = ""
                    while len(s) > max_len:
                        chunks.append(s[:max_len])
                        s = _clean_chunk(s[max_len:])
                    cur = s
    if cur:
        chunks.append(cur)

    # Merge any tiny tail chunk (< 6 chars) into previous if within safe GPT-SoVITS limit (<= 119)
    merged: list[str] = []
    for ch in chunks:
        c = _clean_chunk(ch)
        if not c:
            continue
        if merged and len(c) < 6 and len(merged[-1]) + len(c) <= 119:
            merged[-1] += c
        else:
            merged.append(c)
    return merged


def _extract_top_level_node_blocks(src: str) -> list[str]:
    """Extract top-level `{ ... }` objects inside the `nodes: [ ... ]` array safely."""
    m = re.search(r"\bnodes\s*:\s*\[", src)
    if not m:
        return []
    i = m.end()
    n = len(src)
    blocks: list[str] = []

    in_single = False
    in_double = False
    in_template = False
    in_line_comment = False
    in_block_comment = False
    array_depth = 1
    brace_depth = 0
    block_start = -1

    while i < n and array_depth > 0:
        ch = src[i]
        nxt = src[i + 1] if i + 1 < n else ""

        if in_line_comment:
            if ch == "\n":
                in_line_comment = False
            i += 1
            continue

        if in_block_comment:
            if ch == "*" and nxt == "/":
                in_block_comment = False
                i += 2
                continue
            i += 1
            continue

        if in_single:
            if ch == "\\":
                i += 2
                continue
            if ch == "'":
                in_single = False
            i += 1
            continue

        if in_double:
            if ch == "\\":
                i += 2
                continue
            if ch == '"':
                in_double = False
            i += 1
            continue

        if in_template:
            if ch == "\\":
                i += 2
                continue
            if ch == "`":
                in_template = False
            i += 1
            continue

        if ch == "/" and nxt == "/":
            in_line_comment = True
            i += 2
            continue
        if ch == "/" and nxt == "*":
            in_block_comment = True
            i += 2
            continue
        if ch == "'":
            in_single = True
            i += 1
            continue
        if ch == '"':
            in_double = True
            i += 1
            continue
        if ch == "`":
            in_template = True
            i += 1
            continue

        if brace_depth == 0:
            if ch == "[":
                array_depth += 1
            elif ch == "]":
                array_depth -= 1
            elif ch == "{":
                brace_depth = 1
                block_start = i
        else:
            if ch == "{":
                brace_depth += 1
            elif ch == "}":
                brace_depth -= 1
                if brace_depth == 0 and block_start >= 0:
                    blocks.append(src[block_start : i + 1])
                    block_start = -1
        i += 1

    return blocks


def _strip_nested_blocks(body: str) -> str:
    """Return node body with nested `{ ... }` and `[ ... ]` contents replaced by spaces,
    preserving strings/comments so nested objects like `unlockMessages` or `actors`
    cannot shadow top-level node fields (`id`, `speaker`, `text`, etc.)."""
    n = len(body)
    if n < 2 or body[0] != "{" or body[-1] != "}":
        return body

    out: list[str] = ["{"]
    i = 1
    end = n - 1
    in_single = False
    in_double = False
    in_template = False
    in_line_comment = False
    in_block_comment = False
    nest_depth = 0

    while i < end:
        ch = body[i]
        nxt = body[i + 1] if i + 1 < end else ""

        if in_line_comment:
            if ch == "\n":
                in_line_comment = False
                if nest_depth == 0:
                    out.append(ch)
            i += 1
            continue

        if in_block_comment:
            if ch == "*" and nxt == "/":
                in_block_comment = False
                i += 2
                continue
            i += 1
            continue

        if in_single:
            if ch == "\\":
                if nest_depth == 0:
                    out.append(body[i : i + 2])
                i += 2
                continue
            if ch == "'":
                in_single = False
            if nest_depth == 0:
                out.append(ch)
            i += 1
            continue

        if in_double:
            if ch == "\\":
                if nest_depth == 0:
                    out.append(body[i : i + 2])
                i += 2
                continue
            if ch == '"':
                in_double = False
            if nest_depth == 0:
                out.append(ch)
            i += 1
            continue

        if in_template:
            if ch == "\\":
                if nest_depth == 0:
                    out.append(body[i : i + 2])
                i += 2
                continue
            if ch == "`":
                in_template = False
            if nest_depth == 0:
                out.append(ch)
            i += 1
            continue

        if ch == "/" and nxt == "/":
            in_line_comment = True
            i += 2
            continue
        if ch == "/" and nxt == "*":
            in_block_comment = True
            i += 2
            continue
        if ch == "'":
            in_single = True
            if nest_depth == 0:
                out.append(ch)
            i += 1
            continue
        if ch == '"':
            in_double = True
            if nest_depth == 0:
                out.append(ch)
            i += 1
            continue
        if ch == "`":
            in_template = True
            if nest_depth == 0:
                out.append(ch)
            i += 1
            continue

        if ch in ("{", "["):
            nest_depth += 1
            if nest_depth == 1:
                out.append(" ")
            i += 1
            continue
        if ch in ("}", "]"):
            if nest_depth > 0:
                nest_depth -= 1
            i += 1
            continue

        if nest_depth == 0:
            out.append(ch)
        i += 1

    out.append("}")
    return "".join(out)


def _extract_string_field(body: str, field_name: str) -> str:
    pattern = re.compile(
        rf"\b{re.escape(field_name)}\s*:\s*(?:\n\s*)?(?:'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"|`((?:[^`\\]|\\.)*)`)",
        re.DOTALL,
    )
    m = pattern.search(body)
    if not m:
        return ""
    for g in (m.group(1), m.group(2), m.group(3)):
        if g is not None:
            return (
                g.replace("\\'", "'")
                .replace('\\"', '"')
                .replace("\\`", "`")
                .replace("\\\\", "\\")
            )
    return ""


def extract_lines_from_scripts() -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    scene_id_pattern = re.compile(
        r"\bid\s*:\s*['\"]([^'\"]+)['\"]\s*,\s*(?:\n\s*)?chapterTitle\s*:"
    )

    for ts_file in sorted(SCRIPTS_DIR.rglob("*.ts")):
        if ts_file.name == "index.ts" or ts_file.name.endswith(".test.ts"):
            continue
        src = ts_file.read_text(encoding="utf-8").replace("\r\n", "\n")
        scene_m = scene_id_pattern.search(src)
        if not scene_m:
            continue
        scene_id = scene_m.group(1)

        for body in _extract_top_level_node_blocks(src):
            top_body = _strip_nested_blocks(body)
            id_m = re.search(r"\bid\s*:\s*['\"]([^'\"]+)['\"]", top_body)
            type_m = re.search(r"\btype\s*:\s*['\"](dialogue|thinking)['\"]", top_body)
            if not id_m or not type_m:
                continue

            nid = id_m.group(1)
            ntype = type_m.group(1)
            sp_m = re.search(r"\bspeaker\s*:\s*['\"]([^'\"]+)['\"]", top_body)
            if not sp_m:
                continue
            speaker = sp_m.group(1)
            if speaker in ("player", "narrator"):
                continue

            prio_m = re.search(r"\bvoicePriority\s*:\s*['\"](p0|p1)['\"]", top_body)
            priority = prio_m.group(1) if prio_m else "p1"

            txt_field = "replyText" if ntype == "thinking" else "text"
            raw_text = _extract_string_field(top_body, txt_field)
            spoken = clean_spoken_text(raw_text)
            if spoken:
                items.append(
                    {
                        "key": f"{scene_id}:{nid}",
                        "scene_id": scene_id,
                        "node_id": nid,
                        "speaker": speaker,
                        "priority": priority,
                        "text": spoken,
                    }
                )
    return items


def _read_wav_pcm(wav_bytes: bytes) -> tuple[int, int, int, bytes]:
    with wave.open(io.BytesIO(wav_bytes), "rb") as wf:
        return wf.getnchannels(), wf.getsampwidth(), wf.getframerate(), wf.readframes(wf.getnframes())


def inspect_wav_health(wav_bytes: bytes, spoken_text: str) -> tuple[bool, str, float, float]:
    """Detect silent WAVs and GPT-SoVITS EOS-runaway pauses/truncation in pure Python."""
    try:
        import numpy as np
        nch, sw, sr, raw = _read_wav_pcm(wav_bytes)
        if sw != 2 or sr <= 0 or not raw:
            return False, "invalid_pcm", 0.0, 0.0
        samples = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
        if nch > 1:
            samples = samples.reshape(-1, nch).mean(axis=1)
        total_sec = len(samples) / sr
        if total_sec < 0.20:
            return False, "too_short", total_sec, 0.0

        win = max(1, int(sr * 0.05))  # 50ms windows
        n_win = len(samples) // win
        if n_win == 0:
            return False, "no_windows", total_sec, 0.0
        rms = np.sqrt(np.mean(samples[: n_win * win].reshape(n_win, win) ** 2, axis=1) + 1e-12)
        db = 20.0 * np.log10(rms)
        max_db = float(np.max(db))
        if max_db < -30.0:
            return False, f"silent(max={max_db:.1f}dB)", total_sec, 0.0

        silent_mask = db < -38.0
        max_run = 0
        cur_run = 0
        for s in silent_mask:
            if s:
                cur_run += 1
                if cur_run > max_run:
                    max_run = cur_run
            else:
                cur_run = 0
        max_sil_sec = max_run * 0.05
        spoken_sec = float(np.sum(~silent_mask)) * 0.05
        cjk_len = len(re.findall(r"[\u4e00-\u9fffA-Za-z0-9]", spoken_text))

        if max_sil_sec >= 1.60:
            return False, f"eos_silence({max_sil_sec:.1f}s)", total_sec, spoken_sec
        if cjk_len >= 8 and spoken_sec < cjk_len * 0.085:
            return False, f"truncated({spoken_sec:.1f}s/{cjk_len}c)", total_sec, spoken_sec
        if total_sec > max(14.0, cjk_len * 0.48):
            return False, f"runaway({total_sec:.1f}s/{cjk_len}c)", total_sec, spoken_sec
        return True, "ok", total_sec, spoken_sec
    except Exception as exc:
        return False, f"err({exc})", 0.0, 0.0


def trim_wav_edges(wav_bytes: bytes, pad_ms: int = 90) -> bytes:
    """Trim leading/trailing silence beyond `pad_ms` so concatenated chunks sound natural."""
    try:
        import numpy as np
        nch, sw, sr, raw = _read_wav_pcm(wav_bytes)
        if sw != 2 or sr <= 0 or not raw:
            return wav_bytes
        arr = np.frombuffer(raw, dtype=np.int16)
        mono = arr.reshape(-1, nch).mean(axis=1) if nch > 1 else arr
        mono_f = np.abs(mono.astype(np.float64)) / 32768.0
        win = max(1, int(sr * 0.02))
        n_win = len(mono_f) // win
        if n_win <= 2:
            return wav_bytes
        rms = np.sqrt(np.mean((mono_f[: n_win * win].reshape(n_win, win)) ** 2, axis=1) + 1e-12)
        active = np.where(20.0 * np.log10(rms) > -40.0)[0]
        if len(active) == 0:
            return wav_bytes
        pad_frames = int(sr * pad_ms / 1000)
        start_f = max(0, int(active[0]) * win - pad_frames)
        end_f = min(len(mono_f), (int(active[-1]) + 1) * win + pad_frames)
        if start_f == 0 and end_f >= len(mono_f):
            return wav_bytes
        sliced = arr.reshape(-1, nch)[start_f:end_f] if nch > 1 else arr[start_f:end_f]
        buf = io.BytesIO()
        with wave.open(buf, "wb") as out_wf:
            out_wf.setnchannels(nch)
            out_wf.setsampwidth(sw)
            out_wf.setframerate(sr)
            out_wf.writeframes(sliced.tobytes())
        return buf.getvalue()
    except Exception:
        return wav_bytes


def wav_to_ogg(wav_bytes: bytes, out_ogg: Path, *, pitch_up: bool = False):
    out_ogg.parent.mkdir(parents=True, exist_ok=True)
    sr_in = 32000
    try:
        _, _, sr_in, _ = _read_wav_pcm(wav_bytes)
    except Exception:
        sr_in = 32000
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tf.write(wav_bytes)
        tmp_wav = tf.name
    try:
        cmd = ["ffmpeg", "-y", "-i", tmp_wav]
        if pitch_up:
            cmd += ["-af", f"asetrate={sr_in}*1.16,aresample=16000,atempo=0.86"]
        else:
            cmd += ["-ar", "16000"]
        cmd += ["-ac", "1", "-c:a", "libvorbis", "-q:a", "1", str(out_ogg)]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        try:
            os.remove(tmp_wav)
        except OSError:
            pass


def wavs_to_ogg(wav_chunks: list[bytes], out_ogg: Path, *, pitch_up: bool = False):
    """Concatenate one or more WAV byte chunks seamlessly into a single 16kHz mono libvorbis q1 .ogg file."""
    if len(wav_chunks) == 1:
        wav_to_ogg(wav_chunks[0], out_ogg, pitch_up=pitch_up)
        return
    # Try fast in-memory PCM concat when all WAV headers match
    try:
        params0 = None
        frames_list: list[bytes] = []
        for wb in wav_chunks:
            with wave.open(io.BytesIO(wb), "rb") as wf:
                p = wf.getparams()
                if params0 is None:
                    params0 = p
                elif (p.nchannels, p.sampwidth, p.framerate) != (params0.nchannels, params0.sampwidth, params0.framerate):
                    raise ValueError("WAV param mismatch")
                frames_list.append(wf.readframes(wf.getnframes()))
                # 100ms soft pause between concatenated sentences
                silence_frames = int(params0.framerate * 0.10) * params0.nchannels * params0.sampwidth
                frames_list.append(b"\x00" * silence_frames)
        if params0 is not None and frames_list:
            buf = io.BytesIO()
            with wave.open(buf, "wb") as out_wf:
                out_wf.setnchannels(params0.nchannels)
                out_wf.setsampwidth(params0.sampwidth)
                out_wf.setframerate(params0.framerate)
                out_wf.writeframes(b"".join(frames_list[:-1]))
            wav_to_ogg(buf.getvalue(), out_ogg, pitch_up=pitch_up)
            return
    except Exception:
        pass

    # Fallback via ffmpeg concat filter if sample rates differ (resample all inputs to 32k first)
    out_ogg.parent.mkdir(parents=True, exist_ok=True)
    tmp_files: list[str] = []
    try:
        cmd = ["ffmpeg", "-y"]
        filter_inputs = []
        for idx, wb in enumerate(wav_chunks):
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
                tf.write(wb)
                tmp_files.append(tf.name)
            cmd += ["-i", tf.name]
            filter_inputs.append(f"[{idx}:a]aresample=32000[a{idx}]")
        cat_refs = "".join(f"[a{idx}]" for idx in range(len(wav_chunks)))
        fc = f"{';'.join(filter_inputs)};{cat_refs}concat=n={len(wav_chunks)}:v=0:a=1[cat]"
        if pitch_up:
            fc += ";[cat]asetrate=32000*1.16,aresample=16000,atempo=0.86[out]"
        else:
            fc += ";[cat]aresample=16000[out]"
        cmd += ["-filter_complex", fc, "-map", "[out]", "-ac", "1", "-c:a", "libvorbis", "-q:a", "1", str(out_ogg)]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        for p in tmp_files:
            try:
                os.remove(p)
            except OSError:
                pass


def check_ogg_health(ogg_path: Path, spoken_text: str) -> tuple[bool, str]:
    """Verify an existing .ogg on disk is 16kHz, non-silent, and free of EOS-runaway pauses/truncation."""
    if not ogg_path.is_file() or ogg_path.stat().st_size <= 1000:
        return False, "missing_or_tiny"
    res = subprocess.run(
        ["ffmpeg", "-i", str(ogg_path), "-af", "silencedetect=n=-35dB:d=1.5,volumedetect", "-f", "null", "-"],
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        return False, "ffmpeg_err"
    sr_m = re.search(r"(\d+)\s*Hz", res.stderr)
    sr = int(sr_m.group(1)) if sr_m else 0
    if sr != 16000:
        return False, f"sr={sr}"
    m_max = re.search(r"max_volume:\s*([-\d.]+)\s*dB", res.stderr)
    max_db = float(m_max.group(1)) if m_max else -999.0
    if max_db < -30.0:
        return False, f"silent({max_db}dB)"
    dur_m = re.search(r"Duration:\s*(\d+):(\d+):([\d.]+)", res.stderr)
    dur = int(dur_m.group(1)) * 3600 + int(dur_m.group(2)) * 60 + float(dur_m.group(3)) if dur_m else 0.0
    durs = [float(x) for x in re.findall(r"silence_duration:\s*([\d.]+)", res.stderr)]
    max_sil = max(durs) if durs else 0.0
    spoken_dur = max(0.0, dur - sum(durs))
    cjk_len = len(re.findall(r"[\u4e00-\u9fffA-Za-z0-9]", spoken_text))
    if max_sil >= 2.0:
        return False, f"max_sil={max_sil:.1f}s"
    if cjk_len >= 10 and spoken_dur < cjk_len * 0.09:
        return False, f"truncated({spoken_dur:.1f}s/{cjk_len}c)"
    return True, "ok"


async def synthesize_healthy_wav_for_chunk(
    chunk: str,
    *,
    char_id: str,
    session,
    gsv_lock: asyncio.Lock,
) -> list[bytes]:
    """Synthesize `chunk` via local GPT-SoVITS (`cut5` first to avoid `cut2` EOS runaway), validating WAV health."""
    from server.characters import (
        DEFAULT_GSV_URL,
        _prepare_tts_text_for_gsv,
        get_character_voice,
        synthesize_edge_tts_wav,
    )

    voice = get_character_voice(char_id)
    clean = _clean_chunk(chunk)[:119]
    if not clean:
        return []

    async def call_gsv(txt: str, split_method: str) -> Optional[bytes]:
        gtxt = _prepare_tts_text_for_gsv(txt)
        if not gtxt:
            return None
        params = {
            "ref_audio_path": voice["ref_audio"],
            "prompt_text": voice["prompt_text"],
            "prompt_lang": "zh",
            "text_lang": "zh",
            "speed_factor": voice["speed_factor"],
            "top_k": 5,
            "top_p": 0.9,
            "temperature": 0.85,
            "repetition_penalty": 1.35,
            "media_type": "wav",
            "text": gtxt,
            "text_split_method": split_method,
        }
        url = f"{DEFAULT_GSV_URL}?{urllib.parse.urlencode(params)}"
        async with gsv_lock:
            try:
                async with session.get(url) as resp:
                    if resp.status == 200:
                        data = await resp.read()
                        if len(data) > 1000:
                            return data
            except Exception:
                return None
        return None

    async def try_single(txt: str) -> Optional[bytes]:
        methods = ["cut5", "cut5", "cut0"] if len(txt) <= 45 else ["cut5", "cut5"]
        if voice["engine"] == "gsv":
            for m in methods:
                wav = await call_gsv(txt, m)
                if wav:
                    ok, _, _, _ = inspect_wav_health(wav, txt)
                    if ok:
                        return trim_wav_edges(wav)
        return None

    # 1. Try full chunk cleanly with cut5
    direct = await try_single(clean)
    if direct:
        return [direct]

    # 2. If long chunk hit EOS runaway, subdivide into shorter sentences (max_len=42)
    if len(clean) > 28:
        sub_chunks = split_tts_chunks(clean, max_len=42)
        if len(sub_chunks) > 1:
            collected: list[bytes] = []
            all_ok = True
            for sc in sub_chunks:
                swav = await try_single(sc)
                if not swav:
                    all_ok = False
                    break
                collected.append(swav)
            if all_ok and collected:
                return collected

    # 3. Fallback to Edge-TTS if GSV failed or repeatedly hit EOS runaway
    ewav = await synthesize_edge_tts_wav(
        clean,
        edge_voice=voice["edge_voice"],
        edge_rate=voice["edge_rate"],
        edge_pitch=voice["edge_pitch"],
        formant_ratio=voice["formant_ratio"],
    )
    if ewav:
        ok, _, _, _ = inspect_wav_health(ewav, clean)
        if ok:
            return [trim_wav_edges(ewav)]

    return []


def write_manifest_and_cache(items: list[dict[str, str]], hash_index: dict[str, str]) -> int:
    CACHE_INDEX.write_text(json.dumps(hash_index, ensure_ascii=False, indent=2), encoding="utf-8")
    manifest_entries: dict[str, str] = {}
    for it in items:
        ogg_path = VOICES_DIR / it["scene_id"] / f"{it['node_id']}.ogg"
        if ogg_path.is_file() and ogg_path.stat().st_size > 1000:
            manifest_entries[it["key"]] = f"./audio/voices/{it['scene_id']}/{it['node_id']}.ogg"

    lines = [
        "// Auto-generated by scripts/generate_voices.py — offline pre-synthesized @冬冰 voices",
        "export const VOICE_MANIFEST: Record<string, string> = {",
    ]
    for k, v in manifest_entries.items():
        lines.append(f"  '{k}': '{v}',")
    lines.append("};")
    MANIFEST_TS.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return len(manifest_entries)


async def run_batch(
    scene_filter: Optional[str] = None,
    priority_filter: str = "all",
    dry_run: bool = False,
    concurrency: int = 2,
    verify_audio: bool = True,
):
    items = extract_lines_from_scripts()
    target_items = items
    if scene_filter:
        allowed = {s.strip() for s in scene_filter.split(",") if s.strip()}
        target_items = [it for it in target_items if it["scene_id"] in allowed]
    if priority_filter in ("p0", "p1"):
        target_items = [it for it in target_items if it["priority"] == priority_filter]

    VOICES_DIR.mkdir(parents=True, exist_ok=True)
    hash_index: dict[str, str] = {}
    if CACHE_INDEX.is_file():
        try:
            hash_index = json.loads(CACHE_INDEX.read_text(encoding="utf-8"))
        except Exception:
            hash_index = {}

    hash_ok: list[tuple[dict[str, str], Path, str]] = []
    pending: list[tuple[dict[str, str], Path, str, str]] = []
    for it in target_items:
        key = it["key"]
        ogg_path = VOICES_DIR / it["scene_id"] / f"{it['node_id']}.ogg"
        sig = hashlib.sha256(f"{it['speaker']}|{it['text']}".encode("utf-8")).hexdigest()[:16]
        if ogg_path.is_file() and ogg_path.stat().st_size > 1000 and hash_index.get(key) == sig:
            hash_ok.append((it, ogg_path, sig))
        else:
            pending.append((it, ogg_path, sig, "missing_or_changed"))

    skipped = len(hash_ok)
    if verify_audio and hash_ok:
        def _verify_one(entry: tuple[dict[str, str], Path, str]):
            it, ogg_path, sig = entry
            ok, reason = check_ogg_health(ogg_path, it["text"])
            return entry, ok, reason

        with ThreadPoolExecutor(max_workers=12) as pool:
            for entry, ok, reason in pool.map(_verify_one, hash_ok):
                if not ok:
                    it, ogg_path, sig = entry
                    pending.append((it, ogg_path, sig, f"unhealthy:{reason}"))
                    skipped -= 1

    if dry_run:
        print(
            f"DRY_RUN total_scanned={len(items)} target_filtered={len(target_items)} "
            f"skipped={skipped} pending={len(pending)} priority={priority_filter}"
        )
        for it, _, _, why in pending[:15]:
            print(f"  PENDING {it['key']} ({why})")
        return

    import aiohttp  # noqa: E402

    generated = 0
    failed = 0
    sem = asyncio.Semaphore(max(1, min(4, concurrency)))
    gsv_lock = asyncio.Lock()
    lock = asyncio.Lock()
    timeout = aiohttp.ClientTimeout(total=45)

    async with aiohttp.ClientSession(timeout=timeout) as session:
        async def process_one(pos: int, it: dict[str, str], ogg_path: Path, sig: str, why: str):
            nonlocal generated, failed
            key = it["key"]
            char_id = SPEAKER_MAP.get(it["speaker"], "deepseek")
            chunks = split_tts_chunks(it["text"], max_len=115)
            async with sem:
                wav_chunks: list[bytes] = []
                for chunk in chunks:
                    sub_wavs = await synthesize_healthy_wav_for_chunk(
                        chunk, char_id=char_id, session=session, gsv_lock=gsv_lock
                    )
                    if not sub_wavs:
                        wav_chunks = []
                        break
                    wav_chunks.extend(sub_wavs)
            if not wav_chunks:
                async with lock:
                    failed += 1
                    print(f"[{pos}/{len(pending)}] FAIL {key} ({it['speaker']}, {why})", flush=True)
                return

            is_mini = it["speaker"] == "chatgpt_mini" or "蠢龙" in it["text"]
            await asyncio.to_thread(wavs_to_ogg, wav_chunks, ogg_path, pitch_up=is_mini)
            ok_ogg, ogg_reason = await asyncio.to_thread(check_ogg_health, ogg_path, it["text"])
            if not ok_ogg:
                print(f"[{pos}/{len(pending)}] WARN {key} post-check={ogg_reason}", flush=True)
            async with lock:
                hash_index[key] = sig
                generated += 1
                if generated % 25 == 0:
                    write_manifest_and_cache(items, hash_index)
                print(
                    f"[{pos}/{len(pending)}] OK {key} ({it['speaker']}, {why}, chunks={len(wav_chunks)}) -> {ogg_path.stat().st_size}B",
                    flush=True,
                )

        tasks = [
            asyncio.create_task(process_one(idx, it, ogg_path, sig, why))
            for idx, (it, ogg_path, sig, why) in enumerate(pending, start=1)
        ]
        if tasks:
            await asyncio.gather(*tasks)

    manifest_total = write_manifest_and_cache(items, hash_index)
    total_bytes = sum(f.stat().st_size for f in VOICES_DIR.rglob("*.ogg"))
    print(
        f"DONE generated={generated} skipped={skipped} failed={failed} "
        f"manifest_total={manifest_total} total_mb={total_bytes / 1024 / 1024:.2f}"
    )


def main():
    parser = argparse.ArgumentParser(description="Offline voice pre-generator for AI Relay Apartment.")
    parser.add_argument("scene_pos", nargs="?", default=None, help="Optional comma-separated scene IDs")
    parser.add_argument("--scene", default=None, help="Optional comma-separated scene IDs")
    parser.add_argument("--priority", choices=["all", "p0", "p1"], default="all", help="Voice priority filter")
    parser.add_argument("--concurrency", type=int, default=2, help="Parallel TTS workers (1-4, default 2)")
    parser.add_argument("--skip-audio-verify", action="store_true", help="Skip ffmpeg health check on cached .ogg files")
    parser.add_argument("--dry-run", action="store_true", help="Scan scripts and print counts without TTS")
    args = parser.parse_args()

    scene_filter = args.scene or args.scene_pos
    asyncio.run(
        run_batch(
            scene_filter=scene_filter,
            priority_filter=args.priority,
            dry_run=args.dry_run,
            concurrency=args.concurrency,
            verify_audio=not args.skip_audio_verify,
        )
    )


if __name__ == "__main__":
    main()
