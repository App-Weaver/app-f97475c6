import { NextRequest, NextResponse } from "next/server";
import { getServerSession, getSessionUserIds } from "@/lib/auth/server";
import { getSql } from "@/lib/db";
import { ensureDatabaseSchema } from "@/lib/db-schema";
import { isValidDateKeyWithinRange, sanitizeDisplayName } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const sql = getSql();
  if (!sql || !(await ensureDatabaseSchema())) {
    return NextResponse.json({
      configured: false,
      entries: [],
      message: "Database not configured yet.",
    });
  }

  const mode = req.nextUrl.searchParams.get("mode") ?? "all-time";
  const rawDateKey = req.nextUrl.searchParams.get("dateKey") ?? "";

  try {
    if (mode === "daily") {
      const todayFallback = new Date().toISOString().slice(0, 10);
      const dateKey = isValidDateKeyWithinRange(rawDateKey) ? rawDateKey : todayFallback;
      const rows = await sql`
        SELECT id, player_key, user_id, display_name, mode, date_key, net_worth, profit_pct, players_count, rounds, won, updated_at
        FROM smg_leaderboard_entries
        WHERE mode = 'daily' AND date_key = ${dateKey}
        ORDER BY net_worth DESC, updated_at ASC
        LIMIT 30
      `;
      return NextResponse.json({ configured: true, mode: "daily", dateKey, entries: rows });
    }

    if (mode === "online") {
      const rows = await sql`
        SELECT id, player_key, user_id, display_name, mode, date_key, net_worth, profit_pct, players_count, rounds, won, updated_at
        FROM smg_leaderboard_entries
        WHERE mode = 'online'
        ORDER BY net_worth DESC, updated_at ASC
        LIMIT 30
      `;
      return NextResponse.json({ configured: true, mode: "online", entries: rows });
    }

    // All-time best across solo, daily, online (best per player_key)
    const rows = await sql`
      SELECT DISTINCT ON (player_key)
        id, player_key, user_id, display_name, mode, date_key, net_worth, profit_pct, players_count, rounds, won, updated_at
      FROM smg_leaderboard_entries
      ORDER BY player_key, net_worth DESC, updated_at ASC
    `;
    const sorted = [...rows]
      .sort((a, b) => Number(b.net_worth) - Number(a.net_worth))
      .slice(0, 30);

    return NextResponse.json({ configured: true, mode: "all-time", entries: sorted });
  } catch (err) {
    console.error("Failed to fetch leaderboard:", err);
    return NextResponse.json({ error: "Failed to load leaderboard." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const sql = getSql();
  if (!sql || !(await ensureDatabaseSchema())) {
    return NextResponse.json(
      { ok: false, configured: false, error: "Leaderboard database is not configured." },
      { status: 503 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const mode = body.mode === "daily" || body.mode === "online" ? body.mode : "solo";
  const rawNetWorth = Number(body.netWorth);
  const netWorth = Math.round((rawNetWorth + Number.EPSILON) * 100) / 100;
  const rawProfitPct = Number(body.profitPct ?? 0);
  const profitPct = Number.isFinite(rawProfitPct)
    ? Math.round((rawProfitPct + Number.EPSILON) * 100) / 100
    : 0;
  const playersCount = Math.min(12, Math.max(2, Math.round(Number(body.playersCount ?? 4))));
  const rounds = Math.max(1, Math.round(Number(body.rounds ?? 12)) || 12);
  const won = Boolean(body.won);
  const rawDateKey = typeof body.dateKey === "string" ? body.dateKey.trim() : "";

  // No upper or lower value limit on leaderboard scores — only require a finite number
  if (!Number.isFinite(rawNetWorth) || !Number.isFinite(netWorth)) {
    return NextResponse.json({ error: "Invalid net worth value." }, { status: 400 });
  }

  const dateKey =
    mode === "daily"
      ? isValidDateKeyWithinRange(rawDateKey)
        ? rawDateKey
        : new Date().toISOString().slice(0, 10)
      : "all-time";

  const session = await getServerSession();
  let playerKey: string;
  let userId: string | null = null;
  let displayName: string | null = sanitizeDisplayName(body.displayName);

  if (session) {
    userId = session.user.id;
    playerKey = `user:${session.user.id}`;
    const userIds = getSessionUserIds(session);
    try {
      const profileRows = await sql`
        SELECT display_name FROM smg_player_profiles
        WHERE user_id = ANY(${userIds})
        ORDER BY updated_at DESC
        LIMIT 1
      `;
      const savedName = profileRows[0]?.display_name;
      if (typeof savedName === "string" && savedName.trim()) {
        displayName = savedName.trim();
      }
    } catch {
      // Fallback below
    }
    if (!displayName) {
      displayName =
        sanitizeDisplayName(session.user.name) ??
        sanitizeDisplayName(session.user.email?.split("@")[0]) ??
        "Trader";
    }
  } else {
    const guestId = typeof body.guestId === "string" ? body.guestId.trim() : "";
    if (!guestId || guestId.length > 80 || !displayName) {
      return NextResponse.json(
        { error: "Enter a display name (1–24 characters) to post on the leaderboard." },
        { status: 400 },
      );
    }
    playerKey = `guest:${guestId}`;
  }

  try {
    await sql`
      INSERT INTO smg_leaderboard_entries (
        player_key, user_id, display_name, mode, date_key, net_worth, profit_pct, players_count, rounds, won, updated_at
      )
      VALUES (
        ${playerKey}, ${userId}, ${displayName}, ${mode}, ${dateKey}, ${netWorth}, ${Number.isFinite(profitPct) ? profitPct : 0}, ${playersCount}, ${rounds}, ${won}, NOW()
      )
      ON CONFLICT (player_key, mode, date_key) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        net_worth = GREATEST(smg_leaderboard_entries.net_worth, EXCLUDED.net_worth),
        profit_pct = CASE
          WHEN EXCLUDED.net_worth >= smg_leaderboard_entries.net_worth THEN EXCLUDED.profit_pct
          ELSE smg_leaderboard_entries.profit_pct
        END,
        players_count = CASE
          WHEN EXCLUDED.net_worth >= smg_leaderboard_entries.net_worth THEN EXCLUDED.players_count
          ELSE smg_leaderboard_entries.players_count
        END,
        won = smg_leaderboard_entries.won OR EXCLUDED.won,
        updated_at = NOW()
    `;

    // Record Hub progress for signed-in users
    if (session && isValidDateKeyWithinRange(rawDateKey)) {
      const summaryNote = `${won ? "Won" : "Finished"} ${mode === "daily" ? "Daily Challenge" : "Floor Session"} ($${netWorth.toLocaleString()})`;
      await sql`
        INSERT INTO smg_hub_progress (user_id, date_key, status, score, summary_note, updated_at)
        VALUES (${session.user.id}, ${rawDateKey}, 'solved', ${netWorth}, ${summaryNote}, NOW())
        ON CONFLICT (user_id, date_key) DO UPDATE SET
          status = 'solved',
          score = GREATEST(smg_hub_progress.score, EXCLUDED.score),
          summary_note = EXCLUDED.summary_note,
          updated_at = NOW()
      `;
    }

    return NextResponse.json({ ok: true, displayName, mode, dateKey, netWorth });
  } catch (err) {
    console.error("Failed to save leaderboard score:", err);
    return NextResponse.json({ error: "Failed to save score." }, { status: 500 });
  }
}
