export type StockTicker =
  | "AA"
  | "AMO"
  | "T"
  | "GM"
  | "IBM"
  | "MYG"
  | "NG"
  | "SO"
  | "TY"
  | "X";

export type CpuDifficulty = "rookie" | "broker" | "shark" | "tycoon";
export type MarketCycle = "bull" | "normal" | "bear";
export type GameMode = "solo" | "daily" | "online";
export type TurnPhase = "roll" | "trade" | "finished";

export interface StockDef {
  ticker: StockTicker;
  name: string;
  sector: "Metals" | "Auto" | "Utility" | "Tech" | "Consumer" | "Materials" | "Energy" | "Trust";
  startPrice: number;
  dividend: number;
  volatility: "low" | "medium" | "high";
  accent: string;
}

export const STOCK_DEFS: StockDef[] = [
  { ticker: "AA", name: "Alcoa", sector: "Metals", startPrice: 60, dividend: 3, volatility: "medium", accent: "#64748b" },
  { ticker: "AMO", name: "American Motors", sector: "Auto", startPrice: 30, dividend: 1, volatility: "high", accent: "#dc2626" },
  { ticker: "T", name: "AT&T", sector: "Utility", startPrice: 80, dividend: 5, volatility: "low", accent: "#0284c7" },
  { ticker: "GM", name: "General Motors", sector: "Auto", startPrice: 70, dividend: 4, volatility: "medium", accent: "#2563eb" },
  { ticker: "IBM", name: "IBM", sector: "Tech", startPrice: 100, dividend: 3, volatility: "high", accent: "#4f46e5" },
  { ticker: "MYG", name: "Maytag", sector: "Consumer", startPrice: 50, dividend: 3, volatility: "low", accent: "#0d9488" },
  { ticker: "NG", name: "National Gypsum", sector: "Materials", startPrice: 40, dividend: 2, volatility: "high", accent: "#d97706" },
  { ticker: "SO", name: "Standard Oil", sector: "Energy", startPrice: 80, dividend: 4, volatility: "medium", accent: "#b45309" },
  { ticker: "TY", name: "Tri-Continental", sector: "Trust", startPrice: 50, dividend: 3, volatility: "low", accent: "#15803d" },
  { ticker: "X", name: "U.S. Steel", sector: "Metals", startPrice: 60, dividend: 3, volatility: "medium", accent: "#334155" },
];

export const STOCK_MAP: Record<StockTicker, StockDef> = Object.fromEntries(
  STOCK_DEFS.map((s) => [s.ticker, s]),
) as Record<StockTicker, StockDef>;

export const PLAYER_COLORS = [
  "#059669", // Emerald (Human default)
  "#d97706", // Amber Gold
  "#dc2626", // Crimson
  "#2563eb", // Cobalt
  "#7c3aed", // Violet
  "#0891b2", // Cyan
  "#db2777", // Rose
  "#65a30d", // Lime
  "#ea580c", // Orange
  "#4f46e5", // Indigo
  "#0d9488", // Teal
  "#9333ea", // Purple
];

export const CPU_NAMES = [
  "B. Graham",
  "V. Vance",
  "M. Sterling",
  "H. Rothschild",
  "E. Sinclair",
  "C. Vanderbilt",
  "A. Morgan",
  "R. Mercer",
  "G. Blackwell",
  "L. Whitmore",
  "D. Prescott",
];

export type SpaceType =
  | "start"
  | "trade"
  | "bull"
  | "bear"
  | "dividend"
  | "news"
  | "broker"
  | "sector_tech"
  | "sector_auto"
  | "utility_div"
  | "crossroads"
  | "shakeout"
  | "closing_bell";

export interface BoardSpace {
  index: number;
  label: string;
  shortLabel: string;
  type: SpaceType;
  description: string;
}

