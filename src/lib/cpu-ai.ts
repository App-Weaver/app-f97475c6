import {
  STOCK_DEFS,
  STOCK_MAP,
  computeRemainingShortCapacity,
  roundCent,
  type CpuDifficulty,
  type GameState,
  type StockTicker,
  type TradeAction,
  endPlayerTurn,
  executeTrade,
  nextRandom,
  rollDiceAndAdvance,
} from "@/lib/game-engine";

export const DIFFICULTY_META: Record<
  CpuDifficulty,
  { label: string; badge: string; blurb: string; color: string }
> = {
  rookie: {
    label: "Rookie",
    badge: "LVL 1",
    blurb: "Timid trader; holds too much cash and occasionally chases spikes.",
    color: "#64748b",
  },
  broker: {
    label: "Broker",
    badge: "LVL 2",
    blurb: "Balanced floor trader; builds steady dividend & blue-chip positions.",
    color: "#0284c7",
  },
  shark: {
    label: "Shark",
    badge: "LVL 3",
    blurb: "Aggressive momentum player; buys Bear dips, shorts weak names, uses margin.",
    color: "#d97706",
  },
  tycoon: {
    label: "Tycoon",
    badge: "LVL 4",
    blurb: "Master strategist; hunts >$100 splits, avoids $1 reverse splits, optimizes yield.",
    color: "#dc2626",
  },
};

function scoreStockForBuy(
  state: GameState,
  ticker: StockTicker,
  difficulty: CpuDifficulty,
  rngVal: number,
): number {
  const def = STOCK_MAP[ticker];
  const st = state.stocks[ticker];
  const yieldRatio = st.dividend / Math.max(0.01, st.price);
  const delta = st.price - st.prevPrice;
  const nearSplit = st.price >= 95;
  const epsBonus = st.lastEps !== null ? (st.lastEps > 0 ? 8 : -10) : 0;

  if (difficulty === "rookie") {
    return rngVal * 50 + (delta > 0 ? 12 : -5);
  }

  if (difficulty === "broker") {
    let score = yieldRatio * 420 + rngVal * 15 + epsBonus * 0.5;
    if (def.volatility === "low") score += 10;
    if (st.price < def.startPrice && st.price > 10) score += 8;
    return score;
  }

  if (difficulty === "shark") {
    let score = yieldRatio * 320 + rngVal * 10 + epsBonus;
    if (state.marketCycle === "bull" && delta > 0) score += 18;
    if (state.marketCycle === "bear" && st.price < def.startPrice * 0.85 && st.price > 10) score += 22;
    if (nearSplit) score += 18;
    if (def.volatility === "high" && state.marketCycle === "bull") score += 14;
    return score;
  }

  // Tycoon: calculates expected value from >$100 split chance, dynamic dividend yield, EPS, cycle, and avoiding <=$1 crashes
  let score = yieldRatio * 480 + rngVal * 6 + epsBonus * 1.25;
  if (st.price > 100) {
    score += 24;
  } else if (st.price >= 88) {
    score += 14;
  }
  if (st.price <= 5) {
    score -= 22; // Avoid distressed / reverse-split zone
  } else if (st.price <= def.startPrice * 0.75) {
    score += 24;
  }
  if (state.marketCycle === "bull") {
    score += def.volatility === "high" ? 18 : 8;
  } else if (state.marketCycle === "bear") {
    score += def.volatility === "low" ? 18 : -10;
  }
  if (delta > 0 && st.price >= 80) score += 12;
  return score;
}

