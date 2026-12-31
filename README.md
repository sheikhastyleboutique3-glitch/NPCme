# $NPCme website

Static site: plain HTML, CSS and JavaScript. No build step, no npm, no backend.

## Pages
- `awaken.html`: Awakening Hub. Daily Glitch (same code for everyone each day, shareable result), The Journey (interactive story), Spot the Script (manipulation/scam awareness), NPC Passport and daily quests. Texts are in `js/content-awaken.js`. The daily code is derived from the date in the browser, so a determined player can compute it; do not attach prizes to it.
- `index.html`: home. It has the 3D NPC crowd, the three paths, the trailer, the Awakening glitch game, Father & Son and the Buy hub.
- `cards.html`: NPC digital trading cards.
  - There are 9 cards with 4 tiers each, and each card's art changes at every tier.
  - Visitors get one daily pack.
  - The cards unlock 4 card games (Glitch Reflex, Loop Memory, Signal Tuner, Reverse Word) and 3 add-ons (Lore Vault, Dream Journal, Architect Mode).
  - Each card also changes something on the rest of the site.
- `secrets.html`: Hidden Messages.
  - It lists songs and films played backwards, each labelled deliberate, alleged, court or science, with its source link.
  - It includes the audio Reverse Lab, which the Backmasker card unlocks.
  - It also has an "Exploring reality" section.
- `apps.html`: Awakening Quiz, Loop Breaker, Meme Maker, Script Detector and PFP Maker.
- `roadmap.html`: phases and launch schedule. Dates are calculated from `LAUNCH_DATE`.
- `whitepaper.html`: the whitepaper. The "Print / Save as PDF" button makes a PDF.
- `game.html`: NPC Power Clash.
- `join.html`: Support Wall, where to take part, roles, open tasks, rules, brand kit and donations.

## Libraries (open source, loaded from jsDelivr with SRI integrity hashes; the site still works if they fail)
- Three.js 0.160 (MIT): 3D crowd on the home page.
- Lenis 1.1.13 (MIT, github.com/darkroomengineering/lenis): smooth scrolling.
- canvas-confetti 1.9.3 (ISC, github.com/catdad/canvas-confetti): rare-card and victory celebrations.
- Fonts: Space Grotesk, Noto Kufi Arabic, JetBrains Mono (Google Fonts, OFL).
- Sounds: synthesized in `js/sfx.js` with the Web Audio API; no audio files. Mute button in the header.
- The holo card effect is an original implementation (not copied from GPL projects).

## Cards and Card Duel
- `js/cardart.js` draws each card as a trading card: rarity frame, AWR (HP), type energy, 2 moves, weakness/resistance/retreat, flavour text, set number, and a card back.
- `js/content-battle.js` holds the types, card stats/moves and the 5-agent ladder. Edit numbers there to rebalance.

## Balance
`node tools/sim-duel.cjs` simulates 4,000 duels per card, tier and Agent and prints win rates. Re-run it after changing numbers in `js/content-battle.js`.

## Offline / app
`sw.js` caches the site so it works offline and can be installed ("Install the NPCme app" button in the footer on Android/desktop Chrome; "Add to Home Screen" on iPhone). Pages and scripts load network-first, so updates appear immediately. Bump `VERSION` in `sw.js` when you add new files.

## Design system
- `js/icons.js`: 75 custom SVG icons drawn on one 24px grid with the same stroke weight, plus the NPCme logo mark. In HTML, write `<span data-icon="cards"></span>`; in JS, call `NPCME_ICON("cards")`. The whole set is shown on `join.html` (Brand kit), where each icon can be downloaded as an SVG.
- `js/mascot.js` and `js/cardart.js`: the mascot and the card art are generated as vector graphics. Each card's art changes at every tier.
- `assets/`: `og.png` (1200×630 social preview), app icons, `favicon.svg`. Regenerate them with `node tools/render-assets.cjs` (needs Playwright).
- `manifest.webmanifest`: lets visitors install the site on their phone home screen ("Add to Home Screen").

## Edit
- `js/config.js`: links, contract address, chain, launch date, tokenomics and `FATHER_AGREEMENT`. Set it to `"confirmed"` only after NPC officially agrees; this switches the site's wording.
- `js/content-*.js`: all texts (whitepaper, roadmap, join, cards, hidden-message cases).
- `js/i18n*.js`: English and Arabic interface text.

## Publish
**Render (recommended):** open https://render.com/deploy?repo=https://github.com/sheikhastyleboutique3-glitch/NPCme and click Apply. Render reads `render.yaml` and creates a free static site (global CDN, HTTPS, security headers, short links like `/cards`). Every push to `main` redeploys it.

**GitHub Pages (alternative):** Settings > Pages > Deploy from branch > `main` / root.

The social preview image is linked from raw.githubusercontent.com, so it works on any host.

## Important notes
- Cards, glitch progress, votes, posts and the Dream Journal are stored only in each visitor's own browser. Cards are free in-game items. They are not tokens or NFTs and have no cash value.
- The Support Wall is local to each visitor until a shared backend or `SUBMIT_ENDPOINT` is added.
- The 3D crowd loads Three.js from the jsDelivr CDN. Without it, the page shows a gradient instead.
- Cards and samples marked SAMPLE are placeholders.