export const BOARD_SPACES: BoardSpace[] = [
  { index: 0, label: "Exchange Bell", shortLabel: "BELL", type: "start", description: "Fiscal Year: Collect annual dividends, pay 10% loan interest, market cycle shifts." },
  { index: 1, label: "Floor Trade", shortLabel: "TRADE", type: "trade", description: "Buy, sell, or short any stock with zero commission." },
  { index: 2, label: "Bull Surge", shortLabel: "BULL", type: "bull", description: "Broad rally pushes stock prices upward before you trade." },
  { index: 3, label: "Dividend Day", shortLabel: "DIV", type: "dividend", description: "Collect cash dividends on every share in your portfolio." },
  { index: 4, label: "Ticker Tape", shortLabel: "NEWS", type: "news", description: "Breaking 1970 Wall Street wire shakes up the market." },
  { index: 5, label: "Floor Trade", shortLabel: "TRADE", type: "trade", description: "Buy, sell, or short any stock with zero commission." },
  { index: 6, label: "Broker Desk", shortLabel: "LOAN", type: "broker", description: "Borrow or repay $2,000 margin loans ($200 fee on trades here)." },
  { index: 7, label: "Bear Dip", shortLabel: "BEAR", type: "bear", description: "Prices dip across the board — short sellers profit, bargain hunters buy." },
  { index: 8, label: "Floor Trade", shortLabel: "TRADE", type: "trade", description: "Buy, sell, or short any stock with zero commission." },
  { index: 9, label: "Growth Boom", shortLabel: "TECH+", type: "sector_tech", description: "IBM, Alcoa, and Standard Oil surge on strong orders." },
  { index: 10, label: "Ticker Tape", shortLabel: "NEWS", type: "news", description: "Breaking 1970 Wall Street wire shakes up the market." },
  { index: 11, label: "Dividend Day", shortLabel: "DIV", type: "dividend", description: "Collect cash dividends on every share in your portfolio." },
  { index: 12, label: "Cycle Shift", shortLabel: "CYCLE", type: "crossroads", description: "Wall Street sentiment shifts between Bull, Steady, and Bear." },
  { index: 13, label: "Floor Trade", shortLabel: "TRADE", type: "trade", description: "Buy, sell, or short any stock with zero commission." },
  { index: 14, label: "Industrial Rally", shortLabel: "AUTO+", type: "sector_auto", description: "GM, American Motors, and U.S. Steel rally on factory demand." },
  { index: 15, label: "Bear Selloff", shortLabel: "BEAR", type: "bear", description: "Heavy selling drops prices across the board." },
  { index: 16, label: "Ticker Tape", shortLabel: "NEWS", type: "news", description: "Breaking 1970 Wall Street wire shakes up the market." },
  { index: 17, label: "Floor Trade", shortLabel: "TRADE", type: "trade", description: "Buy, sell, or short any stock with zero commission." },
  { index: 18, label: "Trust Payout", shortLabel: "2xDIV", type: "utility_div", description: "Double dividend payout on AT&T, Maytag, and Tri-Continental!" },
  { index: 19, label: "Bull Rally", shortLabel: "BULL+", type: "bull", description: "Strong Bull momentum lifts stocks across Wall Street." },
  { index: 20, label: "Broker Desk", shortLabel: "LOAN", type: "broker", description: "Borrow or repay $2,000 margin loans ($200 fee on trades here)." },
  { index: 21, label: "Ticker Tape", shortLabel: "NEWS", type: "news", description: "Breaking 1970 Wall Street wire shakes up the market." },
  { index: 22, label: "Market Shakeout", shortLabel: "SWING", type: "shakeout", description: "High-volatility stocks swing wildly up or down." },
  { index: 23, label: "Closing Bell", shortLabel: "BONUS", type: "closing_bell", description: "Collect $300 floor stipend and trade commission-free." },
];

export interface ShortPosition {
  shares: number;
  entryPrice: number;
}

export interface PlayerState {
  id: string;
  name: string;
  isCpu: boolean;
  difficulty: CpuDifficulty;
  color: string;
  cash: number;
  loan: number;
  position: number;
  holdings: Record<StockTicker, number>;
  avgCost: Record<StockTicker, number>;
  shorts: Partial<Record<StockTicker, ShortPosition>>;
  totalDividends: number;
  splitsCaught: number;
  profitableTrades: number;
  lossTrades: number;
  loanInterestPaid: number;
  peakNetWorth: number;
  tradesThisTurn: number;
}

export interface StockMarketState {
  price: number;
  prevPrice: number;
  history: number[];
  splits: number;
}

export interface TickerEvent {
  id: string;
  round: number;
  headline: string;
  detail: string;
  kind: "info" | "bull" | "bear" | "split" | "dividend" | "trade" | "news";
}

export interface GameConfig {
  mode: GameMode;
  maxRounds: number;
  startingCash: number;
  targetWealth: number | null;
  seed: number;
  dateKey?: string;
}

export interface GameState {
  id: string;
  config: GameConfig;
  rngState: number;
  round: number;
  currentPlayerIndex: number;
  phase: TurnPhase;
  marketCycle: MarketCycle;
  lastDice: [number, number] | null;
  lastSpaceEvent: string | null;
  lastImpactKind: "none" | "bull" | "bear" | "split" | "dividend";
  stocks: Record<StockTicker, StockMarketState>;
  players: PlayerState[];
  log: TickerEvent[];
  winnerId: string | null;
  brokerFeeActive: boolean;
}

export interface PlayerSetup {
  id: string;
  name: string;
  isCpu: boolean;
  difficulty: CpuDifficulty;
  color?: string;
}

// Deterministic Mulberry32 PRNG
export function nextRandom(state: number): [number, number] {
  let t = (state + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, (state + 1) | 0];
}

