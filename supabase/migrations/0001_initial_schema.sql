-- CricSric Full Schema Migration (from docs/fields.md)
-- Includes: profiles, tournaments, venues, teams, players, officials,
-- sponsors, matches, match_squads, innings, balls, private PII tables,
-- foreign keys, check constraints, indexes, and RLS policies.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES (private to owner; phone never public)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- ============================================================================
-- 2. TOURNAMENTS
-- ============================================================================
create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  short_name text not null,
  slug text not null unique,
  logo_url text,
  banner_url text,
  description text,
  season text,
  category text not null default 'open'
    check (category in ('open', 'corporate', 'school', 'college', 'club', 'gully')),
  gender text not null default 'men'
    check (gender in ('men', 'women', 'mixed')),
  age_group text,
  visibility text not null default 'public'
    check (visibility in ('public', 'unlisted')),
  status text not null default 'draft'
    check (status in ('draft', 'upcoming', 'live', 'completed')),
  organising_body text,
  co_organiser text,
  start_date date not null,
  end_date date not null,
  registration_deadline date,
  city text not null,
  state text,
  country text not null default 'India',
  timezone text not null default 'Asia/Kolkata',
  format_type text not null default 'league'
    check (format_type in ('league', 'knockout', 'league_plus_knockout', 'groups')),
  team_count int not null default 8 check (team_count >= 2),
  round_robin text default 'single' check (round_robin in ('single', 'double')),
  playoff_style text default 'semis_and_final'
    check (playoff_style in ('semis_and_final', 'ipl_playoffs')),
  default_overs int not null default 20 check (default_overs > 0),
  balls_per_over int not null default 6 check (balls_per_over in (4, 5, 6, 8)),
  players_per_side int not null default 11 check (players_per_side between 2 and 15),
  wide_runs int not null default 1 check (wide_runs >= 0),
  no_ball_runs int not null default 1 check (no_ball_runs >= 0),
  free_hit boolean not null default true,
  last_man_stands boolean not null default false,
  super_over_on_tie boolean not null default true,
  impact_player boolean not null default false,
  ball_type text not null default 'leather'
    check (ball_type in ('leather', 'tennis', 'tape')),
  points_win int not null default 2,
  points_loss int not null default 0,
  points_tie int not null default 1,
  points_nr int not null default 1,
  terms_accepted boolean not null default false,
  created_at timestamptz not null default now(),
  constraint tournaments_dates_check check (end_date >= start_date)
);

create index idx_tournaments_owner on public.tournaments(owner_id);
create index idx_tournaments_status on public.tournaments(status);

alter table public.tournaments enable row level security;

create policy "Public can read public or unlisted tournaments"
  on public.tournaments for select
  using (visibility in ('public', 'unlisted') or auth.uid() = owner_id);

create policy "Owner can insert tournaments"
  on public.tournaments for insert
  with check (auth.uid() = owner_id);

create policy "Owner can update tournaments"
  on public.tournaments for update
  using (auth.uid() = owner_id);

create policy "Owner can delete tournaments"
  on public.tournaments for delete
  using (auth.uid() = owner_id);

-- ============================================================================
-- 3. VENUES
-- ============================================================================
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name text not null,
  address text,
  city text,
  map_link text,
  capacity int check (capacity is null or capacity > 0),
  pitch_type text,
  floodlights boolean not null default false,
  boundary_length_m int check (boundary_length_m is null or boundary_length_m > 0),
  end_names text,
  created_at timestamptz not null default now()
);

create index idx_venues_tournament on public.venues(tournament_id);

alter table public.venues enable row level security;

create policy "Public can read venues"
  on public.venues for select using (true);

create policy "Tournament owner can manage venues"
  on public.venues for all
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 4. TEAMS
-- ============================================================================
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name text not null,
  short_code text not null check (char_length(short_code) between 2 and 5),
  logo_url text,
  primary_color text not null default '#10b981',
  secondary_color text not null default '#0f172a',
  group_name text,
  home_venue_id uuid references public.venues(id) on delete set null,
  owner_name text,
  coach_name text,
  manager_name text,
  created_at timestamptz not null default now()
);

create index idx_teams_tournament on public.teams(tournament_id);

alter table public.teams enable row level security;

create policy "Public can read teams"
  on public.teams for select using (true);

create policy "Tournament owner can manage teams"
  on public.teams for all
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 5. PLAYERS + PRIVATE PII TABLE
-- ============================================================================
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  name text not null,
  photo_url text,
  jersey_number int check (jersey_number is null or jersey_number between 0 and 999),
  role text not null default 'batter'
    check (role in ('batter', 'bowler', 'all-rounder', 'wicketkeeper')),
  batting_hand text check (batting_hand is null or batting_hand in ('right', 'left')),
  bowling_style text,
  is_captain boolean not null default false,
  is_vice_captain boolean not null default false,
  is_keeper boolean not null default false,
  is_overseas boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_players_team on public.players(team_id);

alter table public.players enable row level security;

create policy "Public can read players"
  on public.players for select using (true);

create policy "Tournament owner can manage players"
  on public.players for all
  using (
    exists (
      select 1 from public.teams tm
      join public.tournaments t on t.id = tm.tournament_id
      where tm.id = team_id and t.owner_id = auth.uid()
    )
  );

create table if not exists public.player_private (
  player_id uuid primary key references public.players(id) on delete cascade,
  phone text,
  date_of_birth date
);

alter table public.player_private enable row level security;

