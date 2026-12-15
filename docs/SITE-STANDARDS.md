# WaveWarZ site standards (wavewarz.com and wavewarz.info)

Companion to `DESIGN.md`. Once the redesign is deployed, every page on both sites follows `DESIGN.md` and this file: the same favicon, the same meta tags, readable by search engines, link previews, LLMs and agents. Written 2026-12-13 from Candy's brief and an audit of the live sites that day.

Hosts: wavewarz.com is served at `https://www.wavewarz.com` (the canonical host). wavewarz.info is served at `https://wavewarz.info`.

## 1. Favicons and app icons

One mark everywhere: the chiseled wave (green over blue) on a **transparent** background. This is the newest set; it replaces every older icon, including the older flat wave with the square background that the Statz app still ships as `src/app/icon.png`.

| File | Size | Background | Used for |
|---|---|---|---|
| `favicon.ico` | 16, 32, 48 | transparent | legacy browsers, `<link rel="icon" href="/favicon.ico" sizes="48x48">` |
| `favicon-32x32.png`, `favicon-16x16.png` | 32, 16 | transparent | tab icon |
| `icon-192.png`, `icon-512.png` | 192, 512 | transparent | web manifest `any` |
| `icon-maskable-512.png` | 512 | solid black, mark inside the safe zone | web manifest `maskable` |
| `apple-touch-icon.png` | 180 | solid black (iOS does not allow transparency) | home screen |
| `site.webmanifest` | | | name, icons, `theme_color` `#000000`, `background_color` `#000000` |

Source files: the repo root of this handoff (they come from `wavewarz-social-kit.zip`). Both sites serve the identical files from their own root (`/favicon.ico`, `/apple-touch-icon.png`, ...). No page links an icon from an image folder or a logo PNG.

## 2. Meta tags on every page

Required in `<head>` of every public page, in server-rendered HTML (see section 6):

```html
<html lang="en">
<title>Page name | WaveWarz</title>                         <!-- 50 to 60 characters, unique per page -->
<meta name="description" content="..." />                    <!-- 120 to 160 characters, plain sentence, unique per page -->
<link rel="canonical" href="https://www.wavewarz.com/this-page" />   <!-- absolute, this page's own URL, one per page -->
<meta name="robots" content="index,follow,max-image-preview:large" />  <!-- noindex on admin, wallet and flow-step pages -->
<meta name="theme-color" content="#000000" />
<meta property="og:site_name" content="WaveWarz" />
<meta property="og:type" content="website" />                <!-- article for blog posts -->
<meta property="og:url" content="https://www.wavewarz.com/this-page" />   <!-- identical to canonical -->
<meta property="og:title" content="..." />
<meta property="og:description" content="..." />
<meta property="og:image" content="https://www.wavewarz.com/og/this-page.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="describes the picture" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:site" content="@WaveWarZ" />
<meta name="twitter:title" content="..." />
<meta name="twitter:description" content="..." />
<meta name="twitter:image" content="https://www.wavewarz.com/og/this-page.jpg" />
<meta name="twitter:image:alt" content="describes the picture" />
```

Rules:
- The canonical URL, `og:url` and the sitemap entry for a page are the same absolute URL: right host, `https`, no tracking parameters, no trailing-slash variants, no `index.html`. A page never canonicalizes to the homepage unless it is the homepage.
- Share and preview images are 1200 x 630, JPG or PNG under 1 MB, served from the same host as the page (wavewarz.com pages use wavewarz.com images; wavewarz.info pages use wavewarz.info images), at an absolute `https` URL, in the brand look (black stage, WaveWarZ logo unaltered, Space Grotesk, no Rajdhani or Inter). Dynamic pages get a generated card with the real names and numbers (battle, artist, event).
- Capital Z rule for text in tags: titles, descriptions, alt text and JSON-LD use "WaveWarz" and "Quick Battlez" in running text. The logo image itself says WaveWarZ.
- No emojis in titles or descriptions. No dollar figures promised; no betting words.
- Language: `<html lang="en">` everywhere.

## 3. Headings, landmarks and alt text

- Exactly one `<h1>` per page, visible, describing the page. Then `<h2>` for sections and `<h3>` inside them, never skipping a level and never chosen for size (style with CSS).
- Landmarks: one `<header>` with `<nav aria-label="Main">`, one `<main>`, one `<footer>`. Sub-navigation gets its own `aria-label` (for example "Statz sections"). The skip link goes to `<main>`.
- Every `<img>` has an `alt`. Artist photos and cutouts: "Name, WaveWarz artist". Album art: "Cover art for Song title by Artist". Wave ID orbs: "Wave ID for Name" plus the label "Public observation". Logo: "WaveWarz". Charts and the live deck: a text summary nearby (the numbers as text). Purely decorative images, background strands and ornaments: `alt=""` or CSS background.
- Icons that carry meaning have a text label or `aria-label`; icon-only buttons always have an `aria-label` (for example "Close", "Tip Artist Name").
- Link text says where it goes: never "click here". Buttons that act say the action.
- Live regions: timers and live pool numbers use `role="timer"` or `aria-live="polite"` and `<time datetime>` for dates, so agents and screen readers read real values.
- Numbers that matter appear as text in the HTML, not only drawn in a canvas or SVG.

## 4. Structured data (JSON-LD)