export function hashStringToSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function emptyHoldings(): Record<StockTicker, number> {
  return {
    AA: 0,
    AMO: 0,
    T: 0,
    GM: 0,
    IBM: 0,
    MYG: 0,
    NG: 0,
    SO: 0,
    TY: 0,
    X: 0,
  };
}

export function computePlayerNetWorth(
  player: PlayerState,
  stocks: Record<StockTicker, StockMarketState>,
): number {
  let equity = player.cash - player.loan;
  for (const def of STOCK_DEFS) {
    const t = def.ticker;
    const price = stocks[t].price;
    equity += (player.holdings[t] || 0) * price;
    const shortPos = player.shorts[t];
    if (shortPos && shortPos.shares > 0) {
      // Short P&L: (entryPrice - currentPrice) * shares
      equity += (shortPos.entryPrice - price) * shortPos.shares;
    }
  }
  return Math.round(equity);
}

export function computePortfolioValue(
  player: PlayerState,
  stocks: Record<StockTicker, StockMarketState>,
): number {
  let total = 0;
  for (const def of STOCK_DEFS) {
    total += (player.holdings[def.ticker] || 0) * stocks[def.ticker].price;
  }
  return Math.round(total);
}

export function createInitialGameState(
  setups: PlayerSetup[],
  config: GameConfig,
): GameState {
  const clampedSetups = setups.slice(0, 12);
  const stocks = {} as Record<StockTicker, StockMarketState>;
  for (const def of STOCK_DEFS) {
    stocks[def.ticker] = {
      price: def.startPrice,
      prevPrice: def.startPrice,
      history: [def.startPrice],
      splits: 0,
    };
  }

  const players: PlayerState[] = clampedSetups.map((s, i) => ({
    id: s.id,
    name: s.name,
    isCpu: s.isCpu,
    difficulty: s.difficulty,
    color: s.color || PLAYER_COLORS[i % PLAYER_COLORS.length],
    cash: config.startingCash,
    loan: 0,
    position: 0,
    holdings: emptyHoldings(),
    avgCost: emptyHoldings(),
    shorts: {},
    totalDividends: 0,
    splitsCaught: 0,
    profitableTrades: 0,
    lossTrades: 0,
    loanInterestPaid: 0,
    peakNetWorth: config.startingCash,
    tradesThisTurn: 0,
  }));

  return {
    id: `smg-${config.seed}-${Date.now().toString(36)}`,
    config,
    rngState: config.seed || 1970,
    round: 1,
    currentPlayerIndex: 0,
    phase: "roll",
    marketCycle: "normal",
    lastDice: null,
    lastSpaceEvent: "Opening Bell on Wall Street! Roll the dice to start Round 1.",
    lastImpactKind: "none",
    stocks,
    players,
    log: [
      {
        id: "init-0",
        round: 1,
        headline: "NYSE Opening Bell — 1970",
        detail: `${players.length} traders take the floor with $${config.startingCash.toLocaleString()} each.`,
        kind: "info",
      },
    ],
    winnerId: null,
    brokerFeeActive: false,
  };
}

interface NewsCard {
  headline: string;
  detail: string;
  kind: "bull" | "bear" | "news";
  apply: (
    cycle: MarketCycle,
  ) => { cycle: MarketCycle; deltas: Partial<Record<StockTicker, number>> };
}

const NEWS_CARDS: NewsCard[] = [
  {
    headline: "IBM Unveils System/370 Mainframe",
    detail: "Tech and metals rally sharply on Wall Street.",
    kind: "bull",
    apply: (cycle) => ({ cycle, deltas: { IBM: 20, AA: 10, T: 5 } }),
  },
  {
    headline: "Federal Reserve Cuts Discount Rate",
    detail: "Cheap credit fuels a broad Bull Market surge!",
    kind: "bull",
    apply: () => ({
      cycle: "bull",
      deltas: { AA: 10, AMO: 10, T: 5, GM: 10, IBM: 15, MYG: 5, NG: 10, SO: 10, TY: 5, X: 10 },
    }),
  },
  {
    headline: "Steelworkers Threaten Strike",
    detail: "Heavy industry and autos stumble on labor fears.",
    kind: "bear",
    apply: (cycle) => ({ cycle, deltas: { X: -15, GM: -10, AMO: -10, NG: -5 } }),
  },
  {
    headline: "North Slope Oil Gusher Confirmed",
    detail: "Standard Oil jumps $20; industrial supply firms rise.",
    kind: "bull",
    apply: (cycle) => ({ cycle, deltas: { SO: 20, X: 5, AA: 5 } }),
  },
  {
    headline: "Tight Credit & Inflation Jitters",
    detail: "Market cools into Bear sentiment as traders take profits.",
    kind: "bear",
    apply: () => ({
      cycle: "bear",
      deltas: { IBM: -15, AMO: -10, NG: -10, GM: -10, X: -10, AA: -5 },
    }),
  },
  {
    headline: "Housing Starts Hit Record High",
    detail: "National Gypsum and Maytag surge on suburban boom.",
    kind: "bull",
    apply: (cycle) => ({ cycle, deltas: { NG: 15, MYG: 15, AA: 10 } }),
  },
  {
    headline: "Detroit Compact Car Price War",
    detail: "American Motors jumps on Gremlin buzz; GM dips.",
    kind: "news",
    apply: (cycle) => ({ cycle, deltas: { AMO: 15, GM: -10, X: 5 } }),
  },
  {
    headline: "Defensive Flight to Blue Chips",
    detail: "AT&T and Tri-Continental climb while speculative names slide.",
    kind: "news",
    apply: (cycle) => ({ cycle, deltas: { T: 15, TY: 10, MYG: 5, AMO: -10, NG: -10 } }),
  },
  {
    headline: "Wall Street Merger Mania",
    detail: "Takeover rumors lift mid-caps and cyclicals across the board.",
    kind: "bull",
    apply: (cycle) => ({ cycle, deltas: { MYG: 10, NG: 15, AA: 10, TY: 10, AMO: 10 } }),
  },
  {
    headline: "Margin Call Squeeze on the Floor",
    detail: "High-flyers drop sharply as leveraged accounts liquidate.",
    kind: "bear",
    apply: (cycle) => ({ cycle, deltas: { IBM: -20, SO: -10, GM: -10, AA: -10 } }),
  },
];

