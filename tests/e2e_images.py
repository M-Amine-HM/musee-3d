"""Checks the invention images: 3D frame texture, popup, classic list, fallback, credits.
Run both apps (npm run dev), then:  python tests/e2e_images.py screenshots
The second pass blocks the CRISPR image to check that the placeholder is shown everywhere."""
import json
import math
import os
import sys
import time
sys.stdout.reconfigure(encoding="utf-8")
from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else "screenshots"
os.makedirs(OUT, exist_ok=True)
BASE = "http://localhost:3001"
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
class Walker:
    def __init__(self, page):
        self.page = page
        self.held = set()

    def hold(self, keys):
        for k in self.held - keys:
            self.page.keyboard.up(k)
        for k in keys - self.held:
            self.page.keyboard.down(k)
        self.held = set(keys)

    def state(self):
        return self.page.evaluate("window.__musee")

    def go(self, tx, tz, tol=0.7, timeout=30):
        t0 = time.time()
        while time.time() - t0 < timeout:
            s = self.state()
            dx, dz = tx - s["x"], tz - s["z"]
            if math.hypot(dx, dz) < tol:
                self.hold(set())
                self.page.wait_for_timeout(250)
                return True
            err = math.atan2(math.sin(math.atan2(dx, dz) - s["camYaw"]), math.cos(math.atan2(dx, dz) - s["camYaw"]))
            turn = "ArrowLeft" if err > 0 else "ArrowRight"
            if abs(err) < 0.3:
                keys = {"ArrowUp"}
            elif abs(err) < 1.4:
                keys = {"ArrowUp", turn}
            elif abs(err) > 2.4:
                keys = {"ArrowDown"}  # target behind: walk back toward the camera
            else:
                keys = {turn}
            self.hold(keys)
            self.page.wait_for_timeout(50)
        self.hold(set())
        return False

    def reach(self, target_id, T, retreat):
        """Walk to the spot in front of a target and check the hint picked it; retry once from `retreat`."""
        for _ in range(2):
            t = T[target_id]
            self.go(t["x"], t["z"], tol=0.4)
            self.page.wait_for_timeout(300)
            if self.state()["near"] == target_id:
                return True
            self.go(*retreat, tol=0.5, timeout=10)
        return False


results = []


def check(name, ok, info=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + (f"  ({info})" if info else ""), flush=True)


IMGS = """[...document.querySelectorAll('%s img')].map(i => ({alt: i.alt, ok: i.complete && i.naturalWidth > 0, src: i.currentSrc.slice(0, 80)}))"""

