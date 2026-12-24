"use client";

import {
  BOARD_SPACES,
  formatDurationLabel,
  formatGameMonth,
  type BoardSpace,
  type GameState,
  type SpaceType,
} from "@/lib/game-engine";

// Map 24 board spaces around a 7x7 perimeter grid (row 0..6, col 0..6)
const PERIMETER_COORDS: Array<[number, number]> = [
  // Top row: 0..6 (left to right)
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6],
  // Right col: 7..11 (top to bottom)
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  // Bottom row: 12..18 (right to left)
  [6, 6], [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  // Left col: 19..23 (bottom to top)
  [5, 0], [4, 0], [3, 0], [2, 0], [1, 0],
];

function spaceTone(type: SpaceType): string {
  switch (type) {
    case "start":
      return "border-amber-400/70 bg-amber-950/70 text-amber-200";
    case "bull":
    case "sector_tech":
    case "sector_auto":
      return "border-emerald-500/50 bg-emerald-950/60 text-emerald-200";
    case "bear":
    case "shakeout":
      return "border-rose-500/50 bg-rose-950/60 text-rose-200";
    case "dividend":
    case "utility_div":
    case "closing_bell":
      return "border-teal-400/50 bg-teal-950/60 text-teal-200";
    case "news":
    case "crossroads":
      return "border-indigo-400/50 bg-indigo-950/60 text-indigo-200";
    case "broker":
      return "border-amber-500/40 bg-slate-900/90 text-amber-300";
    default:
      return "border-slate-700/80 bg-slate-900/80 text-slate-300";
  }
}

interface BoardTrackProps {
  game: GameState;
  diceAnimating: boolean;
  onSelectSpace?: (space: BoardSpace) => void;
}

export function BoardTrack({ game, diceAnimating }: BoardTrackProps) {
  const activePlayer = game.players[game.currentPlayerIndex];
  const activeSpace = activePlayer ? BOARD_SPACES[activePlayer.position] : BOARD_SPACES[0];

  const cycleBadge =
    game.marketCycle === "bull"
      ? { label: "BULL MARKET", cls: "border-emerald-400/60 bg-emerald-500/20 text-emerald-300" }
      : game.marketCycle === "bear"
        ? { label: "BEAR MARKET", cls: "border-rose-400/60 bg-rose-500/20 text-rose-300" }
        : { label: "STEADY MARKET", cls: "border-amber-400/50 bg-amber-500/15 text-amber-200" };

  return (
    <div className="rounded-2xl border border-emerald-900/70 bg-[#0b181c] p-2 shadow-lg sm:p-3">
      <div className="relative grid grid-cols-7 grid-rows-7 gap-1">
        {BOARD_SPACES.map((space, idx) => {
          const [row, col] = PERIMETER_COORDS[idx];
          const occupants = game.players.filter((p) => p.position === idx);
          const isCurrent = activePlayer && activePlayer.position === idx;

          return (
            <div
              key={space.index}
              style={{ gridRow: row + 1, gridColumn: col + 1 }}
              title={`${space.label}: ${space.description}`}
              className={`relative flex min-h-[38px] flex-col items-center justify-between rounded-lg border px-0.5 py-1 text-center transition-all duration-200 sm:min-h-[48px] ${spaceTone(
                space.type,
              )} ${
                isCurrent
                  ? "z-10 ring-2 ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)] scale-[1.03]"
                  : ""
              }`}
            >
              <span className="font-mono text-[8px] font-bold tracking-tight leading-none sm:text-[9px]">
                {space.shortLabel}
              </span>
              <div className="mt-0.5 flex flex-wrap items-center justify-center gap-0.5">
                {occupants.slice(0, 6).map((p) => (
                  <span
                    key={p.id}
                    title={p.name}
                    style={{ backgroundColor: p.color }}
                    className={`inline-block h-2.5 w-2.5 rounded-full border border-white/90 shadow-sm sm:h-3 sm:w-3 ${
                      p.id === activePlayer?.id ? "ring-1 ring-amber-300" : ""
                    }`}
                  />
                ))}
                {occupants.length > 6 && (
                  <span className="text-[8px] font-bold text-white">+{occupants.length - 6}</span>
                )}
              </div>
            </div>
          );
        })}

        {/* Center Pit (rows 2..6, cols 2..6) */}
        <div
          style={{ gridRow: "2 / 7", gridColumn: "2 / 7" }}
          className="flex flex-col items-center justify-between rounded-xl border border-emerald-800/60 bg-gradient-to-b from-[#0d2224] via-[#09171a] to-[#081216] p-2 text-center sm:p-3"
        >
          <div className="flex w-full items-center justify-between gap-1 text-[10px] font-semibold">
            <span className="rounded-md bg-slate-900/90 px-2 py-0.5 font-mono text-slate-200">
              {formatGameMonth(game.round)}
              <span className="ml-1 text-slate-400">
                ({game.config.maxRounds === null ? "∞" : `${game.round}/${game.config.maxRounds}`})
              </span>
            </span>
            <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${cycleBadge.cls}`}>
              {cycleBadge.label}
            </span>
          </div>

          <div className="my-1 flex flex-col items-center gap-1">
            {game.lastDice ? (
              <div className={`flex items-center gap-2 ${diceAnimating ? "animate-dice-tumble" : ""}`}>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-amber-300/80 bg-[#faf7f0] font-mono text-base font-black text-slate-900 shadow sm:h-10 sm:w-10 sm:text-lg">
                  {game.lastDice[0]}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-amber-300/80 bg-[#faf7f0] font-mono text-base font-black text-slate-900 shadow sm:h-10 sm:w-10 sm:text-lg">
                  {game.lastDice[1]}
                </span>
              </div>
            ) : (
              <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-1 font-mono text-xs font-bold text-amber-200">
                1970 WALL ST. · {formatDurationLabel(game.config.maxRounds).toUpperCase()}
              </div>
            )}

            <p className="text-xs font-bold text-amber-200 sm:text-sm">
              {activeSpace.label}
            </p>
            <p className="line-clamp-2 max-w-[230px] text-[10px] leading-snug text-slate-300 sm:text-xs">
              {game.lastSpaceEvent ?? activeSpace.description}
            </p>
          </div>

          <div className="flex w-full items-center justify-center gap-1.5 text-[10px] text-slate-400">
            {activePlayer && (
              <>
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full border border-white/80"
                  style={{ backgroundColor: activePlayer.color }}
                />
                <span className="truncate font-semibold text-slate-200">
                  {activePlayer.name}
                  {activePlayer.isCpu ? ` (${activePlayer.difficulty.toUpperCase()})` : ""}
                </span>
                <span className="font-mono text-emerald-400">
                  · {game.phase === "roll" ? "Roll" : game.phase === "trade" ? "Trading" : "Done"}
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
