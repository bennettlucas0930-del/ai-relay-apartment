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
import subprocess
import sys
import tempfile
import wave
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


def split_tts_chunks(text: str, max_len: int = 115) -> list[str]:
    """Split long spoken lines on complete sentence punctuation so synthesize_character_tts never hard-truncates at 120 chars."""
    if len(text) <= max_len:
        return [text] if text else []
    parts = re.split(r"(?<=[。！？!?；;])", text)
    chunks: list[str] = []
    cur = ""
    for part in parts:
        p = part.strip()
        if not p:
            continue
        if len(cur) + len(p) <= max_len:
            cur += p
            continue
        if cur:
            chunks.append(cur)
            cur = ""
        if len(p) <= max_len:
            cur = p
        else:
            subparts = re.split(r"(?<=[，,、])", p)
            for sp in subparts:
                s = sp.strip()
                if not s:
                    continue
                if len(cur) + len(s) <= max_len:
                    cur += s
                else:
                    if cur:
                        chunks.append(cur)
                    cur = s[:max_len]
    if cur:
        chunks.append(cur)
    return [c for c in chunks if c]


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


def wav_to_ogg(wav_bytes: bytes, out_ogg: Path, *, pitch_up: bool = False):
    out_ogg.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        tf.write(wav_bytes)
        tmp_wav = tf.name
    try:
        cmd = ["ffmpeg", "-y", "-i", tmp_wav]
        if pitch_up:
            cmd += ["-af", "asetrate=32000*1.16,aresample=16000,atempo=0.86"]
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

    # Fallback via ffmpeg concat filter if sample rates differ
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
            filter_inputs.append(f"[{idx}:a]")
        fc = f"{''.join(filter_inputs)}concat=n={len(wav_chunks)}:v=0:a=1[cat]"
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

    pending: list[tuple[dict[str, str], Path, str]] = []
    skipped = 0
    for it in target_items:
        key = it["key"]
        ogg_path = VOICES_DIR / it["scene_id"] / f"{it['node_id']}.ogg"
        sig = hashlib.sha256(f"{it['speaker']}|{it['text']}".encode("utf-8")).hexdigest()[:16]
        if ogg_path.is_file() and ogg_path.stat().st_size > 1000 and hash_index.get(key) == sig:
            skipped += 1
        else:
            pending.append((it, ogg_path, sig))

    if dry_run:
        print(
            f"DRY_RUN total_scanned={len(items)} target_filtered={len(target_items)} "
            f"skipped={skipped} pending={len(pending)} priority={priority_filter}"
        )
        return

    import aiohttp  # noqa: E402
    from server.characters import synthesize_character_tts  # noqa: E402

    generated = 0
    failed = 0
    sem = asyncio.Semaphore(max(1, min(4, concurrency)))
    lock = asyncio.Lock()
    timeout = aiohttp.ClientTimeout(total=60)

    async with aiohttp.ClientSession(timeout=timeout) as session:
        async def process_one(pos: int, it: dict[str, str], ogg_path: Path, sig: str):
            nonlocal generated, failed
            key = it["key"]
            char_id = SPEAKER_MAP.get(it["speaker"], "deepseek")
            chunks = split_tts_chunks(it["text"], max_len=115)
            async with sem:
                wav_chunks: list[bytes] = []
                for chunk in chunks:
                    wav_bytes = await synthesize_character_tts(chunk, char_id=char_id, session=session)
                    if not wav_bytes:
                        wav_chunks = []
                        break
                    wav_chunks.append(wav_bytes)
            if not wav_chunks:
                async with lock:
                    failed += 1
                    print(f"[{pos}/{len(pending)}] FAIL {key} ({it['speaker']})", flush=True)
                return

            is_mini = it["speaker"] == "chatgpt_mini" or "蠢龙" in it["text"]
            await asyncio.to_thread(wavs_to_ogg, wav_chunks, ogg_path, pitch_up=is_mini)
            async with lock:
                hash_index[key] = sig
                generated += 1
                if generated % 25 == 0:
                    write_manifest_and_cache(items, hash_index)
                print(
                    f"[{pos}/{len(pending)}] OK {key} ({it['speaker']}, chunks={len(wav_chunks)}) -> {ogg_path.stat().st_size}B",
                    flush=True,
                )

        tasks = [
            asyncio.create_task(process_one(idx, it, ogg_path, sig))
            for idx, (it, ogg_path, sig) in enumerate(pending, start=1)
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
    parser.add_argument("--dry-run", action="store_true", help="Scan scripts and print counts without TTS")
    args = parser.parse_args()

    scene_filter = args.scene or args.scene_pos
    asyncio.run(
        run_batch(
            scene_filter=scene_filter,
            priority_filter=args.priority,
            dry_run=args.dry_run,
            concurrency=args.concurrency,
        )
    )


if __name__ == "__main__":
    main()
