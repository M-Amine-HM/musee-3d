# CHECKLIST — Musée du Futur 2046 (prototype 3D)

**Done 44 / Total 52**
Next step: design the next room by adding its entry to `ROOM_DESIGNS` in `frontend/lib/layout.js` (5 frames each), drop more images + `npm run images`; then deploy.

Legend: `[x]` done and tested · `[~]` in progress · `[!]` blocked (one line why) · `[ ]` to do

## 0. Setup
- [x] DESIGN.md (ui-ux-pro-max), contrast ratios computed
- [x] Monorepo `frontend/` + `backend/`, git init, .gitignore
- [x] Backend Express: health, rooms, inventions (?room=), stations, CORS, PORT (tested with curl)
- [x] `backend/data/museum.json` (7 rooms, 12 inventions, 4 stations)
- [x] Frontend Next.js (App Router, CSS modules, port 3001), `next build` passes
- [x] `lib/api.js` with local fallback + "mode hors ligne" notice (tested with the API blocked)

## 1. 3D museum
- [x] Canvas client-only (`ssr: false`), lights, physics
- [x] Hall + 6 rooms connected by doorways
- [x] Room names on walls (drei Text, local font)
- [x] Room floor/light colours from DESIGN.md
- [x] Solid walls (rapier colliders), tested: the west wall stops the character

## 2. Character & camera
- [x] Capsule character with eyes (`<Player />`, look = `CapsuleCharacter`, swappable)
- [x] Arrows + ZQSD/WASD, turns toward walking direction
- [x] Collides with walls, stays on the floor (y = 0.80 throughout)
- [x] Camera follows behind and above, smoothly, pulled in front of walls
- [x] HUD shows the current room (tested in all 6 rooms + hall)

## 3. Content
- [x] 15 inventions as frames (name + year) on the walls
- [x] 4 stations (wheel, arcade, robot, ticket desk) as 3D objects
- [x] Hint "Appuyez sur E" near a frame/station
- [x] E / Enter opens popup, movement paused (tested: 0 m moved while open)
- [x] Escape closes popup, control comes back
- [x] `onInteract({ type, id })` callback + `openStation(id)` / `StationContent`
- [x] Home page (story + 3 buttons)
- [~] Roue du Futur (CGI): casino, real backend AI, virtual tokens, discoveries and museum links (build passes; browser e2e unavailable here)
- [x] Shared progress: +5 tokens per first museum discovery, persistent wallet and unlock state
- [x] Salle des Souvenirs Perdus: permanent unlock after 5 discoveries and 125 tokens
- [x] CGI integration: `/roue`, random visit, room teleport, casino 404, jackpot sound off by default
- [~] Live OpenAI API smoke test (requires `OPENAI_API_KEY`; no key configured in this workspace)
- [~] Content › invention images: 2/30 (2012-crispr.webp, 2020-vaccin-arnm.webp)
- [x] `npm run images` (sharp): PNG/JPG → WebP 800×800, resizes big WebP, names `year-short-name` (tested)
- [x] Images in popup (next/image + alt), 3D frame texture (useTexture), classic view thumbnails (tested)
- [x] Fallback placeholder (dark, teal border, year) when `image` is null or fails to load (tested with the image blocked)
- [x] Credits page `/credits` + footer links: "Illustrations générées par IA (Gemini)"
- [!] 2D (KAPLAY) frame thumbnail: the 2D project is not in this repo, path needed
- [~] 5 frames per room for 30 inventions: Santé has 5 (via `ROOM_DESIGNS`), the 5 other rooms still use the 3-slot back wall
- [x] Salle Santé design ✅ (lab floor with DNA/circuit lines, wall panels + teal strip, DNA sign, 5 amber frames in year order, glass case with rotating DNA → room intro popup, plants, bench, glowing path 1→5, teal/amber lights, "fading memories" on future frames, still under reduced motion; colliders on case/plants/bench; tested)

## 4. Accessibility
- [x] `/classique`: rooms (with Santé intro), inventions with thumbnails, 4 stations as buttons (19 buttons, skip link)
- [x] Modal: native `<dialog>` + aria-modal, focus moved inside, Escape, focus restored
- [x] "Guide IA" button opens robot popup from every page (home, HUD, classique)
- [x] `lang="fr"`, visible focus outlines, DESIGN.md contrast
- [x] `prefers-reduced-motion` (slower camera, wheel/robot stop moving, no CSS animation)
- [x] Browser test: walk into each room, frame, stations, Escape, classic view by keyboard (62/62)

## 5. Partner challenges
- [x] CGI — "Roue du Futur" casino challenge, connected to the station and standalone route
- [x] Polytechnique Sousse — "Guide IA" robot (placeholder popup)
- [x] BGH — "Visiteurs aujourd'hui" ticket desk (placeholder popup)
- [x] Capgemini — "Briser les cadres" arcade (placeholder popup)
- [ ] Real challenge components (later, see README §6)

## 6. Deployment & submissions
- [x] Frontend ready for Vercel (`NEXT_PUBLIC_API_URL`); prod build passes, not deployed
- [x] Backend ready for Render/Railway (`PORT`, `FRONTEND_URL`); not deployed
- [x] README: run, controls, add rooms/inventions, swap .glb, plug a challenge, deploy
- [ ] Deploy (later)
- [ ] Submissions (later)
