-- Atomic transaction for recording a ball and updating match state
create or replace function public.record_ball_tx(
  p_ball_id uuid,
  p_match_id uuid,
  p_innings int,
  p_ball_order int,
  p_payload jsonb,
  p_state jsonb,
  p_status text
) returns void
language plpgsql
security definer
as $$
begin
  insert into public.balls (id, match_id, innings, ball_order, payload)
  values (p_ball_id, p_match_id, p_innings, p_ball_order, p_payload);

  update public.matches
  set state = p_state,
      status = p_status
  where id = p_match_id;
end;
$$;
