"use client";

import { useMemo, useState } from "react";
import {
  INDEX_NAME,
  STOCK_DEFS,
  computeMarketCap,
  formatMarketCap,
  formatMoney,
  roundCent,
  type AnalystRating,
  type GameState,
  type PlayerState,
  type StockTicker,
} from "@/lib/game-engine";

type SortKey = "symbol" | "name" | "price" | "marketCap" | "dividend" | "earnings" | "rating";

const SORT_OPTIONS: Array<{ key: SortKey; label: string; defaultDir: "asc" | "desc" }> = [
  { key: "name", label: "Name", defaultDir: "asc" },
  { key: "symbol", label: "Symbol", defaultDir: "asc" },
  { key: "price", label: "Price", defaultDir: "desc" },
  { key: "marketCap", label: "Market Cap", defaultDir: "desc" },
  { key: "dividend", label: "Dividend", defaultDir: "desc" },
  { key: "earnings", label: "Earnings", defaultDir: "desc" },
  { key: "rating", label: "Rating", defaultDir: "desc" },
];

const RATING_RANK: Record<AnalystRating, number> = {
  Buy: 3,
  Hold: 2,
  Sell: 1,
};

function MiniSparkline({ history, up, width = 48 }: { history: number[]; up: boolean; width?: number }) {
  if (history.length < 2) {
    return <div className="h-5 w-12 rounded bg-slate-800/60" />;
  }
  const min = Math.min(...history);
  const max = Math.max(...history);
  const range = Math.max(0.01, max - min);
  const pts = history
    .map((val, idx) => {
      const x = (idx / (history.length - 1)) * (width - 2) + 1;
      const y = 18 - ((val - min) / range) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} 20`} className="h-5 shrink-0 overflow-visible" style={{ width }}>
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
  onQuickCover: (ticker: StockTicker, shares: number) => void;
}

export function StockTickerBoard({
  game,
  humanPlayer,
  selectedTicker,
  onSelectTicker,
  canTrade,
  onQuickBuy,
  onQuickSell,
  onQuickCover,
}: StockTickerBoardProps) {
  const [sortKey, setSortKey] = useState<SortKey>("symbol");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const fee = game.brokerFeeActive ? 200 : 0;
  const indexDelta = roundCent(game.indexValue - game.prevIndexValue);
  const indexPct =
    game.prevIndexValue > 0 ? ((indexDelta / game.prevIndexValue) * 100).toFixed(2) : "0.00";

  function handleSortClick(key: SortKey, defaultDir: "asc" | "desc") {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(defaultDir);
    }
  }

  const sortedDefs = useMemo(() => {
    const dir = sortDir === "asc" ? 1 : -1;
    return [...STOCK_DEFS].sort((a, b) => {
      const sa = game.stocks[a.ticker];
      const sb = game.stocks[b.ticker];
      const symA = sa.displayTicker ?? a.ticker;
      const symB = sb.displayTicker ?? b.ticker;
      const nameA = sa.name ?? a.name;
      const nameB = sb.name ?? b.name;

      let cmp = 0;
      if (sortKey === "name") {
        cmp = nameA.localeCompare(nameB);
      } else if (sortKey === "symbol") {
        cmp = symA.localeCompare(symB);
      } else if (sortKey === "price") {
        cmp = sa.price - sb.price;
      } else if (sortKey === "marketCap") {
        cmp = computeMarketCap(sa) - computeMarketCap(sb);
      } else if (sortKey === "dividend") {
        cmp = sa.dividend - sb.dividend;
      } else if (sortKey === "earnings") {
        const ea = sa.lastEps ?? -Infinity;
        const eb = sb.lastEps ?? -Infinity;
        cmp = ea - eb;
      } else if (sortKey === "rating") {
        const ra = RATING_RANK[sa.analystRating ?? "Hold"];
        const rb = RATING_RANK[sb.analystRating ?? "Hold"];
        cmp = ra - rb;
      }

      if (cmp !== 0) return cmp * dir;
      return symA.localeCompare(symB);
    });
  }, [game.stocks, sortKey, sortDir]);

  return (
    <div className="space-y-2.5">
      {/* Price-Weighted Jones 20 Index Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/35 bg-gradient-to-r from-[#0e1e24] via-[#0c181f] to-[#0d1d1c] px-3 py-2.5 shadow-lg">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-300">
              {INDEX_NAME.toUpperCase()}
            </span>
            <span className="text-[11px] font-semibold text-slate-300">
              Price-Weighted {STOCK_DEFS.length}-Stock Average
            </span>
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-400">
            Divisor {game.indexDivisor.toFixed(4)} · Price-Weighted · Split &amp; Replacement Adjusted
          </div>
        </div>

        <div className="flex items-center gap-3">
          <MiniSparkline history={game.indexHistory} up={indexDelta >= 0} width={68} />
          <div className="text-right font-mono">
            <div className="text-base font-black text-white">
              {game.indexValue.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <div
              className={`text-[11px] font-bold ${
                indexDelta > 0
                  ? "text-emerald-400"
                  : indexDelta < 0
                    ? "text-rose-400"
                    : "text-slate-400"
              }`}
            >
              {indexDelta > 0 ? `+${indexDelta.toFixed(2)}` : indexDelta.toFixed(2)} (
              {indexDelta >= 0 ? "+" : ""}
              {indexPct}%)
            </div>
          </div>
        </div>
      </div>

      {/* 20-Stock Board */}
      <div className="rounded-2xl border border-emerald-950/90 bg-[#0b151a] p-2.5 shadow-lg sm:p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300">
            NYSE 1970 Tape ({STOCK_DEFS.length} Stocks)
          </h2>
          <span className="font-mono text-[11px] text-slate-400">
            $0.01 ticks · Split &gt;$100 · Rev ≤$1 · Delist &lt;$5M
          </span>
        </div>

        {/* Sort Bar: Name, Symbol, Price, Dividend, Earnings, Analyst Rating */}
        <div className="mb-2 flex flex-wrap items-center gap-1 px-0.5">
          <span className="mr-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Sort:
          </span>
          {SORT_OPTIONS.map((opt) => {
            const active = sortKey === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleSortClick(opt.key, opt.defaultDir)}
                className={`min-h-[28px] rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold transition active:scale-95 ${
                  active
                    ? "border-amber-400/70 bg-amber-500/20 text-amber-200"
                    : "border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                {opt.label}
                {active ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
              </button>
            );
          })}
        </div>

        <div className="max-h-[560px] space-y-1.5 overflow-y-auto pr-0.5 pb-3">
          {sortedDefs.map((def) => {
            const st = game.stocks[def.ticker];
            const sym = st.displayTicker ?? def.ticker;
            const companyName = st.name ?? def.name;
            const badgeColor = st.accent ?? def.accent;
            const rating = st.analystRating ?? "Hold";
            const recentSplits = st.recentSplits ?? [];

            const delta = roundCent(st.price - st.prevPrice);
            const isSelected = selectedTicker === def.ticker;
            const held = humanPlayer?.holdings[def.ticker] ?? 0;
            const avgCost = humanPlayer?.avgCost[def.ticker] ?? 0;
            const shortPos = humanPlayer?.shorts[def.ticker];
            const shortShares = shortPos?.shares ?? 0;
            const canBuy10 =
              canTrade &&
              humanPlayer !== undefined &&
              shortShares === 0 &&
              humanPlayer.cash >= roundCent(st.price * 10 + fee);
            const canBuy100 =
              canTrade &&
              humanPlayer !== undefined &&
              shortShares === 0 &&
              humanPlayer.cash >= roundCent(st.price * 100 + fee);

            const aboveSplitThreshold = st.price > 100;
            const inReverseZone = st.price <= 1;

            const mktCap = computeMarketCap(st);
            const longPnl = roundCent((st.price - avgCost) * held);
            const shortPnl = shortPos ? roundCent((shortPos.entryPrice - st.price) * shortShares) : 0;

            const ratingClasses =
              rating === "Buy"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : rating === "Sell"
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-200";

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
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-all duration-150 active:scale-[0.99] ${
                  isSelected
                    ? "border-amber-400 bg-emerald-950/55 shadow-[0_0_0_1px_rgba(251,191,36,0.4)]"
                    : "border-slate-800/90 bg-slate-900/65 hover:border-slate-700 hover:bg-slate-900"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={{ backgroundColor: badgeColor }}
                      className="inline-flex min-w-[36px] items-center justify-center rounded px-1.5 py-0.5 font-mono text-[10px] font-black text-white"
                    >
                      {sym}
                    </span>
                    <span className="truncate text-xs font-semibold text-slate-100">
                      {companyName}
                    </span>
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${ratingClasses}`}
                    >
                      {rating}
                    </span>
                    {aboveSplitThreshold && (
                      <span className="shrink-0 rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300">
                        SPLIT?
                      </span>
                    )}
                    {inReverseZone && (
                      <span className="shrink-0 rounded bg-orange-500 px-1.5 py-0.5 font-mono text-[9px] font-black text-slate-950">
                        REV SPLIT?
                      </span>
                    )}
                    {recentSplits.map((sp) => (
                      <span
                        key={sp.id}
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-black ${
                          sp.kind === "forward"
                            ? "bg-emerald-500 text-slate-950"
                            : "bg-rose-600 text-white"
                        }`}
                      >
                        {sp.label} SPLIT
                      </span>
                    ))}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400">
                    <span>Cap {formatMarketCap(mktCap)}</span>
                    <span>
                      Div{" "}
                      {st.dividend > 0 ? (
                        <span className="font-mono text-slate-300">{formatMoney(st.dividend)}/sh</span>
                      ) : (
                        <span className="font-mono text-slate-500">None</span>
                      )}
                    </span>
                  </div>

                  {st.lastEps !== null && (
                    <div className="mt-0.5 text-[10px]">
                      <span
                        className={`font-mono ${
                          st.lastEps >= 0 ? "text-emerald-300/90" : "text-rose-300/90"
                        }`}
                      >
                        EPS {formatMoney(st.lastEps)}
                        {st.lastEarningsMonth ? ` (${st.lastEarningsMonth})` : ""}
                      </span>
                    </div>
                  )}

                  {(held > 0 || (shortShares > 0 && shortPos)) && (
                    <div className="mt-0.5 font-mono text-[10px] font-semibold">
                      {held > 0 && (
                        <span>
                          <span className="text-emerald-400">+{held}sh</span>{" "}
                          <span className={longPnl >= 0 ? "text-emerald-400" : "text-rose-400"}>
                            ({longPnl >= 0 ? "+" : ""}
                            {formatMoney(longPnl)})
                          </span>
                        </span>
                      )}
                      {shortShares > 0 && shortPos && (
                        <span>
                          <span className="text-rose-400">-{shortShares}sh</span>{" "}
                          <span className={shortPnl >= 0 ? "text-emerald-400" : "text-rose-400"}>
                            ({shortPnl >= 0 ? "+" : ""}
                            {formatMoney(shortPnl)})
                          </span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <MiniSparkline history={st.history} up={delta >= 0} />

                  <div className="min-w-[62px] text-right">
                    <div className="font-mono text-sm font-black text-white">
                      {formatMoney(st.price)}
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
                      {delta > 0 ? `+${delta.toFixed(2)}` : delta < 0 ? delta.toFixed(2) : "0.00"}
                    </div>
                  </div>

                  {canTrade && (
                    <div className="hidden items-center gap-1 sm:flex">
                      {shortShares > 0 ? (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTicker(def.ticker);
                              onQuickCover(def.ticker, Math.min(shortShares, 10));
                            }}
                            className="min-h-[34px] rounded-lg bg-indigo-500 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-indigo-400 active:scale-95"
                          >
                            Cov {Math.min(shortShares, 10)}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTicker(def.ticker);
                              onQuickCover(def.ticker, Math.min(shortShares, 100));
                            }}
                            className="min-h-[34px] rounded-lg bg-indigo-600 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-indigo-500 active:scale-95"
                          >
                            Cov {Math.min(shortShares, 100)}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTicker(def.ticker);
                              onQuickCover(def.ticker, shortShares);
                            }}
                            className="min-h-[34px] rounded-lg bg-indigo-700 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-indigo-600 active:scale-95"
                          >
                            All
                          </button>
                        </>
                      ) : (
                        <>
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
                          <button
                            type="button"
                            disabled={!canBuy100}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTicker(def.ticker);
                              onQuickBuy(def.ticker, 100);
                            }}
                            className="min-h-[34px] rounded-lg bg-emerald-700 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-emerald-600 active:scale-95 disabled:opacity-35"
                          >
                            +100
                          </button>
                          {held > 0 && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectTicker(def.ticker);
                                  onQuickSell(def.ticker, Math.min(held, 10));
                                }}
                                className="min-h-[34px] rounded-lg bg-rose-500 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-rose-400 active:scale-95"
                              >
                                -10
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectTicker(def.ticker);
                                  onQuickSell(def.ticker, Math.min(held, 100));
                                }}
                                className="min-h-[34px] rounded-lg bg-rose-600 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-rose-500 active:scale-95"
                              >
                                -100
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectTicker(def.ticker);
                                  onQuickSell(def.ticker, held);
                                }}
                                className="min-h-[34px] rounded-lg bg-rose-700 px-2 font-mono text-[11px] font-bold text-white transition hover:bg-rose-600 active:scale-95"
                              >
                                All
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
