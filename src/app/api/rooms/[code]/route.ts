import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/server";
import { runCompleteCpuTurn } from "@/lib/cpu-ai";
import { getSql } from "@/lib/db";
import { ensureDatabaseSchema } from "@/lib/db-schema";
import {
  CPU_NAMES,
  PLAYER_COLORS,
  createInitialGameState,
  endPlayerTurn,
  executeTrade,
  finishGameNow,
  rollDiceAndAdvance,
  type CpuDifficulty,
  type GameState,
  type TradeAction,
} from "@/lib/game-engine";
import type { RoomStatePayload } from "@/lib/room-types";
import { sanitizeDisplayName, sanitizeRoomCode } from "@/lib/validation";

function isValidDifficulty(val: unknown): val is CpuDifficulty {
  return val === "rookie" || val === "broker" || val === "shark" || val === "tycoon";
}

function advanceConsecutiveCpus(game: GameState): GameState {
  let current = game;
  let guard = 0;
  while (
    current.phase !== "finished" &&
    current.players[current.currentPlayerIndex]?.isCpu &&
    guard < 24
  ) {
    current = runCompleteCpuTurn(current);
    guard += 1;
  }
  return current;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code: rawCode } = await context.params;
  const code = sanitizeRoomCode(rawCode);
  if (!code) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  const sql = getSql();
  if (!sql || !(await ensureDatabaseSchema())) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  try {
    const rows = await sql`
      SELECT code, state, version, updated_at
      FROM smg_game_rooms
      WHERE code = ${code}
      LIMIT 1
    `;
    const row = rows[0];
    if (!row) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }
    return NextResponse.json({
      ok: true,
      room: row.state as RoomStatePayload,
      version: Number(row.version ?? 1),
      updatedAt: String(row.updated_at),
    });
  } catch (err) {
    console.error("Failed to fetch room:", err);
    return NextResponse.json({ error: "Failed to load room." }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ code: string }> },
) {
  const { code: rawCode } = await context.params;
  const code = sanitizeRoomCode(rawCode);
  if (!code) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  const sql = getSql();
  if (!sql || !(await ensureDatabaseSchema())) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const session = await getServerSession();
  const guestId = typeof body.guestId === "string" ? body.guestId.trim() : "";
  const actorKey = session ? `user:${session.user.id}` : guestId ? `guest:${guestId}` : "";
  if (!actorKey) {
    return NextResponse.json({ error: "Missing player identity." }, { status: 400 });
  }

  const actorName =
    sanitizeDisplayName(body.displayName) ??
    sanitizeDisplayName(session?.user.name) ??
    "Trader";

  const action = typeof body.action === "string" ? body.action : "";

  try {
    const rows = await sql`
      SELECT state, version
      FROM smg_game_rooms
      WHERE code = ${code}
      LIMIT 1
    `;
    const row = rows[0];
    if (!row) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const room = row.state as RoomStatePayload;
    const prevVersion = Number(row.version ?? 1);
    const isHost = room.hostKey === actorKey;

    if (action === "join") {
      if (room.status !== "lobby") {
        // Allow already-seated players to reconnect
        const existing = room.seats.find((s) => s.id === actorKey);
        if (!existing) {
          return NextResponse.json({ error: "Game already started." }, { status: 409 });
        }
        return NextResponse.json({ ok: true, room, version: prevVersion });
      }

      const already = room.seats.find((s) => s.id === actorKey);
      if (!already) {
        if (room.seats.length >= 12) {
          return NextResponse.json({ error: "Room is full (12/12 seats)." }, { status: 409 });
        }
        room.seats.push({
          id: actorKey,
          name: actorName,
          isCpu: false,
          difficulty: "broker",
          color: PLAYER_COLORS[room.seats.length % PLAYER_COLORS.length],
        });
      } else {
        already.name = actorName;
      }
    } else if (action === "leave") {
      if (room.status === "lobby") {
        room.seats = room.seats.filter((s) => s.id !== actorKey);
        if (room.hostKey === actorKey) {
          const nextHuman = room.seats.find((s) => !s.isCpu);
          if (nextHuman) {
            room.hostKey = nextHuman.id;
            nextHuman.isHost = true;
          }
        }
      }
    } else if (action === "add_cpu") {
      if (!isHost || room.status !== "lobby") {
        return NextResponse.json({ error: "Only host can add CPUs in lobby." }, { status: 403 });
      }
      if (room.seats.length >= 12) {
        return NextResponse.json({ error: "Maximum 12 players per room." }, { status: 400 });
      }
      const diff: CpuDifficulty = isValidDifficulty(body.difficulty) ? body.difficulty : "broker";
      const cpuCount = room.seats.filter((s) => s.isCpu).length;
      room.seats.push({
        id: `cpu-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`,
        name: CPU_NAMES[cpuCount % CPU_NAMES.length],
        isCpu: true,
        difficulty: diff,
        color: PLAYER_COLORS[room.seats.length % PLAYER_COLORS.length],
      });
    } else if (action === "remove_seat") {
      if (!isHost || room.status !== "lobby") {
        return NextResponse.json({ error: "Only host can edit seats in lobby." }, { status: 403 });
      }
      const seatId = typeof body.seatId === "string" ? body.seatId : "";
      if (seatId && seatId !== room.hostKey) {
        room.seats = room.seats.filter((s) => s.id !== seatId);
      }
    } else if (action === "set_cpu_difficulty") {
      if (!isHost || room.status !== "lobby") {
        return NextResponse.json({ error: "Only host can configure CPUs." }, { status: 403 });
      }
      const seatId = typeof body.seatId === "string" ? body.seatId : "";
      if (isValidDifficulty(body.difficulty)) {
        const seat = room.seats.find((s) => s.id === seatId && s.isCpu);
        if (seat) seat.difficulty = body.difficulty;
      }
    } else if (action === "start") {
      if (!isHost || room.status !== "lobby") {
        return NextResponse.json({ error: "Only host can start from lobby." }, { status: 403 });
      }
      if (room.seats.length < 2) {
        return NextResponse.json({ error: "Need at least 2 players (human or CPU) to start." }, { status: 400 });
      }
      const seed = Math.floor(Math.random() * 999_999) + 1970;
      let game = createInitialGameState(
        room.seats.map((s) => ({
          id: s.id,
          name: s.name,
          isCpu: s.isCpu,
          difficulty: s.difficulty,
          color: s.color,
        })),
        {
          mode: "online",
          maxRounds: room.maxRounds,
          startingCash: 10000,
          targetWealth: room.targetWealth,
          seed,
        },
      );
      game = advanceConsecutiveCpus(game);
      room.game = game;
      room.status = game.phase === "finished" ? "finished" : "playing";
    } else if (action === "roll" || action === "trade" || action === "end_turn") {
      if (room.status !== "playing" || !room.game) {
        return NextResponse.json({ error: "Game is not active." }, { status: 409 });
      }
      const activePlayer = room.game.players[room.game.currentPlayerIndex];
      if (!activePlayer || activePlayer.id !== actorKey) {
        return NextResponse.json({ error: "It is not your turn." }, { status: 403 });
      }

      let updated = room.game;
      if (action === "roll") {
        updated = rollDiceAndAdvance(updated);
      } else if (action === "trade") {
        const trade = body.trade as TradeAction | undefined;
        if (!trade || typeof trade !== "object") {
          return NextResponse.json({ error: "Invalid trade payload." }, { status: 400 });
        }
        updated = executeTrade(updated, trade);
      } else if (action === "end_turn") {
        updated = endPlayerTurn(updated);
        updated = advanceConsecutiveCpus(updated);
      }

      room.game = updated;
      if (updated.phase === "finished") {
        room.status = "finished";
      }
    } else if (action === "finish") {
      if (!isHost || room.status !== "playing" || !room.game) {
        return NextResponse.json({ error: "Only host can finish an active endless game." }, { status: 403 });
      }
      room.game = finishGameNow(room.game);
      room.status = "finished";
    } else if (action === "rematch") {
      if (!isHost || room.status !== "finished") {
        return NextResponse.json({ error: "Only host can start a rematch." }, { status: 403 });
      }
      const seed = Math.floor(Math.random() * 999_999) + 1970;
      let game = createInitialGameState(
        room.seats.map((s) => ({
          id: s.id,
          name: s.name,
          isCpu: s.isCpu,
          difficulty: s.difficulty,
          color: s.color,
        })),
        {
          mode: "online",
          maxRounds: room.maxRounds,
          startingCash: 10000,
          targetWealth: room.targetWealth,
          seed,
        },
      );
      game = advanceConsecutiveCpus(game);
      room.game = game;
      room.status = "playing";
    } else {
      return NextResponse.json({ error: "Unknown room action." }, { status: 400 });
    }

    const nextVersion = prevVersion + 1;
    await sql`
      UPDATE smg_game_rooms
      SET status = ${room.status},
          state = ${JSON.stringify(room)}::jsonb,
          version = ${nextVersion},
          updated_at = NOW()
      WHERE code = ${code}
    `;

    return NextResponse.json({ ok: true, room, version: nextVersion });
  } catch (err) {
    console.error("Failed to process room action:", err);
    return NextResponse.json({ error: "Failed to update room." }, { status: 500 });
  }
}
