"""Film one real attempt in each challenge mode, including a wrong answer and its feedback.
Usage: py scene_modes.py <plan|order|predict|bug|write> [--dry]
Each film starts from a copy of the 'base' learner (saved straight after onboarding)."""
import sys
import traceback
from lib import Session

REFLECT = {"plan": "Arithmetic", "predict": "Integer division", "write": "decimal (money)", "bug": "Logic error"}
OPT = r"^assembly-option-[a-z]$"
LINE = r"^assembly-line-[a-z]$"


def start(f: Session, path: str):
    f.open(path, settle=1800)
    f.skip_tips()
    f.scroll_to("challenge-problem-card", 0, 0, record=False)


def order(f: Session):
    start(f, "/challenge/l1-asm-temperature")
    with f.film("mode-order"):
        f.run(1400); f.cue("read")
        f.scroll_to("assembly-options", 700, 0.05)
        f.cue("pick")
        f.tap_code(OPT, "double celsius = 25;", 700)
        f.tap_code(OPT, "celsius * (9 / 5) + 32", 700)
        f.tap_code(OPT, '$"{celsius}C is {fahrenheit}F"', 700)
        f.scroll_to("challenge-submit", 600, 0.6)
        f.cue("wrong")
        f.tap("challenge-submit", 2300)
        f.tips()
        f.scroll_to("assembly-feedback", 700, 0.12)
        f.run(2600)
        f.scroll_to("assembly-temp-trace", 600, 0.3)
        f.run(2400)
        f.cue("fix")
        f.scroll_to("challenge-try-again", 500, 0.6)
        f.tap("challenge-try-again", 700)
        f.tips()
        f.scroll_to("assembly-undo", 500, 0.45)
        f.tap("assembly-undo", 600)
        f.tap("assembly-undo", 700)
        f.scroll_to("assembly-options", 600, 0.25)
        f.tap_code(OPT, "celsius * 9 / 5 + 32", 700)
        f.tap_code(OPT, '$"{celsius}C is {fahrenheit}F"', 700)
        f.scroll_to("challenge-submit", 500, 0.6)
        f.cue("right")
        f.tap("challenge-submit", 1200)
        f.scroll_to("assembly-feedback", 600, 0.12)
        f.run(2200)
        reflect(f, "(9 / 5) is calculated first")


def reflect(f: Session, answer: str):
    """Answer the reflection question, then show the score card."""
    f.tips()
    if f.visible("challenge-reflection"):
        f.scroll_to("challenge-reflection", 600, 0.12)
        f.run(1400)
        f.tap_code(r"^challenge-reflection-option-\d+$", answer, 1500)
        f.tips()
    if f.visible("challenge-see-score"):
        f.scroll_to("challenge-see-score", 400, 0.6)
        f.cue("score")
        f.tap("challenge-see-score", 900)
        f.tips()
    f.run(3400)


def plan(f: Session):
    start(f, "/challenge/l1-pseudo-discount")
    step = r"^pseudo-add-step-\d+$"
    with f.film("mode-plan"):
        f.run(1400); f.cue("read")
        f.scroll_to("pseudo-plan", 700, 0.1)
        f.cue("pick")
        f.tap_code(step, "Store the original price", 650)
        f.tap_code(step, "Store the discount rate", 650)
        f.tap_code(step, "Subtract the discount rate", 650)
        f.tap_code(step, "Display the final price", 650)
        f.scroll_to("pseudo-check-plan", 500, 0.6)
        f.cue("wrong")
        f.tap("pseudo-check-plan", 2300)
        f.tips()
        f.scroll_to("pseudo-plan-feedback", 600, 0.1)
        f.run(3000)
        f.cue("fix")
        f.scroll_to("challenge-try-again", 500, 0.6)
        f.tap("challenge-try-again", 700)
        f.tips()
        bad = f.find(r"^pseudo-step-\d+-select$", "Subtract the discount rate")
        f.scroll_to(bad, 500, 0.4)
        f.tap(bad, 700)
        f.tap(bad.replace("-select", "-menu-remove"), 700)
        f.tap_code(step, "Work out the discount amount", 650)
        f.tap_code(step, "Work out the final price", 650)
        show = f.find(r"^pseudo-step-\d+-select$", "Display the final price")
        f.tap(show, 600)
        f.tap(show.replace("-select", "-down"), 700)
        f.tap(show.replace("-select", "-down"), 700)
        if f.visible(show.replace("-select", "-menu")):
            f.tap(show, 500)
        f.scroll_to("pseudo-check-plan", 500, 0.6)
        f.cue("right")
        f.tap("pseudo-check-plan", 1500)
        f.tips()
        f.cue("match")
        f.scroll_to(f.find(r"^pseudo-map-step-\d+$", "Store the original"), 600, 0.1)
        m = r"^pseudo-match-\d+-[a-z]$"
        for code in ("decimal price = 80m;", "= 0.25m;", "decimal discount = price", "price - discount;", "Console.WriteLine"):
            f.tap_code(m, code, 650)
        f.scroll_to("challenge-submit", 500, 0.6)
        f.tap("challenge-submit", 1500)
        f.tips()
        f.dump("reflection")
        reflect(f, REFLECT.get("plan", ""))


