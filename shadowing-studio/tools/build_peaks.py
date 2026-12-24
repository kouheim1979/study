#!/usr/bin/env python3
"""Measure the loudness outline of every bundled track for the on-screen waveforms.

Writes samples/peaks.json: {"<file stem>": [0-99, ...]} with 20 values per second.
Needs ffmpeg and numpy. Run again whenever a sample MP3 changes.
"""
import json, subprocess
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RATE, PER_SEC = 8000, 20

def peaks(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"],
                         check=True, capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float64)
    n = RATE // PER_SEC
    x = np.pad(x, (0, -len(x) % n)).reshape(-1, n)
    rms = np.sqrt((x ** 2).mean(axis=1))
    return [int(v) for v in np.round(99 * (rms / rms.max()) ** 0.7)]

def main():
    ids = [l["id"] for l in json.loads((ROOT / "samples/index.json").read_text(encoding="utf-8"))["lessons"]]
    out = {s: peaks(ROOT / f"samples/audio/{s}.mp3") for i in ids for s in (i, i + "-repeat")}
    (ROOT / "samples/peaks.json").write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
