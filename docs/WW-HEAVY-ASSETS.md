# Heavy media for the wavewarz.com redesign (`public/ww/`)

The redesigned wavewarz.com pages keep big files out of Hurricane's repo and out of wavewarz.com's bandwidth. They are served from here instead, at `https://wavewarz.info/ww/`. The pages read them through `window.WW_HEAVY_BASE = 'https://wavewarz.info/ww/'` (set by the wavewarz.com bridge).

| File | Size | Used by |
|---|---|---|
| `ww/games/stage/ww-stage.js` and its `chunk-*.js` | about 750 KB | the battle page game views (Fighter, DJ Clash, Racers, Dancers, Surf), loaded only when a visitor opens a game view |
| `ww/games/fighter/index.html` | about 330 KB | the fighter game, shown in an iframe on the battle page |
| `ww/djwavy.glb` | 4.6 MB | the 3D DJ Wavy on the homepage and the guided start, loaded only when it is near the screen |
| `ww/wave-id/wave-id-loop-ice.mp4` | 3 MB | the Wave ID background loop on the setup, connect, community and arena pages, loaded after the page is idle (skipped on Data Saver and reduced motion) |

`next.config.ts` adds public cross-origin headers for `/ww/*` only (`Access-Control-Allow-Origin: *`, `Cross-Origin-Resource-Policy: cross-origin`, a one-day cache). Nothing private is here. The source of these files is Candy's prototype folder and the `wavewarz-redesign-handoff` repo; update them here when the games or model change.

Rule: wavewarz.info can never slow or break wavewarz.com. wavewarz.com pages fetch these after the page is usable and carry on if they fail.
