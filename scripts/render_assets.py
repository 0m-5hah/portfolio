# -*- coding: utf-8 -*-
"""
Render generated assets from the built site:
  public/om-shah-resume.pdf   from /resume/ (print styles, A4)
  public/og.png               1200x630 social sharing image
  public/apple-touch-icon.png 180x180 icon

Usage (from the project root):
  npm run build
  python scripts/render_assets.py
  npm run build        # copies the new files into dist/

Needs: pip install playwright && python -m playwright install chromium
"""
import asyncio
import functools
import glob
import http.server
import os
import socketserver
import threading

from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(ROOT, "dist")
PUBLIC = os.path.join(ROOT, "public")
PORT = 4399


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    handler = functools.partial(Quiet, directory=DIST)
    socketserver.TCPServer.allow_reuse_address = True
    server = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def font_url():
    fonts = sorted(glob.glob(os.path.join(DIST, "_astro", "funnel-display-latin-700-normal*.woff2")))
    return "/_astro/" + os.path.basename(fonts[0]) if fonts else ""


OG = """<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: FD; src: url('{font}') format('woff2'); font-weight: 700; }
html, body { margin: 0; width: 1200px; height: 630px; background: #f1f2ee; color: #171a2e; font-family: FD, sans-serif; }
.wrap { position: relative; width: 1200px; height: 630px; }
h1 { position: absolute; left: 118px; top: 118px; margin: 0; font-size: 232px; font-weight: 700; letter-spacing: -0.055em; line-height: 1; }
p { position: absolute; left: 124px; bottom: 92px; margin: 0; font-size: 34px; font-weight: 500; letter-spacing: -0.01em; }
p span { color: #555a6b; }
svg { position: absolute; inset: 0; }
path { fill: none; stroke: #2b3ae8; stroke-width: 5; stroke-linecap: round; }
</style></head><body><div class="wrap">
<h1>Om Shah</h1>
<svg viewBox="0 0 1200 630"><path d="{loop}"/><circle cx="{tx}" cy="{ty}" r="6" fill="#2b3ae8"/></svg>
<p>Cybersecurity graduate who builds working software</p>
</div></body></html>"""

ICON = """<!doctype html><html><body style="margin:0;width:180px;height:180px;background:#2b3ae8;display:grid;place-items:center">
<svg viewBox="0 0 32 32" width="150" height="150"><path d="M7.5 17.5c-1.6-6 3-11 9-10.6 6.3.4 9.4 6.5 7.4 11.6-2 5-8.4 7.1-13.2 4.4-3.1-1.8-4.1-4.6-3.6-7.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>
</body></html>"""


def loop_path():
    import math
    cx, cy, rx, ry = 590, 248, 540, 150
    tilt = math.radians(-3)
    pts = []
    for i in range(361):
        t = i / 360
        a = math.pi * 0.94 - t * math.pi * 2 * 1.1
        g = 1 + 0.045 * t
        x0, y0 = math.cos(a) * rx * g, math.sin(a) * ry * g
        pts.append((cx + x0 * math.cos(tilt) - y0 * math.sin(tilt), cy + x0 * math.sin(tilt) + y0 * math.cos(tilt)))
    d = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts)
    return d, pts[-1]


async def main():
    serve()
    base = f"http://127.0.0.1:{PORT}"
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        page = await browser.new_page()
        await page.goto(f"{base}/resume/", wait_until="networkidle")
        await page.emulate_media(media="print")
        await page.pdf(
            path=os.path.join(PUBLIC, "om-shah-resume.pdf"),
            format="A4",
            print_background=True,
            prefer_css_page_size=True,
        )
        print("wrote public/om-shah-resume.pdf")

        og = await browser.new_page(viewport={"width": 1200, "height": 630})
        await og.goto(f"{base}/", wait_until="networkidle")
        d, tip = loop_path()
        html = OG.replace("{font}", font_url()).replace("{loop}", d).replace("{tx}", f"{tip[0]:.1f}").replace("{ty}", f"{tip[1]:.1f}")
        await og.set_content(html, wait_until="networkidle")
        await og.wait_for_timeout(300)
        await og.screenshot(path=os.path.join(PUBLIC, "og.png"))
        print("wrote public/og.png")

        icon = await browser.new_page(viewport={"width": 180, "height": 180})
        await icon.set_content(ICON)
        await icon.screenshot(path=os.path.join(PUBLIC, "apple-touch-icon.png"))
        print("wrote public/apple-touch-icon.png")

        await browser.close()


asyncio.run(main())
