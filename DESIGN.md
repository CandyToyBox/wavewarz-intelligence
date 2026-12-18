---
name: WaveWarZ
description: One design system for wavewarz.com and wavewarz.info. A black stage where Quan's Wave ID orbs are the only light, chrome for the brand's physical objects, wave blue for side A, action green for side B, amber for the platform.
colors:
  stage-black: "#000000"
  smoked-panel: "#070a10"
  deep-navy: "#0d1321"
  action-green: "#95fe7c"
  wave-blue: "#7ec1fb"
  deep-blue: "#106efd"
  oxide-amber: "#f2a74b"
  ice: "#d8ebfc"
  white: "#ffffff"
  neutral-gray: "#909090"
  on-accent: "#06090f"
  danger-coral: "#ff8a7a"
  living-aqua: "#76f3df"
  aqua-glow: "#e4fff3"
  cerulean-static: "#62b8df"
  ice-filament: "#a9d9de"
  sodium-ghost: "#e5c25a"
  deep-cerulean: "#274862"
  deep-viridian: "#355e45"
  deep-ice: "#42575d"
  deep-oxide: "#842f22"
  deep-sodium: "#63532c"
  wave-ink: "#010405"
  chrome-100: "#f6fbff"
  chrome-200: "#dbe6ef"
  chrome-300: "#aebccb"
  chrome-400: "#5a6b7e"
  chrome-500: "#2c3746"
typography:
  display:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "clamp(2.6rem, 5.5vw, 4.9rem)"
    fontWeight: 700
    lineHeight: 0.96
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "clamp(1.6rem, 3vw, 2.4rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "1.15rem"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Outfit, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "0.72rem"
    fontWeight: 600
    letterSpacing: "0.12em"
  figure:
    fontFamily: "Space Grotesk, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3rem)"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "'tnum'"
rounded:
  pill: "999px"
  deck: "28px"
  panel: "18px"
  card: "16px"
  slot: "14px"
  chip: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "64px"
components:
  button-primary:
    backgroundColor: "{colors.action-green}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "46px"
  button-ghost:
    backgroundColor: "{colors.smoked-panel}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "46px"
  button-tip-side-a:
    backgroundColor: "{colors.wave-blue}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.chip}"
    height: "46px"
  button-tip-side-b:
    backgroundColor: "{colors.action-green}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.chip}"
    height: "46px"
  button-donate-platform:
    backgroundColor: "{colors.chrome-300}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.chip}"
    height: "46px"
  nav-pill:
    backgroundColor: "{colors.stage-black}"
    textColor: "{colors.ice}"
    rounded: "{rounded.pill}"
    padding: "12px 24px"
  panel:
    backgroundColor: "{colors.smoked-panel}"
    textColor: "{colors.ice}"
    rounded: "{rounded.panel}"
    padding: "24px"
  live-deck:
    backgroundColor: "{colors.smoked-panel}"
    textColor: "{colors.white}"
    rounded: "{rounded.deck}"
    padding: "32px"
  chip:
    backgroundColor: "{colors.smoked-panel}"
    textColor: "{colors.ice}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "36px"
---

# Design System: WaveWarZ

> Naming note for readers of this file: brand display is WaveWarZ (capital Z in the logo, headlines, product names). Running sentences, titles, meta tags, alt text and legal use WaveWarz. See Do's and Don'ts.

## Overview

**Creative North Star: "The Night Broadcast"**

WaveWarZ is a live music battle you watch, trade, tip and tap, on a stream, in a Space and on a phone. The whole site is one dark broadcast stage. Pages sit on true black. The only light on that stage comes from Quan's Wave ID orbs, the slow strands behind the page, and the one pulsing live dot. Everything physical that the brand owns is chrome: the logo, the CD cases, the timer ring, the nav edge. Everything interactive is flat, pill-shaped and plain, with one color for one meaning.

Color carries meaning, never decoration. Side A is wave blue and always on the left. Side B is action green and always on the right. The platform is oxide amber. Chrome is steel, never tinted. There is no purple and no pink in brand chrome; the two exceptions are DJ Wavy's royal purple jacket (character art, never recolored) and an artist's own Wave ID, which keeps whatever colorway their record produced.

The system serves two kinds of screen at once: a phone in someone's hand, and a 1920x1080 scene that the host screen-shares into the livestream. If a page works as a broadcast scene it works everywhere. wavewarz.com (home, battle, setup, queue) and wavewarz.info (Statz: calendar, leaderboards, battles, WavID, blog, API) are one site in two buildings and follow this one file.