function roundToFive(n: number): number {
  return Math.max(10, Math.round(n / 5) * 5);
}

function applyPriceDeltasAndSplits(
  stocks: Record<StockTicker, StockMarketState>,
  players: PlayerState[],
  deltas: Partial<Record<StockTicker, number>>,
  round: number,
  log: TickerEvent[],
): { splitOccurred: boolean } {
  let splitOccurred = false;

  for (const def of STOCK_DEFS) {
    const t = def.ticker;
    const st = stocks[t];
    st.prevPrice = st.price;
    const delta = deltas[t] ?? 0;
    let nextPrice = roundToFive(st.price + delta);

    if (nextPrice >= 150) {
      // Classic 1970 Avalon Hill 2-for-1 Stock Split!
      nextPrice = roundToFive(nextPrice / 2);
      st.splits += 1;
      splitOccurred = true;
      for (const p of players) {
        if (p.holdings[t] > 0) {
          p.holdings[t] *= 2;
          p.avgCost[t] = Math.round(p.avgCost[t] / 2);
          p.splitsCaught += 1;
        }
        const sh = p.shorts[t];
        if (sh && sh.shares > 0) {
          sh.shares *= 2;
          sh.entryPrice = Math.round(sh.entryPrice / 2);
        }
      }
      log.unshift({
        id: `split-${round}-${t}-${log.length}`,
        round,
        headline: `2-FOR-1 SPLIT: ${def.name} (${t})!`,
        detail: `Hit $150! Price splits to $${nextPrice} and all shareholders' shares double.`,
        kind: "split",
      });
    }

    st.price = nextPrice;
    st.history = [...st.history.slice(-19), nextPrice];
  }

  return { splitOccurred };
}

function payDividendsToPlayer(
  player: PlayerState,
  stocks: Record<StockTicker, StockMarketState>,
  tickers?: StockTicker[],
  multiplier = 1,
): number {
  let total = 0;
  const list = tickers ?? STOCK_DEFS.map((s) => s.ticker);
  for (const t of list) {
    const shares = player.holdings[t] || 0;
    if (shares <= 0) continue;
    if (stocks[t].price <= 10) continue; // Distressed company suspends dividend
    total += shares * STOCK_MAP[t].dividend * multiplier;
  }
  if (total > 0) {
    player.cash += total;
    player.totalDividends += total;
  }
  return total;
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    stocks: Object.fromEntries(
      STOCK_DEFS.map((s) => [
        s.ticker,
        { ...state.stocks[s.ticker], history: [...state.stocks[s.ticker].history] },
      ]),
    ) as Record<StockTicker, StockMarketState>,
    players: state.players.map((p) => ({
      ...p,
      holdings: { ...p.holdings },
      avgCost: { ...p.avgCost },
      shorts: Object.fromEntries(
        Object.entries(p.shorts).map(([k, v]) => [k, v ? { ...v } : undefined]),
      ) as Partial<Record<StockTicker, ShortPosition>>,
    })),
    log: [...state.log.slice(0, 45)],
  };
}

