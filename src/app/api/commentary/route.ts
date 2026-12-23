import { NextResponse } from "next/server";

interface CommentaryRequest {
  runsBat?: number;
  wides?: number;
  noBalls?: number;
  byes?: number;
  legByes?: number;
  boundary?: 4 | 6 | "none";
  wicketType?: string | null;
  strikerName?: string;
  bowlerName?: string;
  scoreText?: string;
}

const FALLBACK_LINES = {
  six: [
    "Gend seedha boundary ke bahar! Zabardast chhakka!",
    "Kya shot hai! Audience mein jaake giri ball — 6 runs!",
  ],
  four: [
    "Crisp timing! Gend tezi se boundary paar, 4 runs!",
    "Gap dhoondh liya aur seedha chauka!",
  ],
  wicket: [
    "Bada wicket! Batter ko wapas pavillion jaana hoga!",
    "Bowler ka kamaal, seedha wicket mil gaya!",
  ],
  wide: ["Line se bhatke bowler, umpire ka ishara wide ball."],
  noBall: ["Overstep! No-ball aur ab milega free hit!"],
  dot: ["Acchi ball, koi run nahi. Pressure badh raha hai."],
  single: ["Halke haath se khela aur ek run chura liya."],
};

function pickFallback(body: CommentaryRequest): string {
  if (body.wicketType) {
    return FALLBACK_LINES.wicket[0];
  }
  if (body.boundary === 6) {
    return FALLBACK_LINES.six[Math.floor(Math.random() * FALLBACK_LINES.six.length)];
  }
  if (body.boundary === 4) {
    return FALLBACK_LINES.four[Math.floor(Math.random() * FALLBACK_LINES.four.length)];
  }
  if ((body.wides ?? 0) > 0) return FALLBACK_LINES.wide[0];
  if ((body.noBalls ?? 0) > 0) return FALLBACK_LINES.noBall[0];
  if ((body.runsBat ?? 0) === 0) return FALLBACK_LINES.dot[0];
  return FALLBACK_LINES.single[0];
}

export async function POST(request: Request) {
  let body: CommentaryRequest = {};
  try {
    body = (await request.json()) as CommentaryRequest;
  } catch {
    return NextResponse.json({ line: FALLBACK_LINES.dot[0] });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ line: pickFallback(body), source: "fallback" });
  }

  try {
    const prompt = `Write one punchy, energetic Hinglish cricket commentary line (max 18 words) for this ball:
Striker: ${body.strikerName ?? "Batter"}, Bowler: ${body.bowlerName ?? "Bowler"}, Runs: ${body.runsBat ?? 0}, Boundary: ${body.boundary ?? "none"}, Wicket: ${body.wicketType ?? "none"}, Wides: ${body.wides ?? 0}, NoBalls: ${body.noBalls ?? 0}, Score: ${body.scoreText ?? ""}.
Return only the commentary line.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ line: pickFallback(body), source: "fallback" });
    }

    const data = await res.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      pickFallback(body);

    return NextResponse.json({ line: text, source: "gemini" });
  } catch {
    return NextResponse.json({ line: pickFallback(body), source: "fallback" });
  }
}
