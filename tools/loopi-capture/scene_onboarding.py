"""Film Loopi's whole first run: launch mark, the i becoming Loopi, lasso, fall, '?' hook, placement,
Tarzan swing, run, portal, and the arrival on Home. A fresh profile is used so onboarding plays."""
from lib import Session, BASE

with Session("onboarding", fresh=True) as s:
    pg = s.page
    pg.goto(f"{BASE}/app/", wait_until="commit")
    pg.wait_for_function("document.querySelectorAll('svg').length > 0", polling=50, timeout=30000)
    with s.film("onboarding") as f:
        # Launch screen and the intro play by themselves.
        f.wait_until("onboarding")
        f.cue("launch")
        f.wait_until("onboarding-get-started", record=True)
        f.cue("intro")
        f.run(9800)                                  # wordmark -> Loopi, wave, walk, point
        f.cue("lasso")
        f.tap("onboarding-get-started", 2300)        # lasso to the language screen
        f.tap("onboarding-language-csharp", 500)
        f.cue("fall")
        f.tap("onboarding-language-continue", 2300)  # falls one screen down
        f.tap("onboarding-proficiency-intermediate", 500)
        f.cue("hook")
        f.tap("onboarding-proficiency-continue", 3900)  # the '?' becomes a grappling hook
        f.cue("placement")
        f.tap_choice("placement-choice-", "7", 700)
        f.tap("placement-next", 1000)
        f.tap_choice("placement-choice-", "7", 700)
        f.tap("placement-next", 1000)
        f.tap("placement-choice-1", 700)
        f.cue("swing")
        f.tap("placement-next", 3200)                # the progress bar becomes a rope
        f.tap("onboarding-goal-3", 500)
        f.cue("run")
        f.tap("onboarding-goal-continue", 1800)
        f.cue("portal")
        f.tap("onboarding-guest", 2600)              # dives into the portal
        f.cue("home")
        f.run(4800)                                  # tumbles out on Home and waves
        f.cue("end")
    print("frames", s.frame_no)