- Every page: `Organization` (WaveWarz, logo URL, `sameAs` the official X, YouTube, Instagram, TikTok and Facebook accounts once Candy confirms the URLs) and `WebSite` (name, URL).
- Home: add a `SearchAction` only if the site has search.
- Battle and event pages: `MusicEvent` or `BroadcastEvent` with name, start and end time (ISO 8601 with offset), `eventStatus`, `location` as `VirtualLocation` with the watch URL, `performer` as `MusicGroup` or `Person` for each artist.
- Artist pages: `MusicGroup` or `Person`.
- Blog posts: `Article` with author, dates and image.
- Calendar: `Event` entries for the next scheduled shows.
- Breadcrumbs: `BreadcrumbList` on every page below the home page.
- Structured data must match the visible page. Never mark up a battle that is not on the page.

## 5. Files at the site root (both hosts)

- `/robots.txt`: allow all public pages, disallow admin, API write routes and wallet or flow steps, and name the sitemap. Do not block AI crawlers that Candy wants reading the site.
- `/sitemap.xml`: every public page and every public battle, artist and blog URL, with `lastmod`.
- `/llms.txt`: a short plain-language map of the site for LLMs and agents: what WaveWarZ is, the rules (three-factor result, fee split, paid automatically), the main pages with one line each, the public API docs (`https://wavewarz.info/api-docs`) and the MCP endpoint.
- `/site.webmanifest`, `/favicon.ico` and the icons from section 1.
- A friendly 404 page in the brand look that returns a real 404 status.

## 6. Readable by LLMs and agents

- Content is in the server-rendered HTML. A page that renders its headline, copy, stats and battle list only after JavaScript runs is invisible to most crawlers and agents. Render the page shell and the real text on the server (or prerender), and let JavaScript enhance it.
- Live numbers (pools, timers) may update by JavaScript, but ship the last known real values in the HTML.
- Plain language and the real names of things; no copy that exists only as an image.
- Tables for tabular data (`<table>` with `<th scope>`), lists for lists.
- Public data has a documented API and an MCP endpoint (already live on wavewarz.info); link to them from the footer and `llms.txt`.

## 7. Audit, 2026-12-13

Prototype pages (this handoff), measured from the files:

| Page | Title | Canonical | og:url | og:image | h1 | alt | lang | JSON-LD |
|---|---|---|---|---|---|---|---|---|
| `index-v2.html` | yes | missing | missing | points at `wavewarz.info/share/wavewarz-com-og.jpg` (wrong host, no size or alt) | 1 | all 31 images | yes | none |
| `battle.html` | "Battle \| WaveWarz" (generic) | missing | missing | same | **0 in static HTML** | all 6 | yes | none |
| `audius-search.html` | yes | missing | missing | same | 1 | all 9 | **missing** | none |
| `quick-battles.html` | yes | missing | missing | same | 1 | all 8 | yes | none |

None of the four has a `robots` meta, `theme-color`, `og:image:width/height/alt`, `twitter:image:alt` or structured data. All four link the correct new favicon set.

Live sites:

| Site / page | Findings |
|---|---|
| wavewarz.info (home, calendar, leaderboards, wavid) | Icons are linked (but the Statz app's `src/app/icon.png` is the older flat wave, to be replaced). **Canonical is `https://wavewarz.info` on every page checked, including `/calendar`, `/leaderboards` and `/wavid`: each subpage tells search engines it is the homepage.** `og:image` is `og-image.jpg` on most pages and a generated card on the home page: confirm both are the new brand look. JSON-LD present, one h1, all images have alt, `robots.txt`, `sitemap.xml` and `llms.txt` exist. |
| www.wavewarz.com (today's site) | Title "WaveWarZ Music Battles" (capital Z in a title: should be WaveWarz). No canonical, no `og:url`. `og:image` and the icons point at an old logo PNG (`/images/battles/WaveWarZLogoFinal.PNG`), not the new favicon set. **No h1 in the server HTML** (the page is rendered by JavaScript). No JSON-LD. `robots.txt` exists; **`sitemap.xml` and `llms.txt` return 404.** |

## 8. Per-page targets for the redesigned wavewarz.com

| Route | Title | Canonical | Share image |
|---|---|---|---|
| `/` | WaveWarz Music Battles: watch live, artists get paid | `https://www.wavewarz.com/` | home card, 1200 x 630 |
| `/quick-battles` | Quick Battlez queue \| WaveWarz | `https://www.wavewarz.com/quick-battles` | queue card |
| `/audius/search` | Build your battle \| WaveWarz | `https://www.wavewarz.com/audius/search` | setup card |
| `/v2/battles/[battleId]` | Song A vs Song B \| WaveWarz (real song names) | its own URL | generated card with both songs and Wave IDs |

`/audius/connect`, wallet steps and any admin or checkout step are `noindex`.

## 9. Checklist before a page ships

1. Title, description, canonical, `og:url`, OG and Twitter tags, image 1200 x 630 on the page's own host.
2. One h1, ordered headings, landmarks, alt on every image, labels on icon buttons.
3. Content visible in the server HTML with JavaScript off.
4. JSON-LD valid and matching the page.
5. In `sitemap.xml`; `noindex` pages are not.
6. New favicon set linked; no old logo or icon anywhere.
7. Colors, type and components from `DESIGN.md`; capital Z rule applied.
8. Preview by pasting the URL into X, Discord and iMessage and re-scrape if the image does not update.
