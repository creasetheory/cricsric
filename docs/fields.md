# CricSric form fields

Fields marked * are required. Split each form into steps and allow saving a draft.

## Tournament setup form

| Step | Fields (type or options, default) |
| --- | --- |
| Basics | name*, short name*, slug* (auto), logo, banner, description, season or year, category (open, corporate, school, college, club, gully), gender (men, women, mixed), age group, visibility (public, unlisted), status (draft, upcoming, live, completed) |
| Manager and organiser | manager name*, phone*, email (from Google), organising body, co-organiser, WhatsApp number |
| Schedule and place | start date*, end date*, registration deadline, city*, state, country (India), timezone (Asia/Kolkata) |
| Format | type* (league, knockout, league plus knockout, groups), team count*, group names, round robin (single, double), playoff style (semis and final, IPL playoffs) |
| Default match rules | overs* (20), balls per over (6), players per side (11), max overs per bowler (auto), powerplay overs, wide runs (1), no-ball runs (1), free hit (on), last man stands (off), super over on tie (on), impact player (off), ball type (leather, tennis, tape) |
| Points | win (2), loss (0), tie (1), no result (1), bonus points (off), tie-breakers in order (points, wins, net run rate, head to head) |
| Venues (repeatable) | name*, address, city, map link, capacity, pitch type, floodlights, boundary length, end names |
| Teams (repeatable) | name*, short code* (3 letters), logo, primary and secondary colour, group, home venue, owner, coach, manager, contact phone |
| Players (per team) | name*, photo, jersey number, role* (batter, bowler, all-rounder, wicketkeeper), batting hand, bowling style, date of birth, phone, captain, vice-captain, keeper, overseas |
| Officials (repeatable) | name*, role (umpire, third umpire, referee, scorer, commentator), phone, photo |
| Sponsors (repeatable) | name*, logo*, tier (title, co-sponsor, associate, partner), website, overlay placement, rotation seconds (10) |
| Money and awards | entry fee, prize for winner and runner-up, individual awards, trophy name |
| Media and links | YouTube channel, Instagram, Facebook, website, rules PDF, terms accepted* |

Keep phone numbers and dates of birth private; public pages never return them.

## Match setup form

Match rules are copied from the tournament and can be changed per match until the first ball.

| Step | Fields (type or options, default) |
| --- | --- |
| Fixture | tournament*, match number, stage (league, quarter-final, semi-final, qualifier, eliminator, final), group, team A*, team B*, title (auto) |
| When and where | date*, start time*, venue*, day or night, reporting time |
| Rules | overs*, balls per over, players per side, max overs per bowler, powerplay overs, fielding limits, wide runs, no-ball runs, free hit, super over, innings break minutes, over-rate limit minutes, ball type and colour |
| Officials | on-field umpires, third umpire, referee, scorer*, commentator |
| Squads | playing XI* for each team, substitutes, impact player options, captain*, wicketkeeper* |
| Toss (on match day) | winner*, decision* (bat, bowl) |
| Innings start | opening striker*, non-striker*, opening bowler* |
| Broadcast | YouTube live URL, overlay theme, team colours, sponsor set, ticker text, overlay delay seconds (0), viewer sync delay seconds, commentary on or off, commentary tone |
| Interruptions | status (scheduled, live, innings break, delayed, stopped, completed, abandoned), reason, revised overs, revised target (typed by the scorer) |
| Result | winner, win type (runs, wickets, super over, awarded, tie, no result), margin, player of the match, best batter, best bowler, notes |

Block the save if both teams are the same, a squad is short, or a player is in both XIs.
