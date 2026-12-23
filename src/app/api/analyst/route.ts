import { NextRequest, NextResponse } from "next/server";
import { runAppAi } from "@/lib/app-ai";

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request payload." }, { status: 400 });
  }

  const rawSummary = typeof body.marketSnapshot === "string" ? body.marketSnapshot.trim() : "";
  if (!rawSummary) {
    return NextResponse.json(
      { ok: false, message: "Provide a market snapshot to analyze." },
      { status: 400 },
    );
  }

  const safeInput = rawSummary.slice(0, 4000);
  const idempotencyKey =
    typeof body.idempotencyKey === "string" && /^[A-Za-z0-9._:-]{1,200}$/.test(body.idempotencyKey)
      ? body.idempotencyKey
      : undefined;

  const result = await runAppAi({
    operation: "summarize",
    input: safeInput,
    instructions:
      "You are a 1970 Wall Street floor ticker analyst. Summarize the player's portfolio, top stock opportunity (splits near $150 or dividend yield), and risk in 2-3 punchy plain-text sentences. No markdown.",
    maxOutputTokens: 160,
    idempotencyKey,
  });

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, code: result.code, message: result.message },
      { status: result.status },
    );
  }

  return NextResponse.json({
    ok: true,
    brief: result.output.trim(),
  });
}
