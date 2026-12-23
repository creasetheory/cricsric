-- News and media table for tournaments
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  title text not null,
  image_url text,
  video_url text,
  body text,
  published_at timestamptz not null default now()
);

create index idx_news_tournament on public.news(tournament_id, published_at desc);

alter table public.news enable row level security;

create policy "Public can read news"
  on public.news for select using (true);

create policy "Tournament owner can manage news"
  on public.news for all
  using (
    exists (
      select 1 from public.tournaments t
      where t.id = tournament_id and t.owner_id = auth.uid()
    )
  );