export function rollDiceAndAdvance(state: GameState): GameState {
  if (state.phase !== "roll") return state;
  const next = cloneState(state);
  let rng = next.rngState;

  const [r1, rng1] = nextRandom(rng);
  const [r2, rng2] = nextRandom(rng1);
  rng = rng2;
  const d1 = Math.floor(r1 * 6) + 1;
  const d2 = Math.floor(r2 * 6) + 1;
  const totalRoll = d1 + d2;
  next.lastDice = [d1, d2];

  const player = next.players[next.currentPlayerIndex];
  player.tradesThisTurn = 0;

  const oldPos = player.position;
  const newPos = (oldPos + totalRoll) % BOARD_SPACES.length;
  const passedStart = oldPos + totalRoll >= BOARD_SPACES.length;
  player.position = newPos;

  // Base market tick on every roll (Avalon Hill Stock Price Chart feel)
  const baseDeltas: Partial<Record<StockTicker, number>> = {};
  for (const def of STOCK_DEFS) {
    let rv: number;
    [rv, rng] = nextRandom(rng);
    const cycleBias =
      next.marketCycle === "bull" ? 0.62 : next.marketCycle === "bear" ? 0.36 : 0.5;
    const step =
      def.volatility === "high" ? 10 : def.volatility === "medium" ? 5 : 5;
    if (rv < cycleBias - 0.14) {
      baseDeltas[def.ticker] = step;
    } else if (rv > cycleBias + 0.22) {
      baseDeltas[def.ticker] = -step;
    } else {
      baseDeltas[def.ticker] = 0;
    }
  }

  let impactKind: GameState["lastImpactKind"] = "none";
  const notes: string[] = [];

  // Passing Start (Fiscal Year End)
  if (passedStart && newPos !== 0) {
    const annualDiv = payDividendsToPlayer(player, next.stocks);
    const interest = Math.round(player.loan * 0.1);
    if (interest > 0) {
      player.cash -= interest;
      player.loanInterestPaid += interest;
    }
    notes.push(
      `Passed Exchange Bell: +$${annualDiv.toLocaleString()} dividends${interest > 0 ? `, -$${interest.toLocaleString()} loan interest` : ""}.`,
    );
    if (annualDiv > 0) impactKind = "dividend";
  }

  // Space resolution
  const space = BOARD_SPACES[newPos];
  next.brokerFeeActive = space.type === "broker";

  switch (space.type) {
    case "start": {
      const annualDiv = payDividendsToPlayer(player, next.stocks);
      const interest = Math.round(player.loan * 0.1);
      if (interest > 0) {
        player.cash -= interest;
        player.loanInterestPaid += interest;
      }
      // Shift market cycle
      let cr: number;
      [cr, rng] = nextRandom(rng);
      next.marketCycle = cr < 0.42 ? "bull" : cr < 0.76 ? "normal" : "bear";
      notes.push(
        `Exchange Bell! +$${annualDiv.toLocaleString()} dividends${interest > 0 ? `, -$${interest} interest` : ""}. Market turns ${next.marketCycle.toUpperCase()}.`,
      );
      impactKind = annualDiv > 0 ? "dividend" : next.marketCycle === "bull" ? "bull" : "none";
      break;
    }
    case "bull": {
      for (const def of STOCK_DEFS) {
        baseDeltas[def.ticker] = (baseDeltas[def.ticker] ?? 0) + (def.volatility === "high" ? 15 : 10);
      }
      notes.push(`${space.label}! Broad rally lifts stock prices across Wall Street.`);
      impactKind = "bull";
      break;
    }
    case "bear": {
      for (const def of STOCK_DEFS) {
        baseDeltas[def.ticker] = (baseDeltas[def.ticker] ?? 0) - (def.volatility === "high" ? 15 : 10);
      }
      notes.push(`${space.label}! Sellers pressure the tape — dip-buying & short profits!`);
      impactKind = "bear";
      break;
    }
    case "dividend": {
      const div = payDividendsToPlayer(player, next.stocks);
      notes.push(
        div > 0
          ? `Dividend Day! ${player.name} collects $${div.toLocaleString()} in cash dividends.`
          : `Dividend Day! ${player.name} holds no dividend shares yet.`,
      );
      if (div > 0) impactKind = "dividend";
      break;
    }
    case "utility_div": {
      const div = payDividendsToPlayer(player, next.stocks, ["T", "MYG", "TY"], 2);
      notes.push(
        div > 0
          ? `Double Trust Payout! ${player.name} collects $${div.toLocaleString()} from AT&T, Maytag & Tri-Continental.`
          : `Double Trust Payout! (No shares held in T, MYG, or TY.)`,
      );
      if (div > 0) impactKind = "dividend";
      break;
    }
    case "sector_tech": {
      baseDeltas.IBM = (baseDeltas.IBM ?? 0) + 15;
      baseDeltas.AA = (baseDeltas.AA ?? 0) + 10;
      baseDeltas.SO = (baseDeltas.SO ?? 0) + 10;
      notes.push("Growth Boom! IBM, Alcoa, and Standard Oil surge.");
      impactKind = "bull";
      break;
    }
    case "sector_auto": {
      baseDeltas.GM = (baseDeltas.GM ?? 0) + 15;
      baseDeltas.AMO = (baseDeltas.AMO ?? 0) + 15;
      baseDeltas.X = (baseDeltas.X ?? 0) + 10;
      notes.push("Industrial Rally! GM, American Motors, and U.S. Steel advance.");
      impactKind = "bull";
      break;
    }
    case "crossroads": {
      let cr: number;
      [cr, rng] = nextRandom(rng);
      const options: MarketCycle[] = ["bull", "normal", "bear"].filter(
        (c) => c !== next.marketCycle,
      ) as MarketCycle[];
      next.marketCycle = options[Math.floor(cr * options.length)];
      notes.push(`Cycle Shift! Wall Street enters a ${next.marketCycle.toUpperCase()} Market.`);
      impactKind = next.marketCycle === "bull" ? "bull" : next.marketCycle === "bear" ? "bear" : "none";
      break;
    }
    case "shakeout": {
      for (const def of STOCK_DEFS) {
        if (def.volatility === "high") {
          let sr: number;
          [sr, rng] = nextRandom(rng);
          baseDeltas[def.ticker] = sr > 0.45 ? 15 : -15;
        }
      }
      notes.push("Market Shakeout! High-volatility stocks swing +/-$15.");
      impactKind = "bear";
      break;
    }
    case "news": {
      let nr: number;
      [nr, rng] = nextRandom(rng);
      const card = NEWS_CARDS[Math.floor(nr * NEWS_CARDS.length)];
      const result = card.apply(next.marketCycle);
      next.marketCycle = result.cycle;
      for (const [k, v] of Object.entries(result.deltas)) {
        const ticker = k as StockTicker;
        baseDeltas[ticker] = (baseDeltas[ticker] ?? 0) + (v ?? 0);
      }
      notes.push(`WIRE: ${card.headline} — ${card.detail}`);
      impactKind = card.kind === "bull" ? "bull" : card.kind === "bear" ? "bear" : "none";
      break;
    }
    case "closing_bell": {
      player.cash += 300;
      notes.push(`Closing Bell Bonus! ${player.name} earns a $300 floor stipend.`);
      impactKind = "dividend";
      break;
    }
    case "broker": {
      notes.push("Broker Desk: Borrow/repay $2,000 margin loans ($200 commission on trades).");
      break;
    }
    default: {
      notes.push(`Landed on ${space.label}. Commission-free trading open!`);
      break;
    }
  }

  const { splitOccurred } = applyPriceDeltasAndSplits(
    next.stocks,
    next.players,
    baseDeltas,
    next.round,
    next.log,
  );
  if (splitOccurred) {
    impactKind = "split";
  }

  // Update peak net worths
  for (const p of next.players) {
    const nw = computePlayerNetWorth(p, next.stocks);
    if (nw > p.peakNetWorth) p.peakNetWorth = nw;
  }

  const summary = notes.join(" ");
  next.lastSpaceEvent = summary;
  next.lastImpactKind = impactKind;
  next.rngState = rng;
  next.phase = "trade";

  next.log.unshift({
    id: `roll-${next.round}-${player.id}-${next.log.length}`,
    round: next.round,
    headline: `${player.name} rolled ${d1}+${d2}=${totalRoll} -> ${space.label}`,
    detail: summary,
    kind:
      impactKind === "split"
        ? "split"
        : impactKind === "bull"
          ? "bull"
          : impactKind === "bear"
            ? "bear"
            : impactKind === "dividend"
              ? "dividend"
              : "info",
  });

  return next;
}

