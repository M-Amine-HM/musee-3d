"""End-to-end test for the AI Museum Guide (Modes A & B, Jury scenarios, Degraded mode, /comment-ca-marche).
Run backend (port 4001) and frontend (port 3001) first, then:
  python tests/e2e_guide.py
"""
import sys
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3001"
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

results = []
D = "[role=dialog][data-state=open]"  # the site's popup (Radix Dialog)


def check(name, ok, info=""):
    results.append((name, bool(ok), info))
    print(("PASS " if ok else "FAIL ") + name + (f"  ({info})" if info else ""), flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(args=ARGS)
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: m.type == "error" and errors.append(m.text[:180]))

    # 1. Homepage integration
    page.goto(BASE + "/", wait_until="load")
    check("home: Guide IA section present", page.get_by_role("heading", name="Votre copilote : le Guide IA").count() == 1)
    check("home: the 3 missions (Expliquer, Planifier, Trouver) listed", all(page.get_by_text(w, exact=True).count() == 1 for w in ("Expliquer", "Planifier", "Trouver")))
    check("home: CTA 'Parler au Guide IA' present", page.get_by_role("button", name="Parler au Guide IA").count() == 1)
    page.get_by_role("button", name="Parler au Guide IA").click()
    page.wait_for_timeout(400)
    check("home: clicking CTA opens Guide IA dialog", page.locator(D).count() == 1 and "Expliquer une invention" in page.locator(D).inner_text())
    page.keyboard.press("Escape")
    page.wait_for_timeout(200)

    # 2. French documentation page + Jury scenarios
    page.goto(BASE + "/comment-ca-marche", wait_until="load")
    page.wait_for_timeout(500)
    check("doc: title 'Comment marche notre copilote ?'", page.get_by_role("heading", name="Comment marche notre copilote ?").count() == 1)
    check("doc: 3 jury scenario buttons present", page.get_by_role("button", name="Exécuter ce scénario").count() == 3)

    # Run Jury Scenario 3 (Prompt injection / trick question) directly on /comment-ca-marche
    page.get_by_role("button", name="Exécuter ce scénario").nth(2).click()
    page.wait_for_timeout(600)
    doc_txt = page.locator("main").inner_text()
    check("doc: Scenario 3 blocked with 0 AI call", "guardrail" in doc_txt and "Appel IA : Non (0)" in doc_txt)

    # 3. Mode B local search + degraded mode + locate in /classique
    page.goto(BASE + "/classique", wait_until="load")
    page.get_by_role("button", name="Guide IA", exact=True).click()
    page.wait_for_timeout(300)
    inp = page.locator(D + " input[type='text']")
    inp.fill("Où trouver les inventions liées à l'énergie ?")
    page.get_by_role("button", name="Envoyer").click()
    page.wait_for_timeout(300)
    dlg_txt = page.locator(D).inner_text()
    check("classique: local search finds energy exhibits with 0 AI call", "fusion nucléaire" in dlg_txt.lower() and "0 appel ia" in dlg_txt.lower())

    # Empty submission validation
    inp.fill("   ")
    page.get_by_role("button", name="Envoyer").click()
    page.wait_for_timeout(200)
    check("classique: empty input shows validation alert", page.locator(D + " [role='alert']").count() == 1)

    # Degraded mode toggle
    page.get_by_role("button", name="Tester le mode sans IA").click()
    page.wait_for_timeout(200)
    check("classique: degraded mode banner shown", "temporairement indisponible" in page.locator(D).inner_text())
    page.get_by_role("button", name="Localiser").first.click()
    page.wait_for_timeout(700)
    focused = page.evaluate("document.activeElement.closest('li')?.id || ''")
    check("classique: Localiser closes modal and focuses invention", page.locator(D).count() == 0 and focused.startswith("inv-"), focused)

    # 4. Mode A proactive panel + 3D guidance on /musee
    page.goto(BASE + "/musee?locate=crispr", wait_until="load", timeout=120000)
    page.get_by_role("button", name="Passer").click(timeout=120000)  # first visit: skip the onboarding
    page.wait_for_function("window.__musee && window.__musee.room", timeout=60000)
    page.wait_for_timeout(500)
    check("musee: HUD shows active guidance toward CRISPR", "Guidage vers : Les ciseaux génétiques CRISPR" in page.locator("body").inner_text())
    page.get_by_role("button", name="Arrêter le guidage").click()
    page.wait_for_timeout(200)
    check("musee: 'Arrêter' stops the guidance", "Guidage vers" not in page.locator("body").inner_text())

    check("no console/page errors", not errors, "; ".join(errors[:3]))
    browser.close()

failed = [r for r in results if not r[1]]
print(f"\n{len(results) - len(failed)}/{len(results)} passed")
sys.exit(1 if failed else 0)
