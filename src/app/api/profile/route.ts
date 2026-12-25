import { NextRequest, NextResponse } from "next/server";
import { getServerSession, getSessionUserIds } from "@/lib/auth/server";
import { getSql } from "@/lib/db";
import { ensureDatabaseSchema } from "@/lib/db-schema";
import { sanitizeDisplayName } from "@/lib/validation";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      displayName: null,
      career: null,
    });
  }

  const userIds = getSessionUserIds(session);
  let customName: string | null = null;
  let career: {
    xp: number;
    gamesPlayed: number;
    gamesWon: number;
    bestNetWorth: number;
    unlockedBadges: string[];
  } | null = null;

  const sql = getSql();
  if (sql && (await ensureDatabaseSchema())) {
    try {
      const rows = await sql`
        SELECT display_name, career_xp, games_played, games_won, best_net_worth, unlocked_badges
        FROM smg_player_profiles
        WHERE user_id = ANY(${userIds})
        ORDER BY updated_at DESC
        LIMIT 1
      `;
      const row = rows[0];
      if (row) {
        if (typeof row.display_name === "string" && row.display_name.trim()) {
          customName = row.display_name.trim();
        }
        career = {
          xp: Number(row.career_xp ?? 0),
          gamesPlayed: Number(row.games_played ?? 0),
          gamesWon: Number(row.games_won ?? 0),
          bestNetWorth: Number(row.best_net_worth ?? 0),
          unlockedBadges: Array.isArray(row.unlocked_badges)
            ? row.unlocked_badges.filter((b): b is string => typeof b === "string")
            : [],
        };
      }
    } catch (err) {
      console.error("Error reading player profile:", err);
    }
  }

  const fallbackName =
    sanitizeDisplayName(session.user.name) ??
    sanitizeDisplayName(session.user.email?.split("@")[0]) ??
    "Trader";

  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
    },
    displayName: customName ?? fallbackName,
    hasCustomName: Boolean(customName),
    career,
  });
}

export async function PATCH(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const session = await getServerSession();
  const sql = getSql();
  const dbReady = sql ? await ensureDatabaseSchema() : false;

  // Allow guest display name update on leaderboard entries without login
  if (!session) {
    const guestId = typeof body.guestId === "string" ? body.guestId.trim() : "";
    const cleanName = sanitizeDisplayName(body.displayName);
    if (!guestId || guestId.length > 80 || !cleanName) {
      return NextResponse.json(
        { error: "Provide a valid display name (1–24 characters)." },
        { status: 400 },
      );
    }
    if (sql && dbReady) {
      try {
        const playerKey = `guest:${guestId}`;
        await sql`
          UPDATE smg_leaderboard_entries
          SET display_name = ${cleanName}, updated_at = NOW()
          WHERE player_key = ${playerKey}
        `;
      } catch (err) {
        console.error("Error updating guest leaderboard name:", err);
      }
    }
    return NextResponse.json({ ok: true, displayName: cleanName, guest: true });
  }

  const userIds = getSessionUserIds(session);
  const cleanName =
    body.displayName !== undefined ? sanitizeDisplayName(body.displayName) : undefined;
  if (body.displayName !== undefined && !cleanName) {
    return NextResponse.json(
      { error: "Display name must be 1–24 visible characters." },
      { status: 400 },
    );
  }

  const resolvedName =
    cleanName ??
    sanitizeDisplayName(session.user.name) ??
    "Trader";

  const careerObj =
    body.career && typeof body.career === "object"
      ? (body.career as Record<string, unknown>)
      : null;

  if (!sql || !dbReady) {
    return NextResponse.json({
      ok: true,
      displayName: resolvedName,
      persisted: false,
    });
  }

  try {
    const xp = Math.max(0, Math.min(10_000_000, Number(careerObj?.xp ?? 0) || 0));
    const gamesPlayed = Math.max(0, Math.min(100_000, Number(careerObj?.gamesPlayed ?? 0) || 0));
    const gamesWon = Math.max(0, Math.min(100_000, Number(careerObj?.gamesWon ?? 0) || 0));
    const rawBest = Number(careerObj?.bestNetWorth ?? 0);
    const bestNetWorth = Number.isFinite(rawBest) ? Math.max(0, Math.round(rawBest * 100) / 100) : 0;
    const badges = Array.isArray(careerObj?.unlockedBadges)
      ? careerObj.unlockedBadges.filter((b): b is string => typeof b === "string").slice(0, 32)
      : [];

    if (careerObj) {
      await sql`
        INSERT INTO smg_player_profiles (
          user_id, display_name, career_xp, games_played, games_won, best_net_worth, unlocked_badges, updated_at
        )
        VALUES (
          ${session.user.id}, ${resolvedName}, ${xp}, ${gamesPlayed}, ${gamesWon}, ${bestNetWorth}, ${JSON.stringify(badges)}::jsonb, NOW()
        )
        ON CONFLICT (user_id) DO UPDATE SET
          display_name = COALESCE(${cleanName ?? null}, smg_player_profiles.display_name),
          career_xp = GREATEST(smg_player_profiles.career_xp, EXCLUDED.career_xp),
          games_played = GREATEST(smg_player_profiles.games_played, EXCLUDED.games_played),
          games_won = GREATEST(smg_player_profiles.games_won, EXCLUDED.games_won),
          best_net_worth = GREATEST(smg_player_profiles.best_net_worth, EXCLUDED.best_net_worth),
          unlocked_badges = EXCLUDED.unlocked_badges,
          updated_at = NOW()
      `;
    } else if (cleanName) {
      await sql`
        INSERT INTO smg_player_profiles (user_id, display_name, updated_at)
        VALUES (${session.user.id}, ${cleanName}, NOW())
        ON CONFLICT (user_id) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          updated_at = NOW()
      `;
    }

    if (cleanName) {
      await sql`
        UPDATE smg_leaderboard_entries
        SET display_name = ${cleanName}, updated_at = NOW()
        WHERE user_id = ANY(${userIds})
           OR player_key = ${`user:${session.user.id}`}
      `;
    }

    return NextResponse.json({
      ok: true,
      displayName: resolvedName,
      persisted: true,
    });
  } catch (err) {
    console.error("Error updating player profile:", err);
    return NextResponse.json({ error: "Failed to save profile." }, { status: 500 });
  }
}
