# DESIGN.md — Musée du Futur 2046

Design system for every page (home, 3D museum HUD, popups, classic view).
Made with **ui-ux-pro-max** (`--design-system` + `--domain color/typography/ux`).
The generated palette was a light gallery theme, so the colours below follow the
dark-neon results ("dark futuristic neon" search) with a **single accent**.

## 1. Principles
- **Dark, calm, futuristic.** Deep navy background, light text, one neon accent (cyan).
- **One accent only.** Cyan = "interactive / important". Room colours are used only in
  the 3D scene and as small tags (always next to a text label, never colour alone).
- **Readable first.** Body ≥ 16px, line-height 1.5, contrast ≥ 4.5:1 (AA), most pairs AAA.
- **Motion is optional.** Everything works under `prefers-reduced-motion: reduce`.
- **Keyboard first.** Every action has a key and a visible focus ring.

## 2. Colour tokens (CSS variables in `frontend/app/globals.css`)

| Token | Hex | Use | Contrast on `--bg` |
|---|---|---|---|
| `--bg` | `#0B1020` | page background, 3D background | — |
| `--surface` | `#141B2E` | cards, HUD, popups | — |
| `--surface-2` | `#1C2540` | hover / nested cards | — |
| `--border` | `#2A3554` | borders, separators | — |
| `--text` | `#E8EDF7` | main text | 16.1:1 |
| `--text-muted` | `#A3B0C8` | secondary text | 8.7:1 |
| `--accent` | `#22D3EE` | **the** accent: buttons, links, focus, highlights | 10.5:1 |
| `--on-accent` | `#04131A` | text on accent buttons | 10.4:1 on accent |
| `--warning` | `#FBBF24` | "mode hors ligne" notice | 11.3:1 |

Other tokens: `--radius-sm/md/lg/pill` (8/12/16/999px), `--shadow-sm`, `--shadow-lg`,
`--glow-accent`, `--overlay` (popup backdrop), `--dur-fast/base/slow` (150/250/450ms,
0ms under reduced motion), `--z-hud/overlay/dialog`.

Focus ring: `outline: 3px solid var(--accent); outline-offset: 3px;` — never removed.

## 3. Room colours (3D lights, floor strips, frame borders, tags, minimap)

One colour per room, the **same values in two places**: CSS variables `--room-<id>` in
`globals.css` (HTML) and `ROOM_COLORS` in `frontend/lib/theme.js` (3D scene). The data
(`museum.json` `color`) is kept equal and `withThemeColors()` re-applies the theme anyway.

| Room id | Name | Colour | Floor (dark tint) | Contrast on `--surface` |
|---|---|---|---|---|
| `hall` | Hall d'entrée | `#22D3EE` cyan (accent) | `#0F1A2A` | 9.5:1 |
| `sante` | Santé | `#2DD4BF` teal | `#0A1426` | 9.2:1 |
| `espace` | Espace | `#A78BFA` violet | `#1A1633` | 6.3:1 |
| `planete` | Planète | `#4ADE80` green | `#10241A` | 9.8:1 |
| `ia` | IA & Numérique | `#60A5FA` blue | `#111C33` | 6.7:1 |
| `energie` | Énergie | `#FBBF24` amber | `#2A2410` | 10.3:1 |
| `quotidien` | Vie quotidienne | `#F472B6` pink | `#2A1424` | 6.5:1 |

All ≥ 4.5:1 on `--surface` and `--bg` (computed), so they can be used as text. A room colour
is never the only signal: it always comes with the room name.

### Room themes (3D only, `ROOM_DESIGNS` in `frontend/lib/layout.js`)
A designed room overrides its floor, walls, lights and frame borders with its own theme.
The room colour above stays for the HUD tag and the classic view.

| Salle Santé (medical lab) | Hex |
|---|---|
| Floor tiles (dark navy) | #0A1426 |
| Floor lines, DNA, circuits (teal) | #2DD4BF |
| Wall panels | #101A2E |
| Wall top strip, sign, room light (mint teal) | #5EEAD4 |
| Frame borders (amber) | #F59E0B |
| Light on frames (warm amber) | #FBBF24 |

