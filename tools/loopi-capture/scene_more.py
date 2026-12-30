"""Film the visual guides, the Path, the wardrobe and Loopi's cameos.
Usage: py scene_more.py <scene> where scene is one of the keys in SCENES."""
import sys
import traceback
from lib import Session


def guide(level: int, name: str, max_presses: int = 14, read: float = 1500):
    def scene(f: Session):
        f.open(f"/visual-guide/{level}", settle=2000)
        f.skip_tips()
        with f.film(name):
            f.run(read)
            for _ in range(max_presses):
                if not f.visible("visual-guide-next"):
                    break
                label = f.tid("visual-guide-next").inner_text().strip()
                if label.lower() in ("finish", "done"):
                    break
                title = f.page.evaluate("""() => { const h = document.querySelector('[data-testid^="visual-guide-"][data-testid$="-title"]');
                    return h ? h.innerText : '' }""")
                f.cue("press", label=label, title=title)
                f.tap("visual-guide-next", 300)
                f.tips()
                f.settle(9000, 600)
                f.run(read)
            f.cue("end")
    return scene


def path(f: Session):
    """God mode (preview build only) opens every level so Loopi can travel the whole course."""
    f.open("/settings", settle=2000)
    f.skip_tips()
    if f.tid("dev-god-mode").get_attribute("aria-checked") != "true":
        f.click("dev-god-mode", 800)
    f.open("/path", settle=2500)
    f.skip_tips()
    def back():
        for _ in range(90):
            if not f.visible("path-screen"):
                break
            f.run(100)
        f.run(1200)
        tid = f.page.evaluate("""() => { const b = [...document.querySelectorAll('[data-testid]')].find(e =>
            /(^|-)back$/.test(e.dataset.testid) && e.checkVisibility()); return b ? b.dataset.testid : null }""")
        if tid:
            f.tap(tid, 1500)
        else:
            f.dump()
            raise RuntimeError("no back button on the level screen")
        f.tips()

    with f.film("path"):
        f.run(1500)
        f.cue("down", how="toilet flush, 3 levels down")
        f.tap("level-5", 300)
        back()
        f.cue("up", how="portal, 4 levels up")
        f.tap("level-1", 300)
        back()
        f.cue("hop")
        f.tap("level-2", 300)
        back()
        f.cue("island")
        f.scroll_to("path-next-course", 2400, 0.75)
        f.run(2500)
        f.cue("end")


def god(f: Session, on: bool = True):
    f.open("/settings", settle=2000)
    f.skip_tips()
    sw = f.tid("dev-god-mode")
    sw.scroll_into_view_if_needed()
    for _ in range(3):
        if (sw.get_attribute("aria-checked") == "true") == on:
            break
        sw.click()
        f.page.wait_for_timeout(1500)
    print("god mode:", sw.get_attribute("aria-checked"))


def wardrobe(f: Session):
    """No god mode: locked items stay greyed and say how they unlock."""
    f.open("/wardrobe", settle=2500)
    f.skip_tips()
    f.dump("wardrobe-back")
    with f.film("wardrobe"):
        f.run(1200)
        f.cue("hats")
        for _ in range(9):
            f.tap("wardrobe-head-next", 900)
        f.cue("packs")
        for _ in range(7):
            f.tap("wardrobe-back-next", 900)
        f.run(800)
        f.cue("end")


def dress(f: Session, hat: str = "binary"):
    """Put an unlocked hat on (outside the film). The base learner's placement rating unlocks a few."""
    f.open("/wardrobe", settle=2000)
    f.skip_tips()
    tile = f.tid(f"wardrobe-head-{hat}")
    tile.scroll_into_view_if_needed()
    tile.click()
    f.page.wait_for_timeout(1500)
    print("wearing:", f.tid("wardrobe-name").inner_text())


def home(f: Session):
    dress(f)
    f.open("/", settle=2500)
    f.skip_tips()
    for tid in ("first-step-sheet-later", "first-step-close"):
        if f.visible(tid):
            f.click(tid, 600)
    with f.film("home"):
        f.run(30000)


