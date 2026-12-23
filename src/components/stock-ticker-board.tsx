"use client";

import {
  STOCK_DEFS,
  type GameState,
  type PlayerState,
  type StockTicker,
} from "@/lib/game-engine";

function MiniSparkline({ history, up }: { history: number[]; up: boolean }) {
  if (history.length < 2) {
    return <div className="h-5 w-12 rounded bg-slate-800/60" />;
  }
  const min = Math.min(...history, 10);
  const max = Math.max(...history, min + 10);
  const range = Math.max(10, max - min);
  const pts = history
    .map((val, idx) => {
      const x = (idx / (history.length - 1)) * 46 + 1;
      const y = 18 - ((val - min) / range) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 48 20" className="h-5 w-12 shrink-0 overflow-visible">
      <polyline
        fill="none"
        stroke={up ? "#34d399" : "#fb7185"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

interface StockTickerBoardProps {
  game: GameState;
  humanPlayer: PlayerState | undefined;
  selectedTicker: StockTicker;
  onSelectTicker: (ticker: StockTicker) => void;
  canTrade: boolean;
  onQuickBuy: (ticker: StockTicker, shares: number) => void;
  onQuickSell: (ticker: StockTicker, shares: number) => void;
}

export function StockTickerBoard({
  game,
  humanPlayer,
  selectedTicker,
  onSelectTicker,
  canTrade,
  onQuickBuy,
  onQuickSell,
}: StockTickerBoardProps) {
  const fee = game.brokerFeeActive ? 200 : 0;

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0c161c] p-2.5 shadow-lg sm:p-3">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-300">
            NYSE 1970 Price Board
          </h2>
          {game.brokerFeeActive && (
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
              $200 Broker Fee
            </span>
          )}
        </div>
        <span className="font-mono text-[10px] text-slate-400">
          2-for-1 Split @ $150
        </span>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {STOCK_DEFS.map((def) => {
          const st = game.stocks[def.ticker];
          const delta = st.price - st.prevPrice;
          const held = humanPlayer?.holdings[def.ticker] ?? 0;
          const avgCost = humanPlayer?.avgCost[def.ticker] ?? 0;
          const shortPos = humanPlayer?.shorts[def.ticker];
          const isSelected = selectedTicker === def.ticker;
          const nearSplit = st.price >= 120;
          const canBuy10 = canTrade && (humanPlayer?.cash ?? 0) >= st.price * 10 + fee;

          return (
            <div
              key={def.ticker}
              role="button"
              tabIndex={0}
              onClick={() => onSelectTicker(def.ticker)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectTicker(def.ticker);
                }
              }}
              className={`group flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-all duration-150 active:scale-[0.99] cursor-pointer ${
                isSelected
                  ? "border-amber-400 bg-emerald-950/55 shadow-[0_0_0_1px_rgba(251,191,36,0.4)]"
                  : "border-slate-800/90 bg-slate-900/65 hover:border-slate-700 hover:bg-slate-900"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    style={{ backgroundColor: def.accent }}
                    className="inline-flex min-w-[36px] items-center justify-center rounded px-1.5 py-0.5 font-mono text-[10px] font-black text-white"
                  >
                    {def.ticker}
                  </span>
                  <span className="truncate text-xs font-semibold text-slate-100">
                    {def.name}
                  </span>
                  {nearSplit && (
                    <span className="shrink-0 rounded bg-amber-400/20 px-1 py-0.5 font-mono text-[9px] font-bold text-amber-300">
                      SPLIT!
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400">
                  <span>Div ${def.dividend}/sh</span>
                  {held > 0 && (
                    <span className="font-mono font-semibold text-emerald-300">
                      Own {held}sh ({st.price >= avgCost ? "+" : ""}${(st.price - avgCost) * held})
                    </span>
                  )}
                  {shortPos && shortPos.shares > 0 && (
                    <span className="font-mono font-semibold text-rose-300">
                      Short {shortPos.shares}sh @ ${shortPos.entryPrice}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <MiniSparkline history={st.history} up={delta >= 0} />

                <div className="min-w-[54px] text-right">
                  <div className="font-mono text-sm font-black text-white">
                    ${st.price}
                  </div>
                  <div
                    className={`font-mono text-[10px] font-bold ${
                      delta > 0
                        ? "text-emerald-400"
                        : delta < 0
                          ? "text-rose-400"
                          : "text-slate-500"
                    }`}
                  >
                    {delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : "0"}
                  </div>
                </div>

                {canTrade && (
                  <div className="hidden items-center gap-1 sm:flex">
                    <button
                      type="button"
                      disabled={!canBuy10}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectTicker(def.ticker);
                        onQuickBuy(def.ticker, 10);
                      }}
                      className="min-h-[34px] rounded-lg bg-emerald-600 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-emerald-500 active:scale-95 disabled:opacity-35"
                    >
                      +10
                    </button>
                    {held > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTicker(def.ticker);
                          onQuickSell(def.ticker, 10);
                        }}
                        className="min-h-[34px] rounded-lg bg-rose-600/90 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-rose-500 active:scale-95"
                      >
                        -10
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
