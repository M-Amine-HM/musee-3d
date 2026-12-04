"""End-to-end test of the 3D museum with real key presses.
Run both apps (npm run dev), then: pip install playwright && playwright install chromium
  python tests/e2e_museum.py screenshots
Needs the dev server (uses the dev-only window.__musee handle)."""
import math
import sys
import time
from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else "screenshots"
import os; os.makedirs(OUT, exist_ok=True)
BASE = "http://localhost:3001"
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
results = []
sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def check(name, ok, info=""):
    results.append((name, bool(ok), info))
    print(("PASS " if ok else "FAIL ") + name + (f"  ({info})" if info else ""), flush=True)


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


def through_door(w, cx, side, to_room):
    """Walk through a room's doorway (x = cx, z = side*7), lined up on its centre first so the
    robot's turning arc doesn't catch the door frame. Retries once after backing off."""
    inside, outside = side * 10, 0
    a, b = (outside, inside) if to_room else (inside, outside)
    for _ in range(2):
        w.go(cx, a, tol=0.4)
        if w.go(cx, b):
            return True
        w.go(cx, a, tol=0.4, timeout=8)
    return False


def dialog_open(page):
    return page.evaluate("!!document.querySelector('[role=dialog][data-state=open]')")


with sync_playwright() as p:
    browser = p.chromium.launch(args=ARGS)
    page = browser.new_page(viewport={"width": 1280, "height": 760})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append(m.text[:200]))

    # ---------- 3D museum ----------
    page.goto(BASE + "/musee", wait_until="load", timeout=120000)
    # first visit: onboarding, 3 tips (keyboard: Enter on "Suivant", which has the focus)
    page.get_by_role("button", name="Suivant").wait_for(timeout=120000)  # after the loading screen
    page.wait_for_timeout(600)
    card = page.locator("[role=dialog][aria-modal=true]")
    check("onboarding: tip 1/3 shown on the first visit, 'Suivant' focused",
          "Astuce 1 / 3" in card.inner_text() and page.evaluate("document.activeElement.innerText") == "Suivant", card.inner_text()[:60])
    check("onboarding: 'Passer' and 'Ne plus afficher' offered",
          page.get_by_role("button", name="Passer").count() == 1 and page.get_by_label("Ne plus afficher").count() == 1)
    page.screenshot(path=f"{OUT}/00-onboarding.png")
    page.keyboard.press("Enter")
    page.wait_for_timeout(200)
    t2 = card.inner_text()
    page.get_by_role("button", name="Suivant").click()
    page.wait_for_timeout(200)
    check("onboarding: Suivant → tips 2/3 then 3/3", "Astuce 2 / 3" in t2 and "Astuce 3 / 3" in card.inner_text() and "Guide IA" in card.inner_text())
    page.get_by_role("button", name="Cliquez pour entrer").click()
    page.wait_for_function("window.__musee && window.__musee.room", timeout=60000)
    check("onboarding: finishing it is remembered (onboardingSeen)",
          page.evaluate("JSON.parse(localStorage.getItem('musee-2046')||'{}').state?.settings?.onboardingSeen") is True)
    page.wait_for_timeout(1500)
    w = Walker(page)
    s0 = w.state()
    check("spawn in hall, standing on the floor", s0["room"] == "hall" and 0.7 < s0["y"] < 0.9, f"y={s0['y']:.2f}")
    check("HUD shows Hall d'entrée", "Hall d'entrée" in page.locator("header").inner_text())
    page.screenshot(path=f"{OUT}/01-hall.png")

    # wall collision: walk into the west entrance wall (x = -21)
    w.go(-15, 0)
    w.hold({"ArrowLeft"}); page.wait_for_timeout(1500); w.hold(set())  # turn to face -z… then walk west
    ok = w.go(-25, 0, timeout=6)  # impossible target behind the wall
    sx = w.state()["x"]
    check("west wall blocks the character", not ok and sx > -21, f"x={sx:.2f}")

    ROOMS = [("sante", -14, -1, "Santé", "Les ciseaux génétiques CRISPR"),
             ("ia", -14, 1, "IA & Numérique", "Le déploiement de la 5G"),
             ("espace", 0, -1, "Espace", "La fusée réutilisable"),
             ("energie", 0, 1, "Énergie", "La fusion nucléaire produit plus qu'elle ne consomme"),
             ("planete", 14, -1, "Planète", "L'Accord de Paris sur le climat"),
             ("quotidien", 14, 1, "Vie quotidienne", "Le vélo en libre-service à grande échelle")]
    FIRST_IDS = {"sante": ["crispr"], "ia": ["reseau-5g"], "espace": ["fusee-reutilisable"],
                 "energie": ["fusion-gain"], "planete": ["accord-paris"], "quotidien": ["velo-libre-service"]}
    for rid, cx, side, label, first_inv in ROOMS:
        r1 = w.go(cx, 0)
        r2 = through_door(w, cx, side, True) and w.go(cx, side * 12)
        if not (r1 and r2):
            print("   go() timed out:", r1, r2, w.state())
        st = w.state()
        hud = page.locator("header").inner_text()
        check(f"[{rid}] walked into the room, HUD updated", st["room"] == rid and label in hud, f"room={st['room']} at x={st['x']:.1f} z={st['z']:.1f} camYaw={st['camYaw']:.2f}")
        tgt = page.evaluate("window.__museeTargets")  # dev-only: where to stand for each frame
        first_id = next(k for k, v in tgt.items() if v["type"] == "invention" and k in FIRST_IDS[rid])
        w.go(tgt[first_id]["x"], tgt[first_id]["z"], tol=0.5)
        page.wait_for_timeout(300)
        hint = (page.locator("[role=status]", has_text="Appuyez sur E").first.inner_text() if page.locator("[role=status]", has_text="Appuyez sur E").count() else "")
        check(f"[{rid}] hint near first frame", "Appuyez sur E" in hint and first_inv in hint, hint)
        page.screenshot(path=f"{OUT}/room-{rid}.png")
        page.keyboard.press("e")
        page.wait_for_timeout(300)
        title = page.locator("[role=dialog][data-state=open] h2").inner_text() if dialog_open(page) else ""
        check(f"[{rid}] E opens the frame popup", title == first_inv, title)
        if rid == "sante":
            page.screenshot(path=f"{OUT}/popup-frame.png")
            before = w.state()
            page.keyboard.down("ArrowDown"); page.wait_for_timeout(600); page.keyboard.up("ArrowDown")
            after = w.state()
            moved = math.hypot(after["x"] - before["x"], after["z"] - before["z"])
            check("movement paused while popup is open", moved < 0.05, f"moved {moved:.3f}")
            focused = page.evaluate("!!document.activeElement?.closest('[role=dialog]') && (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent)")
            check("focus moved inside popup", bool(focused), str(focused))
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        check(f"[{rid}] Escape closes the popup", not dialog_open(page))
        # control is back: walk out of the room
        w.go(cx, side * 12)
        ok = through_door(w, cx, side, False)
        st = w.state()
        check(f"[{rid}] control back after Escape (walked out)", ok and st["room"] == "hall", f"at x={st['x']:.1f} z={st['z']:.1f} room={st['room']}")

    # Enter also opens
    STATIONS = [("roue-du-futur", -6, -3.4, "Roue du Futur", "e"),
                ("briser-les-cadres", 6, -3.4, "Briser les cadres", "Enter"),
                ("guide-ia", -17, 2.6, "Guide IA", "e"),
                ("visiteurs", -17, -2.8, "Visiteurs aujourd'hui : 125", "Enter")]
    for sid, x, z, name, key in STATIONS:
        w.go(x, z, tol=0.5)
        page.wait_for_timeout(300)
        near = w.state()["near"]
        check(f"[{sid}] near station", near == sid, f"near={near}")
        page.keyboard.press(key)
        page.wait_for_timeout(300)
        txt = page.locator("[role=dialog][data-state=open]").inner_text() if dialog_open(page) else ""
        if sid == "guide-ia":
            check(f"[{sid}] {key} opens real Guide IA popup", name in txt and "Expliquer une invention" in txt, txt[:60].replace("\n", " | "))
        elif sid == "briser-les-cadres":
            check(f"[{sid}] {key} opens the Casse-site game", name in txt and "Memories of the Future" in txt, txt[:60].replace("\n", " | "))
        elif sid == "roue-du-futur":
            check(f"[{sid}] {key} opens the Roue du Futur", name in txt and "Demander conseil au croupier IA" in txt, txt[:60].replace("\n", " | "))
        else:
            check(f"[{sid}] {key} opens placeholder popup", name in txt and "Bientôt disponible" in txt, txt[:60].replace("\n", " | "))
        if sid == "roue-du-futur":
            page.screenshot(path=f"{OUT}/popup-station.png")
        page.keyboard.press("Escape")
        page.wait_for_timeout(250)
        check(f"[{sid}] Escape closes", not dialog_open(page))
        w.go(x, 0 if abs(z) > 1 else z)
    page.screenshot(path=f"{OUT}/02-stations.png")

    # HUD Guide IA button
    page.get_by_role("button", name="Guide IA").click()
    page.wait_for_timeout(300)
    check("HUD 'Guide IA' opens robot popup", dialog_open(page) and "Guide IA" in page.locator("[role=dialog][data-state=open] h2").inner_text())
    page.keyboard.press("Escape")
    page.wait_for_timeout(250)
    focus = page.evaluate("document.activeElement?.textContent")
    check("focus restored to Guide IA button", "Guide IA" in (focus or ""), focus)

    # ---------- classic view, keyboard only ----------
    page.goto(BASE + "/classique", wait_until="load")
    page.wait_for_timeout(800)
    order = []
    for _ in range(9):
        page.keyboard.press("Tab")
        order.append(page.evaluate("document.activeElement?.innerText?.replace(/\\n/g,' ').slice(0,40)"))
    print("tab order:", order)
    check("classique: skip link is first", order[0] == "Aller au contenu", order[0])
    # Tab until the first invention button
    target = None
    for _ in range(25):
        t = page.evaluate("document.activeElement?.innerText || ''")
        if "CRISPR" in t:
            target = t
            break
        page.keyboard.press("Tab")
    check("classique: invention reachable by Tab", target is not None)
    page.keyboard.press("Enter")
    page.wait_for_timeout(300)
    check("classique: Enter opens popup", dialog_open(page) and "CRISPR" in page.locator("[role=dialog][data-state=open] h2").inner_text())
    trapped = True
    for _ in range(4):
        page.keyboard.press("Tab")
        inside = page.evaluate("!!document.activeElement?.closest('[role=dialog][data-state=open]') || document.activeElement === document.body")
        trapped = trapped and inside
    check("classique: focus stays in popup on Tab", trapped)
    page.keyboard.press("Escape")
    page.wait_for_timeout(250)
    back = page.evaluate("document.activeElement?.innerText || ''")
    check("classique: Escape closes, focus back on the button", not dialog_open(page) and "CRISPR" in back, back[:40])
    n_buttons = page.locator("main button").count()
    check("classique: 27 inventions + 4 stations as buttons", n_buttons == 31, str(n_buttons))
    page.screenshot(path=f"{OUT}/03-classique-popup.png")

    # ---------- CGI roulette, keyboard only ----------
    roulette = browser.new_page(viewport={"width": 980, "height": 900})
    roulette.route("**/api/casino/ai", lambda route: route.fulfill(
        status=200,
        content_type="application/json",
        body='{"category":"tech","categoryName":"Technologie","reason":"Les archives non découvertes contiennent encore des innovations numériques."}'
        if route.request.post_data_json.get("action") == "predict"
        else '{"text":"Cette invention transforme les usages de son époque."}',
    ))
    roulette.goto(BASE + "/roue", wait_until="load")
    roulette.wait_for_timeout(300)
    check("roue: starts with 100 virtual tokens", roulette.get_by_text("100", exact=True).count() >= 1)
    # Reach each control using Tab only; Enter activates it.
    for _ in range(35):
        focused = roulette.evaluate("document.activeElement?.innerText || ''")
        if "Demander conseil au croupier IA" in focused:
            break
        roulette.keyboard.press("Tab")
    check("roue: AI advice button reachable by Tab", "Demander conseil" in roulette.evaluate("document.activeElement?.innerText || ''"))
    roulette.keyboard.press("Enter")
    roulette.get_by_text("Le Bluff du croupier IA").wait_for(timeout=5000)
    for _ in range(12):
        focused = roulette.evaluate("document.activeElement?.innerText || ''")
        if "Faire confiance à l'IA" in focused:
            break
        roulette.keyboard.press("Tab")
    check("roue: trust choice reachable by Tab", "Faire confiance" in roulette.evaluate("document.activeElement?.innerText || ''"))
    roulette.keyboard.press("Enter")
    for _ in range(12):
        focused = roulette.evaluate("document.activeElement?.innerText || ''")
        if "Tourner la roue" in focused:
            break
        roulette.keyboard.press("Tab")
    check("roue: spin button reachable by Tab", "Tourner la roue" in roulette.evaluate("document.activeElement?.innerText || ''"))
    roulette.keyboard.press("Enter")
    check("roue: focused spin remains focused while spinning", "La roue tourne" in roulette.evaluate("document.activeElement?.innerText || ''"))
    result_card = roulette.get_by_role("region", name="Carte de l'invention tirée")
    result_card.wait_for(timeout=5000)
    check("roue: result announced and invention card shown", "Résultat :" in roulette.locator("[aria-live='polite']").inner_text() and result_card.count() == 1)
    check("roue: focus stays on replay after result", "Rejouer" in roulette.evaluate("document.activeElement?.innerText || ''"))
    roulette.close()

    # ---------- home ----------
    page.goto(BASE + "/", wait_until="load")
    check("home: lang=fr", page.evaluate("document.documentElement.lang") == "fr")
    for label in ["Entrer dans le musée", "Vue classique", "Guide IA"]:
        check(f"home: '{label}' present", page.get_by_role("link", name=label, exact=True).count() + page.get_by_role("button", name=label, exact=True).count() == 1)
    check("home: Guide IA block visible", page.get_by_role("heading", name="Votre copilote : le Guide IA").is_visible() and page.get_by_role("button", name="Parler au Guide IA").is_visible())
    page.get_by_role("button", name="Guide IA", exact=True).click()
    page.wait_for_timeout(300)
    check("home: Guide IA popup", dialog_open(page))
    page.keyboard.press("Escape")

    # ---------- reduced motion ----------
    ctx = browser.new_context(viewport={"width": 1280, "height": 760}, reduced_motion="reduce")
    rp = ctx.new_page()
    rp.on("pageerror", lambda e: errors.append("[reduced] " + str(e)))
    rp.goto(BASE + "/musee", wait_until="load", timeout=120000)
    rp.get_by_role("button", name="Passer").click(timeout=120000)  # first visit: skip the onboarding
    rp.wait_for_timeout(300)
    check("onboarding: 'Passer' enters without saving onboardingSeen",
          rp.evaluate("JSON.parse(localStorage.getItem('musee-2046')||'{}').state?.settings?.onboardingSeen") is not True)
    rp.wait_for_function("window.__musee && window.__musee.room", timeout=60000)
    rp.wait_for_timeout(1500)  # let the first (slow, software-rendered) frames pass
    a = rp.evaluate("window.__musee")
    rp.keyboard.down("ArrowUp"); rp.wait_for_timeout(1500); rp.keyboard.up("ArrowUp")
    b = rp.evaluate("window.__musee")
    # only checks that the character moves; the distance depends on the test machine's frame rate
    check("reduced motion: walking works", b["x"] - a["x"] > 1, f"dx={b['x'] - a['x']:.2f}")
    ctx.close()

    check("no page errors", not errors, "; ".join(errors[:3]))
    browser.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
