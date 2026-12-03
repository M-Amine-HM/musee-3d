# CHECKLIST — Musée du Futur 2046 (prototype 3D)

**Done 0 / Total 36**
Next step: backend + data.

Legend: `[x]` done and tested · `[~]` in progress · `[!]` blocked (one line why) · `[ ]` to do

## 0. Setup
- [x] DESIGN.md (ui-ux-pro-max)
- [ ] Monorepo `frontend/` + `backend/`, git init, .gitignore
- [ ] Backend Express: health, rooms, inventions (?room=), stations, CORS, PORT
- [ ] `backend/data/museum.json` (7 rooms, 12 inventions, 4 stations)
- [ ] Frontend Next.js (App Router, CSS modules, port 3001)
- [ ] `lib/api.js` with local fallback + "mode hors ligne" notice

## 1. 3D museum
- [ ] Canvas client-only (`ssr: false`), lights, physics
- [ ] Hall + 6 rooms connected by doorways
- [ ] Room names on walls (drei Text, local font)
- [ ] Room floor/light colours from DESIGN.md
- [ ] Solid walls (rapier colliders)

## 2. Character & camera
- [ ] Capsule character with eyes (`<Player />`, swappable)
- [ ] Arrows + ZQSD/WASD, turns toward walking direction
- [ ] Collides with walls, stays on the floor
- [ ] Camera follows behind and above, smoothly
- [ ] HUD shows the current room

## 3. Content
- [ ] 12 inventions as frames (name + year) on the walls
- [ ] 4 stations (wheel, arcade, robot, ticket desk) as 3D objects
- [ ] Hint "Appuyez sur E" near a frame/station
- [ ] E / Enter opens popup, movement paused
- [ ] Escape closes popup, control comes back
- [ ] `onInteract({ type, id })` callback + `openStation(id)` / `StationContent`
- [ ] Home page (story + 3 buttons)

## 4. Accessibility
- [ ] `/classique`: rooms, inventions, 4 stations as buttons
- [ ] Modal: role=dialog, aria-modal, focus trap, Escape, focus restored
- [ ] "Guide IA" button opens robot popup from every page
- [ ] `lang="fr"`, visible focus outlines, DESIGN.md contrast
- [ ] `prefers-reduced-motion` (slower camera, no decorative motion)
- [ ] Browser test: walk into each room, frame, stations, Escape, classic view by keyboard

## 5. Partner challenges (placeholders now, real later)
- [ ] CGI — "Roue du Futur" (placeholder popup)
- [ ] Polytechnique Sousse — "Guide IA" robot (placeholder popup)
- [ ] BGH — "Visiteurs aujourd'hui" ticket desk (placeholder popup)
- [ ] Capgemini — "Briser les cadres" arcade (placeholder popup)
- [ ] Real challenge components (later)

## 6. Deployment & submissions
- [ ] Frontend ready for Vercel (`NEXT_PUBLIC_API_URL`)
- [ ] Backend ready for Render/Railway (`PORT`, `FRONTEND_URL`)
- [ ] README: run, controls, add rooms/inventions, swap .glb, plug a challenge, deploy
- [ ] Deploy (later)
- [ ] Submissions (later)
