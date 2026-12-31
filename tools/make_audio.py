#!/usr/bin/env python3
"""Tạo file nghe từ "segments" trong data/audio_links.json (macOS, cần ffmpeg).

    python3 tools/make_audio.py                 # tạo các file còn thiếu
    python3 tools/make_audio.py --force ID ...  # tạo lại file chỉ định (hoặc tất cả)
"""
import json, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VOICES = {"N": "Karen", "W": "Samantha", "M": "Daniel", "W2": "Moira", "M2": "Rishi"}
RATE = "165"  # số từ mỗi phút


def build(segments, dest):
    with tempfile.TemporaryDirectory() as tmp:
        files = []
        for i, seg in enumerate(segments):
            wav = Path(tmp) / f"{i:04d}.wav"
            if isinstance(seg, (int, float)):
                source = ["-f", "lavfi", "-t", str(seg), "-i", "anullsrc=r=22050:cl=mono"]
            else:
                voice, text = seg
                aiff = wav.with_suffix(".aiff")
                subprocess.run(["say", "-v", VOICES[voice], "-r", RATE, "-o", aiff, text], check=True)
                source = ["-i", str(aiff), "-af", "apad=pad_dur=0.35"]
            subprocess.run(["ffmpeg", "-v", "error", "-y", *source, "-ar", "22050", "-ac", "1", str(wav)], check=True)
            files.append(f"file '{wav}'")
        listing = Path(tmp) / "list.txt"
        listing.write_text("\n".join(files))
        dest.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing),
                        "-c:a", "aac", "-b:a", "48k", "-movflags", "+faststart", str(dest)], check=True)


def main():
    args = sys.argv[1:]
    force = "--force" in args
    wanted = [a for a in args if a != "--force"]
    data = json.loads((ROOT / "data/audio_links.json").read_text(encoding="utf-8"))
    for key, item in data.items():
        if not isinstance(item, dict) or not item.get("segments") or (wanted and key not in wanted):
            continue
        dest = ROOT / item["src"]
        if dest.exists() and not force:
            continue
        build(item["segments"], dest)
        print("✓", dest.relative_to(ROOT))


if __name__ == "__main__":
    main()
