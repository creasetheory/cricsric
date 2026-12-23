# CricSric tournament and match pages

Familiar cricket-score-site structure with CricSric's own design, colours and wording. Show a field only when it has a value. Never show phone numbers or dates of birth.

## 1. Matches page `/matches`

Tabs: Live, Upcoming, Recent. Filters: tournament, date, team, venue, category. Search by team or tournament. Group cards by tournament.

| Card part | Fields |
| --- | --- |
| Header | tournament name, match number, stage, group, format (overs) |
| When and where | date, start time, venue, city |
| Teams | logo, name, short code, score, wickets, overs (each innings) |
| Status | live, upcoming with countdown, toss, innings break, delayed, abandoned, result |
| Live line | target, runs needed, balls left, current and required run rate |
| Result line | winner, margin, super over, player of the match |
| Links | live score, commentary, scorecard, points table |

## 2. Tournament page `/tournaments/[slug]`

**Header:** banner, logo, name, season, status, dates, city, category, gender, age group, format, ball type, organiser, follow or share button.

| Tab | Fields |
| --- | --- |
| Overview | description, format, team and match counts, prize money, trophy, next match, latest result, sponsors, social links, rules PDF |
| Matches | all match cards, filtered by team, stage and status |
| Points table | position, team, played, won, lost, tied, no result, points, net run rate, last 5 results, qualified mark; one table per group |
| Teams | logo, name, short code, captain, coach, owner, home venue, player count |
| Squads | photo, name, jersey number, role, batting hand, bowling style, captain, vice-captain, keeper, overseas |
| Stats | most runs, highest score, best average, best strike rate, most 4s and 6s, most fifties and hundreds, most wickets, best figures, best economy, most catches and stumpings |
| Venues | name, address, map link, capacity, pitch type, floodlights, end names, matches played |
| Officials | name, role, photo, matches |
| News and media | title, image, date, text or video link |
| Sponsors | logo, name, tier, website |

## 3. Match page `/match/[id]`

**Header (all tabs):** teams, scores, overs, status, toss, run rates, target, YouTube player.

| Tab | Fields |
| --- | --- |
| Live | batters (runs, balls, 4s, 6s, strike rate), bowler (overs, maidens, runs, wickets, economy), partnership, last wicket, this over, recent overs, commentary |
| Scorecard | per innings: batter, how out, runs, balls, 4s, 6s, strike rate; extras (wides, no balls, byes, leg byes, penalty); total; did not bat; fall of wickets (score, over, batter); bowling (overs, maidens, runs, wickets, wides, no balls, economy); partnerships |
| Commentary | over.ball, badge, text, over summaries; filters for boundaries and wickets |
| Squads | playing XI, substitutes, impact player, captain, keeper |
| Overs | runs and wickets per over, run graph, run-rate graph |
| Info | match number, stage, date, time, venue, umpires, third umpire, referee, scorer, commentator |
