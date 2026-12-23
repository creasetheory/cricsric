import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  applyBall,
  formatOvers,
  pickCommentary,
  replayBalls,
  type BallRecord,
  type MatchState,
} from "@/core";

async function broadcastMatchSnapshot(
  matchId: string,
  state: MatchState,
  version: number
) {
  try {
    const admin = createAdminClient();
    const channel = admin.channel(`match:${matchId}`, {
      config: { private: true },
    });
    await channel.send({
      type: "broadcast",
      event: "snapshot",
      payload: { state, version },
    });
    await admin.removeChannel(channel);
  } catch {
    // Service role key may not be configured in local dev
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    ballId: string;
    ball: BallRecord;
  };

  if (!body.ballId || !body.ball) {
    return NextResponse.json(
      { error: "Missing ballId or ball payload" },
      { status: 400 }
    );
  }

  // Check match & tournament ownership
  const { data: match, error: matchErr } = await supabase
    .from("matches")
    .select("id, state, tournaments!inner(owner_id)")
    .eq("id", matchId)
    .single();

  if (matchErr || !match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  const ownerId = (match.tournaments as unknown as { owner_id: string })?.owner_id;
  if (ownerId !== user.id) {
    return NextResponse.json({ error: "Forbidden: not tournament owner" }, { status: 403 });
  }

  // Reject duplicate ballId
  const { data: existingBall } = await supabase
    .from("balls")
    .select("id")
    .eq("id", body.ballId)
    .maybeSingle();

  if (existingBall) {
    return NextResponse.json({ error: "Duplicate ballId" }, { status: 409 });
  }

  const currentState = match.state as MatchState;
  let nextState: MatchState;
  try {
    nextState = applyBall(currentState, body.ball);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Illegal ball input" },
      { status: 400 }
    );
  }

  const { count } = await supabase
    .from("balls")
    .select("id", { count: "exact", head: true })
    .eq("match_id", matchId)
    .eq("innings", body.ball.innings);

  const ballOrder = (count ?? 0) + 1;

  const { data: prevBallRow } = await supabase
    .from("balls")
    .select("commentary")
    .eq("match_id", matchId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const previousLine = prevBallRow?.commentary?.split("\n")[0];
  const lines = pickCommentary(body.ball, nextState, previousLine);
  const commentaryText = lines.join("\n");

  const inn =
    nextState.currentInnings === 2 && nextState.innings2
      ? nextState.innings2
      : nextState.innings1;
  const overBall = formatOvers(inn.legalBalls, nextState.rules.ballsPerOver);

  const payloadWithMeta = {
    ...body.ball,
    overBall,
    commentaryLines: lines,
  };

  // Execute atomic transaction via RPC
  const { error: txErr } = await supabase.rpc("record_ball_tx", {
    p_ball_id: body.ballId,
    p_match_id: matchId,
    p_innings: body.ball.innings,
    p_ball_order: ballOrder,
    p_payload: payloadWithMeta,
    p_state: nextState,
    p_status: nextState.status,
  });

  if (txErr) {
    return NextResponse.json({ error: txErr.message }, { status: 500 });
  }

  await supabase
    .from("balls")
    .update({ commentary: commentaryText })
    .eq("id", body.ballId);

  await broadcastMatchSnapshot(matchId, nextState, ballOrder);

  return NextResponse.json({
    state: nextState,
    ballOrder,
    version: ballOrder,
    commentary: lines,
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: matchId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: match } = await supabase
    .from("matches")
    .select("id, state, tournaments!inner(owner_id)")
    .eq("id", matchId)
    .single();

  const ownerId = (match?.tournaments as unknown as { owner_id: string })?.owner_id;
  if (!match || ownerId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: allBalls } = await supabase
    .from("balls")
    .select("id, payload")
    .eq("match_id", matchId)
    .order("created_at", { ascending: true });

  if (!allBalls || allBalls.length === 0) {
    return NextResponse.json({ error: "No balls to undo" }, { status: 400 });
  }

  const lastBall = allBalls[allBalls.length - 1];
  await supabase.from("balls").delete().eq("id", lastBall.id);

  const remaining = allBalls.slice(0, -1).map((b) => b.payload as BallRecord);
  const currentState = match.state as MatchState;
  const resetBase: MatchState = {
    ...currentState,
    innings1: {
      ...currentState.innings1,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0 },
      freeHit: false,
      isCompleted: false,
      batters: {},
      bowlers: {},
      currentOverBalls: [],
      recentBalls: [],
    },
    innings2: null,
  };

  const rebuilt = replayBalls(resetBase, remaining);
  await supabase
    .from("matches")
    .update({ state: rebuilt, status: rebuilt.status })
    .eq("id", matchId);

  await broadcastMatchSnapshot(matchId, rebuilt, remaining.length);

  return NextResponse.json({ state: rebuilt, version: remaining.length });
}