export type TradeAction =
  | { type: "buy"; ticker: StockTicker; shares: number }
  | { type: "sell"; ticker: StockTicker; shares: number }
  | { type: "short"; ticker: StockTicker; shares: number }
  | { type: "cover"; ticker: StockTicker; shares: number }
  | { type: "borrow_loan" }
  | { type: "repay_loan" };

export function executeTrade(state: GameState, action: TradeAction): GameState {
  if (state.phase !== "trade") return state;
  const next = cloneState(state);
  const player = next.players[next.currentPlayerIndex];
  const fee = next.brokerFeeActive ? 200 : 0;

  if (action.type === "borrow_loan") {
    if (player.loan >= 6000) return state;
    player.loan += 2000;
    player.cash += 2000;
    next.log.unshift({
      id: `loan-${next.round}-${player.id}-${next.log.length}`,
      round: next.round,
      headline: `${player.name} borrowed $2,000 margin`,
      detail: `Total margin debt: $${player.loan.toLocaleString()} (10% interest per fiscal year).`,
      kind: "trade",
    });
    return next;
  }

  if (action.type === "repay_loan") {
    if (player.loan < 2000 || player.cash < 2000) return state;
    player.loan -= 2000;
    player.cash -= 2000;
    next.log.unshift({
      id: `repay-${next.round}-${player.id}-${next.log.length}`,
      round: next.round,
      headline: `${player.name} repaid $2,000 margin`,
      detail: `Remaining margin debt: $${player.loan.toLocaleString()}.`,
      kind: "trade",
    });
    return next;
  }

  const shares = Math.max(10, Math.floor(action.shares / 10) * 10);
  const price = next.stocks[action.ticker].price;

  if (action.type === "buy") {
    const cost = shares * price + fee;
    if (player.cash < cost) return state;
    const prevShares = player.holdings[action.ticker] || 0;
    const prevCost = prevShares * (player.avgCost[action.ticker] || price);
    player.cash -= cost;
    player.holdings[action.ticker] = prevShares + shares;
    player.avgCost[action.ticker] = Math.round((prevCost + shares * price) / (prevShares + shares));
    player.tradesThisTurn += 1;
    next.log.unshift({
      id: `buy-${next.round}-${player.id}-${next.log.length}`,
      round: next.round,
      headline: `${player.name} bought ${shares} ${action.ticker} @ $${price}`,
      detail: `Spent $${cost.toLocaleString()}${fee ? " (incl. $200 broker fee)" : ""}.`,
      kind: "trade",
    });
    return next;
  }

  if (action.type === "sell") {
    const held = player.holdings[action.ticker] || 0;
    const qty = Math.min(held, shares);
    if (qty <= 0) return state;
    const proceeds = qty * price - fee;
    const basis = player.avgCost[action.ticker] || price;
    player.cash += proceeds;
    player.holdings[action.ticker] = held - qty;
    if (player.holdings[action.ticker] === 0) {
      player.avgCost[action.ticker] = 0;
    }
    if (price > basis) player.profitableTrades += 1;
    else if (price < basis) player.lossTrades += 1;
    player.tradesThisTurn += 1;
    next.log.unshift({
      id: `sell-${next.round}-${player.id}-${next.log.length}`,
      round: next.round,
      headline: `${player.name} sold ${qty} ${action.ticker} @ $${price}`,
      detail: `Net proceeds $${proceeds.toLocaleString()} (avg cost $${basis}).`,
      kind: "trade",
    });
    return next;
  }

  if (action.type === "short") {
    // Require 50% cash collateral cushion so players can't infinitely short
    const collateral = Math.round(shares * price * 0.5) + fee;
    if (player.cash < collateral) return state;
    const existing = player.shorts[action.ticker];
    const totalShares = (existing?.shares ?? 0) + shares;
    if (totalShares > 200) return state;
    const weightedEntry = existing
      ? Math.round((existing.shares * existing.entryPrice + shares * price) / totalShares)
      : price;
    player.cash -= fee;
    player.shorts[action.ticker] = { shares: totalShares, entryPrice: weightedEntry };
    player.tradesThisTurn += 1;
    next.log.unshift({
      id: `short-${next.round}-${player.id}-${next.log.length}`,
      round: next.round,
      headline: `${player.name} shorted ${shares} ${action.ticker} @ $${price}`,
      detail: `Profits if ${action.ticker} drops below $${weightedEntry}.`,
      kind: "trade",
    });
    return next;
  }

  if (action.type === "cover") {
    const existing = player.shorts[action.ticker];
    if (!existing || existing.shares <= 0) return state;
    const qty = Math.min(existing.shares, shares);
    const pnl = (existing.entryPrice - price) * qty - fee;
    player.cash += pnl;
    if (pnl > 0) player.profitableTrades += 1;
    else if (pnl < 0) player.lossTrades += 1;
    const remaining = existing.shares - qty;
    if (remaining <= 0) {
      delete player.shorts[action.ticker];
    } else {
      player.shorts[action.ticker] = { ...existing, shares: remaining };
    }
    player.tradesThisTurn += 1;
    next.log.unshift({
      id: `cover-${next.round}-${player.id}-${next.log.length}`,
      round: next.round,
      headline: `${player.name} covered ${qty} ${action.ticker} @ $${price}`,
      detail: `Short P&L: ${pnl >= 0 ? "+" : ""}$${pnl.toLocaleString()}.`,
      kind: "trade",
    });
    return next;
  }

  return state;
}