export function decideCpuTrades(state: GameState): TradeAction[] {
  if (state.phase !== "trade") return [];
  const player = state.players[state.currentPlayerIndex];
  if (!player || !player.isCpu) return [];

  const diff = player.difficulty;
  const actions: TradeAction[] = [];
  let rng = state.rngState ^ (player.position * 31 + state.round * 97);
  let simCash = player.cash;
  let simLoan = player.loan;
  const fee = state.brokerFeeActive ? 200 : 0;
  const maxRds = state.config.maxRounds;
  const isNearEnd = maxRds !== null && state.round >= maxRds - 1;
  const isFinalRound = maxRds !== null && state.round >= maxRds;

  // Track which tickers are currently shorted or held so we never violate exclusive Long/Short
  const activeShorts = new Set<StockTicker>();
  const activeLongs = new Set<StockTicker>();
  for (const def of STOCK_DEFS) {
    if ((player.holdings[def.ticker] || 0) > 0) activeLongs.add(def.ticker);
    if ((player.shorts[def.ticker]?.shares || 0) > 0) activeShorts.add(def.ticker);
  }

  // 1. Cover profitable or risky shorts first
  for (const def of STOCK_DEFS) {
    const sh = player.shorts[def.ticker];
    if (!sh || sh.shares <= 0) continue;
    const price = state.stocks[def.ticker].price;
    const gainPerShare = sh.entryPrice - price;
    if (
      gainPerShare >= 12 ||
      (state.marketCycle === "bull" && gainPerShare >= -5) ||
      isNearEnd
    ) {
      actions.push({ type: "cover", ticker: def.ticker, shares: sh.shares });
      simCash += gainPerShare * sh.shares - fee;
      activeShorts.delete(def.ticker);
    }
  }

  // 2. Margin loan management (Shark & Tycoon)
  if (diff === "shark" || diff === "tycoon") {
    if (
      state.marketCycle === "bull" &&
      simLoan < (diff === "tycoon" ? 4000 : 2000) &&
      !isNearEnd &&
      simCash < 2500
    ) {
      actions.push({ type: "borrow_loan" });
      simCash += 2000;
      simLoan += 2000;
    } else if (
      simLoan >= 2000 &&
      (state.marketCycle === "bear" || isNearEnd) &&
      simCash >= 2600
    ) {
      actions.push({ type: "repay_loan" });
      simCash -= 2000;
      simLoan -= 2000;
    }
  }

  // 3. Evaluate selling existing holdings
  for (const def of STOCK_DEFS) {
    const held = player.holdings[def.ticker] || 0;
    if (held <= 0) continue;
    const price = state.stocks[def.ticker].price;
    const basis = player.avgCost[def.ticker] || def.startPrice;
    const gain = price - basis;

    if (diff === "rookie") {
      let rv: number;
      [rv, rng] = nextRandom(rng);
      if ((gain <= -10 && rv < 0.45) || (gain >= 15 && rv < 0.4)) {
        const sellQty = Math.max(1, Math.floor(held / 2));
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash += sellQty * price - fee;
        if (sellQty >= held) activeLongs.delete(def.ticker);
      }
    } else if (diff === "broker") {
      if (gain >= 28 && price < 98) {
        const sellQty = Math.max(1, Math.floor(held / 2));
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash += sellQty * price - fee;
        if (sellQty >= held) activeLongs.delete(def.ticker);
      }
    } else if (diff === "shark" || diff === "tycoon") {
      const aboveSplitZone = price >= 98;
      if (!aboveSplitZone && state.marketCycle === "bear" && def.volatility === "high" && gain >= 10) {
        actions.push({ type: "sell", ticker: def.ticker, shares: held });
        simCash += held * price - fee;
        activeLongs.delete(def.ticker);
      } else if (gain >= 42 && !aboveSplitZone) {
        const sellQty = Math.max(1, Math.floor(held / 2));
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash += sellQty * price - fee;
        if (sellQty >= held) activeLongs.delete(def.ticker);
      }
    }
  }

  // 4. Short selling opportunity in Bear Market (Shark & Tycoon) — respects exclusive position & 50% cap
  if (
    (diff === "shark" || diff === "tycoon") &&
    state.marketCycle === "bear" &&
    !isFinalRound &&
    simCash >= fee
  ) {
    const remainingShortCap = computeRemainingShortCapacity(player, state.stocks);
    const shortCandidate = STOCK_DEFS.filter(
      (d) =>
        d.volatility === "high" &&
        state.stocks[d.ticker].price >= 45 &&
        !activeLongs.has(d.ticker) &&
        !activeShorts.has(d.ticker),
    ).sort((a, b) => state.stocks[b.ticker].price - state.stocks[a.ticker].price)[0];

    if (shortCandidate && remainingShortCap >= state.stocks[shortCandidate.ticker].price * 5) {
      const p = state.stocks[shortCandidate.ticker].price;
      const maxShares = Math.floor(remainingShortCap / p);
      const qty = Math.min(20, Math.max(5, Math.floor(maxShares / 2)));
      if (qty > 0 && qty * p <= remainingShortCap) {
        actions.push({ type: "short", ticker: shortCandidate.ticker, shares: qty });
        activeShorts.add(shortCandidate.ticker);
        simCash -= fee;
      }
    }
  }

  // 5. Buy top-ranked stocks (never buy a stock currently shorted!)
  const cashReserve =
    diff === "rookie"
      ? 3500
      : diff === "broker"
        ? 1500
        : diff === "shark"
          ? 800
          : 500;

  if (simCash > cashReserve + fee) {
    const scored = STOCK_DEFS.filter((def) => !activeShorts.has(def.ticker))
      .map((def) => {
        let rv: number;
        [rv, rng] = nextRandom(rng);
        return {
          ticker: def.ticker,
          price: state.stocks[def.ticker].price,
          score: scoreStockForBuy(state, def.ticker, diff, rv),
        };
      })
      .sort((a, b) => b.score - a.score);

    const maxPicks = diff === "rookie" ? 1 : 2;
    let picks = 0;
    for (const candidate of scored) {
      if (picks >= maxPicks) break;
      const spendable = simCash - cashReserve - fee;
      if (spendable < candidate.price * 10) continue;
      const maxBudget =
        picks === 0 && maxPicks > 1 ? roundCent(spendable * 0.65) : spendable;
      const lots = Math.floor(maxBudget / (candidate.price * 10));
      if (lots <= 0) continue;
      const shares = lots * 10;
      actions.push({ type: "buy", ticker: candidate.ticker, shares });
      simCash = roundCent(simCash - (shares * candidate.price + fee));
      picks += 1;
    }
  }

  return actions;
}

export function runCompleteCpuTurn(state: GameState): GameState {
  if (state.phase === "finished") return state;
  const player = state.players[state.currentPlayerIndex];
  if (!player || !player.isCpu) return state;

  let next = state.phase === "roll" ? rollDiceAndAdvance(state) : state;
  const actions = decideCpuTrades(next);
  for (const act of actions) {
    next = executeTrade(next, act);
  }
  next = endPlayerTurn(next);
  return next;
}
