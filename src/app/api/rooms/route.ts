import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/server";
import { getSql } from "@/lib/db";
import { ensureDatabaseSchema } from "@/lib/db-schema";
import { CPU_NAMES, PLAYER_COLORS, type CpuDifficulty } from "@/lib/game-engine";
import type { RoomSeat, RoomStatePayload, RoomSummary } from "@/lib/room-types";
import { sanitizeDisplayName } from "@/lib/validation";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRoomCode(): string {
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export async function GET() {
  const sql = getSql();
  if (!sql || !(await ensureDatabaseSchema())) {
    return NextResponse.json({
      configured: false,
      rooms: [] as RoomSummary[],
    });
  }

  try {
    const rows = await sql`
      SELECT code, name, status, max_players, state, updated_at
      FROM smg_game_rooms
      WHERE is_public = TRUE
        AND status IN ('lobby', 'playing')
        AND updated_at > NOW() - INTERVAL '12 hours'
      ORDER BY updated_at DESC
      LIMIT 20
    `;

    const rooms: RoomSummary[] = rows.map((r) => {
      const payload = r.state as RoomStatePayload;
      const seats = Array.isArray(payload?.seats) ? payload.seats : [];
      const host = seats.find((s) => s.isHost) ?? seats[0];
      return {
        code: String(r.code),
        name: String(r.name),
        status: (r.status as RoomSummary["status"]) ?? "lobby",
        seatCount: seats.length,
        humanCount: seats.filter((s) => !s.isCpu).length,
        maxPlayers: Number(r.max_players ?? 12),
        maxRounds: Math.max(1, Number(payload?.maxRounds ?? 12) || 12),
        round: Number(payload?.game?.round ?? 0),
        hostName: host?.name ?? "Host",
        updatedAt: String(r.updated_at),
      };
    });

    return NextResponse.json({ configured: true, rooms });
  } catch (err) {
    console.error("Failed to list rooms:", err);
    return NextResponse.json({ error: "Failed to load online rooms." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const sql = getSql();
  if (!sql || !(await ensureDatabaseSchema())) {
    return NextResponse.json(
      { error: "Online multiplayer requires Neon Postgres (DATABASE_URL)." },
      { status: 503 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const session = await getServerSession();
  const guestId = typeof body.guestId === "string" ? body.guestId.trim() : "";
  const hostKey = session ? `user:${session.user.id}` : guestId ? `guest:${guestId}` : "";
  if (!hostKey) {
    return NextResponse.json({ error: "Missing player identity." }, { status: 400 });
  }

  const hostName =
    sanitizeDisplayName(body.displayName) ??
    sanitizeDisplayName(session?.user.name) ??
    "Host Trader";

  const roomName =
    sanitizeDisplayName(body.roomName) ?? `${hostName.slice(0, 14)}'s Floor`;
  // Online rooms use fixed monthly durations (Endless is local-only)
  const maxRounds = Math.min(600, Math.max(1, Math.round(Number(body.maxRounds ?? 12)) || 12));
  const isPublic = body.isPublic !== false;
  const initialCpus = Math.min(11, Math.max(0, Math.round(Number(body.initialCpus ?? 0))));
  const defaultDiff: CpuDifficulty =
    body.defaultCpuDifficulty === "rookie" ||
    body.defaultCpuDifficulty === "broker" ||
    body.defaultCpuDifficulty === "shark" ||
    body.defaultCpuDifficulty === "tycoon"
      ? body.defaultCpuDifficulty
      : "broker";

  const seats: RoomSeat[] = [
    {
      id: hostKey,
      name: hostName,
      isCpu: false,
      difficulty: "broker",
      color: PLAYER_COLORS[0],
      isHost: true,
    },
  ];

  for (let i = 0; i < initialCpus; i++) {
    seats.push({
      id: `cpu-${Date.now().toString(36)}-${i + 1}`,
      name: CPU_NAMES[i % CPU_NAMES.length],
      isCpu: true,
      difficulty: defaultDiff,
      color: PLAYER_COLORS[(i + 1) % PLAYER_COLORS.length],
    });
  }

  const code = generateRoomCode();
  const payload: RoomStatePayload = {
    code,
    name: roomName,
    hostKey,
    status: "lobby",
    isPublic,
    maxRounds,
    targetWealth: null,
    seats,
    game: null,
  };

  try {
    await sql`
      INSERT INTO smg_game_rooms (code, name, host_key, status, is_public, max_players, state, version, updated_at)
      VALUES (${code}, ${roomName}, ${hostKey}, 'lobby', ${isPublic}, 12, ${JSON.stringify(payload)}::jsonb, 1, NOW())
    `;
    return NextResponse.json({ ok: true, code, room: payload, version: 1 });
  } catch (err) {
    console.error("Failed to create room:", err);
    return NextResponse.json({ error: "Failed to create room." }, { status: 500 });
  }
}
