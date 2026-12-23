import {
  STOCK_DEFS,
  STOCK_MAP,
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
    blurb: "Master strategist; hunts 2-for-1 splits near $150, optimizes yield & cycles.",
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
  const yieldRatio = def.dividend / Math.max(10, st.price);
  const delta = st.price - st.prevPrice;
  const distToSplit = 150 - st.price;

  if (difficulty === "rookie") {
    // Rookie makes noisy, mildly reactive picks
    return rngVal * 50 + (delta > 0 ? 12 : -5);
  }

  if (difficulty === "broker") {
    // Broker favors steady dividends and reasonable prices
    let score = yieldRatio * 420 + rngVal * 15;
    if (def.volatility === "low") score += 10;
    if (st.price < def.startPrice) score += 8;
    return score;
  }

  if (difficulty === "shark") {
    // Shark buys dips in bear markets and rides momentum in bull markets
    let score = yieldRatio * 320 + rngVal * 10;
    if (state.marketCycle === "bull" && delta > 0) score += 18;
    if (state.marketCycle === "bear" && st.price < def.startPrice * 0.85) score += 22;
    if (distToSplit <= 35 && distToSplit > 0) score += 20;
    if (def.volatility === "high" && state.marketCycle === "bull") score += 14;
    return score;
  }

  // Tycoon: calculates expected value from split proximity, dividend yield, cycle, and mean reversion
  let score = yieldRatio * 480 + rngVal * 6;
  if (distToSplit <= 30 && distToSplit > 0) {
    score += 42 - distToSplit; // Strong split hunting!
  }
  if (st.price <= def.startPrice * 0.75) {
    score += 26; // Deep value rebound
  }
  if (state.marketCycle === "bull") {
    score += def.volatility === "high" ? 18 : 8;
  } else if (state.marketCycle === "bear") {
    score += def.volatility === "low" ? 18 : -10;
  }
  if (delta > 0 && st.price >= 110) score += 14;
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

  // 1. Cover profitable or risky shorts first
  for (const def of STOCK_DEFS) {
    const sh = player.shorts[def.ticker];
    if (!sh || sh.shares <= 0) continue;
    const price = state.stocks[def.ticker].price;
    const gainPerShare = sh.entryPrice - price;
    if (
      gainPerShare >= 15 ||
      (state.marketCycle === "bull" && gainPerShare >= -5) ||
      state.round >= state.config.maxRounds - 1
    ) {
      actions.push({ type: "cover", ticker: def.ticker, shares: sh.shares });
      simCash += gainPerShare * sh.shares - fee;
    }
  }

  // 2. Margin loan management (Shark & Tycoon)
  if (diff === "shark" || diff === "tycoon") {
    if (
      state.marketCycle === "bull" &&
      simLoan < (diff === "tycoon" ? 4000 : 2000) &&
      state.round <= state.config.maxRounds - 2 &&
      simCash < 2500
    ) {
      actions.push({ type: "borrow_loan" });
      simCash += 2000;
      simLoan += 2000;
    } else if (
      simLoan >= 2000 &&
      (state.marketCycle === "bear" || state.round >= state.config.maxRounds - 1) &&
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
      // Rookie panic-sells on dips or takes tiny profits early
      if ((gain <= -10 && rv < 0.45) || (gain >= 15 && rv < 0.4)) {
        const sellQty = Math.max(10, Math.floor((held / 2) / 10) * 10);
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash += sellQty * price - fee;
      }
    } else if (diff === "broker") {
      if (gain >= 30 && price < 120) {
        const sellQty = Math.max(10, Math.floor((held / 2) / 10) * 10);
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash += sellQty * price - fee;
      }
    } else if (diff === "shark" || diff === "tycoon") {
      // Hold near split ($120+); sell overextended non-split names in Bear cycles
      const nearSplit = price >= 115;
      if (!nearSplit && state.marketCycle === "bear" && def.volatility === "high" && gain >= 10) {
        actions.push({ type: "sell", ticker: def.ticker, shares: held });
        simCash += held * price - fee;
      } else if (gain >= 45 && !nearSplit) {
        const sellQty = Math.max(10, Math.floor((held / 2) / 10) * 10);
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash += sellQty * price - fee;
      }
    }
  }

  // 4. Short selling opportunity in Bear Market (Shark & Tycoon)
  if (
    (diff === "shark" || diff === "tycoon") &&
    state.marketCycle === "bear" &&
    state.round < state.config.maxRounds &&
    simCash >= 2000
  ) {
    const shortCandidate = STOCK_DEFS.filter(
      (d) =>
        d.volatility === "high" &&
        state.stocks[d.ticker].price >= 70 &&
        !(player.shorts[d.ticker]?.shares),
    ).sort((a, b) => state.stocks[b.ticker].price - state.stocks[a.ticker].price)[0];

    if (shortCandidate) {
      const p = state.stocks[shortCandidate.ticker].price;
      const qty = simCash >= p * 20 ? 20 : 10;
      if (simCash >= Math.round(qty * p * 0.5) + fee) {
        actions.push({ type: "short", ticker: shortCandidate.ticker, shares: qty });
        simCash -= fee;
      }
    }
  }

  // 5. Buy top-ranked stocks
  const cashReserve =
    diff === "rookie"
      ? 3500
      : diff === "broker"
        ? 1500
        : diff === "shark"
          ? 800
          : 500;

  if (simCash > cashReserve + fee) {
    const scored = STOCK_DEFS.map((def) => {
      let rv: number;
      [rv, rng] = nextRandom(rng);
      return {
        ticker: def.ticker,
        price: state.stocks[def.ticker].price,
        score: scoreStockForBuy(state, def.ticker, diff, rv),
      };
    }).sort((a, b) => b.score - a.score);

    const maxPicks = diff === "rookie" ? 1 : 2;
    let picks = 0;
    for (const candidate of scored) {
      if (picks >= maxPicks) break;
      const spendable = simCash - cashReserve - fee;
      if (spendable < candidate.price * 10) continue;
      // Avoid concentrating 100% in one stock on Round 1 for Broker/Tycoon
      const maxBudget =
        picks === 0 && maxPicks > 1 ? Math.round(spendable * 0.65) : spendable;
      const lots = Math.floor(maxBudget / (candidate.price * 10));
      if (lots <= 0) continue;
      const shares = lots * 10;
      actions.push({ type: "buy", ticker: candidate.ticker, shares });
      simCash -= shares * candidate.price + fee;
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
