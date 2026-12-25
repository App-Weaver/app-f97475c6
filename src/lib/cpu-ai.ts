import {
  DELIST_MARKET_CAP,
  STOCK_DEFS,
  computeMarketCap,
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
    blurb: "Casual newcomer; buys small lots on hunches, holds lots of cash, and often sells early.",
    color: "#64748b",
  },
  broker: {
    label: "Broker",
    badge: "LVL 2",
    blurb: "Cautious dividend investor; avoids margin and shorting, keeps cash reserves, takes modest profits.",
    color: "#0284c7",
  },
  shark: {
    label: "Shark",
    badge: "LVL 3",
    blurb: "Tactical cycle trader; rides momentum, shorts Sell-rated laggards, uses margin selectively.",
    color: "#d97706",
  },
  tycoon: {
    label: "Tycoon",
    badge: "LVL 4",
    blurb: "Elite Wall Street operator; combines EPS, analyst ratings, split targets, shorting, and optimal sizing.",
    color: "#dc2626",
  },
};

function scoreStockForBuy(
  state: GameState,
  ticker: StockTicker,
  difficulty: CpuDifficulty,
  rngVal: number,
  currentlyHeldCount: number,
): number {
  const st = state.stocks[ticker];
  const mktCap = computeMarketCap(st);

  // Never buy stocks on the brink of <$5M delisting or reverse-split distress
  if (mktCap < DELIST_MARKET_CAP * 3 || st.price <= 1.25) {
    return -500;
  }

  const yieldRatio = st.dividend / Math.max(0.01, st.price);
  const pctMove = (st.price - st.prevPrice) / Math.max(0.01, st.prevPrice);
  const relPrice = st.price / Math.max(1, st.startPrice);
  const epsYield = st.lastEps !== null ? st.lastEps / Math.max(0.01, st.price) : 0;
  const ratingScore =
    st.analystRating === "Buy" ? 26 : st.analystRating === "Sell" ? -28 : 4;

  // Moving average trend across recent history
  let trendBonus = 0;
  if (st.history.length >= 4) {
    const recent = st.history.slice(-5);
    const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
    trendBonus = Math.max(-15, Math.min(15, ((st.price - avg) / Math.max(0.01, avg)) * 110));
  }

  // Slight diversification bonus so CPUs don't go 100% all-in on one ticker
  const divPenalty = currentlyHeldCount > 0 ? -6 : 6;

  if (difficulty === "rookie") {
    // Casual newcomer: mostly noisy hunches with very light signal awareness
    return (
      ratingScore * 0.2 +
      yieldRatio * 90 +
      (pctMove > 0 ? 4 : -2) +
      rngVal * 44
    );
  }

  if (difficulty === "broker") {
    // Cautious moderate trader: decent dividend bias, higher noise, slower reaction to trends/EPS
    let score =
      ratingScore * 0.55 +
      yieldRatio * 300 +
      epsYield * 180 +
      trendBonus * 0.2 +
      divPenalty * 0.5 +
      rngVal * 22;
    if (st.volatility === "low") score += 6;
    if (st.price <= 5) score -= 12;
    return score;
  }

  if (difficulty === "shark") {
    let score =
      ratingScore * 1.2 +
      yieldRatio * 380 +
      epsYield * 620 +
      trendBonus * 0.9 +
      divPenalty +
      rngVal * 6;
    if (state.marketCycle === "bull") {
      score += st.volatility === "high" ? 20 : 8;
      if (pctMove > 0) score += 14;
    } else if (state.marketCycle === "bear") {
      score += st.volatility === "low" ? 18 : -10;
      if (relPrice < 0.8 && mktCap >= 500_000_000) score += 20;
    }
    if (st.price > 100 && st.price <= 130) score += 18;
    if (st.price <= 4) score -= 28;
    return score;
  }

  // Tycoon: full multi-factor expected value (analyst rating, EPS yield, dynamic dividend, split band, cycle beta, market cap safety)
  let score =
    ratingScore * 1.35 +
    yieldRatio * 560 +
    epsYield * 820 +
    trendBonus * 1.05 +
    divPenalty * 1.2 +
    rngVal * 3.5;

  if (st.price > 100 && st.price <= 130) {
    score += 22; // Prime 2:1 split window
  } else if (st.price >= 88 && st.price <= 100) {
    score += 12;
  }
  if (mktCap >= 5_000_000_000) score += 8;
  if (st.price <= 5 || mktCap < 100_000_000) score -= 35;
  else if (relPrice <= 0.78) score += 24;

  if (state.marketCycle === "bull") {
    score += st.volatility === "high" ? 22 : 10;
    if (pctMove > 0) score += 12;
  } else if (state.marketCycle === "bear") {
    score += st.volatility === "low" ? 22 : -14;
  }
  return score;
}

