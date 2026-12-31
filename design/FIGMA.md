# NPCme in Figma

`npcme.tokens.json` is the site's design system in the W3C Design Tokens (DTCG) format. It holds colours, card rarities, battle types, fonts, sizes, radii, spacing, motion and shadows, matching `css/style.css`.

## Import into Figma
1. In Figma, open **Plugins > Find more plugins** and install **Tokens Studio for Figma** (free).
2. Open the plugin, choose **Load from file/folder**, and pick `design/npcme.tokens.json`. (Or use the URL sync with the raw GitHub link of this file.)
3. Click **Apply to document** / **Create styles** to turn the tokens into Figma colour, text and effect styles.

## Assets to drag into Figma (all vector)
- Logo: `assets/favicon.svg`
- Mascot and every icon: download them from the Brand kit on `join.html` (each icon downloads as SVG).
- Cards: open any card on `cards.html` and press **Download card** (PNG). The card SVG renderer is `js/cardart.js`.
- Social image: `assets/og.png` (1200 x 630).

## Fonts (Google Fonts, open licence)
Orbitron (display), Space Grotesk (body), JetBrains Mono (labels and numbers), Noto Kufi Arabic (Arabic).

Design guidance came from the ui-ux-pro-max skill (MIT): style "Cyberpunk UI / HUD", with its pre-delivery checklist (contrast, focus states, 44px touch targets, reduced motion).
