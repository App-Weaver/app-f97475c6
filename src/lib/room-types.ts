import type { CpuDifficulty, GameState } from "@/lib/game-engine";

export interface RoomSeat {
  id: string;
  name: string;
  isCpu: boolean;
  difficulty: CpuDifficulty;
  color: string;
  isHost?: boolean;
}

export interface RoomStatePayload {
  code: string;
  name: string;
  hostKey: string;
  status: "lobby" | "playing" | "finished";
  isPublic: boolean;
  maxRounds: number | null;
  targetWealth: number | null;
  seats: RoomSeat[];
  game: GameState | null;
}

export interface RoomSummary {
  code: string;
  name: string;
  status: "lobby" | "playing" | "finished";
  seatCount: number;
  humanCount: number;
  maxPlayers: number;
  maxRounds: number | null;
  round: number;
  hostName: string;
  updatedAt: string;
}
