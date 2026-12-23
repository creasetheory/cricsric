# CricSric: one-day build plan (web app)

A working web demo in about 12 focused hours (07:00 to 19:00). The mobile app comes later. This assumes you code with an AI assistant and create all accounts the night before.

## Scope

| Area | In today's build | Later |
| --- | --- | --- |
| Tournaments | Create tournament, teams, players, fixtures, venue | Officials, sponsors, points table, net run rate |
| Scoring | Runs, wides, no-balls, byes, wickets, undo, two innings | DLS, super over, offline scoring |
| Screens | Landing, full match, commentary, OBS overlay, stadium screen | Extra themes |
| Animations | Four, six, wicket, new batter | Full graphics package |
| Mobile | Web pages that fit a phone screen | Expo app, push alerts, store release |
| Login | Google sign-in for the manager (name, phone) | Extra scorer roles |

`FIELDS.md` and `RULES.md` describe the full product. On day one, build only what the "In today's build" column lists.

## Architecture

- One Next.js project on Vercel holds the website, the API and every broadcast screen.
- Supabase provides the database, Google sign-in and Realtime.
- Flow: scorer console -> Next.js server -> Supabase -> overlay, match, commentary and stadium screens.
- Gemini is called from the server only.
- Stack: latest Next.js (App Router), TypeScript, Tailwind CSS, Motion.
- Types and the `applyBall` scoring function sit in `src/core`, so an Expo app can reuse them later.

## Screens

| Screen | Route | Shows |
| --- | --- | --- |
| Landing | `/` | All tournaments and live matches |
| Manager and scorer | `/admin`, `/score/[id]` | Setup forms and ball-by-ball keypad (signed in) |
| Full match | `/match/[id]` | YouTube player, score, batters, bowler, over strip, scorecard |
| Commentary | `/commentary/[id]` | Stats panels and Hinglish commentary feed |
| OBS overlay | `/overlay/[id]` | Transparent 1920x1080 score bug and animations |
| Stadium screen | `/stadium/[id]` | Large score, batters, target and required rate |

## Data model

| Table | Key fields |
| --- | --- |
| `profiles` | user id, name, phone |
| `tournaments` | owner, name, venue, dates |
| `teams`, `players` | tournament, team, name, role |
| `matches` | teams, overs, toss, status, YouTube link, state (JSON snapshot) |
| `balls` | match, innings, over, ball, striker, bowler, runs, extra, wicket, commentary |

Every ball is one row in `balls`. `applyBall` rebuilds `matches.state`, and undo deletes the last row and replays the rest. Anyone can read public match data, only the owner can write it, and phone numbers are never public.

## Low latency

Aim for under half a second from the scorer's tap to the overlay. Zero delay is not possible over the internet.

- Send the score first and the commentary line afterwards.
- Add `/overlay/[id]` as an OBS browser source, so OBS merges it with the camera before upload.
- Send the whole snapshot in each message, animate only `transform` and `opacity`, and refetch after a reconnect.
- If the graphic beats the camera picture, add a 0 to 3 second overlay delay.
- The YouTube picture runs behind, so give the match page a viewer sync delay.

## Schedule

| Time | Build | Done when |
| --- | --- | --- |
| 07:00 to 08:00 | Repo, Next.js, Supabase tables and security rules, first deploy | The site is online |
| 08:00 to 09:30 | Google sign-in, manager profile, tournament, team and fixture forms | A match can be created |
| 09:30 to 12:00 | `applyBall`, its tests, scorer keypad, undo | A full over with extras and a wicket adds up |
| 12:00 to 13:00 | Realtime broadcast and full match page with YouTube | A second phone updates on each tap |
| 13:00 to 13:30 | Lunch | |
| 13:30 to 15:30 | OBS overlay and four animations | It runs over video in OBS |
| 15:30 to 17:00 | Gemini route, fallback lines, commentary and stats screen | Each ball gets a Hinglish line |
| 17:00 to 18:00 | Stadium screen and phone layouts | Every page reads well on a phone |
| 18:00 to 19:00 | Full test: score a 2-over match while streaming, time the delay | No wrong totals, overlay updates within half a second |

If you are behind at 15:30, ship commentary with ready-made lines. If behind at 17:00, skip the stadium screen.

## Night-before checklist

- [ ] GitHub, Vercel and Supabase accounts
- [ ] Google Cloud OAuth client, added to Supabase Auth
- [ ] Gemini API key from Google AI Studio (check the rate limit; free-tier data is used to improve Google's products)
- [ ] Node.js LTS, a code editor and an AI coding assistant
- [ ] OBS installed, YouTube live streaming enabled (first activation can take about a day)
- [ ] A phone, two team lists and a sample video for testing

## Risks

| Risk | Fallback |
| --- | --- |
| Scoring rules take too long | Support wides, no-balls, byes, run out, bowled and caught first |
| Weak network at the ground | Show a "reconnecting" badge; carry a second SIM hotspot |
| Two people scoring at once | One scorer per match in this version |
| Animations eat the schedule | Ship the score bug first, then four, six and wicket |
