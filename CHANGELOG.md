# WaveWarZ Intelligence — site changelog

Changes to wavewarz.info that visitors or the team can see: pages, routes, embedded
tools, the calendar. Newest first.

Changes to what the public API returns are logged separately in
[`docs/API-CHANGELOG.md`](docs/API-CHANGELOG.md) (rendered at
wavewarz.info/api-docs/changelog), so a number moving under an API user is never
buried here.

**Entry shape:** date · area · what changed · PR.

---

## 2027-01-02

**Small Audius and Spotify logos on the music.** Song charts, the Battles feed, battle
pages and artist pages show a logo for each place the music plays, in place of the words
"on Audius". 134 battle songs open on the exact Spotify track. Other songs by those
artists open the artist's Spotify page, and songs with no Spotify match show Audius only.
Getting Started uses logos too, and links the playlist with all the WaveWarZ artists.

**Donate button out of the footer for now.** It comes back when donations are connected.
The page itself now says "Donations open soon" with the button off.

## 2026-12-31

**Ties count as ties.** A Quick Battle where no song reached 2 of 3 no longer gives one
song a win and the other a loss. Battle cards, battle pages, share cards, song charts and
artist pages say "Tie". When DJ Wavy has no pick, the bigger pool wins. Win rate only
counts battles that had a winner, and ties do not end a streak. Battles before July 22,
2026 are unchanged.

**Album art loads again.** 17% of saved covers pointed at Audius servers that are down.
Every cover now comes from a server that has all of them, with a second one to fall back
on, and the song charts no longer lose covers past the first 1,000 songs.

**January 10 event page.** New page `/jan10` for AI vs HumanZ: the moving flyer, a
countdown, reminder buttons, how to take part with the how-to video, the two sides and
the road to the battle. It switches to the live stream at 7 PM EST on January 10 and to
the replay afterward. Hidden until `JAN10_PAGE_LIVE=1` is set for Production. The radio
bar does not show on this page. The battle is also on the calendar and featured on the
overview page.

2026-12-17 · Menu, readability and admin · Schedule in the menu opens `/calendar` (the separate Calendar chip is gone), the Voter guide chip is gone from the Statz bar (the page stays at `/voter-guide` and is linked from Guides), and the Statz bar now stays pinned under the menu while you scroll. Text on every page now sits on a soft shade in the background strands so a moving line never runs through words. The home page schedule and upcoming events sections end in a View the full calendar button. Admin colors and the login field follow the design system. PR #53.

2026-12-15 · Pages and shared look · `/tutorials` (Guides), `/onboarding` (Getting started), `/arena` (Build your own arena) and `/share-module` (the share card) now exist on this site; the redesigned wavewarz.com links to them. Song covers on the Battles feed, the artist page, claim cards and rank lists are the shared platinum CD (jewel case, platinum disc, Wave ID behind it), the same as wavewarz.com. The footer has the platinum Donate to WaveWarZ button on every page. The Statz link goes to Leaderboards, as on wavewarz.com. · branch `candy/info-unify-2026-12-15`

## 2026-11-16

**Wave ID studio updated to Quan's Nov 4 version (WavID #12).** On a Wave ID card
(`/wavid/card/<handle>`), the ID is now the full picture on a grid background. Hovering,
holding a finger on it, or tabbing to it reveals callouts tied to the parts of the ID:
a song and its Quick Battle volume and record on a band, battle activity on a node, and
win ratio on a cavity. The artist's handle and picture sit at the bottom left. The
stream strip is labeled host-supplied and shows no made-up number.
**Public calendar and WaveZStation routes.** `GET /api/public/calendar` returns the
same schedule as the calendar page (weekly shows plus upcoming dated events), and
`GET /api/public/wavezstation` passes through the song drops from wavezstation.com.
Both are for the redesigned wavewarz.com homepage, which was reading saved snapshots
until now. Both are documented at /api-docs.

**Site forms and an admin inbox.** New route `POST /api/public/forms` takes the five
forms on the redesigned homepage: Featured Battle application (replaces the Tally form),
sponsorship, support, feedback and Sunday battle reminders. Submissions are stored in a
new `form_submissions` table (migration 007, service-role only) and listed at
`/admin/inbox`, newest first, with a filter per form. The route is write-only, limited
to five submissions an hour per visitor, and keeps a phone number only when the person
ticked the box agreeing to be texted. Nothing is emailed or texted yet: there is no
email or SMS provider connected, so the inbox is where submissions are read.

## 2026-11-11

**Voter Guide: now for the November 15 battle.** The guide was still written for the
October 18 battle. Date, time (7:00 PM EST), matchup (S.R. Chappell vs Retrospect)
and the "Follow the battle on X" link are updated, and the event is called "WaveWarZ
Music Battle" instead of "Community Music Battle". The date is written into the
guide's text, so it needs updating again after each battle.

## 2026-11-03

**WAVE ID: cards for every roster artist.** Studio updated to upstream 08f67aa. A card
at `/wavid/card/<handle>` now looks the artist up in the live WaveWarZ roster, so any
birth-eligible artist gets their art and wave-code, not just the four fixture artists
(for example `oxquan` maps to `_0xQuan`). Identity kits also include the card face.

**Blog.** New `/blog` page lists the WaveWarZ Paragraph posts (paragraph.com/@wavewarz),
newest first; each card opens the post on Paragraph. New posts appear on their own
within about 10 minutes. "Blog" added to the top nav and the sitemap. (#22)

**Homepage: featured event and Platform Stats moved to the top.** Both sections now sit
directly under the title row, ahead of "What Is WaveWarZ", Meet DJ Wavy and
"What You'll Find Here". (#21)

**Calendar: standing weekly shows.** The calendar now lists the recurring shows on every
matching day for the next 26 weeks, and an "Every Week" card shows the schedule
at a glance. Times are Eastern (ET). No end time is shown because the shows run for
hours.
- WaveWarZ X Space: Mon-Fri, 11:00 AM ET
- Quick Battlez (X Space + livestream): Mon, Wed, Fri, 9:00 PM ET
- MythicGodz & DJ Candy (music and discussion, X Space): Tue, Thu, 9:00 PM ET

The shows live in `src/lib/weekly-schedule.ts`, because `calendar_events` stores one
row per date. They do not crowd "Up Next", which still lists one-off events (Main
Events, community battles) from the admin calendar. Link on each is x.com/wavewarz.

**Admin: flyer uploads up to 4 MB.** Uploading a calendar flyer over 1 MB failed with
"Body exceeded 1 MB limit". The limit is now 4 MB (Vercel's own cap is 4.5 MB).
**Legal: User Data Deletion page.** New `/data-deletion` page (what can be deleted, how
to ask, the 30-day window, how to remove the app in Facebook and Instagram, what
cannot be erased onchain). Privacy and Terms now cover Facebook, Instagram and
Threads; Privacy is dated October 2026; the page is in the sitemap. (#17)

**WAVE ID: embed fits its content.** `/wavid` no longer cuts the studio off at a fixed
height. The frame sizes itself to the studio's content (minimum 720px) and follows
tab changes and window resizes. (#19)

**WAVE ID: studio updated to upstream f58f875.** The embedded WavID Browser Studio
is rebuilt from Quan's latest. New: wave-code woven into card artwork, card scanning,
and the live battle panel. (#18)

**WAVE ID: card and scan links.** `/wavid/card/<audiusHandle>` and `/wavid/scan` now open
the matching studio screens (temporary 307 redirects), so the URL printed on a
card works. Card artwork exists only for the four fixture artists for now; other
handles show the Audius profile link. `/events` redirects to `/benefits`. (#18)
