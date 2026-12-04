# CHECKLIST — Musée du Futur 2046 (prototype 3D)

**Done 61 / Total 69**
Next step: merge `feature/realism` into main after a look on the demo laptop; remaining unticked items above.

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
- [x] 27 inventions as frames (name + year) on the walls
- [x] 4 stations (wheel, arcade, robot, ticket desk) as 3D objects
- [x] Hint "Appuyez sur E" near a frame/station
- [x] E / Enter opens popup, movement paused (tested: 0 m moved while open)
- [x] Escape closes popup, control comes back
- [x] `onInteract({ type, id })` callback + `openStation(id)` / `StationContent`
- [x] Home page (story + 3 buttons)
- [~] Content › invention images: 18/30 (Santé 2, IA & Numérique 5, Énergie 5, Planète 3, Vie quotidienne 3, Espace 0; 2 images set aside in `frontend/images-src/a-classer/`, subject unclear)
- [x] Roue du Futur (CGI): casino, real backend AI (offline fallback), virtual tokens, discoveries and museum links — merged (PR #2), smoke-tested in the browser
- [x] Shared progress: +5 tokens per first museum discovery (shown in the discovery toast), wallet and unlock state in the zustand store (`lib/progress.jsx` = adapter)
- [x] Salle des Souvenirs Perdus: permanent unlock after 5 discoveries and 125 tokens
- [x] CGI integration: `/roue`, random visit, "Voir dans le musée" guides you to the invention (`/musee?invention=<id>` = `?locate=<id>`), casino 404, jackpot sound off by default
- [~] Live OpenAI API smoke test (requires `OPENAI_API_KEY`; no key configured in this workspace)
- [x] `npm run images` (sharp): PNG/JPG → WebP 800×800, resizes big WebP, names `year-short-name` (tested)
- [x] Images in popup (next/image + alt), 3D frame texture (useTexture), classic view thumbnails (tested)
- [x] Fallback placeholder (dark, teal border, year) when `image` is null or fails to load (tested with the image blocked)
- [x] Credits page `/credits` + footer links: "Illustrations générées par IA (Gemini)"
- [!] 2D (KAPLAY) frame thumbnail: the 2D project is not in this repo, path needed
- [~] 5 frames per room for 30 inventions: every room has 5 frame slots; 27/30 inventions (Espace has 2, needs 3 more)
- [x] Salle Santé design ✅ (lab floor with DNA/circuit lines, wall panels + teal strip, DNA sign, 5 amber frames in year order, glass case with rotating DNA → room intro popup, plants, bench, glowing path 1→5, teal/amber lights, "fading memories" on future frames, still under reduced motion; colliders on case/plants/bench; tested)

## 4. Accessibility
- [x] `/classique`: rooms (with Santé intro), inventions with thumbnails, 4 stations as buttons (31 buttons, skip link)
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

## 7. Design / UI-UX
- [x] DESIGN.md + `globals.css` tokens: room colours (teal, violet, green, blue, amber, pink), radius, shadows, durations; same colours in `lib/theme.js` for 3D
- [x] Shared state `lib/store.js` (zustand): current room, discovered inventions, open popup, settings; progress + settings saved in localStorage
- [x] Part 1 — Home: hero + story, 2006 → 2046 timeline background (still with reduced motion), 3 buttons, Guide IA block, footer (Accessibilité · Crédits · Copilote) (tested, keyboard + mobile)
- [x] Part 2 — Loading screen « Chargement des souvenirs du futur… » with accessible progress bar (drei useProgress, never goes back) (tested)
- [x] Part 3 — 3D atmosphere: room-colour lights + wall strips + floor path in every room, softer fog, fake spotlight beam per frame (no real lights), stronger glow when near, room title 2 s (instant under reduced motion), particles off under reduced motion
- [x] Part 4 — HUD: room name in its colour, « Inventions découvertes : X / N » (N = inventions in the data, 27 today), lucide icon buttons Vue classique · Guide IA · Minimap · Son · Aide (aria-pressed, icon-only under 1100px with hidden labels), minimap (rooms + player dot and direction, hideable), controls help fades after 10 s, H / Aide toggles it, Maj = courir (tested)
- [x] Part 5 — Invention popup: Radix Dialog + framer-motion (instant with reduced motion), image left / text right (stacked on mobile), year + room badges, sections L'histoire / L'impact / Le saviez-vous ? (hidden if empty), « Demander au Guide IA » (passes the invention as context), « Invention suivante », focus back to the opener; marks the invention discovered; station + room popups in the same style (tested)
- [x] Part 6 — Onboarding: first visit shows 3 tips in the start card (Suivant / Passer / « Ne plus afficher »), finishing it or the box saves onboardingSeen; focus kept in the card, shown after loading, above the HUD on mobile
- [x] Part 7 — Classic view: room colours (bar, card top, year, chips to jump to a room), discovery progress X / N + per room, "Découverte" check mark (icon + word), lucide icons instead of emoji in the header; cards open the same popup
- [x] Part 8 — Polish: ambient pad made with Web Audio (no file, off by default, "Son" button, starts after a click), chime on discovery if sound on, "Nouvelle découverte !" toast with X / N and "Salle … complète !" (no animation under reduced motion)
- [x] Design › realism: quality switch Auto / Haute / Éco (store + HUD button; auto drops to eco on low fps, tested)
- [x] Design › realism: museum lighting — local image-based light (no HDR download), ACES, soft warm room lights, spotlight on the painting in front of the visitor
- [x] Design › realism: shadows — directional shadow map 2048 (high) / 1024 (auto), SoftShadows in high, ContactShadows under player, furniture and stations
- [x] Design › realism: polished stone floor (reflections in high), plaster walls + baseboards, ceiling with light panels and room-colour strips, metal door frames
- [x] Design › realism: metal frames with depth + glass + label plates, glass display case (transmission in high), oak/steel bench, plants, metal stations
- [x] Design › realism: fog + post-processing in high only (Bloom on light strips/screens, Vignette, SMAA); eco has none
- [~] Design › realism: character — no `public/models/player.glb`, capsule kept with a satin material (add a GLB with idle/walk/run to finish)
