"""Deterministic frame capture of the Loopi web preview.

The app's animations are driven by requestAnimationFrame, timers and the clock. Playwright's fake clock
lets us freeze time, advance it by exactly one frame, and take a screenshot, so every exported frame is
exactly 1/fps apart however slow the screenshot is. Nothing here contains the preview key: it is read from
the LOOPI_PREVIEW_KEY environment variable at run time and only ever sent to the preview host.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import sync_playwright, Page

ROOT = Path(__file__).resolve().parents[2]
# Frames and browser profiles are large and change constantly, so they live outside the repo (and outside
# any synced folder such as OneDrive, which slows every write). Override with LOOPI_CAPTURE_DIR.
WORK = Path(os.environ.get("LOOPI_CAPTURE_DIR", Path.home() / ".loopi-capture"))
BASE = os.environ.get("LOOPI_PREVIEW_URL", "https://loopi-preview.pages.dev").rstrip("/")


class Session:
    """One browser profile (one learner). `fresh=True` wipes it first, which replays onboarding."""

    def __init__(self, name: str, fresh: bool = False, dpr: float = 2, width: int = 390, height: int = 844,
                 scheme: str = "dark", fps: int = 30, base: str | None = None):
        """`base` copies another profile first (e.g. 'base', a learner saved straight after onboarding)."""
        self.name, self.dpr, self.fps = name, dpr, fps
        self.size = (width, height)
        self.scheme = scheme
        self.profile = WORK / "profiles" / name
        if (fresh or base) and self.profile.exists():
            shutil.rmtree(self.profile)
        if base:
            shutil.copytree(WORK / "profiles" / base, self.profile)
        self.profile.mkdir(parents=True, exist_ok=True)
        self._pw = None
        self.page: Page | None = None
        self.frame_dir: Path | None = None
        self.frame_no = 0

    # -- lifecycle -------------------------------------------------------------------------------------
    def __enter__(self):
        key = os.environ.get("LOOPI_PREVIEW_KEY", "").strip()
        self._pw = sync_playwright().start()
        self.ctx = self._pw.chromium.launch_persistent_context(
            str(self.profile), headless=True, viewport={"width": self.size[0], "height": self.size[1]},
            device_scale_factor=self.dpr, color_scheme=self.scheme, reduced_motion="no-preference",
            has_touch=False)
        self.page = self.ctx.pages[0] if self.ctx.pages else self.ctx.new_page()
        self.page.clock.install()
        if not any(c["name"] == "loopi_preview" for c in self.ctx.cookies(BASE)):
            if not key:
                raise SystemExit("Set LOOPI_PREVIEW_KEY to unlock the preview (never commit it).")
            self.page.goto(f"{BASE}/?key={key}", wait_until="domcontentloaded")
        return self

    def __exit__(self, *exc):
        self.ctx.close()
        self._pw.stop()

    # -- navigation (real time) ------------------------------------------------------------------------
    def open(self, path: str = "/", settle: int = 3500):
        self.page.clock.resume()
        self.page.goto(f"{BASE}/app{path}", wait_until="networkidle")
        self.page.wait_for_timeout(settle)

    def tid(self, testid: str):
        return self.page.locator(f'[data-testid="{testid}"]').first

    def click(self, testid: str, real_wait: int = 0):
        self.tid(testid).click(timeout=10000, force=True)
        if real_wait:
            self.page.wait_for_timeout(real_wait)

    def visible(self, testid: str) -> bool:
        loc = self.page.locator(f'[data-testid="{testid}"]')
        return loc.count() > 0 and loc.first.is_visible()

    def dump(self, filt: str = ""):
        """Print visible testids (for writing scene scripts)."""
        ids = self.page.evaluate("""() => [...document.querySelectorAll('[data-testid]')].filter(e => e.checkVisibility())
            .map(e => e.dataset.testid + ' | ' + (e.innerText || '').trim().slice(0, 60).replace(/\\n/g, ' / '))""")
        print(f"--- {self.page.url}")
        for i in ids:
            if filt in i:
                print("   ", i)

    def skip_tips(self):
        """Dismiss first-time walkthrough cards, outside the film."""
        for _ in range(8):
            for tid in ("focus-skip", "focus-next"):
                if self.visible(tid):
                    self.click(tid, 700)
                    break
            else:
                return

    def still(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.page.screenshot(path=str(path))

    # -- filming (fake time) ---------------------------------------------------------------------------
    @contextmanager
    def film(self, name: str):
        """Freeze the clock; every `run(ms)` inside advances time frame by frame and records each frame."""
        self.frame_dir = WORK / "frames" / name
        if self.frame_dir.exists():
            shutil.rmtree(self.frame_dir)
        self.frame_dir.mkdir(parents=True)
        self.frame_no = 0
        self.cues = []
        self.page.clock.pause_at(self.page.evaluate("Date.now()") + 50)
        self._grab()
        try:
            yield self
        finally:
            self.page.clock.resume()
            (self.frame_dir / "cues.json").write_text(json.dumps(
                {"fps": self.fps, "frames": self.frame_no, "cues": self.cues}, indent=2))
            self.frame_dir = None

    def tips(self):
        """Dismiss a first-time card that popped up mid-film, and cut the frames it was on screen."""
        if not (self.visible("focus-card") or self.visible("focus-skip")):
            return
        keep = self.frame_no
        for _ in range(8):
            for tid in ("focus-skip", "focus-next"):
                if self.visible(tid):
                    self.tid(tid).click(force=True, no_wait_after=True)
                    break
            else:
                break
            self.page.clock.run_for(700)
        self.page.clock.run_for(400)
        for p in self.frame_dir.glob("*.png"):
            if int(p.stem) >= keep:
                p.unlink()
        self.frame_no = keep
        self._grab()

    def cue(self, name: str, **data):
        """Mark the current frame as the start of a named moment (becomes a chapter in the manifest)."""
        self.cues.append({"id": name, "t": self.mark(), **data})

    def _grab(self):
        self.page.screenshot(path=str(self.frame_dir / f"{self.frame_no:05d}.png"))
        self.frame_no += 1

    def run(self, ms: float):
        """Advance `ms` of app time, one frame at a time, recording every frame."""
        step = 1000 / self.fps
        n = max(1, round(ms / step))
        for _ in range(n):
            self.page.clock.run_for(round(step))
            self._grab()

    def tap(self, testid: str, then: float = 0):
        """Tap during filming. Time is frozen while the tap is dispatched."""
        self.tid(testid).click(timeout=10000, no_wait_after=True, force=True)
        if then:
            self.run(then)

    def tap_choice(self, prefix: str, text: str, then: float = 0):
        """Tap the control whose testid starts with `prefix` and whose visible text is exactly `text`."""
        loc = self.page.locator(f'[data-testid^="{prefix}"]').filter(has_text=text)
        for i in range(loc.count()):
            if loc.nth(i).inner_text().strip() == text:
                loc.nth(i).click(timeout=10000, no_wait_after=True, force=True)
                break
        else:
            raise RuntimeError(f"no {prefix}* with text {text!r}")
        if then:
            self.run(then)

    def find(self, pattern: str, text: str) -> str:
        """testid of the visible element whose testid matches the regex `pattern` and whose text contains `text`."""
        tid = self.page.evaluate(
            """([pattern, text]) => {
                const re = new RegExp(pattern);
                const els = [...document.querySelectorAll('[data-testid]')].filter(e => re.test(e.dataset.testid) && e.checkVisibility());
                const hit = els.find(e => e.innerText.replace(/\\s+/g, ' ').includes(text));
                return hit ? hit.dataset.testid : null;
            }""", [pattern, text])
        if not tid:
            raise RuntimeError(f"nothing matching {pattern} contains {text!r}")
        return tid

    def tap_code(self, pattern: str, text: str, then: float = 0):
        self.tap(self.find(pattern, text), then)

    def scroll_to(self, testid: str, ms: float = 600, align: float = 0.35, record: bool = True):
        """Ease the nearest scroll container so `testid` sits at `align` of the viewport height."""
        target = self.page.evaluate(
            """([tid, align]) => {
                const el = document.querySelector(`[data-testid="${tid}"]`);
                let p = el.parentElement;
                while (p && !(p.scrollHeight > p.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
                if (!p) return null;
                window.__sc = p;
                const r = el.getBoundingClientRect(), pr = p.getBoundingClientRect();
                const want = p.scrollTop + (r.top - pr.top) - pr.height * align;
                return [p.scrollTop, Math.max(0, Math.min(want, p.scrollHeight - p.clientHeight))];
            }""", [testid, align])
        if not target:
            return
        start, end = target
        n = max(1, round(ms / (1000 / self.fps)))
        for i in range(1, n + 1):
            u = i / n
            e = 1 - (1 - u) ** 3 if u < 1 else 1
            self.page.evaluate("y => { window.__sc.scrollTop = y }", start + (end - start) * e)
            if record:
                self.run(1000 / self.fps)

    def type(self, testid: str, text: str, per_char: float = 70):
        """Type into a field one character per `per_char` ms of film time."""
        el = self.tid(testid)
        if not el.evaluate("e => e === document.activeElement"):
            el.click(no_wait_after=True, force=True)
            self.run(300)
            self.tips()
            el.focus()
        for ch in text:
            if ch == "\n":
                self.page.keyboard.press("Enter")
            else:
                self.page.keyboard.type(ch)
            self.page.wait_for_timeout(25)
            self.run(per_char)

    def wait_until(self, testid: str, limit: float = 20000, record: bool = True):
        """Advance time (recording) until a testid is visible."""
        step = 1000 / self.fps
        waited = 0
        while not self.visible(testid):
            if waited > limit:
                raise RuntimeError(f"{testid} never appeared")
            if record:
                self.run(step)
            else:
                self.page.clock.run_for(round(step))
            waited += step

    def settle(self, max_ms: float = 8000, still_ms: float = 500, min_ms: float = 300):
        """Record until the screen stops changing for `still_ms` (or `max_ms` passes)."""
        step = 1000 / self.fps
        need = max(2, round(still_ms / step))
        same, last, t = 0, None, 0
        while t < max_ms:
            self.run(step)
            t += step
            data = (self.frame_dir / f"{self.frame_no - 1:05d}.png").read_bytes()
            same = same + 1 if data == last else 0
            last = data
            if t >= min_ms and same >= need:
                break

    def mark(self) -> float:
        """Current position in the film, in seconds (for chapter cues)."""
        return round((self.frame_no - 1) / self.fps, 3)


def encode(name: str, out_dir: Path, fps: int = 30, width: int | None = None, crf_h264: int = 26,
           crf_av1: int = 36, gop: int = 15, poster_at: list[float] | None = None):
    """Encode a frame folder into H.264 MP4 and AV1 WebM tuned for scrubbing (short GOP, no B-frames)."""
    frames = WORK / "frames" / name
    out_dir.mkdir(parents=True, exist_ok=True)
    vf = f"scale={width}:-2:flags=lanczos" if width else "null"
    common = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(fps), "-i", str(frames / "%05d.png"), "-vf", vf]
    # H.264 plays everywhere (including iOS Safari). Flat UI colour compresses well, so AV1 saved nothing
    # in testing; add it here if a later film is photographic (e.g. 3D renders).
    subprocess.run(common + ["-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", str(crf_h264),
                             "-g", str(gop), "-bf", "0", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                             str(out_dir / f"{name}.mp4")], check=True)
    for i, t in enumerate(poster_at or [0]):
        idx = min(int(round(t * fps)), len(list(frames.glob("*.png"))) - 1)
        src = frames / f"{idx:05d}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-vf", vf, "-c:v", "libwebp",
                        "-quality", "82", str(out_dir / f"{name}-{i}.webp")], check=True)

