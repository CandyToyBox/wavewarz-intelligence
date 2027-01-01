# The wavewarz.com-linked pages served from here (`public/ww/pages/`)

The redesigned wavewarz.com links to four pages that live on this site (Candy's decision, 2026-12-14): Getting started, Guides, Build your own arena and the share card. A fifth, the Donate to WaveWarZ page, is a copy of the page wavewarz.com will have, so the footer Donate button never lands on a missing page.

| Address | File | What |
|---|---|---|
| `/onboarding` | `public/ww/pages/onboarding.html` | Getting started, guided by DJ Wavy |
| `/tutorials` | `public/ww/pages/tutorials.html` | Guides: how a battle works, six steps with videos |
| `/arena` | `public/ww/pages/arena.html` | Build your own arena |
| `/share-module` | `public/ww/pages/share-module.html` | The share card (wavewarz.com shows it in a frame) |
| `/donate-to-wavewarz` | `public/ww/pages/donate.html` | Donate to WaveWarZ. Same page and address as the one planned for wavewarz.com; when that exists, Hurricane decides whether this copy stays. Until the donate hook is connected it shows a preview note and sends nothing. |

`next.config.ts` rewrites these addresses to the files. They are static pages with their own header and footer (the redesigned wavewarz.com ones), not Next.js pages.

## Where the files come from

Candy's redesign folder and the `wavewarz-redesign-handoff` repo. **Do not edit these copies by hand.** Edit the source, then in the redesign folder run:

```
python3 tools/make-info-pages.py <path to this checkout>
```

It copies the five pages and the shared files they need into `public/ww/` (`ww-base.css`, `ww-v2.css`, `ww-v2.js`, `ww-shell.js`, `ww-cd.css`, `ww-cd.js`, `ww-celebrate.js`, `ww-heavy.js`, the logo, `icons/`, `brand/`, `djwavy/`, `tutorials/` and the Wave ID stills) and changes only four things in the pages: asset paths become `/ww/...`, a line before `ww-shell.js` says the page is on wavewarz.info (`window.WW_SITE = 'info'`), the temporary review panel is removed, and the Donate page names its own wavewarz.info address as canonical. The Wave ID loop and `djwavy.glb` were already here (`WW-HEAVY-ASSETS.md`).

## Links across the two sites

`ww-shell.js` rewrites every link that points at a page file (`index.html`, `quick-battles.html`, `tutorials.html` ...) so it works on the site it is on: a page of this site becomes a plain path, a page of wavewarz.com becomes a full `https://www.wavewarz.com/...` address, and the other way round on wavewarz.com. The Statz link goes to `/leaderboards` on both sites.

## The shared CD

`src/components/cd.tsx` (`<Cd>`) draws the same platinum CD as wavewarz.com from `src/app/ww-cd.css`, a copy of the redesign folder's `ww-cd.css`. Keep the two in step. `CdCase` now renders `<Cd>` without a disc or Wave ID, for tight rows. The Battles feed uses the full one. The equalizer is not used here because this site plays no songs.