export function endPlayerTurn(state: GameState): GameState {
  if (state.phase !== "trade") return state;
  const next = cloneState(state);

  // Update peak net worth
  const curr = next.players[next.currentPlayerIndex];
  const currNw = computePlayerNetWorth(curr, next.stocks);
  if (currNw > curr.peakNetWorth) curr.peakNetWorth = currNw;

  // Check target wealth victory
  if (next.config.targetWealth && currNw >= next.config.targetWealth) {
    next.phase = "finished";
    next.winnerId = curr.id;
    next.log.unshift({
      id: `win-${next.round}-${curr.id}`,
      round: next.round,
      headline: `${curr.name} hits $${next.config.targetWealth.toLocaleString()} Target!`,
      detail: `Final Net Worth: $${currNw.toLocaleString()}.`,
      kind: "split",
    });
    return next;
  }

  const nextIndex = (next.currentPlayerIndex + 1) % next.players.length;
  if (nextIndex === 0) {
    if (next.round >= next.config.maxRounds) {
      next.phase = "finished";
      const ranked = [...next.players].sort(
        (a, b) =>
          computePlayerNetWorth(b, next.stocks) - computePlayerNetWorth(a, next.stocks),
      );
      next.winnerId = ranked[0]?.id ?? null;
      next.log.unshift({
        id: `finish-${next.round}`,
        round: next.round,
        headline: `Final Closing Bell! ${ranked[0]?.name ?? "Winner"} takes Wall Street!`,
        detail: `Winning Net Worth: $${computePlayerNetWorth(ranked[0], next.stocks).toLocaleString()}.`,
        kind: "split",
      });
      return next;
    }
    next.round += 1;
  }

  next.currentPlayerIndex = nextIndex;
  next.phase = "roll";
  next.brokerFeeActive = false;
  return next;
}