with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)

    for blocked in (False, True):
        tag = "BLOCKED " if blocked else ""
        DATA = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "frontend", "lib", "museum-data.json"), encoding="utf-8"))
        N_IMG = sum(1 for i in DATA["inventions"] if i.get("image"))
        N_PH = len(DATA["inventions"]) - N_IMG
        ctx = b.new_context(viewport={"width": 1280, "height": 760})
        page = ctx.new_page()
        errors, warns = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: (m.type == "error" and errors.append(m.text[:160])) or ("introuvable" in m.text and warns.append(m.text[:120])))
        if blocked:  # simulate a missing/broken image file everywhere
            page.route(lambda url: "crispr" in url, lambda route: route.fulfill(status=404, body="nope"))

        # ---- classic view ----
        page.goto(BASE + "/classique", wait_until="networkidle")
        page.wait_for_timeout(800)
        imgs = page.evaluate(IMGS % "main")
        placeholders = page.locator("main [role=img]").count()  # year placeholders (labelled by the alt text)
        if not blocked:
            bad = [i for i in imgs if not i["ok"]]
            check(f"classique: all {N_IMG} thumbnails loaded", len(imgs) == N_IMG and not bad, str(bad or len(imgs)))
            alts = {i["alt"] for i in imgs}
            check("classique: thumbnails carry their alt text", all(alts) and any(a.startswith("Double hélice") for a in alts) and any(a.startswith("Flacon") for a in alts), str(sorted(alts)[:3]))
            check("classique: Santé intro shown", page.get_by_text("Bienvenue dans le laboratoire de la salle Santé").count() == 1)
            check(f"classique: {N_PH} year placeholders for inventions without image", placeholders == N_PH, str(placeholders))
            page.screenshot(path=f"{OUT}/classique-images.png", clip={"x": 0, "y": 560, "width": 1280, "height": 420})
        else:
            check(f"{tag}classique: no broken <img> left", all(i["ok"] for i in imgs), str(imgs))
            check(f"{tag}classique: CRISPR falls back to placeholder ({N_PH + 1} placeholders)", placeholders == N_PH + 1, str(placeholders))
        page.get_by_role("button", name="Les ciseaux génétiques CRISPR").click()
        page.wait_for_timeout(800)
        pimg = page.evaluate(IMGS % "[role=dialog][data-state=open]")
        if not blocked:
            check("popup: big CRISPR image with alt text", len(pimg) == 1 and pimg[0]["ok"] and pimg[0]["alt"].startswith("Double hélice"), str(pimg))
            page.screenshot(path=f"{OUT}/popup-image.png")
        else:
            ph = page.locator("[role=dialog][data-state=open] [role=img]")
            check(f"{tag}popup: placeholder with year, labelled by alt", not pimg and ph.count() == 1 and "2012" in ph.inner_text() and "Double hélice" in (ph.get_attribute("aria-label") or ""), str(pimg))
            page.screenshot(path=f"{OUT}/popup-fallback.png")
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        if not blocked:
            page.get_by_role("button", name="Vaccin à ARN messager").click()
            page.wait_for_timeout(800)
            pimg = page.evaluate(IMGS % "[role=dialog][data-state=open]")
            txt = page.locator("[role=dialog][data-state=open]").inner_text()
            check("popup ARNm: image, alt, story and impact", len(pimg) == 1 and pimg[0]["ok"] and pimg[0]["alt"].startswith("Flacon") and "l'impact" in txt.lower() and "très rapidement" in txt, str(pimg))
            D = "[role=dialog][data-state=open]"
            toast = page.locator("[role=status]").all_inner_texts()
            check("reward: 'Nouvelle découverte !' toast with the count", any("nouvelle découverte" in t.lower() and "Vaccin à ARN messager" in t and "/ " in t for t in toast), str(toast)[:120])
            page.get_by_role("button", name="Invention suivante").click()
            page.wait_for_timeout(300)
            check("popup: 'Invention suivante' → next of the room (2028)", page.locator(D + " h2").inner_text() == "Organe imprimé en 3D", page.locator(D + " h2").inner_text())
            page.get_by_role("button", name="Demander au Guide IA").click()
            page.wait_for_timeout(300)
            t2 = page.locator(D).inner_text()
            check("popup: 'Demander au Guide IA' opens the guide with the invention", "Guide IA" in t2 and "Organe imprimé en 3D" in t2, t2[:80])
            page.keyboard.press("Escape")
            page.wait_for_timeout(400)
            check("popup: Escape closes, focus back on the opener", page.locator(D).count() == 0 and page.evaluate("document.activeElement.innerText") == "Vaccin à ARN messager")
            saved = page.evaluate("JSON.parse(localStorage.getItem('musee-2046') || '{}').state?.discoveredInventions || []")
            check("discovered inventions saved (store + localStorage)", "vaccin-arnm" in saved and "organe-imprime-3d" in saved, str(saved))
        # a popup for an invention with image: null
        page.get_by_role("button", name="Nanorobots médicaux").click()
        page.wait_for_timeout(300)
        ph = page.locator("[role=dialog][data-state=open] [role=img]")
        check(f"{tag}popup without image: placeholder (2041)", ph.count() == 1 and "2041" in ph.inner_text())
        page.keyboard.press("Escape")

        # ---- 3D frame ----
        page.goto(BASE + "/musee", wait_until="load", timeout=120000)
        page.get_by_role("button", name="Passer").click(timeout=120000)  # first visit: skip the onboarding
        page.wait_for_function("window.__musee && window.__musee.room", timeout=60000)
        w = Walker(page)
        page.wait_for_function("window.__museeTargets", timeout=30000)
        T = page.evaluate("window.__museeTargets")
        w.go(-14, 0)
        w.go(-14, -9, tol=0.4)
        w.reach("crispr", T, (-14, -10))
        page.wait_for_timeout(1500)
        page.screenshot(path=f"{OUT}/frame3d{'-fallback' if blocked else ''}.png")
        page.keyboard.press("e")
        page.wait_for_timeout(800)
        pimg = page.evaluate(IMGS % "[role=dialog][data-state=open]")
        if not blocked:
            check("3D: E on CRISPR frame → popup with the image", len(pimg) == 1 and pimg[0]["ok"], str(pimg))
        else:
            check(f"{tag}3D: frame falls back to placeholder (warning logged, scene alive)", len(warns) >= 1 and page.evaluate("!!window.__musee"), "; ".join(warns[:1]))
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        if not blocked:
            w.reach("vaccin-arnm", T, (-16.5, -13))
            page.keyboard.press("e")
            page.wait_for_timeout(800)
            pimg = page.evaluate(IMGS % "[role=dialog][data-state=open]")
            check("3D: E on ARNm frame → popup with the image", len(pimg) == 1 and pimg[0]["ok"] and pimg[0]["alt"].startswith("Flacon"), str(pimg))
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)
            w.reach("sante", T, (-14, -10.5))
            page.keyboard.press("e")
            page.wait_for_timeout(500)
            title = page.locator("[role=dialog][data-state=open] h2").inner_text() if page.evaluate("!!document.querySelector('[role=dialog][data-state=open]')") else ""
            check("3D: E on the DNA case → 'La salle Santé' intro", title == "La salle Santé" and "laboratoire" in page.locator("[role=dialog][data-state=open]").inner_text(), title)
            page.keyboard.press("Escape")
            page.wait_for_timeout(300)
            check("3D: Escape closes the room popup", not page.evaluate("!!document.querySelector('[role=dialog][data-state=open]')"))
        # in the blocked pass, the 404 and the texture error caught by the frame are expected
        real_errors = [e for e in errors if "404" not in e and "Failed to load resource" not in e and not (blocked and "Could not load" in e)]
        check(f"{tag}no page errors (besides the simulated 404)", not real_errors, "; ".join(real_errors[:3]))
        ctx.close()

    # ---- credits ----
    page = b.new_page()
    page.goto(BASE + "/", wait_until="load")
    page.get_by_role("link", name="Crédits").click()
    page.wait_for_url("**/credits")
    check("credits page: 'Illustrations générées par IA (Gemini)'", page.get_by_text("Illustrations générées par IA (Gemini)").count() == 1)
    b.close()

print(f"\n{sum(results)}/{len(results)} passed")