def bug(f: Session):
    start(f, "/challenge/l1-bug-average")
    with f.film("mode-bug"):
        f.run(1400); f.cue("read")
        f.scroll_to("bug-source-code", 700, 0.15)
        f.cue("pick")
        f.tap("bug-line-3", 900)
        f.tips()
        f.tap("bug-line-3-why-toggle", 800)
        f.tap_code(r"^bug-category-", "Syntax error", 800)
        f.tips()
        f.scroll_to("bug-fix-piece-11", 400, 0.45)
        f.tap("bug-fix-piece-11", 700)
        f.tid("bug-fix-piece-input").click(force=True, no_wait_after=True)
        f.page.keyboard.press("End")
        f.run(300)
        f.tid("bug-fix-piece-input").fill("100.0")
        f.page.wait_for_timeout(150)
        f.run(600)
        f.tap("bug-fix-piece-done", 900)
        f.scroll_to("challenge-submit", 500, 0.6)
        f.cue("wrong")
        f.tap("challenge-submit", 2300)
        f.tips()
        f.scroll_to("bug-line-3-feedback", 600, 0.25)
        f.run(3200)
        f.cue("fix")
        f.scroll_to("challenge-try-again", 500, 0.6)
        f.tap("challenge-try-again", 800)
        f.tips()
        f.scroll_to("bug-line-3-why-toggle", 500, 0.35)
        f.tap("bug-line-3-why-toggle", 800)
        f.tap_code(r"^bug-category-", "Logic error", 900)
        if f.page.locator('[data-testid^="bug-fix-option-"]').count():
            f.tap_code(r"^bug-fix-option-\d+$", "= score * 100.0 / total", 900)
        f.cue("right")
        f.scroll_to("challenge-submit", 500, 0.6)
        f.tap("challenge-submit", 1400)
        f.tips()
        f.scroll_to("bug-feedback", 600, 0.12)
        f.run(2200)
        reflect(f, REFLECT.get("bug", ""))
        f.dump("reflection")


def predict(f: Session):
    start(f, "/challenge/l1-predict-int-division")
    opt = r"^predict-option-\d+$"
    with f.film("mode-predict"):
        f.run(1400); f.cue("read")
        f.scroll_to("predict-code-line-1", 700, 0.15)
        f.cue("explain")
        f.tap("predict-code-line-3", 1400)
        f.tips()
        f.run(2200)
        f.tap("challenge-explain-tab-syntax", 2600)
        f.tap("challenge-explain-close", 900)
        f.scroll_to("predict-option-1", 600, 0.3)
        f.cue("wrong")
        f.tap_code(opt, "3.4 2 4 0", 700)
        f.scroll_to("challenge-check", 400, 0.6)
        f.tap("challenge-check", 2300)
        f.tips()
        f.dump("predict")
        f.run(2500)
        f.cue("fix")
        f.scroll_to("challenge-try-again", 500, 0.6)
        f.tap("challenge-try-again", 800)
        f.tips()
        f.scroll_to("predict-option-1", 500, 0.3)
        f.tap_code(opt, "3 2 4 0", 700)
        f.cue("right")
        f.tap("challenge-check", 1500)
        f.tips()
        f.run(4000)
        reflect(f, REFLECT.get("predict", ""))
        f.dump("reflection")


def write(f: Session):
    start(f, "/challenge/l1-write-total-price")
    with f.film("mode-write"):
        f.run(1400); f.cue("read")
        f.scroll_to("write-editor", 700, 0.2)
        f.cue("type")
        f.type("write-editor", "decimal price = 9.99;", 55)
        f.run(500)
        f.cue("test")
        f.tap("challenge-check", 1500)
        f.tips()
        f.dump("write")
        f.run(2500)
        f.cue("fix")
        f.tid("write-editor").focus()
        f.page.keyboard.press("End"); f.page.keyboard.press("Backspace"); f.run(200)
        f.type("write-editor", "m;\nint quantity = 4;\ndecimal total = price * quantity;\n"
                               'Console.WriteLine($"Total: ${total:F2}");', 45)
        f.run(600)
        print("EDITOR:", repr(f.tid("write-editor").input_value()))
        f.tap("challenge-check", 1500)
        f.cue("right")
        f.scroll_to("challenge-submit", 400, 0.6)
        f.tap("challenge-submit", 1500)
        f.tips()
        reflect(f, REFLECT.get("write", ""))
        f.dump("reflection")


SCENES = {"order": order, "plan": plan, "bug": bug, "predict": predict, "write": write}

if __name__ == "__main__":
    name = sys.argv[1]
    with Session(f"mode-{name}", base="base") as s:
        try:
            SCENES[name](s)
        except Exception:
            traceback.print_exc()
            s.dump()
            s.page.screenshot(path=str(s.profile.parent.parent / f"fail-{name}.png"))
        print("frames", s.frame_no)