export interface RunDiagnosis {
  rank: number;
  totalPlayers: number;
  netWorth: number;
  profitPct: number;
  won: boolean;
  headline: string;
  keyInsight: string;
  counterStrategy: string;
}

export function diagnosePlayerRun(state: GameState, playerId: string): RunDiagnosis {
  const ranked = [...state.players].sort(
    (a, b) => computePlayerNetWorth(b, state.stocks) - computePlayerNetWorth(a, state.stocks),
  );
  const rank = Math.max(1, ranked.findIndex((p) => p.id === playerId) + 1);
  const player = state.players.find((p) => p.id === playerId) ?? ranked[0];
  const leader = ranked[0];
  const netWorth = computePlayerNetWorth(player, state.stocks);
  const leaderNw = computePlayerNetWorth(leader, state.stocks);
  const profitPct = Math.round(((netWorth - state.config.startingCash) / state.config.startingCash) * 100);
  const won = rank === 1;

  if (won) {
    return {
      rank,
      totalPlayers: ranked.length,
      netWorth,
      profitPct,
      won: true,
      headline: `Wall Street Champion! #1 of ${ranked.length}`,
      keyInsight:
        player.splitsCaught > 0
          ? `You caught ${player.splitsCaught} 2-for-1 stock split${player.splitsCaught > 1 ? "s" : ""} and collected $${player.totalDividends.toLocaleString()} in dividends.`
          : `Disciplined trading delivered ${profitPct >= 0 ? "+" : ""}${profitPct}% return with $${player.totalDividends.toLocaleString()} in dividends.`,
      counterStrategy: "Step up CPU difficulty to Shark or Tycoon, or try the Daily Wall Street Challenge.",
    };
  }

  const gap = leaderNw - netWorth;
  let keyInsight = `Finished #${rank} ($${gap.toLocaleString()} behind ${leader.name}).`;
  let counterStrategy = "Buy stocks approaching $150 for 2-for-1 splits and harvest dividends early.";

  if (player.cash > netWorth * 0.55) {
    keyInsight = `Too much idle cash ($${player.cash.toLocaleString()} uninvested) missed compounding gains.`;
    counterStrategy = "Deploy 70%+ of your cash by Round 2 into Blue Chips (T, SO, IBM) to capture dividends and rallies.";
  } else if (player.loanInterestPaid >= 600 || player.loan >= 4000) {
    keyInsight = `Margin loan drag ($${player.loanInterestPaid.toLocaleString()} paid in interest) eroded your returns.`;
    counterStrategy = "Only borrow margin during Bull Cycles, and repay loans before passing Exchange Bell.";
  } else if (player.totalDividends < 400) {
    keyInsight = `Low dividend income ($${player.totalDividends.toLocaleString()}) left free cash on the table.`;
    counterStrategy = "Hold AT&T ($5/sh) or Standard Oil ($4/sh) to collect steady cash on every Dividend Day.";
  } else if (leader.splitsCaught > player.splitsCaught) {
    keyInsight = `${leader.name} caught ${leader.splitsCaught} 2-for-1 stock split(s) to pull ahead.`;
    counterStrategy = "Watch high-priced stocks above $115 — riding a 2-for-1 split doubles your share count.";
  }

  return {
    rank,
    totalPlayers: ranked.length,
    netWorth,
    profitPct,
    won: false,
    headline: `Finished #${rank} of ${ranked.length} (${profitPct >= 0 ? "+" : ""}${profitPct}%)`,
    keyInsight,
    counterStrategy,
  };
}