**Key Characteristics:**
- True-black stage, living background strands, no boxes: structure comes from space, one-pixel hairlines and type scale.
- Wave ID orbs are the light of the brand; artist faces and album art always stay the main picture.
- Chrome for objects (logo, CD cases, timer ring, nav edge), flat color for controls.
- Side A blue left, side B green right, platform amber, everywhere, never reversed.
- Plain language, ONCHAIN is one word, no emojis, no betting words, no promised money.
- Three typefaces with three jobs. Nothing else.

## Colors

A near-monochrome black stage with two voices, blue and green, a single amber for the platform, steel for objects, and a second palette that belongs only to the Wave ID texture.

### Primary
- **Action Green** (#95fe7c): the action, the live signal and side B of every battle. Primary button fill, focus ring, live dot, selected state. Text on a green fill is On Accent. Used as text or a line on black it is still #95fe7c.
- **Wave Blue** (#7ec1fb): side A of every battle, links, and the second voice. Never the reverse of green.

### Secondary
- **Oxide Amber** (#f2a74b): the WaveWarZ platform: the platform's share in ledgers and charts, pending states on wavewarz.info, and the outline on the chrome checkbox. Replaces every older orange and yellow.
- **Deep Blue** (#106efd): the brand guide's saturated blue (16/110/253). Reserved for rare accents in artwork and share cards, not for UI controls.

### Neutral
- **Stage Black** (#000000): the page ground, always. The living background strands sit on it.
- **Smoked Panel** (#070a10): the one step up from the stage: panels, docks, menus, the matchup panel, input fields. Use for the single surface that must float, not to wrap every group.
- **Deep Navy** (#0d1321): the standard navy from the brand guide. Share cards, social images and the dark end of gradients. Not the page ground: pages sit on Stage Black.
- **Ice** (#d8ebfc): body text and quiet UI on black, the brand guide's Soft Ice Tint.
- **White** (#ffffff): headlines and the big numbers.
- **Neutral Gray** (#909090): secondary labels and fine print, the brand guide's gray. Never on a green or blue fill.
- **On Accent** (#06090f): text and icons on a green, blue or amber fill.
- **Danger Coral** (#ff8a7a): errors and the risk line only, always with a word or icon.

### Wave ID palette (Quan's WavID)
These come from Quan's production definition (`0xQuan93/WavID`, `studio/src/core/production-definition.mjs`). Each Wave ID is assigned one of twelve palettes by a deterministic seed from the artist's key; a palette is accent, deep tone, glow and ink. Brand surfaces use the six below. They are texture and pattern colors, never button fills or text.
- **Living Aqua** (#76f3df) with glow **Aqua Glow** (#e4fff3): the signature colorway; the aqua orb.
- **Cerulean Static** (#62b8df), deep **Deep Cerulean** (#274862): the blue colorway, behind side A.
- **Ice Filament** (#a9d9de), deep **Deep Ice** (#42575d): the ice colorway.
- **Sodium Ghost** (#e5c25a), deep **Deep Sodium** (#63532c): gold; also the Trophy icon and the WaveWarZ Africa accent. Not a general UI accent.
- **Oxide Amber** (#f2a74b), deep **Deep Oxide** (#842f22): shared with the platform color. The deep oxide is decoration only, never text.
- Viridian Archive (#8bdd72, deep **Deep Viridian** #355e45) is the green colorway behind side B.
- **Wave Ink** (#010405): the near-black behind a Wave ID.
- The other palettes in Quan's source (bruised-violet, rose-cathode, ultraviolet-ash, carmine-fault, sulfur-bloom, bone-phosphor) can appear only as a person's own Wave ID, rendered by his renderer and never recolored. They are not brand colors.

### Chrome
Brushed-metal steel, shaded in one direction: **Chrome 100** (#f6fbff) highlight, **Chrome 200** (#dbe6ef) light band, **Chrome 300** (#aebccb) mid steel and the quiet border of a chrome-framed panel, **Chrome 400** (#5a6b7e) shadow band, **Chrome 500** (#2c3746) deep edge. The standard sweep is `linear-gradient(145deg, #f6fbff 0%, #aebccb 17%, #5a6b7e 40%, #dbe6ef 57%, #6d7e91 76%, #2c3746 100%)`. Chrome is neutral steel: never tinted green or blue, never neon.

**Platinum** is Candy's name for the same metal when it is on music: the rim of a CD, the disc, the play button and the ring around an orb. It is the chrome sweep above, exposed as `--platinum`. Say platinum for music objects and chrome for the logo, the timer ring and the nav edge; the gradient never changes.

Platinum has a **texture**, not just a color. Solid platinum surfaces (a case rim, a disc, a play button, the donate button, an orb ring) lay a fine brushed grain over the sweep (`--platinum-grain`, hairlines at 100 degrees, 11% white). A disc face adds a thin-film shimmer (`--platinum-film`, a conic sweep of white with a trace of wave blue and action green, never purple). The round chip uses spun-metal grain, hairlines that radiate from the center (`.wwchip`). Rings drawn with a transparent border and `border-box` use the plain sweep with no grain.

### Named Rules
**The Side Rule.** Side A is wave blue and sits on the left. Side B is action green and sits on the right. The platform is amber. This holds on every surface: the live deck, battle panels, chart lines, pool split bar, trade and tip buttons, setup slots, the stats feed, ledgers. Color follows the side, never the song, the artist or a hash of the name. In copy say "Side A" and "Side B", or name the song.

**The Zero Purple Rule.** No purple and no pink in brand chrome. DJ Wavy's jacket and an artist's own Wave ID are the only exceptions, and both are shown exactly as made.

**The One Voice Rule.** One accent means one thing. Green is action and side B. Blue is side A and links. Amber is the platform. If a color is doing a fourth job, it is wrong.

## Typography

**Display Font:** Space Grotesk (700, with sans-serif)
**Body Font:** Outfit (400 to 600, with sans-serif)
**Label/Mono Font:** JetBrains Mono (500 to 700, with monospace)

**Character:** Space Grotesk is a confident, slightly technical shout for headlines and big numbers; Outfit reads plainly for sentences; JetBrains Mono signals "this is real data" for timers, counts, addresses and eyebrows. These three are the only families. Never Rajdhani, never Inter, in new work or in share images. Space Grotesk stops at 700: never request 800 or 900 (the browser fakes it and the letters smear).

### Hierarchy
- **Display** (700, clamp(2.6rem, 5.5vw, 4.9rem), 0.96): one per page: the hero line.
- **Headline** (700, clamp(1.6rem, 3vw, 2.4rem), 1.05): section titles.
- **Title** (700, 1.15rem, 1.2): card, panel and dialog titles.
- **Body** (400, 1rem, 1.55): sentences; max line length about 65 characters.
- **Label** (600, 0.72rem, +0.12em, uppercase mono): eyebrows, timers, counts, chips, field names. Never below 11px for anything a person must read or tap.
- **Figure** (700, clamp(2rem, 4vw, 3rem), tabular figures): stats strip numbers and pool amounts. Anything that changes in place keeps its width with tabular numbers.

### Named Rules
**The Real Weight Rule.** Only weights the font really has. Space Grotesk 700 is the heaviest.

**The 11px Floor Rule.** No functional text under 11px; inputs on touch screens stay at 16px or iOS zooms the page.

## Layout

One centered column on a black stage, at most 1320px wide with a 20px phone gutter, and two breakpoints: phone (640px) and tablet (1100px). The nav is a floating pill 18px from the top; flow pages (setup, connect) start 112px under it. Sections breathe with 64px between them. Dense data (leaderboards, calendar, ledgers) uses the same tokens with smaller steps; it is never a different look.

When a battle is live, the live deck jumps above the hero and takes the whole first section: two platinum CDs with the album art and the Wave ID behind them, an equalizer under each, a timer ring between them, one tip button and one trade button under each. The hero with the featured artist cutouts sits under it. The stats strip is bare numbers on the stage, USD first with the SOL amount in fine print beneath and the SOL price as one quiet line.

Every page must also work as a 1920x1080 broadcast scene: no hover-only information, readable at stream compression, nothing important under 14px at that size.

Phone rules: no hover as the only path, tap targets at least 44px, no gray tap flash, no text selection on long-press of a control, sticky docks respect the safe area.

## Elevation & Depth

The stage is flat. Depth comes from tonal layers (stage, smoked panel), one-pixel hairlines (`rgba(216,235,252,.12)`), chrome edges on physical objects, and the artwork itself. The interface adds no new glow, neon or drop shadow. The only things that give off light are the Wave IDs, the background strands, the one pulsing live dot, and the glows that already exist on the homepage and are under review; none of those are "approved", none are to be copied into new work.

The one structural shadow is physical: arcade buttons sit on a hard ledge (`box-shadow: 0 5px 0` in a darker shade of the button) and press down into it. Menus and sticky docks over content use a soft lift (`0 12px 32px rgba(0,0,0,.4)`).

### Named Rules
**The Light Rule.** Light comes from the Wave IDs, not from the interface. If a new element needs to glow to be noticed, fix its hierarchy instead.

## Shapes

Round and pill-like for things you press, softly squared for things you read. Buttons, chips, the nav and the live-deck counters are full pills (999px); the physical arcade buttons (Tip and Donate to WaveWarZ) are 12px rounded rectangles that sit on a ledge. Panels are 18px; cards 16px; art slots 14px; small chips 12px; the live deck and the tilted artist cards are 28px. Outlines are one pixel, `rgba(216,235,252,.12)` for structure and 2px solid green or blue for a side being picked. Chrome frames use the steel gradient as a 1px to 3px rim. Never a thick colored border as decoration.

## Components

### Buttons
- **Shape:** full pill (999px), 46px high, 24px side padding, Space Grotesk 700 at 0.84rem, uppercase tracking.
- **Primary:** fill Action Green (#95fe7c), text On Accent (#06090f), 1px translucent white edge. Hover lifts 1px and lightens to #b6ffa4. One per view.
- **Ghost:** fill Smoked Panel, white text, 1px ice-tinted border; hover turns the border green with an 8% green wash.
- **Arcade Tip (the video game button):** keeps the single word TIP, with the coin mark. Face is a solid lit gradient in the side's color (side A blue, side B green), dark embossed text, a hard ledge `0 5px 0` in a darker shade, and a pressed state that drops 4px into the ledge. Hover shows a tooltip, "Donate directly to NAME" over "No fees". Tip and Donate are one action: the artist's wallet. Vote always stays beside Tip on the battle page.
- **Donate to WaveWarZ:** the same arcade construction in platinum (brushed grain, a sheen that sweeps on hover, the coin mark, a dark ledge). Always present in the footer of every page on both sites (`.ft-donate`). On a battle page it opens the same donate window as the artist Tip button; everywhere else it opens the Donate to WaveWarZ page.
- **Focus:** 2px solid green ring, 3px offset, on every interactive element.

### Chips and filters
Pill, Smoked Panel fill, ice text, mono label. Selected: 2px green outline and white text, not a filled color block.

### Cards / Containers
There are no cards for their own sake. A single floating surface (matchup panel, sticky dock, menu, dialog) uses Smoked Panel, an 18px radius, a hairline, and the soft lift. Everything else sits directly on the stage.

### Inputs / Fields
Smoked Panel fill, hairline border, 12px radius, 16px text on touch screens. Focus: green ring. Error: Danger Coral with a word and an icon. The consent checkbox is chrome with an amber (#f2a74b) outline; checked state fills with chrome and an amber check.

### Navigation
A floating pill on a black glass edge: logo left, six links (Watch live with a chooser, Schedule, How it works, For Artists, Queue, Statz, Merch), green Connect Wallet pill right. Links are Outfit 600 ice, hover green; the current page is green. Text always wins over the background: a soft mask (`WaveStrands`) dims the strands behind every line of copy, with no box or tint added. On wavewarz.info a second row of sub-tab pills sits under it and stays pinned under the nav while the page scrolls (Overview, Battles, Leaderboards, WavID, Benefits, Blog, API, Claim). Schedule is the calendar: it opens `/calendar`, and there is no separate Calendar tab. The Voter guide is not in the menu; it lives under Guides. On a phone it collapses to one menu with the same links. The mini player docks to the bottom of wavewarz.info.

### Wave ID orb (signature component)
The light of the brand, drawn by Quan's renderer from an artist's public WaveWarZ record (see the Wave ID section below for the full spec). Placement: a soft ring behind each album art in the live deck and battle page (blue behind side A, green behind side B); a ring behind each song on the setup page; small rings around artist photos in leaderboards; one explainer section on the homepage; the artist's full orb as the largest thing on the Artist Statz page; thin strand lines as section dividers; the background strands. Always on the stage with a screen blend so only the lines show.

### Platinum CD (signature component)
One CD everywhere there is a song: the live deck, the battle page, the setup page, the queue and the shelves. It has three parts, drawn by `ww-cd.css` and `ww-cd.js` (`WWCd.html`), and no page draws its own.
- **The case**: a jewel case in a platinum rim, with a dark spine, the album art as the label, shrink-wrap with a fold seam, a crease and a light streak that moves on hover and while the song plays. "Song A" tag top left, platinum play button bottom right.
- **The disc**: a platinum-rimmed disc with grooves and a platinum hub, like the discs in the queue. It peeks out of the outer side of the case (left for side A, right for side B), slides further out and spins while its song plays.
- **The Wave ID**: Quan's orb at about twice the case, behind both, so it shows on every side of the case. It brightens while the song plays.
A CD has one size, set by one variable (`--cdw`), and nothing inside it depends on the title, so both sides of a battle always match. **Titles are never cut off.** A title wraps onto as many lines as it needs and steps down in size as it gets longer (the page sets `data-len` s, m, l or xl by length); the block reserves room for three lines so both sides stay level.
- **An empty side** is a blank platinum disc with a plus in the hub in the side's color and Wave ID behind it (`WWCd.blank`). It spins slowly, faster while that side is the one being picked.
- **The setup page** gives the art the most room: the case is about 310px, the disc sits well out of it, and a platinum "Hear 5 sec" pill straddles the case's bottom edge. While the preview plays the pill fills with green left to right, the disc slides out and spins, and the equalizer moves.
- **The platinum chip** (`.wwchip`) is the round ring with a dark face: the live deck's battle timer and the setup page's song count are the same chip. On the battle page the Wave ID also fills the whole side panel, clipped by the panel, brighter on the side that is playing.

### Equalizer (signature component)
One equalizer everywhere: a single row of bars that move up and down from a baseline (`WWEq.html`, `ww-cd.css`). It sits directly under its CD, as wide as the CD, in the side's color (blue for A, green for B). It is flat and dim until the song plays and moves only while it plays: on the battle page when the song starts (it starts by itself), on the homepage deck for the side whose turn it is, on the setup page during the 5 second preview. The audio comes from Audius on another site, which the browser will not let a page analyse, so the motion is a steady beat-shaped pattern; `WWEq.feed` takes real frequency data if Hurricane's player ever exposes it. Under reduced motion the bars hold at half height. No page keeps its own bars.

### Orb plate (signature component)
How an orb is framed when it is the main picture, as on R3Plic4nt's Statz page: a platinum ring all the way round, black inside, the slow-turning Wave ID, up to three callouts with a mono green label, an Outfit value and a mono detail line, pale leader lines to dots on the part of the orb they describe. Callouts come from Quan's song-to-band ledger and appear on every plate: the artist page, the homepage explainer and the setup page's Wave ID side. Quan's studio draws his own card in Inter; the site uses its three families and adds no fourth.

### Live deck
The first section of the homepage while a battle is live: two jewel cases, a chrome timer ring between them, song A plays the first half of the timer and song B the second, a split bar of the two pools, one TIP and one trade button per side. The live dot is the only pulsing element.

### Thank-you screen
After a battle-alerts sign-up: confetti in green, blue, amber, ice and steel (3.8 seconds, drawn inside the open dialog so it shows over it), DJ Wavy's wink as a sticker, "Thank You!", "You are on the list.", the reminder line and the X Spaces invitation in an amber-outlined callout.

### Icons
The 32 WaveWarZ icons (`icons/`, drawn from the logo): angular chiseled strokes, a slight forward lean, blue over green with a hard split like the letters, a dark metal edge, and the logo's sparkle on a few hero icons. Gold only for Trophy and WaveWarZ Africa. Minimum 16px, UI default 24px, 6px clear space. Menu, close, check and alert are single-ink control marks. Never recolor, rotate, glow or put a colored icon on a colored fill. If an icon is missing, draw it in this style; Poll and Judges are still missing (Headphones and Leaderboard stand in).

### Logo and partner marks
The logo (`wavewarz-logo.png` / `.svg`) is used unaltered on black: no recolor, outline, stretch or glow, clear space equal to the height of the "W". The favicon is the chiseled wave mark, green over blue, on a transparent background. Solana, Phantom, Solflare, Audius and the social networks appear in their own full color, linked to their site and, for people, their verified handle.

## Wave ID: how Quan's orbs are drawn and used

Source of truth: `github.com/0xQuan93/WavID`, studio 0.2. Latest upstream change when this was written: `7307c4e` (2026-11-04, "Reveal anatomy-linked callouts on the full WavID card"). The wavewarz.info embed is one commit behind (`08f67aa`) and should be refreshed.

- **What it is:** a deterministic generative form ("material-v1") computed in the visitor's browser from an artist's or song's public battle record. No generation service. The same record always produces the same orb.
- **Anatomy:** up to 8 bands (each drawn in 8 segments), up to 5 nodes and up to 3 cavities. Songs map to bands in a song-to-band ledger, so every visible feature can be explained by a real song or battle.
- **Frame and loop:** a 1080 x 1080 SVG, 30 fps, 240 frames (an 8 second loop), opening paused on poster frame 88. Play only on user action or when visible; stop in hidden tabs; under reduced motion show the still.
- **Color:** one of twelve palettes (accent, deep, glow, ink) chosen by seed. On the brand's own surfaces the aqua, cerulean, ice, sodium and amber colorways are used; a person's own Wave ID is shown in its own colorway and never recolored.
- **Staging:** on `stage-black` or `wave-ink`, screen blend, so only the filaments show. Add the fine film grain and the thin phosphor trace that the pages already use. Never a procedural look-alike: use Quan's renderer, or his stills and silent loops (`wave-id/`).
- **Artist first, orb second:** faces and album art stay the main picture; the orb sits behind or around as a ring. The one exception is the Artist Statz page and the card, where the orb is the focal plane with the photo and handle at the bottom left.
- **Callouts:** the glass HUD stays quiet until hover, a touch hold, or keyboard focus lands on the orb or one of its bands, nodes or cavities. Labels come from the same song-to-band ledger. Never a permanent pile of labels on the orb.
- **Card:** portrait, the orb as focal plane, the wave-code ring (`wavid-wave-code/1`) woven for the artist's Audius handle, no separate QR square. It resolves to `https://wavewarz.info/wavid/card/<handle>`, which links to the Audius profile and can play public songs.
- **Honest labels:** every orb carries "Public observation" and "Artist control unverified" until an artist authenticates. Missing songs reflect coverage, not deletion. Activity is history, not worth.
- **Rights:** Quan's studio is MIT with notices retained; public records do not grant rights to the underlying music or art.

## Do's and Don'ts

### Do:
- **Do** start every page on Stage Black (#000000) with the living background strands, and use Smoked Panel (#070a10) only for the one surface that must float.
- **Do** put side A in wave blue on the left and side B in action green on the right, on every surface.
- **Do** use Space Grotesk 700 for headlines and numbers, Outfit for sentences, JetBrains Mono for labels, timers and counts, with tabular figures on any number that changes.
- **Do** show money USD first with the SOL amount in fine print beneath, and state the risk once where money is involved: "You can lose what you put in. WaveWarz does not promise outcomes or returns."
- **Do** write brand display as WaveWarZ and Quick BattleZ (logo, headlines, product names, social, share cards), and write WaveWarz and Quick Battlez in running sentences, the FAQ, legal text, error and wallet text, form labels, alt text, titles, meta descriptions and JSON-LD. Never mix both inside one sentence or heading. Handles and links stay as they are.
- **Do** write ONCHAIN as one word, plain language, sentence case for body and buttons. After a battle, traders "tap Withdraw to collect"; artists are paid automatically.
- **Do** give every data block a loading, an empty and an error state before it ships, and label sample data "Sample".
- **Do** respect `prefers-reduced-motion`: everything holds still and the page still works.
- **Do** follow `design-system/SITE-STANDARDS.md` on every page: the favicon, titles, descriptions, canonical URL, share images, headings, alt text and structured data.

### Don't:
- **Don't** use purple or pink in brand chrome (only DJ Wavy's jacket and an artist's own Wave ID).
- **Don't** add new glow, neon, colored drop shadows, gradient text, frosted glass, grid lines or colored blobs.
- **Don't** wrap every group in a card or a border. Use space, hairlines and type.
- **Don't** use Rajdhani or Inter, or any fourth typeface, anywhere, including share images.
- **Don't** recolor the logo, an icon, a partner mark, a Wave ID or DJ Wavy.
- **Don't** write bet, wager, guaranteed, winnings, passive income, or "get paid for being right"; don't promise a dollar figure to anyone; don't use emojis.
- **Don't** let a Wave ID replace an artist's face or album art, or pile permanent labels on an orb.
- **Don't** use hover as the only way to reach information, or text under 11px for anything functional.
- **Don't** treat anything as final until Candy marks the page FINISHED AND FINAL; named, targeted changes only, never a bulk restyle of AttaBotty's work.