def hidehint(f: Session):
    dress(f)
    f.open("/challenge/l1-asm-salary", settle=1500)
    f.skip_tips()
    f.scroll_to("assembly-options", 0, 0.1, record=False)
    with f.film("hidehint"):
        f.run(11000)


def rack(f: Session):
    god(f)
    dress(f)
    f.open("/practice", settle=2500)
    f.skip_tips()
    with f.film("rack"):
        f.run(1200)
        for m in ("pseudocode", "assembly", "predict", "bug", "write"):
            f.cue(m)
            f.tap(f"practice-mode-{m}", 4200)
        f.cue("end")


def island(f: Session):
    god(f)
    dress(f)
    f.open("/assessment/csharp-basics", settle=3000)
    f.skip_tips()
    with f.film("island"):
        f.run(9000)


def worlds(f: Session):
    """One still per visual-guide setting, taken after its first scene has played."""
    god(f)
    out = f.profile.parent.parent / "stills"

    def shoot(route: str, name: str, presses: int):
        f.open(route, settle=2500)
        f.skip_tips()
        for _ in range(presses):
            if f.visible("visual-guide-next"):
                f.tid("visual-guide-next").click(force=True)
                f.page.wait_for_timeout(5500)
        f.still(out / f"{name}.png")

    if "--skip-shop" not in sys.argv:
        for lvl, name, presses in ((11, "world-noodle", 2), (4, "world-sale", 2), (6, "world-bus", 1)):
            shoot(f"/visual-guide/{lvl}", name, presses)
        # Python's settings: switch the active course through the course picker.
        f.open("/courses", settle=2500); f.skip_tips()
        f.click("course-python-data", 900)
        f.click("course-python-data-open", 2500)
        f.skip_tips()
        for lvl, name, presses in ((6, "world-library", 2), (11, "world-vending", 2)):
            shoot(f"/visual-guide/{lvl}", name, presses)
    f.open("/picture-course/how-ai-works", settle=2500); f.skip_tips()
    f.click("picture-course-main", 2500)
    f.skip_tips()
    f.dump("next")
    for _ in range(2):
        nxt = f.page.evaluate("""() => { const b = document.querySelector('[data-testid="visual-guide-next"]');
            return b ? b.dataset.testid : null }""")
        if nxt:
            f.click(nxt, 5500)
    f.still(f.profile.parent.parent / "stills" / "world-workshop.png")


def stepthrough(f: Session):
    """Solve a challenge quickly (not filmed), then film the line-by-line walkthrough."""
    f.open("/challenge/l1-asm-temperature", settle=1800)
    f.skip_tips()
    # The broken program: brackets force integer division, so it prints 57 instead of 77.
    for code in ("double celsius = 25;", "celsius * (9 / 5) + 32", '$"{celsius}C is {fahrenheit}F"'):
        f.click(f.find(r"^assembly-option-[a-z]$", code), 400)
    f.click("challenge-submit", 2600)
    f.skip_tips()
    try:
        f.page.wait_for_selector('[data-testid="challenge-step-through"]', timeout=8000)
    except Exception:
        f.dump()
        raise
    f.scroll_to("challenge-step-through", 0, 0.5, record=False)
    with f.film("stepthrough"):
        f.run(600)
        f.tap("challenge-step-through", 1500)
        f.tips()
        for _ in range(4):
            f.cue("step")
            f.tap("step-through-next", 2200)
        f.cue("end")


SCENES = {
    "worlds": worlds,
    "stepthrough": stepthrough,
    "wardrobe": wardrobe,
    "home": home,
    "hidehint": hidehint,
    "rack": rack,
    "island": island,
    "guide-l1": guide(1, "guide-l1"),
    "guide-l2": guide(2, "guide-l2"),
    "guide-l3": guide(3, "guide-l3"),
    "path": path,
}

if __name__ == "__main__":
    name = sys.argv[1]
    with Session(name, base="base") as s:
        try:
            SCENES[name](s)
        except Exception:
            traceback.print_exc()
            s.dump()
        print("frames", s.frame_no)

