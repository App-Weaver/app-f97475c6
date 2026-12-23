import { NextRequest, NextResponse } from "next/server";
import { getServerSession, getSessionUserIds } from "@/lib/auth/server";
import { getSql } from "@/lib/db";
import { ensureDatabaseSchema } from "@/lib/db-schema";
import type { GameProgressReport } from "@/lib/hub-bridge";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { synced: false, reason: "unauthorized", reports: [] as GameProgressReport[] },
      { status: 401 },
    );
  }

  const rawDays = Number(req.nextUrl.searchParams.get("days") ?? 14);
  const days = Number.isFinite(rawDays) ? Math.min(60, Math.max(1, Math.floor(rawDays))) : 14;

  const sql = getSql();
  if (!sql || !(await ensureDatabaseSchema())) {
    return NextResponse.json({
      synced: true,
      days,
      reports: [] as GameProgressReport[],
    });
  }

  const userIds = getSessionUserIds(session);

  try {
    const rows = await sql`
      SELECT date_key, status, score, summary_note, updated_at
      FROM smg_hub_progress
      WHERE user_id = ANY(${userIds})
        AND updated_at >= NOW() - (${days} * INTERVAL '1 day')
      ORDER BY date_key DESC
      LIMIT 60
    `;

    const reports: GameProgressReport[] = rows.map((r) => ({
      date: String(r.date_key),
      status: r.status === "solved" ? "solved" : "in-progress",
      summaryNote: typeof r.summary_note === "string" ? r.summary_note : undefined,
      metrics: {
        score: Number(r.score ?? 0),
      },
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    }));

    return NextResponse.json({
      synced: true,
      days,
      reports,
    });
  } catch (err) {
    console.error("Failed to fetch hub summary:", err);
    return NextResponse.json({
      synced: false,
      days,
      reports: [] as GameProgressReport[],
    });
  }
}
