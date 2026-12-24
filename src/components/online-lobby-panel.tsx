"use client";

import { useState } from "react";
import { DIFFICULTY_META } from "@/lib/cpu-ai";
import type { CpuDifficulty } from "@/lib/game-engine";
import type { RoomStatePayload, RoomSummary } from "@/lib/room-types";

interface OnlineLobbyPanelProps {
  playerKey: string;
  displayName: string;
  activeRoom: RoomStatePayload | null;
  publicRooms: RoomSummary[];
  loading: boolean;
  error: string | null;
  onRefreshRooms: () => void;
  onCreateRoom: (opts: { roomName: string; maxRounds: number | null; isPublic: boolean }) => void;
  onJoinRoom: (code: string) => void;
  onLeaveRoom: () => void;
  onAddCpu: (diff: CpuDifficulty) => void;
  onRemoveSeat: (seatId: string) => void;
  onSetCpuDiff: (seatId: string, diff: CpuDifficulty) => void;
  onStartRoomGame: () => void;
}

const DIFFS: CpuDifficulty[] = ["rookie", "broker", "shark", "tycoon"];

export function OnlineLobbyPanel({
  playerKey,
  displayName,
  activeRoom,
  publicRooms,
  loading,
  error,
  onRefreshRooms,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onAddCpu,
  onRemoveSeat,
  onSetCpuDiff,
  onStartRoomGame,
}: OnlineLobbyPanelProps) {
  const [joinCode, setJoinCode] = useState("");
  const [roomName, setRoomName] = useState(`${displayName.slice(0, 12)}'s Pit`);
  const [durationMode, setDurationMode] = useState<"12" | "24" | "60" | "120" | "custom" | "endless">("12");
  const [customYears, setCustomYears] = useState("3");
  const [isPublic, setIsPublic] = useState(true);
  const [copied, setCopied] = useState(false);

  const resolvedMaxRounds: number | null =
    durationMode === "endless"
      ? null
      : durationMode === "custom"
        ? Math.min(50, Math.max(1, Math.round(Number(customYears) || 3))) * 12
        : Number(durationMode);

  if (activeRoom && activeRoom.status === "lobby") {
    const isHost = activeRoom.hostKey === playerKey;

    return (
      <div className="animate-pop-spring space-y-4 rounded-2xl border border-emerald-800/70 bg-[#0c171d] p-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">{activeRoom.name}</h2>
              <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                {activeRoom.seats.length}/12 SEATS
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Share code with up to 11 friends — or fill open seats with CPUs.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(activeRoom.code);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="min-h-[40px] rounded-xl border border-amber-400/60 bg-amber-500/15 px-3 font-mono text-sm font-black tracking-widest text-amber-300 transition hover:bg-amber-500/25"
            >
              {copied ? "COPIED!" : activeRoom.code}
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[40px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-300 hover:border-rose-500/60 hover:text-rose-300"
            >
              Leave
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/50 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Seated Traders ({activeRoom.seats.length}/12)
            </span>
            {isHost && activeRoom.seats.length < 12 && (
              <button
                type="button"
                onClick={() => onAddCpu("broker")}
                disabled={loading}
                className="min-h-[34px] rounded-lg border border-emerald-500/50 bg-emerald-600/20 px-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-600/35"
              >
                + Add CPU Seat
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeRoom.seats.map((seat, idx) => (
              <div
                key={seat.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/80"
                    style={{ backgroundColor: seat.color }}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-white">
                      {idx + 1}. {seat.name} {seat.isHost ? "★" : ""}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {seat.isCpu ? `CPU · ${DIFFICULTY_META[seat.difficulty].label}` : "Human Trader"}
                    </div>
                  </div>
                </div>

                {isHost && seat.isCpu && (
                  <div className="flex items-center gap-1">
                    {DIFFS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onSetCpuDiff(seat.id, d)}
                        className={`min-h-[30px] rounded px-1.5 text-[10px] font-bold ${
                          seat.difficulty === d
                            ? "bg-amber-500 text-slate-950"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {DIFFICULTY_META[d].label.slice(0, 3)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => onRemoveSeat(seat.id)}
                      className="min-h-[30px] rounded bg-rose-950/80 px-1.5 text-[10px] font-bold text-rose-300 hover:bg-rose-900"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {isHost ? (
          <button
            type="button"
            disabled={loading || activeRoom.seats.length < 2}
            onClick={onStartRoomGame}
            className="min-h-[48px] w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black text-white shadow-lg transition hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-45"
          >
            {activeRoom.seats.length < 2
              ? "Waiting for at least 2 Traders (or Add a CPU)…"
              : `Ring Opening Bell (${activeRoom.seats.length} Players)`}
          </button>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-center text-xs text-slate-300">
            Waiting for the host to start the trading floor…
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="animate-pop-spring space-y-4 rounded-2xl border border-emerald-900/70 bg-[#0c171d] p-4 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white">Online Multiplayer (Up to 12 Humans)</h2>
          <p className="text-xs text-slate-400">
            Create a private or public trading pit and share the 6-letter room code.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefreshRooms}
          className="min-h-[36px] rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-300 hover:border-emerald-500/60"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/50 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Join by Code */}
      <div className="flex gap-2">
        <input
          type="text"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 8))}
          placeholder="Enter Room Code (e.g. BULL70)"
          className="min-h-[44px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 font-mono text-sm uppercase tracking-wider text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="button"
          disabled={loading || joinCode.trim().length < 4}
          onClick={() => onJoinRoom(joinCode.trim())}
          className="min-h-[44px] rounded-xl bg-amber-500 px-4 text-sm font-black text-slate-950 transition hover:bg-amber-400 active:scale-95 disabled:opacity-45"
        >
          Join
        </button>
      </div>

      {/* Create Room */}
      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
        <div className="text-xs font-bold uppercase tracking-wide text-emerald-300">
          Host a New Floor
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            type="text"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value.slice(0, 24))}
            placeholder="Room Name"
            className="min-h-[42px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white focus:border-emerald-500 focus:outline-none sm:col-span-2"
          />
          <select
            value={durationMode}
            onChange={(e) =>
              setDurationMode(
                e.target.value as "12" | "24" | "60" | "120" | "custom" | "endless",
              )
            }
            className="min-h-[42px] rounded-xl border border-slate-700 bg-slate-950 px-3 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
          >
            <option value="12">1 Year (12 Months)</option>
            <option value="24">2 Years (24 Months)</option>
            <option value="60">5 Years (60 Months)</option>
            <option value="120">10 Years (120 Months)</option>
            <option value="custom">Custom Years</option>
            <option value="endless">Endless Mode</option>
          </select>
        </div>

        {durationMode === "custom" && (
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span>Custom Length (Years):</span>
            <input
              type="number"
              min={1}
              max={50}
              value={customYears}
              onChange={(e) => setCustomYears(e.target.value)}
              className="min-h-[38px] w-20 rounded-lg border border-slate-700 bg-slate-950 px-2 text-center font-mono text-white"
            />
            <span className="font-mono text-slate-400">
              ({Math.min(50, Math.max(1, Math.round(Number(customYears) || 3))) * 12} months)
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
            List in Public Floor Browser
          </label>
          <button
            type="button"
            disabled={loading}
            onClick={() => onCreateRoom({ roomName, maxRounds: resolvedMaxRounds, isPublic })}
            className="min-h-[44px] rounded-xl bg-emerald-600 px-4 text-sm font-black text-white transition hover:bg-emerald-500 active:scale-95 disabled:opacity-45"
          >
            Create Online Room
          </button>
        </div>
      </div>

      {/* Public Rooms */}
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Open Public Floors ({publicRooms.length})
        </div>
        {publicRooms.length === 0 ? (
          <p className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-4 text-center text-xs text-slate-500">
            No public rooms open right now — create one above to invite friends!
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {publicRooms.map((r) => (
              <div
                key={r.code}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-white">{r.name}</div>
                  <div className="font-mono text-[11px] text-slate-400">
                    {r.code} · {r.seatCount}/{r.maxPlayers} seats ·{" "}
                    {r.status === "lobby"
                      ? "Open"
                      : r.maxRounds === null
                        ? `Mo ${r.round} (Endless)`
                        : `Mo ${r.round}/${r.maxRounds}`}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={loading || r.status !== "lobby" || r.seatCount >= r.maxPlayers}
                  onClick={() => onJoinRoom(r.code)}
                  className="min-h-[38px] rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
                >
                  {r.status === "lobby" ? "Join" : "Live"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
