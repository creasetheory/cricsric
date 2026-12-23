-- Seed data: 1 tournament, 1 venue, 2 teams of 11 players each, and 1 match.
-- Note: Replace the owner_id UUID with a real auth.users UUID when running in Supabase.

do $$
declare
  v_owner_id uuid;
  v_tournament_id uuid := gen_random_uuid();
  v_venue_id uuid := gen_random_uuid();
  v_team_a_id uuid := gen_random_uuid();
  v_team_b_id uuid := gen_random_uuid();
  v_match_id uuid := gen_random_uuid();
begin
  select id into v_owner_id from auth.users limit 1;
  if v_owner_id is null then
    raise exception 'No user found in auth.users. Sign in to the app once first, then re-run seed.sql.';
  end if;
  insert into public.tournaments (
    id, owner_id, name, short_name, slug, start_date, end_date, city, status, terms_accepted
  ) values (
    v_tournament_id, v_owner_id, 'CricSric Premier League', 'CSPL', 'cspl-2026',
    current_date, current_date + 7, 'Bengaluru', 'live', true
  );

  insert into public.venues (id, tournament_id, name, city, floodlights)
  values (v_venue_id, v_tournament_id, 'Chinnaswamy Practice Ground', 'Bengaluru', true);

  insert into public.teams (id, tournament_id, name, short_code, primary_color)
  values
    (v_team_a_id, v_tournament_id, 'Bengaluru Strikers', 'BLR', '#10b981'),
    (v_team_b_id, v_tournament_id, 'Mumbai Mavericks', 'MUM', '#3b82f6');

  -- 11 players for Team A
  insert into public.players (team_id, name, jersey_number, role, is_captain, is_keeper) values
    (v_team_a_id, 'Aarav Sharma', 7, 'batter', true, false),
    (v_team_a_id, 'Rohan Verma', 18, 'batter', false, false),
    (v_team_a_id, 'Vikram Nair', 1, 'wicketkeeper', false, true),
    (v_team_a_id, 'Karthik Rao', 12, 'all-rounder', false, false),
    (v_team_a_id, 'Siddharth Patel', 23, 'batter', false, false),
    (v_team_a_id, 'Arjun Mehta', 45, 'all-rounder', false, false),
    (v_team_a_id, 'Nikhil Joshi', 9, 'bowler', false, false),
    (v_team_a_id, 'Pranav Kulkarni', 14, 'bowler', false, false),
    (v_team_a_id, 'Deepak Yadav', 33, 'bowler', false, false),
    (v_team_a_id, 'Varun Shetty', 99, 'bowler', false, false),
    (v_team_a_id, 'Harsh Desai', 11, 'all-rounder', false, false);

  -- 11 players for Team B
  insert into public.players (team_id, name, jersey_number, role, is_captain, is_keeper) values
    (v_team_b_id, 'Karan Malhotra', 10, 'batter', true, false),
    (v_team_b_id, 'Aditya Iyer', 17, 'batter', false, false),
    (v_team_b_id, 'Rishabh Kapoor', 77, 'wicketkeeper', false, true),
    (v_team_b_id, 'Manish Tiwari', 5, 'all-rounder', false, false),
    (v_team_b_id, 'Suresh Menon', 21, 'batter', false, false),
    (v_team_b_id, 'Yashwant Singh', 8, 'all-rounder', false, false),
    (v_team_b_id, 'Ankit Chawla', 19, 'bowler', false, false),
    (v_team_b_id, 'Mohit Bansal', 24, 'bowler', false, false),
    (v_team_b_id, 'Tarun Gill', 55, 'bowler', false, false),
    (v_team_b_id, 'Gaurav Saxena', 66, 'bowler', false, false),
    (v_team_b_id, 'Nitin Chauhan', 88, 'all-rounder', false, false);

  insert into public.matches (
    id, tournament_id, match_number, stage, team_a_id, team_b_id, venue_id, overs, status
  ) values (
    v_match_id, v_tournament_id, 1, 'league', v_team_a_id, v_team_b_id, v_venue_id, 20, 'scheduled'
  );
end $$;
