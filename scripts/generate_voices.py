# -*- coding: utf-8 -*-
"""Offline @冬冰 AI-girl voice pre-generator using Fish Island's GPT-SoVITS/Edge-TTS pipeline.

Scans all `src/scripts/*.ts` dialogue & thinking nodes, synthesizes lines locally once,
encodes compact `.ogg` files into `public/audio/voices/<sceneId>/<nodeId>.ogg`,
and writes `src/data/voiceManifest.ts`. Re-running skips existing `.ogg` files.
"""
from __future__ import annotations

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

from server.characters import synthesize_character_tts  # noqa: E402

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
    txt = re.sub(r"[🖐️😡🤚🍚🥣✨💖😏💦😳💢💤⚡📘📋🐱🐉🐟]", "", txt)
    txt = txt.replace("\\n", " ").replace("……", "，")
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt[:118]


def extract_lines_from_scripts() -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    scene_id_pattern = re.compile(r"\bid:\s*'([^']+)'\s*,\s*chapterTitle:")
    # Match each StoryNode entry cleanly from `id: '...'` to the next node's `id:` or end of array
    node_start_re = re.compile(r"\{\s*\n\s*id:\s*'([^']+)'\s*,\s*\n\s*type:\s*'(dialogue|thinking)'\s*,")

    for ts_file in sorted(SCRIPTS_DIR.glob("*.ts")):
        if ts_file.name == "index.ts":
            continue
        src = ts_file.read_text(encoding="utf-8").replace("\r\n", "\n")
        scene_m = scene_id_pattern.search(src)
        if not scene_m:
            continue
        scene_id = scene_m.group(1)
        matches = list(node_start_re.finditer(src))
        for idx, m in enumerate(matches):
            nid = m.group(1)
            ntype = m.group(2)
            end_pos = matches[idx + 1].start() if idx + 1 < len(matches) else len(src)
            body = src[m.end() : end_pos]
            # Clip at the closing of this node object (newline + 4 spaces + },)
            close_m = re.search(r"\n    \},", body)
            if close_m:
                body = body[: close_m.start()]
            sp_m = re.search(r"speaker:\s*'([^']+)'", body)
            if not sp_m:
                continue
            speaker = sp_m.group(1)
            if speaker in ("player", "narrator"):
                continue
            txt_field = "replyText" if ntype == "thinking" else "text"
            txt_m = re.search(
                rf"{txt_field}:\s*(?:\n\s*)?(?:'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\")",
                body,
                re.DOTALL,
            )
            if not txt_m:
                continue
            raw_text = txt_m.group(1) if txt_m.group(1) is not None else (txt_m.group(2) or "")
            spoken = clean_spoken_text(raw_text)
            if spoken:
                items.append(
                    {
                        "key": f"{scene_id}:{nid}",
                        "scene_id": scene_id,
                        "node_id": nid,
                        "speaker": speaker,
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
            # Tiny dumb dragon higher cute pitch while keeping natural tempo
            cmd += ["-af", "asetrate=32000*1.16,aresample=24000,atempo=0.86"]
        else:
            cmd += ["-ar", "24000"]
        cmd += ["-c:a", "libvorbis", "-q:a", "3", str(out_ogg)]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        try:
            os.remove(tmp_wav)
        except OSError:
            pass


async def run_batch(scene_filter: Optional[str] = None):
    items = extract_lines_from_scripts()
    if scene_filter:
        allowed = {s.strip() for s in scene_filter.split(",") if s.strip()}
        target_items = [it for it in items if it["scene_id"] in allowed]
    else:
        target_items = items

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

    # Always emit manifest covering ALL existing .ogg files on disk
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


if __name__ == "__main__":
    arg_scene = sys.argv[1] if len(sys.argv) > 1 else None
    asyncio.run(run_batch(arg_scene))