create policy "Only tournament owner can read or write player PII"
  on public.player_private for all
  using (
    exists (
      select 1 from public.players p
      join public.teams tm on tm.id = p.team_id
      join public.tournaments t on t.id = tm.tournament_id
      where p.id = player_id and t.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 6. OFFICIALS + PRIVATE PII TABLE
-- ============================================================================
create table if not exists public.officials (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name text not null,
  role text not null
    check (role in ('umpire', 'third_umpire', 'referee', 'scorer', 'commentator')),
  photo_url text,
  created_at timestamptz not null default now()
);

create index idx_officials_tournament on public.officials(tournament_id);

alter table public.officials enable row level security;

create policy "Public can read officials"
  on public.officials for select using (true);

create policy "Tournament owner can manage officials"
  on public.officials for all
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.owner_id = auth.uid()
    )
  );

create table if not exists public.official_private (
  official_id uuid primary key references public.officials(id) on delete cascade,
  phone text
);

alter table public.official_private enable row level security;

create policy "Only tournament owner can read or write official PII"
  on public.official_private for all
  using (
    exists (
      select 1 from public.officials o
      join public.tournaments t on t.id = o.tournament_id
      where o.id = official_id and t.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 7. SPONSORS
-- ============================================================================
create table if not exists public.sponsors (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name text not null,
  logo_url text not null,
  tier text not null default 'partner'
    check (tier in ('title', 'co-sponsor', 'associate', 'partner')),
  website text,
  overlay_placement text,
  rotation_seconds int not null default 10 check (rotation_seconds > 0),
  created_at timestamptz not null default now()
);

create index idx_sponsors_tournament on public.sponsors(tournament_id);

alter table public.sponsors enable row level security;

create policy "Public can read sponsors"
  on public.sponsors for select using (true);

create policy "Tournament owner can manage sponsors"
  on public.sponsors for all
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 8. MATCHES
-- ============================================================================
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  match_number int,
  stage text not null default 'league'
    check (stage in ('league', 'quarter_final', 'semi_final', 'qualifier', 'eliminator', 'final')),
  group_name text,
  team_a_id uuid not null references public.teams(id),
  team_b_id uuid not null references public.teams(id),
  venue_id uuid references public.venues(id) on delete set null,
  match_date date not null default current_date,
  start_time time,
  overs int not null default 20 check (overs > 0),
  balls_per_over int not null default 6 check (balls_per_over in (4, 5, 6, 8)),
  players_per_side int not null default 11 check (players_per_side between 2 and 15),
  toss_winner_id uuid references public.teams(id),
  toss_decision text check (toss_decision is null or toss_decision in ('bat', 'bowl')),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'live', 'innings_break', 'delayed', 'stopped', 'completed', 'abandoned')),
  youtube_url text,
  overlay_delay_seconds int not null default 0 check (overlay_delay_seconds >= 0),
  viewer_sync_delay_seconds int not null default 0 check (viewer_sync_delay_seconds >= 0),
  state jsonb,
  result_text text,
  created_at timestamptz not null default now(),
  constraint matches_distinct_teams check (team_a_id <> team_b_id)
);

create index idx_matches_tournament on public.matches(tournament_id);
create index idx_matches_status on public.matches(status);

alter table public.matches enable row level security;

create policy "Public can read matches"
  on public.matches for select using (true);

create policy "Tournament owner can manage matches"
  on public.matches for all
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 9. MATCH SQUADS
-- ============================================================================
create table if not exists public.match_squads (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  is_playing_xi boolean not null default true,
  is_substitute boolean not null default false,
  is_captain boolean not null default false,
  is_keeper boolean not null default false,
  unique (match_id, player_id)
);

create index idx_match_squads_match on public.match_squads(match_id);

alter table public.match_squads enable row level security;

create policy "Public can read match squads"
  on public.match_squads for select using (true);

create policy "Tournament owner can manage match squads"
  on public.match_squads for all
  using (
    exists (
      select 1 from public.matches m
      join public.tournaments t on t.id = m.tournament_id
      where m.id = match_id and t.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 10. INNINGS
-- ============================================================================
create table if not exists public.innings (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  innings_number int not null check (innings_number in (1, 2)),
  batting_team_id uuid not null references public.teams(id),
  bowling_team_id uuid not null references public.teams(id),
  runs int not null default 0 check (runs >= 0),
  wickets int not null default 0 check (wickets >= 0),
  legal_balls int not null default 0 check (legal_balls >= 0),
  target int,
  is_completed boolean not null default false,
  unique (match_id, innings_number)
);

create index idx_innings_match on public.innings(match_id);

alter table public.innings enable row level security;

create policy "Public can read innings"
  on public.innings for select using (true);

create policy "Tournament owner can manage innings"
  on public.innings for all
  using (
    exists (
      select 1 from public.matches m
      join public.tournaments t on t.id = m.tournament_id
      where m.id = match_id and t.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- 11. BALLS
-- ============================================================================
create table if not exists public.balls (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  innings_id uuid references public.innings(id) on delete cascade,
  innings int not null check (innings in (1, 2)),
  ball_order int not null check (ball_order > 0),
  payload jsonb not null,
  commentary text,
  created_at timestamptz not null default now(),
  unique (match_id, innings, ball_order)
);

create index idx_balls_match_order on public.balls(match_id, innings, ball_order);

alter table public.balls enable row level security;

create policy "Public can read balls"
  on public.balls for select using (true);

create policy "Tournament owner can manage balls"
  on public.balls for all
  using (
    exists (
      select 1 from public.matches m
      join public.tournaments t on t.id = m.tournament_id
      where m.id = match_id and t.owner_id = auth.uid()
    )
  );

-- Enable Realtime on matches and balls
alter publication supabase_realtime add table public.matches;
alter publication supabase_realtime add table public.balls;
