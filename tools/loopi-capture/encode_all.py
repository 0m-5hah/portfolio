"""Encode every captured film into web media and write the film manifest the showcases read.

Output:
  public/showcases/loopi/media/<film>.mp4        H.264, short GOP so scroll scrubbing stays smooth
  public/showcases/loopi/media/<film>-<n>.webp   one still per chapter (its last moment), used for
                                                 reduced motion, posters and no-JS fallbacks
  src/showcases/loopi/data/films.json            sizes, durations and chapter times per film
Usage: py encode_all.py [film ...]
"""
import json
import subprocess
import sys
from pathlib import Path

from lib import ROOT, WORK

MEDIA = ROOT / "public" / "showcases" / "loopi" / "media"
MANIFEST = ROOT / "src" / "showcases" / "loopi" / "data" / "films.json"
FPS = 30

# crop is in device pixels of the 2x capture (w:h:x:y); end is a cue id plus seconds, or seconds.
FILMS = {
    "onboarding": {"end": ("end", 0)},
    "guide-l1": {"end": ("end", 0)},
    "guide-l2": {"end": ("end", 0)},
    "guide-l3": {"end": ("end", 0)},
    "mode-plan": {"end": ("score", 3.2)},
    "mode-order": {"end": ("score", 3.2)},
    "mode-predict": {"end": ("score", 3.2)},
    "mode-bug": {"end": ("score", 1.8)},
    "mode-write": {"end": ("score", 1.8)},
    "stepthrough": {"end": ("end", 0)},
    "path": {"end": ("end", 0)},
    "home": {"end": 24, "crop": "716:436:32:236"},
    "rack": {"end": ("end", 0), "crop": "716:494:32:226"},
    "hidehint": {"end": 9, "crop": "780:540:0:500"},
    "island": {"end": 6, "crop": "700:640:40:740"},
    "wardrobe": {"end": ("end", 0), "crop": "780:1330:0:160"},
}


def cue_time(cues, spec, frames):
    if isinstance(spec, (int, float)):
        return min(spec, frames / FPS)
    name, plus = spec
    hits = [c["t"] for c in cues if c["id"] == name]
    return min(hits[-1] + plus, frames / FPS) if hits else frames / FPS


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args], check=True)


def encode(name: str, spec: dict) -> dict:
    src = WORK / "frames" / name
    meta = json.loads((src / "cues.json").read_text())
    frames = meta["frames"]
    end = cue_time(meta["cues"], spec["end"], frames)
    vf = [f"crop={spec['crop']}"] if spec.get("crop") else ["scale=640:-2:flags=lanczos"]
    vf.append("format=yuv420p")
    ffmpeg("-framerate", str(FPS), "-i", str(src / "%05d.png"), "-t", f"{end:.3f}", "-vf", ",".join(vf),
           "-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", "27", "-g", "15", "-bf", "0",
           "-movflags", "+faststart", "-an", str(MEDIA / f"{name}.mp4"))
    # chapters: each cue up to the next; the still is the chapter's last settled frame
    cues = [c for c in meta["cues"] if c["t"] < end and c["id"] != "end"]
    chapters = []
    for i, c in enumerate(cues):
        stop = cues[i + 1]["t"] if i + 1 < len(cues) else end
        still_t = max(c["t"], stop - 0.15)
        idx = min(frames - 1, int(round(still_t * FPS)))
        ffmpeg("-i", str(src / f"{idx:05d}.png"), "-vf", ",".join(vf[:-1] or ["null"]), "-c:v", "libwebp",
               "-quality", "80", str(MEDIA / f"{name}-{i}.webp"))
        chapters.append({"id": c["id"], "start": round(c["t"], 3), "end": round(stop, 3),
                         "still": f"{name}-{i}.webp", **{k: v for k, v in c.items() if k not in ("id", "t")}})
    if not chapters:
        ffmpeg("-i", str(src / f"{min(frames - 1, int(end * FPS) - 5):05d}.png"), "-vf",
               ",".join(vf[:-1] or ["null"]), "-c:v", "libwebp", "-quality", "80", str(MEDIA / f"{name}-0.webp"))
        chapters.append({"id": "all", "start": 0, "end": round(end, 3), "still": f"{name}-0.webp"})
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                            "stream=width,height", "-of", "csv=p=0", str(MEDIA / f"{name}.mp4")],
                           capture_output=True, text=True, check=True).stdout.strip().split(",")
    return {"src": f"{name}.mp4", "width": int(probe[0]), "height": int(probe[1]), "duration": round(end, 3),
            "bytes": (MEDIA / f"{name}.mp4").stat().st_size, "chapters": chapters}


if __name__ == "__main__":
    MEDIA.mkdir(parents=True, exist_ok=True)
    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    for name in (sys.argv[1:] or FILMS):
        manifest[name] = encode(name, FILMS[name])
        print(f"{name:14} {manifest[name]['duration']:6.1f}s {manifest[name]['bytes'] / 1e6:5.2f} MB "
              f"{manifest[name]['width']}x{manifest[name]['height']} {len(manifest[name]['chapters'])} chapters")
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n")