function scoreStockForShort(state: GameState, ticker: StockTicker): number {
  const st = state.stocks[ticker];
  const mktCap = computeMarketCap(st);
  // Don't short right at delisting threshold (positions wipe on delist) or penny stocks
  if (mktCap < DELIST_MARKET_CAP * 4 || st.price < 15) return -500;

  let score = 0;
  if (st.analystRating === "Sell") score += 32;
  else if (st.analystRating === "Buy") score -= 35;

  const pctMove = (st.price - st.prevPrice) / Math.max(0.01, st.prevPrice);
  if (pctMove < 0) score += Math.min(20, Math.abs(pctMove) * 180);

  if (st.lastEps !== null && st.lastEps < 0) score += 20;
  if (st.dividend === 0) score += 6;
  if (st.volatility === "high") score += 14;
  if (state.marketCycle === "bear") score += 18;
  else if (state.marketCycle === "bull") score -= 24;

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

  const activeShorts = new Set<StockTicker>();
  const activeLongs = new Set<StockTicker>();
  for (const def of STOCK_DEFS) {
    if ((player.holdings[def.ticker] || 0) > 0) activeLongs.add(def.ticker);
    if ((player.shorts[def.ticker]?.shares || 0) > 0) activeShorts.add(def.ticker);
  }

  // 1. Smart short covering (profit target, stop-loss, analyst Buy flip, or delisting protection)
  for (const def of STOCK_DEFS) {
    const sh = player.shorts[def.ticker];
    if (!sh || sh.shares <= 0) continue;
    const st = state.stocks[def.ticker];
    const pctProfit = (sh.entryPrice - st.price) / Math.max(0.01, sh.entryPrice);
    const nearDelist = computeMarketCap(st) < DELIST_MARKET_CAP * 4;
    const shouldCover =
      isNearEnd ||
      nearDelist ||
      pctProfit >= (diff === "tycoon" ? 0.2 : 0.16) ||
      pctProfit <= -0.16 ||
      st.analystRating === "Buy" ||
      (state.marketCycle === "bull" && pctProfit >= -0.05);

    if (shouldCover) {
      actions.push({ type: "cover", ticker: def.ticker, shares: sh.shares });
      simCash = roundCent(simCash + (sh.entryPrice - st.price) * sh.shares - fee);
      activeShorts.delete(def.ticker);
    }
  }

  // 2. Smart margin loan management (Shark & Tycoon only; Rookie and Broker play cash-only)
  if (diff === "shark" || diff === "tycoon") {
    const maxLoan = diff === "tycoon" ? 6000 : 4000;
    if (
      state.marketCycle === "bull" &&
      simLoan < maxLoan &&
      !isNearEnd &&
      simCash < 2200
    ) {
      actions.push({ type: "borrow_loan" });
      simCash = roundCent(simCash + 2000);
      simLoan += 2000;
    } else if (
      simLoan >= 2000 &&
      (state.marketCycle === "bear" || isNearEnd || simCash >= 4800) &&
      simCash >= 2400
    ) {
      actions.push({ type: "repay_loan" });
      simCash = roundCent(simCash - 2000);
      simLoan -= 2000;
    }
  }

  // 3. Evaluate selling existing holdings (percentage-based profit taking, delisting exit, Sell-rating trim)
  for (const def of STOCK_DEFS) {
    const held = player.holdings[def.ticker] || 0;
    if (held <= 0) continue;
    const st = state.stocks[def.ticker];
    const basis = player.avgCost[def.ticker] || st.startPrice;
    const pctGain = (st.price - basis) / Math.max(0.01, basis);
    const mktCap = computeMarketCap(st);
    const inSplitWindow = st.price > 100 && st.price <= 130;

    // All CPUs exit longs before a <$5M delisting wipes them out
    if (mktCap < DELIST_MARKET_CAP * 4 || st.price <= 1.1) {
      actions.push({ type: "sell", ticker: def.ticker, shares: held });
      simCash = roundCent(simCash + held * st.price - fee);
      activeLongs.delete(def.ticker);
      continue;
    }

    if (diff === "rookie") {
      // Rookie often takes small profits too early or panic-sells on modest dips
      if (pctGain >= 0.12 || pctGain <= -0.12) {
        const sellQty = Math.max(1, Math.floor(held * 0.65));
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash = roundCent(simCash + sellQty * st.price - fee);
        if (sellQty >= held) activeLongs.delete(def.ticker);
      }
    } else if (diff === "broker") {
      // Broker trims modestly early and exits some Sell ratings without chasing split windows
      if (st.analystRating === "Sell" && pctGain > 0) {
        const sellQty = Math.max(1, Math.floor(held * 0.6));
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash = roundCent(simCash + sellQty * st.price - fee);
        if (sellQty >= held) activeLongs.delete(def.ticker);
      } else if (pctGain >= 0.22) {
        const sellQty = Math.max(1, Math.floor(held * 0.5));
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash = roundCent(simCash + sellQty * st.price - fee);
        if (sellQty >= held) activeLongs.delete(def.ticker);
      }
    } else {
      // Shark & Tycoon: rotate out of Sell-rated or bear-exposed high-vol names into stronger Buy setups
      const bearDump =
        state.marketCycle === "bear" &&
        st.volatility === "high" &&
        st.analystRating !== "Buy" &&
        pctGain >= 0.08;
      const sellSignal =
        st.analystRating === "Sell" &&
        !inSplitWindow &&
        (st.lastEps === null || st.lastEps <= 0 || pctGain >= 0.05);
      const takeProfits = pctGain >= (diff === "tycoon" ? 0.55 : 0.45) && !inSplitWindow;

      if (bearDump || sellSignal) {
        actions.push({ type: "sell", ticker: def.ticker, shares: held });
        simCash = roundCent(simCash + held * st.price - fee);
        activeLongs.delete(def.ticker);
      } else if (takeProfits) {
        const sellQty = Math.max(1, Math.floor(held * 0.45));
        actions.push({ type: "sell", ticker: def.ticker, shares: sellQty });
        simCash = roundCent(simCash + sellQty * st.price - fee);
        if (sellQty >= held) activeLongs.delete(def.ticker);
      }
    }
  }

  // 4. Tactical short selling (Shark & Tycoon in Bear or weak Normal markets) — respects exclusive position & 50% cap
  if (
    (diff === "shark" || diff === "tycoon") &&
    state.marketCycle !== "bull" &&
    !isFinalRound &&
    simCash >= fee
  ) {
    const remainingShortCap = computeRemainingShortCapacity(player, state.stocks);
    const shortCandidates = STOCK_DEFS.filter(
      (d) => !activeLongs.has(d.ticker) && !activeShorts.has(d.ticker),
    )
      .map((d) => ({
        ticker: d.ticker,
        price: state.stocks[d.ticker].price,
        score: scoreStockForShort(state, d.ticker),
      }))
      .filter((c) => c.score >= (diff === "tycoon" ? 28 : 34))
      .sort((a, b) => b.score - a.score);

    const bestShort = shortCandidates[0];
    if (bestShort && remainingShortCap >= bestShort.price * 5) {
      const maxShares = Math.floor(remainingShortCap / bestShort.price);
      const targetRatio = diff === "tycoon" ? 0.45 : 0.35;
      const qty = Math.min(40, Math.max(5, Math.floor(maxShares * targetRatio)));
      if (qty > 0 && qty * bestShort.price <= remainingShortCap) {
        actions.push({ type: "short", ticker: bestShort.ticker, shares: qty });
        activeShorts.add(bestShort.ticker);
        simCash = roundCent(simCash - fee);
      }
    }
  }

  // 5. Diversified buying of top-ranked stocks (never buy a shorted ticker)
  const cashReserve =
    diff === "rookie"
      ? 2800
      : diff === "broker"
        ? 1800
        : diff === "shark"
          ? 400
          : 200;

  // Rookie occasionally sits out a turn; Broker sometimes pauses in choppy turns
  const [sitOutRoll, afterSitOutRng] = nextRandom(rng);
  rng = afterSitOutRng;
  const skipBuying =
    (diff === "rookie" && sitOutRoll < 0.35) ||
    (diff === "broker" && sitOutRoll < 0.15);

  if (!skipBuying && simCash > cashReserve + fee) {
    const scored = STOCK_DEFS.filter((def) => !activeShorts.has(def.ticker))
      .map((def) => {
        let rv: number;
        [rv, rng] = nextRandom(rng);
        return {
          ticker: def.ticker,
          price: state.stocks[def.ticker].price,
          score: scoreStockForBuy(
            state,
            def.ticker,
            diff,
            rv,
            player.holdings[def.ticker] || 0,
          ),
        };
      })
      .filter((c) => c.score > 5)
      .sort((a, b) => b.score - a.score);

    const maxPicks = diff === "rookie" ? 1 : diff === "broker" ? 2 : 3;
    let picks = 0;
    for (const candidate of scored) {
      if (picks >= maxPicks) break;
      const spendable = roundCent(simCash - cashReserve - fee);
      if (spendable < candidate.price * 5) continue;
      const splitFrac =
        diff === "rookie"
          ? 0.35
          : diff === "broker"
            ? picks === 0
              ? 0.42
              : 0.38
            : picks === 0
              ? 0.48
              : picks === 1
                ? 0.6
                : 1.0;
      const maxBudget = roundCent(spendable * splitFrac);
      const rawShares = Math.floor(maxBudget / candidate.price);
      const qty = rawShares >= 10 ? Math.floor(rawShares / 5) * 5 : rawShares;
      if (qty <= 0) continue;
      actions.push({ type: "buy", ticker: candidate.ticker, shares: qty });
      simCash = roundCent(simCash - qty * candidate.price - fee);
      activeLongs.add(candidate.ticker);
      picks += 1;
    }
  }

  return actions;
}

export function runCompleteCpuTurn(state: GameState): GameState {
  let next = state;
  if (next.phase === "roll") {
    next = rollDiceAndAdvance(next);
  }
  if (next.phase === "trade") {
    const trades = decideCpuTrades(next);
    for (const act of trades) {
      next = executeTrade(next, act);
    }
    next = endPlayerTurn(next);
  }
  return next;
}
