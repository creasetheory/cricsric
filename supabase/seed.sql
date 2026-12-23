-- Rich sample seed for CricSric:
-- 1 tournament, 1 venue, 2 teams of 11 players, officials, sponsors, news, videos,
-- 1 live match (with balls & commentary) + 1 scheduled match (ready for /score/[id]).

do $$
declare
  v_owner_id uuid;
  v_tournament_id uuid := gen_random_uuid();
  v_venue_id uuid := gen_random_uuid();
  v_team_a_id uuid := gen_random_uuid();
  v_team_b_id uuid := gen_random_uuid();
  v_live_match_id uuid := gen_random_uuid();
  v_sched_match_id uuid := gen_random_uuid();
begin
  select id into v_owner_id from auth.users limit 1;
  if v_owner_id is null then
    raise exception 'No user found in auth.users. Sign in to the app once first, then re-run seed.sql.';
  end if;

  insert into public.tournaments (
    id, owner_id, name, short_name, slug, start_date, end_date, city, status,
    organising_body, description, terms_accepted
  ) values (
    v_tournament_id, v_owner_id, 'CricSric Premier League', 'CSPL', 'cspl-2026',
    current_date, current_date + 7, 'Bengaluru', 'live',
    'CricSric Sports', 'Premier T20 tournament featuring top city clubs with live broadcast overlays.', true
  );

  insert into public.venues (id, tournament_id, name, city, floodlights, capacity)
  values (v_venue_id, v_tournament_id, 'Chinnaswamy Practice Ground', 'Bengaluru', true, 5000);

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

  insert into public.officials (tournament_id, name, role) values
    (v_tournament_id, 'Rajeshwar Rao', 'umpire'),
    (v_tournament_id, 'Sandeep Kulkarni', 'scorer');

  insert into public.sponsors (tournament_id, name, logo_url, tier) values
    (v_tournament_id, 'CricSric Energy', 'https://placehold.co/200x80/10b981/090d16?text=CricSric', 'title');

  insert into public.news (tournament_id, title, body) values
    (v_tournament_id, 'CSPL 2026 Kicks Off in Bengaluru', 'Bengaluru Strikers and Mumbai Mavericks open the tournament under floodlights.');

  insert into public.tournament_videos (tournament_id, youtube_url, title) values
    (v_tournament_id, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'CSPL 2026 Opening Ceremony Highlights');

  -- Match 1: Live match with initial state & 3 sample balls
  insert into public.matches (
    id, tournament_id, match_number, stage, team_a_id, team_b_id, venue_id, overs, status, state
  ) values (
    v_live_match_id, v_tournament_id, 1, 'league', v_team_a_id, v_team_b_id, v_venue_id, 20, 'live',
    jsonb_build_object(
      'matchId', v_live_match_id,
      'status', 'live',
      'currentInnings', 1,
      'rules', jsonb_build_object('overs', 20, 'ballsPerOver', 6, 'playersPerSide', 11, 'wideRuns', 1, 'noBallRuns', 1, 'freeHit', true, 'lastManStands', false),
      'innings1', jsonb_build_object(
        'inningsNumber', 1,
        'battingTeamId', v_team_a_id,
        'bowlingTeamId', v_team_b_id,
        'runs', 11,
        'wickets', 0,
        'legalBalls', 3,
        'extras', jsonb_build_object('wides', 0, 'noBalls', 0, 'byes', 0, 'legByes', 0, 'penalty', 0),
        'strikerId', 'Aarav Sharma',
        'nonStrikerId', 'Rohan Verma',
        'bowlerId', 'Ankit Chawla',
        'freeHit', false,
        'isCompleted', false,
        'batters', jsonb_build_object(
          'Aarav Sharma', jsonb_build_object('playerId', 'Aarav Sharma', 'runs', 10, 'balls', 2, 'fours', 1, 'sixes', 1, 'isOut', false),
          'Rohan Verma', jsonb_build_object('playerId', 'Rohan Verma', 'runs', 1, 'balls', 1, 'fours', 0, 'sixes', 0, 'isOut', false)
        ),
        'bowlers', jsonb_build_object(
          'Ankit Chawla', jsonb_build_object('playerId', 'Ankit Chawla', 'legalBalls', 3, 'maidens', 0, 'runsConceded', 11, 'wickets', 0)
        ),
        'currentOverBalls', jsonb_build_array('4', '6', '1'),
        'recentBalls', jsonb_build_array()
      ),
      'innings2', null
    )
  );

  insert into public.balls (match_id, innings, ball_order, payload, commentary) values
    (v_live_match_id, 1, 1, '{"overBall":"0.1","runsBat":4,"boundary":4,"strikerId":"Aarav Sharma","bowlerId":"Ankit Chawla"}'::jsonb, 'FOUR! Aarav Sharma finds the gap perfectly.'),
    (v_live_match_id, 1, 2, '{"overBall":"0.2","runsBat":6,"boundary":6,"strikerId":"Aarav Sharma","bowlerId":"Ankit Chawla"}'::jsonb, 'SIX! That has sailed into the crowd!'),
    (v_live_match_id, 1, 3, '{"overBall":"0.3","runsBat":1,"strikerId":"Aarav Sharma","bowlerId":"Ankit Chawla"}'::jsonb, 'Quick single, and Aarav Sharma rotates the strike.');

  -- Match 2: Scheduled match ready for /score/[id]
  insert into public.matches (
    id, tournament_id, match_number, stage, team_a_id, team_b_id, venue_id, overs, status
  ) values (
    v_sched_match_id, v_tournament_id, 2, 'league', v_team_b_id, v_team_a_id, v_venue_id, 20, 'scheduled'
  );
end $$;
