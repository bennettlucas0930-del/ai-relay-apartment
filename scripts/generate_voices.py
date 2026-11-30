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
import json
import os
import re
import subprocess
import sys
import tempfile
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
    txt = re.sub(r"（[^）]{1,24}）", "", raw or "")
    txt = re.sub(r"\([^)]{1,24}\)", "", txt)
    txt = re.sub(r"[🖐️😡🤚🍚🥣✨💖😏💦😳💢💤⚡📘📋🐱🐉🐟🪭🥟]", "", txt)
    txt = txt.replace("\\n", " ").replace("……", "，")
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt[:118]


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


async def run_batch(
    scene_filter: Optional[str] = None,
    priority_filter: str = "all",
    dry_run: bool = False,
):
    items = extract_lines_from_scripts()
    target_items = items
    if scene_filter:
        allowed = {s.strip() for s in scene_filter.split(",") if s.strip()}
        target_items = [it for it in target_items if it["scene_id"] in allowed]
    if priority_filter in ("p0", "p1"):
        target_items = [it for it in target_items if it["priority"] == priority_filter]

    if dry_run:
        print(f"DRY_RUN total_scanned={len(items)} target_filtered={len(target_items)} priority={priority_filter}")
        return

    from server.characters import synthesize_character_tts  # noqa: E402

    VOICES_DIR.mkdir(parents=True, exist_ok=True)
    hash_index: dict[str, str] = {}
    if CACHE_INDEX.is_file():
        try:
            hash_index = json.loads(CACHE_INDEX.read_text(encoding="utf-8"))
        except Exception:
            hash_index = {}

    generated = 0
    skipped = 0
    failed = 0

    for idx, it in enumerate(target_items, start=1):
        key = it["key"]
        ogg_path = VOICES_DIR / it["scene_id"] / f"{it['node_id']}.ogg"
        sig = hashlib.sha256(f"{it['speaker']}|{it['text']}".encode("utf-8")).hexdigest()[:16]
        if ogg_path.is_file() and ogg_path.stat().st_size > 1000 and hash_index.get(key) == sig:
            skipped += 1
            continue

        char_id = SPEAKER_MAP.get(it["speaker"], "deepseek")
        wav_bytes = await synthesize_character_tts(it["text"], char_id=char_id)
        if not wav_bytes:
            failed += 1
            print(f"[{idx}/{len(target_items)}] FAIL {key} ({it['speaker']})")
            continue
        is_mini = it["speaker"] == "chatgpt_mini" or "蠢龙" in it["text"]
        wav_to_ogg(wav_bytes, ogg_path, pitch_up=is_mini)
        hash_index[key] = sig
        generated += 1
        print(f"[{idx}/{len(target_items)}] OK {key} ({it['speaker']}) -> {ogg_path.stat().st_size}B")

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
    print(f"DONE generated={generated} skipped={skipped} failed={failed} manifest_total={len(manifest_entries)}")


def main():
    parser = argparse.ArgumentParser(description="Offline voice pre-generator for AI Relay Apartment.")
    parser.add_argument("scene_pos", nargs="?", default=None, help="Optional comma-separated scene IDs")
    parser.add_argument("--scene", default=None, help="Optional comma-separated scene IDs")
    parser.add_argument("--priority", choices=["all", "p0", "p1"], default="all", help="Voice priority filter")
    parser.add_argument("--dry-run", action="store_true", help="Scan scripts and print counts without TTS")
    args = parser.parse_args()

    scene_filter = args.scene or args.scene_pos
    asyncio.run(run_batch(scene_filter=scene_filter, priority_filter=args.priority, dry_run=args.dry_run))


if __name__ == "__main__":
    main()
