-- Add poster_url to tournaments + tournament_photos & tournament_videos tables
alter table public.tournaments
  add column if not exists poster_url text;

create table if not exists public.tournament_photos (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  image_url text not null,
  caption text,
  created_at timestamptz not null default now()
);

create index if not exists idx_tournament_photos_tournament
  on public.tournament_photos(tournament_id, created_at desc);

alter table public.tournament_photos enable row level security;

create policy "Public can read tournament photos"
  on public.tournament_photos for select using (true);

create policy "Tournament owner can manage tournament photos"
  on public.tournament_photos for all
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.owner_id = auth.uid()
    )
  );

create table if not exists public.tournament_videos (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  youtube_url text not null,
  title text,
  created_at timestamptz not null default now()
);

create index if not exists idx_tournament_videos_tournament
  on public.tournament_videos(tournament_id, created_at desc);

alter table public.tournament_videos enable row level security;

create policy "Public can read tournament videos"
  on public.tournament_videos for select using (true);

create policy "Tournament owner can manage tournament videos"
  on public.tournament_videos for all
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.owner_id = auth.uid()
    )
  );
