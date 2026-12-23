-- CricSric Day-One Supabase Schema
-- Run this in your Supabase SQL Editor

create extension if not exists "pgcrypto";

-- Profiles (phone is private, never exposed publicly)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  created_at timestamptz default now()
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

-- Tournaments
create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  short_name text not null,
  venue text,
  city text,
  start_date date not null,
  end_date date not null,
  overs int not null default 20,
  status text not null default 'upcoming',
  created_at timestamptz default now()
);

alter table public.tournaments enable row level security;

create policy "Public can read tournaments"
  on public.tournaments for select
  using (true);

create policy "Owner can insert tournaments"
  on public.tournaments for insert
  with check (auth.uid() = owner_id);

create policy "Owner can update tournaments"
  on public.tournaments for update
  using (auth.uid() = owner_id);

-- Teams
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  short_code text not null,
  primary_color text default '#10b981',
  created_at timestamptz default now()
);

alter table public.teams enable row level security;

create policy "Public can read teams"
  on public.teams for select
  using (true);

create policy "Owner can manage teams"
  on public.teams for all
  using (auth.uid() = owner_id);

-- Players
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'batter',
  created_at timestamptz default now()
);

alter table public.players enable row level security;

create policy "Public can read players"
  on public.players for select
  using (true);

create policy "Owner can manage players"
  on public.players for all
  using (auth.uid() = owner_id);

-- Matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  team_a_id uuid not null references public.teams(id),
  team_b_id uuid not null references public.teams(id),
  venue text,
  overs int not null default 20,
  toss_winner_id uuid references public.teams(id),
  toss_decision text,
  status text not null default 'scheduled',
  youtube_url text,
  state jsonb,
  created_at timestamptz default now()
);

alter table public.matches enable row level security;

create policy "Public can read matches"
  on public.matches for select
  using (true);

create policy "Owner can manage matches"
  on public.matches for all
  using (auth.uid() = owner_id);

-- Balls
create table if not exists public.balls (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  innings int not null,
  ball_order int not null,
  payload jsonb not null,
  commentary text,
  created_at timestamptz default now()
);

alter table public.balls enable row level security;

create policy "Public can read balls"
  on public.balls for select
  using (true);

create policy "Owner can manage balls"
  on public.balls for all
  using (auth.uid() = owner_id);

-- Enable Realtime on matches and balls
alter publication supabase_realtime add table public.matches;
alter publication supabase_realtime add table public.balls;