"Fading memories": future inventions not restored yet are dimmed (55 % opacity, grey tint) with
light specks around the frame; the specks stay still under `prefers-reduced-motion`.

## 4. Typography
- **Headings:** Space Grotesk (600/700). Tech look but still readable.
- **Body / UI:** DM Sans (400/500/700).
- Both loaded with `next/font/google`; fallback `system-ui, sans-serif`.
- 3D labels (drei `Text`): local `DM Sans` `.woff` file in `frontend/public/fonts/` (works offline).
- Scale: 14 (small) · 16 (body) · 18 (lead) · 24 (h3) · 32 (h2) · clamp(36–64) (h1).

## 5. Spacing & shape
- Spacing scale: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px (`--space-1` … `--space-8`).
- Radius: 8px (buttons, tags) · 16px (cards, popups).
- Shadows: almost none; use a 1px `--border` + subtle accent glow on hover/focus only.

## 6. Components
- **Button (primary):** accent background, `--on-accent` text, 44px min height, 600 weight.
- **Button (secondary):** transparent, 1px accent border, accent text.
- **HUD:** top bar on `--surface` at 88% opacity, blur behind; title, current room (live
  region `aria-live="polite"`), buttons. Help line at the bottom.
- **Hint "Appuyez sur E":** small pill, centred bottom, accent border.
- **Popup (Modal):** `role="dialog"` + `aria-modal="true"` + labelled by its title.
  Focus moved inside and trapped, Escape closes, focus returned. Max width 560px.
- **Tag:** room name with a small dot of the room colour.
- **Offline notice:** warning-colour pill "Mode hors ligne".

## 7. Motion
- UI transitions use the duration tokens (`--dur-*`), ease-out, only on opacity/transform.
- framer-motion for popups and overlays; `<MotionConfig>` (in `Providers`) makes every
  animation instant under reduced motion. Simple entrances are CSS keyframes, which the
  global reduced-motion rule makes instant.
- At most 1–2 animated elements per view (hero entrance, popup) — the rest is static.
- 3D camera follows with smoothing; under reduced motion the follow is slower and the
  camera never shakes or bobs. Decorative 3D motion (wheel spin, robot float) stops.

## 8. Libraries
- `framer-motion` (UI animation), `zustand` (shared state, `frontend/lib/store.js`),
  `lucide-react` (icons, always `aria-hidden` next to a text label),
  `@radix-ui/react-dialog` (popups: focus trap, Escape, focus restore).
- Not used on purpose: post-processing (bloom, DOF), UI kits, large models or 4K textures.

## 9. Accessibility checklist
- `lang="fr"`, one `h1` per page, landmarks (`header`, `main`, `nav`).
- Every action reachable by keyboard; classic view (`/classique`) has all content without 3D.
- No emoji as the only label (emoji are `aria-hidden`, always with text).
- Touch targets ≥ 44×44px.


## 10. Museum realism skin (challenges, popups)
The 3D museum is a warm gallery (~3000 K, stone, plaster, bronze frames). The challenge UIs
follow it with the `.museum-skin` class (globals.css), which re-maps the tokens in its scope:

| Token (in `.museum-skin`) | Value | Use |
|---|---|---|
| `--bg` / `--surface` / `--surface-2` | `#111318` / `#181B21` / `#20242C` | dark gallery, plaques |
| `--border` | bronze `#B08D57` at 42 % | 1px plaque edge (`--metal` full) |
| `--text` / `--text-muted` | `#F4EDE2` / `#BDB5A8` | warm white, 8.4:1 on surface |
| `--accent` / `--on-accent` | amber `#FBBF24` / `#1A1204` | primary action, focus ring, highlights |
| `--cream` | `#FFE4C4` | titles, secondary-button text |

Rules: cards are **plaques** (`.plaque`: bronze border, soft inner shadow, 12px radius); small-caps
labels use `.cartel-label`; room colours only as small dots/tags; overlays use `.museum-glass`
(blur, disabled under reduced motion); never rely on colour alone (icon + text). Applied to
/roue, /casse-site, /comment-ca-marche, /guide-ia, the home Guide IA block and all popups.
