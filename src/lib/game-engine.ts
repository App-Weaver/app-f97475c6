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
  | "X"
  | "GE"
  | "KO"
  | "EK"
  | "S"
  | "DD"
  | "BA"
  | "PG"
  | "MMM"
  | "XRX"
  | "TX";

export type CpuDifficulty = "rookie" | "broker" | "shark" | "tycoon";
export type MarketCycle = "bull" | "normal" | "bear";
export type GameMode = "solo" | "daily" | "online";
export type TurnPhase = "roll" | "trade" | "finished";
export type DividendPreference = "none" | "low" | "moderate" | "high";
export type AnalystRating = "Buy" | "Hold" | "Sell";

export const DELIST_MARKET_CAP = 5_000_000;

export interface StockDef {
  ticker: StockTicker;
  name: string;
  sector:
    | "Metals"
    | "Auto"
    | "Utility"
    | "Tech"
    | "Consumer"
    | "Materials"
    | "Energy"
    | "Trust"
    | "Industrials"
    | "Retail"
    | "Aerospace";
  startPrice: number;
  dividend: number;
  dividendPreference: DividendPreference;
  sharesOutstanding: number; // Initial shares outstanding for market cap calculation
  volatility: "low" | "medium" | "high";
  accent: string;
}

export interface ReplacementCompanyDef {
  displayTicker: string;
  name: string;
  sector: StockDef["sector"];
  startPrice: number;
  sharesOutstanding: number;
  volatility: StockDef["volatility"];
  dividendPreference: DividendPreference;
  accent: string;
}

export const STOCK_DEFS: StockDef[] = [
  // Original 10 Avalon Hill 1970 Stocks
  { ticker: "AA", name: "Alcoa", sector: "Metals", startPrice: 60, dividend: 1.5, dividendPreference: "low", sharesOutstanding: 120_000_000, volatility: "medium", accent: "#64748b" },
  { ticker: "AMO", name: "American Motors", sector: "Auto", startPrice: 30, dividend: 0, dividendPreference: "none", sharesOutstanding: 50_000_000, volatility: "high", accent: "#dc2626" },
  { ticker: "T", name: "AT&T", sector: "Utility", startPrice: 80, dividend: 5, dividendPreference: "high", sharesOutstanding: 550_000_000, volatility: "low", accent: "#0284c7" },
  { ticker: "GM", name: "General Motors", sector: "Auto", startPrice: 70, dividend: 3.2, dividendPreference: "moderate", sharesOutstanding: 285_000_000, volatility: "medium", accent: "#2563eb" },
  { ticker: "IBM", name: "IBM", sector: "Tech", startPrice: 100, dividend: 2.0, dividendPreference: "low", sharesOutstanding: 115_000_000, volatility: "high", accent: "#4f46e5" },
  { ticker: "MYG", name: "Maytag", sector: "Consumer", startPrice: 50, dividend: 2.8, dividendPreference: "high", sharesOutstanding: 40_000_000, volatility: "low", accent: "#0d9488" },
  { ticker: "NG", name: "National Gypsum", sector: "Materials", startPrice: 40, dividend: 0, dividendPreference: "none", sharesOutstanding: 35_000_000, volatility: "high", accent: "#d97706" },
  { ticker: "SO", name: "Standard Oil", sector: "Energy", startPrice: 80, dividend: 3.5, dividendPreference: "moderate", sharesOutstanding: 220_000_000, volatility: "medium", accent: "#b45309" },
  { ticker: "TY", name: "Tri-Continental", sector: "Trust", startPrice: 50, dividend: 3, dividendPreference: "high", sharesOutstanding: 65_000_000, volatility: "low", accent: "#15803d" },
  { ticker: "X", name: "U.S. Steel", sector: "Metals", startPrice: 60, dividend: 2.4, dividendPreference: "moderate", sharesOutstanding: 90_000_000, volatility: "medium", accent: "#334155" },
  // 10 Additional Classic 1970 Wall Street Stocks
  { ticker: "GE", name: "General Electric", sector: "Industrials", startPrice: 75, dividend: 3.0, dividendPreference: "moderate", sharesOutstanding: 180_000_000, volatility: "medium", accent: "#0369a1" },
  { ticker: "KO", name: "Coca-Cola", sector: "Consumer", startPrice: 85, dividend: 2.8, dividendPreference: "moderate", sharesOutstanding: 110_000_000, volatility: "low", accent: "#b91c1c" },
  { ticker: "EK", name: "Eastman Kodak", sector: "Tech", startPrice: 72, dividend: 0, dividendPreference: "none", sharesOutstanding: 160_000_000, volatility: "high", accent: "#ca8a04" },
  { ticker: "S", name: "Sears Roebuck", sector: "Retail", startPrice: 68, dividend: 1.6, dividendPreference: "low", sharesOutstanding: 155_000_000, volatility: "medium", accent: "#1d4ed8" },
  { ticker: "DD", name: "DuPont", sector: "Materials", startPrice: 92, dividend: 3.8, dividendPreference: "moderate", sharesOutstanding: 95_000_000, volatility: "medium", accent: "#991b1b" },
  { ticker: "BA", name: "Boeing", sector: "Aerospace", startPrice: 38, dividend: 0, dividendPreference: "none", sharesOutstanding: 60_000_000, volatility: "high", accent: "#1e40af" },
  { ticker: "PG", name: "Procter & Gamble", sector: "Consumer", startPrice: 64, dividend: 2.5, dividendPreference: "moderate", sharesOutstanding: 130_000_000, volatility: "low", accent: "#0f766e" },
  { ticker: "MMM", name: "3M Company", sector: "Industrials", startPrice: 88, dividend: 1.9, dividendPreference: "low", sharesOutstanding: 105_000_000, volatility: "medium", accent: "#be123c" },
  { ticker: "XRX", name: "Xerox", sector: "Tech", startPrice: 96, dividend: 0, dividendPreference: "none", sharesOutstanding: 80_000_000, volatility: "high", accent: "#7c3aed" },
  { ticker: "TX", name: "Texaco", sector: "Energy", startPrice: 54, dividend: 2.6, dividendPreference: "moderate", sharesOutstanding: 200_000_000, volatility: "medium", accent: "#c2410c" },
];

export const REPLACEMENT_COMPANIES: ReplacementCompanyDef[] = [
  { displayTicker: "HON", name: "Honeywell", sector: "Industrials", startPrice: 66, sharesOutstanding: 90_000_000, volatility: "medium", dividendPreference: "low", accent: "#0e7490" },
  { displayTicker: "CAT", name: "Caterpillar", sector: "Industrials", startPrice: 58, sharesOutstanding: 110_000_000, volatility: "medium", dividendPreference: "moderate", accent: "#ca8a04" },
  { displayTicker: "F", name: "Ford Motor", sector: "Auto", startPrice: 46, sharesOutstanding: 175_000_000, volatility: "medium", dividendPreference: "moderate", accent: "#1d4ed8" },
  { displayTicker: "DIS", name: "Walt Disney", sector: "Consumer", startPrice: 74, sharesOutstanding: 65_000_000, volatility: "high", dividendPreference: "none", accent: "#7c3aed" },
  { displayTicker: "PEP", name: "PepsiCo", sector: "Consumer", startPrice: 52, sharesOutstanding: 130_000_000, volatility: "low", dividendPreference: "moderate", accent: "#2563eb" },
  { displayTicker: "JNJ", name: "Johnson & Johnson", sector: "Consumer", startPrice: 78, sharesOutstanding: 140_000_000, volatility: "low", dividendPreference: "moderate", accent: "#dc2626" },
  { displayTicker: "MRK", name: "Merck & Co.", sector: "Consumer", startPrice: 82, sharesOutstanding: 120_000_000, volatility: "low", dividendPreference: "moderate", accent: "#0f766e" },
  { displayTicker: "MCD", name: "McDonald's", sector: "Retail", startPrice: 48, sharesOutstanding: 85_000_000, volatility: "high", dividendPreference: "none", accent: "#d97706" },
  { displayTicker: "TXN", name: "Texas Instruments", sector: "Tech", startPrice: 70, sharesOutstanding: 70_000_000, volatility: "high", dividendPreference: "none", accent: "#be123c" },
  { displayTicker: "HPQ", name: "Hewlett-Packard", sector: "Tech", startPrice: 62, sharesOutstanding: 80_000_000, volatility: "high", dividendPreference: "none", accent: "#0284c7" },
  { displayTicker: "DOW", name: "Dow Chemical", sector: "Materials", startPrice: 64, sharesOutstanding: 135_000_000, volatility: "medium", dividendPreference: "moderate", accent: "#b91c1c" },
  { displayTicker: "MOB", name: "Mobil Oil", sector: "Energy", startPrice: 68, sharesOutstanding: 195_000_000, volatility: "medium", dividendPreference: "high", accent: "#c2410c" },
  { displayTicker: "RCA", name: "RCA Corp", sector: "Tech", startPrice: 44, sharesOutstanding: 95_000_000, volatility: "high", dividendPreference: "low", accent: "#4338ca" },
  { displayTicker: "DE", name: "Deere & Co.", sector: "Industrials", startPrice: 56, sharesOutstanding: 100_000_000, volatility: "medium", dividendPreference: "moderate", accent: "#15803d" },
  { displayTicker: "IP", name: "Int'l Paper", sector: "Materials", startPrice: 49, sharesOutstanding: 90_000_000, volatility: "medium", dividendPreference: "moderate", accent: "#334155" },
  { displayTicker: "MOT", name: "Motorola", sector: "Tech", startPrice: 55, sharesOutstanding: 75_000_000, volatility: "high", dividendPreference: "none", accent: "#6d28d9" },
];

export const INDEX_NAME = `Jones ${STOCK_DEFS.length}`;

export const STOCK_MAP: Record<StockTicker, StockDef> = Object.fromEntries(
  STOCK_DEFS.map((s) => [s.ticker, s]),
) as Record<StockTicker, StockDef>;

// Cent-precision rounding helpers ($0.01 smallest increment)
export function roundCent(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function roundCentUp(n: number): number {
  // Avoid floating-point noise like 55.00000000000001 rounding up to 55.01
  return Math.ceil(Math.round(n * 1_000_000) / 10_000) / 100;
}

export function clampCentPrice(n: number): number {
  return Math.max(0.01, roundCent(n));
}

// Quantize percentage changes to 0.01% (1 basis point = 0.0001)
export function quantizePct(rawPct: number): number {
  return Math.round(rawPct * 10000) / 10000;
}

export function capDividend(dividend: number, price: number): number {
  const maxDiv = roundCent(price * 0.1);
  return Math.max(0, Math.min(maxDiv, roundCent(dividend)));
}

// Market-cap and company-preference driven dividend calculator
export function computeTargetDividend(
  price: number,
  sharesOutstanding: number,
  preference: DividendPreference,
): number {
  if (preference === "none") return 0;
  const marketCap = price * sharesOutstanding;
  if (marketCap < 50_000_000) return 0;

  const capScale =
    marketCap >= 15_000_000_000
      ? 1.22
      : marketCap >= 5_000_000_000
        ? 1.05
        : marketCap >= 1_000_000_000
          ? 0.85
          : 0.55;

  const baseYield =
    preference === "high" ? 0.056 : preference === "moderate" ? 0.036 : 0.018;

  return capDividend(roundCent(price * baseYield * capScale), price);
}

export function computeAnalystRating(
  st: StockMarketState,
  marketCycle: MarketCycle,
): AnalystRating {
  const cap = computeMarketCap(st);
  if (cap < 25_000_000 || st.price <= 1.5) return "Sell";

  let score = 0;
  // Valuation relative to starting price
  const relPrice = st.price / Math.max(1, st.startPrice);
  if (relPrice < 0.72) score += 20;
  else if (relPrice < 0.92) score += 10;
  else if (relPrice > 1.55) score -= 18;
  else if (relPrice > 1.25) score -= 8;

  // Recent momentum
  const pctMove = (st.price - st.prevPrice) / Math.max(0.01, st.prevPrice);
  score += Math.max(-14, Math.min(14, pctMove * 140));

  // Moving average trend across recent history
  if (st.history.length >= 4) {
    const recent = st.history.slice(-5);
    const avg = recent.reduce((acc, v) => acc + v, 0) / recent.length;
    const vsAvg = (st.price - avg) / Math.max(0.01, avg);
    score += Math.max(-10, Math.min(10, vsAvg * 90));
  }

  // Quarterly EPS health
  if (st.lastEps !== null) {
    const epsYield = st.lastEps / Math.max(0.01, st.price);
    if (epsYield >= 0.025) score += 14;
    else if (epsYield > 0) score += 5;
    else score -= 18;
  }

  // Dividend yield support
  const divYield = st.dividend / Math.max(0.01, st.price);
  if (divYield >= 0.05) score += 9;
  else if (divYield >= 0.025) score += 4;

  // Market cap strength
  if (cap >= 5_000_000_000) score += 5;
  else if (cap < 200_000_000) score -= 8;

  // Macro cycle
  if (marketCycle === "bull") score += 7;
  else if (marketCycle === "bear") score -= 7;

  if (score >= 15) return "Buy";
  if (score <= -12) return "Sell";
  return "Hold";
}

export function formatMoney(n: number): string {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  return `${sign}$${abs.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMarketCap(cap: number): string {
  if (cap >= 1e12) return `$${(cap / 1e12).toFixed(2)}T`;
  if (cap >= 1e9) return `$${(cap / 1e9).toFixed(2)}B`;
  if (cap >= 1e6) return `$${(cap / 1e6).toFixed(1)}M`;
  return `$${Math.round(cap).toLocaleString()}`;
}

export function computeMarketCap(st: StockMarketState): number {
  return roundCent(st.price * st.sharesOutstanding);
}

export const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatGameMonth(round: number): string {
  const zeroIdx = Math.max(0, round - 1);
  const month = MONTH_NAMES[zeroIdx % 12];
  const year = 1970 + Math.floor(zeroIdx / 12);
  return `${month} ${year}`;
}

export function formatDurationLabel(maxRounds: number | null): string {
  if (maxRounds === null) return "Endless";
  if (maxRounds % 12 === 0) {
    const yrs = maxRounds / 12;
    return `${yrs} Yr${yrs === 1 ? "" : "s"}`;
  }
  return `${maxRounds} Mo`;
}

export const PLAYER_COLORS = [
  "#059669", // Emerald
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
  { index: 3, label: "Dividend Day", shortLabel: "DIV", type: "dividend", description: "Collect cash dividends on every long share in your portfolio." },
  { index: 4, label: "Ticker Tape", shortLabel: "NEWS", type: "news", description: "Breaking 1970 Wall Street wire shakes up the market." },
  { index: 5, label: "Floor Trade", shortLabel: "TRADE", type: "trade", description: "Buy, sell, or short any stock with zero commission." },
  { index: 6, label: "Broker Desk", shortLabel: "LOAN", type: "broker", description: "Borrow or repay $2,000 margin loans ($200 fee on trades here)." },
  { index: 7, label: "Bear Dip", shortLabel: "BEAR", type: "bear", description: "Prices dip across the board — short sellers profit, bargain hunters buy." },
  { index: 8, label: "Floor Trade", shortLabel: "TRADE", type: "trade", description: "Buy, sell, or short any stock with zero commission." },
  { index: 9, label: "Growth Boom", shortLabel: "TECH+", type: "sector_tech", description: "Tech & Growth leaders (IBM, XRX, EK, GE, SO) surge on strong orders." },
  { index: 10, label: "Ticker Tape", shortLabel: "NEWS", type: "news", description: "Breaking 1970 Wall Street wire shakes up the market." },
  { index: 11, label: "Dividend Day", shortLabel: "DIV", type: "dividend", description: "Collect cash dividends on every long share you own." },
  { index: 12, label: "Cycle Shift", shortLabel: "CYCLE", type: "crossroads", description: "Wall Street sentiment shifts between Bull, Steady, and Bear." },
  { index: 13, label: "Floor Trade", shortLabel: "TRADE", type: "trade", description: "Buy, sell, or short any stock with zero commission." },
  { index: 14, label: "Industrial Rally", shortLabel: "IND+", type: "sector_auto", description: "GM, AMO, X, BA, and MMM rally on factory demand." },
  { index: 15, label: "Bear Selloff", shortLabel: "BEAR", type: "bear", description: "Heavy selling drops prices across the board." },
  { index: 16, label: "Ticker Tape", shortLabel: "NEWS", type: "news", description: "Breaking 1970 Wall Street wire shakes up the market." },
  { index: 17, label: "Floor Trade", shortLabel: "TRADE", type: "trade", description: "Buy, sell, or short any stock with zero commission." },
  { index: 18, label: "Trust Payout", shortLabel: "2xDIV", type: "utility_div", description: "Double dividend payout on AT&T, Maytag, Tri-Continental, KO & PG!" },
  { index: 19, label: "Bull Rally", shortLabel: "BULL+", type: "bull", description: "Strong Bull momentum lifts stocks across Wall Street." },
  { index: 20, label: "Broker Desk", shortLabel: "LOAN", type: "broker", description: "Borrow or repay $2,000 margin loans ($200 fee on trades here)." },
  { index: 21, label: "Ticker Tape", shortLabel: "NEWS", type: "news", description: "Breaking 1970 Wall Street wire shakes up the market." },
  { index: 22, label: "Market Shakeout", shortLabel: "SWING", type: "shakeout", description: "High-volatility stocks swing sharply up or down." },
  { index: 23, label: "Closing Bell", shortLabel: "BONUS", type: "closing_bell", description: "Collect $300 floor stipend and trade commission-free." },
];

export interface ShortPosition {
  shares: number;
  entryPrice: number;
}

export interface TurnTradeAccumulator {
  ticker: StockTicker;
  type: "buy" | "sell" | "short" | "cover";
  shares: number;
  totalCashImpact: number;
  totalFees: number;
  price: number;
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

export interface RecentSplitIndicator {
  id: string;
  label: string; // e.g. "2:1" or "1:25"
  kind: "forward" | "reverse";
  triggeredByPlayerIndex: number;
}

export interface StockMarketState {
  displayTicker: string;
  name: string;
  sector: StockDef["sector"];
  accent: string;
  volatility: StockDef["volatility"];
  dividendPreference: DividendPreference;
  earningsOffset: 0 | 1 | 2; // 0 = Jan/Apr/Jul/Oct, 1 = Feb/May/Aug/Nov, 2 = Mar/Jun/Sep/Dec
  startPrice: number;
  price: number;
  prevPrice: number;
  history: number[];
  dividend: number;
  sharesOutstanding: number;
  indexWeight: number;
  analystRating: AnalystRating;
  lastEps: number | null;
  lastEarningsRound: number;
  lastEarningsMonth: string | null;
  splits: number;
  reverseSplits: number;
  recentSplits: RecentSplitIndicator[];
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
  maxRounds: number | null; // Monthly turns; null = Endless (local only)
  startingCash: number;
  targetWealth: number | null;
  seed: number;
  dateKey?: string;
}

export interface GameState {
  id: string;
  config: GameConfig;
  rngState: number;
  round: number; // 1 = Jan 1970, 2 = Feb 1970, ...
  currentPlayerIndex: number;
  phase: TurnPhase;
  marketCycle: MarketCycle;
  lastDice: [number, number] | null;
  lastSpaceEvent: string | null;
  lastImpactKind: "none" | "bull" | "bear" | "split" | "dividend";
  stocks: Record<StockTicker, StockMarketState>;
  indexDivisor: number;
  indexValue: number;
  prevIndexValue: number;
  indexHistory: number[];
  replacementCounter: number;
  players: PlayerState[];
  pendingTurnTrades: Record<string, TurnTradeAccumulator>;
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
  return Object.fromEntries(STOCK_DEFS.map((s) => [s.ticker, 0])) as Record<StockTicker, number>;
}

function sumWeightedStockPrices(stocks: Record<StockTicker, StockMarketState>): number {
  let sum = 0;
  for (const def of STOCK_DEFS) {
    const st = stocks[def.ticker];
    sum += st.price * (st.indexWeight ?? 1);
  }
  return sum;
}

function roundWeight(w: number): number {
  return Math.round(w * 10000) / 10000;
}

// Rebalance all other Jones 20 weights evenly when a delisted company is replaced
export function rebalanceWeightsOnReplacement(
  stocks: Record<StockTicker, StockMarketState>,
  replacedSlot: StockTicker,
  newWeight: number,
): void {
  const oldWeight = stocks[replacedSlot].indexWeight;
  const diff = newWeight - oldWeight;
  const others = STOCK_DEFS.map((d) => d.ticker).filter((t) => t !== replacedSlot);
  const totalTarget = 20;

  stocks[replacedSlot].indexWeight = roundWeight(newWeight);

  if (others.length === 0) return;

  // Evenly adjust all other companies by -diff / N
  const perOtherDelta = -diff / others.length;
  for (const t of others) {
    stocks[t].indexWeight = Math.max(0.05, roundWeight(stocks[t].indexWeight + perOtherDelta));
  }

  // Re-normalize tiny rounding/floor drift across others so total weight stays exactly 20
  const currentOthersSum = others.reduce((acc, t) => acc + stocks[t].indexWeight, 0);
  const targetOthersSum = Math.max(0.5, totalTarget - stocks[replacedSlot].indexWeight);
  const drift = targetOthersSum - currentOthersSum;
  if (Math.abs(drift) > 0.0005) {
    const corr = drift / others.length;
    for (const t of others) {
      stocks[t].indexWeight = Math.max(0.05, roundWeight(stocks[t].indexWeight + corr));
    }
  }
}

export function getPlayerNetShares(player: PlayerState, ticker: StockTicker): number {
  const longShares = player.holdings[ticker] || 0;
  if (longShares > 0) return longShares;
  const shortShares = player.shorts[ticker]?.shares || 0;
  if (shortShares > 0) return -shortShares;
  return 0;
}

export function computeNonShortTotalValue(
  player: PlayerState,
  stocks: Record<StockTicker, StockMarketState>,
): number {
  let longStockValue = 0;
  for (const def of STOCK_DEFS) {
    const qty = player.holdings[def.ticker] || 0;
    if (qty > 0) {
      longStockValue += qty * stocks[def.ticker].price;
    }
  }
  return roundCent(Math.max(0, player.cash + longStockValue - player.loan));
}

export function computeCurrentShortExposure(
  player: PlayerState,
  stocks: Record<StockTicker, StockMarketState>,
): number {
  let exposure = 0;
  for (const def of STOCK_DEFS) {
    const sh = player.shorts[def.ticker];
    if (sh && sh.shares > 0) {
      exposure += sh.shares * stocks[def.ticker].price;
    }
  }
  return roundCent(exposure);
}

export function computeMaxShortExposure(
  player: PlayerState,
  stocks: Record<StockTicker, StockMarketState>,
): number {
  return roundCent(computeNonShortTotalValue(player, stocks) * 0.5);
}

export function computeRemainingShortCapacity(
  player: PlayerState,
  stocks: Record<StockTicker, StockMarketState>,
): number {
  return roundCent(
    Math.max(
      0,
      computeMaxShortExposure(player, stocks) - computeCurrentShortExposure(player, stocks),
    ),
  );
}

export function computePlayerNetWorth(
  player: PlayerState,
  stocks: Record<StockTicker, StockMarketState>,
): number {
  let stockValue = 0;
  for (const def of STOCK_DEFS) {
    const qty = player.holdings[def.ticker] || 0;
    if (qty > 0) {
      stockValue += qty * stocks[def.ticker].price;
    }
    const sh = player.shorts[def.ticker];
    if (sh && sh.shares > 0) {
      stockValue += (sh.entryPrice - stocks[def.ticker].price) * sh.shares;
    }
  }
  return roundCent(player.cash + stockValue - player.loan);
}

export function createInitialGameState(
  setups: PlayerSetup[],
  config: GameConfig,
): GameState {
  // Compute initial Jones 20 weights from starting market caps (clamped to [0.5, 1.5], summing to 20)
  const rawCaps = STOCK_DEFS.map((d) => Math.sqrt(d.startPrice * d.sharesOutstanding));
  const avgSqrtCap = rawCaps.reduce((a, b) => a + b, 0) / rawCaps.length;
  const rawWeights = rawCaps.map((c) => Math.max(0.5, Math.min(1.5, c / Math.max(1, avgSqrtCap))));
  const rawWeightSum = rawWeights.reduce((a, b) => a + b, 0);
  const normWeights = rawWeights.map((w) => roundWeight((w / rawWeightSum) * STOCK_DEFS.length));

  const stocks = Object.fromEntries(
    STOCK_DEFS.map((def, idx) => {
      const initDiv = computeTargetDividend(
        def.startPrice,
        def.sharesOutstanding,
        def.dividendPreference,
      );
      const earningsOffset = (idx % 3) as 0 | 1 | 2;
      const initialJanEps =
        earningsOffset === 0 ? roundCent(def.startPrice * 0.022) : null;
      const st: StockMarketState = {
        displayTicker: def.ticker,
        name: def.name,
        sector: def.sector,
        accent: def.accent,
        volatility: def.volatility,
        dividendPreference: def.dividendPreference,
        earningsOffset,
        startPrice: roundCent(def.startPrice),
        price: roundCent(def.startPrice),
        prevPrice: roundCent(def.startPrice),
        history: [roundCent(def.startPrice)],
        dividend: initDiv,
        sharesOutstanding: def.sharesOutstanding,
        indexWeight: normWeights[idx],
        analystRating: "Hold",
        lastEps: initialJanEps,
        lastEarningsRound: earningsOffset === 0 ? 1 : 0,
        lastEarningsMonth: earningsOffset === 0 ? MONTH_NAMES[0] : null,
        splits: 0,
        reverseSplits: 0,
        recentSplits: [],
      };
      st.analystRating = computeAnalystRating(st, "normal");
      return [def.ticker, st];
    }),
  ) as Record<StockTicker, StockMarketState>;

  // Dow Jones-style weighted index ("Jones 20") starting at 100.00
  const initialSum = sumWeightedStockPrices(stocks);
  const initialDivisor = initialSum / 100;
  const initialIndex = roundCent(initialSum / initialDivisor);

  const players: PlayerState[] = setups.slice(0, 12).map((s, idx) => ({
    id: s.id,
    name: s.name,
    isCpu: s.isCpu,
    difficulty: s.difficulty,
    color: s.color || PLAYER_COLORS[idx % PLAYER_COLORS.length],
    cash: roundCent(config.startingCash),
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
    peakNetWorth: roundCent(config.startingCash),
    tradesThisTurn: 0,
  }));

  return {
    id: `smg-${config.seed}-${Date.now().toString(36)}`,
    config,
    rngState: config.seed || 197001,
    round: 1,
    currentPlayerIndex: 0,
    phase: "roll",
    marketCycle: "normal",
    lastDice: null,
    lastSpaceEvent: `Opening Bell (${formatGameMonth(1)})! ${players.length} traders on the floor. ${INDEX_NAME} opens at 100.00.`,
    lastImpactKind: "none",
    stocks,
    indexDivisor: initialDivisor,
    indexValue: initialIndex,
    prevIndexValue: initialIndex,
    indexHistory: [initialIndex],
    replacementCounter: 0,
    players,
    pendingTurnTrades: {},
    log: [
      {
        id: "open-bell",
        round: 1,
        headline: `Opening Bell — ${formatGameMonth(1)} (${formatDurationLabel(config.maxRounds)})`,
        detail: `${players.length} traders start with ${formatMoney(config.startingCash)}. ${INDEX_NAME} opens at 100.00 across ${STOCK_DEFS.length} stocks.`,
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
  // Percentage changes (quantized internally to 0.01%)
  apply: (cycle: MarketCycle) => {
    cycle: MarketCycle;
    pctDeltas: Partial<Record<StockTicker, number>>;
  };
}

const NEWS_CARDS: NewsCard[] = [
  {
    headline: "Mainframe Orders Surge on Wall Street",
    detail: "IBM, Xerox, and Kodak jump on booming corporate computing demand.",
    kind: "bull",
    apply: (cycle) => ({
      cycle,
      pctDeltas: { IBM: 0.1125, XRX: 0.0975, EK: 0.075, GE: 0.055, T: 0.0325 },
    }),
  },
  {
    headline: "OPEC Supply Pinch Lifts Energy",
    detail: "Standard Oil and Texaco climb while automakers face fuel headwinds.",
    kind: "news",
    apply: (cycle) => ({
      cycle,
      pctDeltas: { SO: 0.105, TX: 0.095, GM: -0.0625, AMO: -0.085, BA: -0.05 },
    }),
  },
  {
    headline: "Fed Cuts Discount Rate 50bps",
    detail: "Wall Street enters a roaring Bull Market!",
    kind: "bull",
    apply: () => ({
      cycle: "bull",
      pctDeltas: {
        AA: 0.055,
        GM: 0.0625,
        IBM: 0.0775,
        SO: 0.0525,
        X: 0.055,
        GE: 0.065,
        KO: 0.045,
        S: 0.06,
        MMM: 0.0625,
      },
    }),
  },
  {
    headline: "Inflation Scare Rattles Traders",
    detail: "Profit-taking pushes the floor into a Bear Market.",
    kind: "bear",
    apply: () => ({
      cycle: "bear",
      pctDeltas: {
        AMO: -0.105,
        NG: -0.0925,
        IBM: -0.0875,
        GM: -0.065,
        BA: -0.095,
        XRX: -0.0825,
        S: -0.055,
      },
    }),
  },
  {
    headline: "Suburban Housing & Retail Boom",
    detail: "National Gypsum, Maytag, Sears, and DuPont report record backlogs.",
    kind: "bull",
    apply: (cycle) => ({
      cycle,
      pctDeltas: { NG: 0.115, MYG: 0.0925, S: 0.085, DD: 0.0725, AA: 0.0525 },
    }),
  },
  {
    headline: "Steel & Aerospace Labor Talks Stall",
    detail: "Industrial names retreat while defensive consumer staples gain.",
    kind: "bear",
    apply: (cycle) => ({
      cycle,
      pctDeltas: { X: -0.095, AA: -0.0725, BA: -0.1025, KO: 0.045, PG: 0.0425, T: 0.0375 },
    }),
  },
  {
    headline: "Consumer Staples & Blue-Chip Wave",
    detail: "Institutional funds rotate into Coca-Cola, P&G, AT&T, and Tri-Continental.",
    kind: "bull",
    apply: (cycle) => ({
      cycle,
      pctDeltas: { KO: 0.075, PG: 0.0725, T: 0.065, TY: 0.0675, MYG: 0.055 },
    }),
  },
  {
    headline: "Detroit Unveils 1971 Lineup",
    detail: "General Motors, American Motors, and 3M rally on dealer orders.",
    kind: "bull",
    apply: (cycle) => ({
      cycle,
      pctDeltas: { GM: 0.095, AMO: 0.1175, MMM: 0.0725, X: 0.0575 },
    }),
  },
  {
    headline: "Margin Call Squeeze on the Floor",
    detail: "High-flyers drop sharply as leveraged accounts liquidate.",
    kind: "bear",
    apply: (cycle) => ({
      cycle,
      pctDeltas: {
        IBM: -0.115,
        XRX: -0.1075,
        EK: -0.0925,
        BA: -0.0975,
        SO: -0.0725,
        AMO: -0.1125,
      },
    }),
  },
];

// Maximum reverse split ratio is 1:25 (1 new share per 25 held); deeper ratios like 1:50 are possible
const REVERSE_SPLIT_FACTORS = [25, 30, 35, 40, 50] as const;

function chooseForwardSplitRatio(oldPrice: number): number | null {
  // Target post-split price between $50 and $65, lowest split ratio 2:1
  const minRatio = Math.max(2, Math.ceil(oldPrice / 65));
  const maxRatio = Math.floor(oldPrice / 50);
  if (minRatio > maxRatio) return null;

  const targetMid = 57.5;
  let best = minRatio;
  let bestDist = Math.abs(oldPrice / minRatio - targetMid);
  for (let r = minRatio + 1; r <= maxRatio; r += 1) {
    const dist = Math.abs(oldPrice / r - targetMid);
    if (dist < bestDist) {
      best = r;
      bestDist = dist;
    }
  }
  return best;
}

function applyPricePctMovesSplitsAndIndex(
  state: GameState,
  pctDeltas: Partial<Record<StockTicker, number>>,
  rngStart: number,
): { splitOccurred: boolean; reverseSplitOccurred: boolean; rng: number } {
  let rng = rngStart;
  let splitOccurred = false;
  let reverseSplitOccurred = false;

  // Step 1: Apply 0.01%-quantized percentage moves rounded to the cent ($0.01 min)
  for (const def of STOCK_DEFS) {
    const t = def.ticker;
    const st = state.stocks[t];
    st.prevPrice = st.price;
    const pct = quantizePct(pctDeltas[t] ?? 0);
    st.price = clampCentPrice(st.price * (1 + pct));
    // Enforce hard 10% dividend cap after every price change
    st.dividend = capDividend(st.dividend, st.price);
  }

  // Record pre-split/pre-replacement weighted sum for exact Jones 20 Divisor continuity
  const sumBeforeDivisorEvents = sumWeightedStockPrices(state.stocks);
  let anyDivisorEvent = false;

  // Step 2: Check for Delisting (< $5M Market Cap), Non-Automatic Reverse Splits (<= $1.00), and Forward Splits (> $100)
  for (const def of STOCK_DEFS) {
    const t = def.ticker;
    const st = state.stocks[t];

    // Delist below $5,000,000 market cap: clear all players' positions, replace company, reweight Jones 20
    if (computeMarketCap(st) < DELIST_MARKET_CAP) {
      const oldName = st.name;
      const oldTicker = st.displayTicker;
      const oldWeight = st.indexWeight;

      for (const p of state.players) {
        p.holdings[t] = 0;
        p.avgCost[t] = 0;
        delete p.shorts[t];
      }

      const activeTickers = new Set(
        STOCK_DEFS.map((d) => state.stocks[d.ticker].displayTicker),
      );
      let candidate =
        REPLACEMENT_COMPANIES[state.replacementCounter % REPLACEMENT_COMPANIES.length];
      for (let i = 0; i < REPLACEMENT_COMPANIES.length; i += 1) {
        const pick =
          REPLACEMENT_COMPANIES[
            (state.replacementCounter + i) % REPLACEMENT_COMPANIES.length
          ];
        if (!activeTickers.has(pick.displayTicker)) {
          candidate = pick;
          break;
        }
      }
      state.replacementCounter += 1;

      const otherCaps = STOCK_DEFS.filter((d) => d.ticker !== t).map((d) =>
        Math.sqrt(computeMarketCap(state.stocks[d.ticker])),
      );
      const avgOtherSqrt =
        otherCaps.reduce((a, b) => a + b, 0) / Math.max(1, otherCaps.length);
      const candSqrt = Math.sqrt(candidate.startPrice * candidate.sharesOutstanding);
      const newWeight = roundWeight(
        Math.max(0.5, Math.min(1.5, candSqrt / Math.max(1, avgOtherSqrt))),
      );

      const newDiv = computeTargetDividend(
        candidate.startPrice,
        candidate.sharesOutstanding,
        candidate.dividendPreference,
      );

      state.stocks[t] = {
        displayTicker: candidate.displayTicker,
        name: candidate.name,
        sector: candidate.sector,
        accent: candidate.accent,
        volatility: candidate.volatility,
        dividendPreference: candidate.dividendPreference,
        earningsOffset: (state.replacementCounter % 3) as 0 | 1 | 2,
        startPrice: roundCent(candidate.startPrice),
        price: roundCent(candidate.startPrice),
        prevPrice: roundCent(candidate.startPrice),
        history: [roundCent(candidate.startPrice)],
        dividend: newDiv,
        sharesOutstanding: candidate.sharesOutstanding,
        indexWeight: oldWeight,
        analystRating: "Hold",
        lastEps: null,
        lastEarningsRound: 0,
        lastEarningsMonth: null,
        splits: 0,
        reverseSplits: 0,
        recentSplits: [],
      };
      rebalanceWeightsOnReplacement(state.stocks, t, newWeight);
      state.stocks[t].analystRating = computeAnalystRating(
        state.stocks[t],
        state.marketCycle,
      );
      anyDivisorEvent = true;

      state.log.unshift({
        id: `delist-${state.round}-${t}-${state.log.length}`,
        round: state.round,
        headline: `DELISTED: ${oldName} (${oldTicker}) → Replaced by ${candidate.name} (${candidate.displayTicker})`,
        detail: `Market cap fell below $5M. All long/short positions cleared; ${INDEX_NAME} weights rebalanced (${oldWeight.toFixed(2)} → ${newWeight.toFixed(2)}).`,
        kind: "bear",
      });
      continue;
    }

    if (st.price <= 1) {
      // Reverse split may occur at or below $1.00, but it is NOT automatic
      const reverseChance =
        st.price <= 0.25 ? 0.55 : st.price <= 0.5 ? 0.38 : 0.25;
      let chanceRoll: number;
      [chanceRoll, rng] = nextRandom(rng);

      if (chanceRoll < reverseChance) {
        let rv: number;
        [rv, rng] = nextRandom(rng);
        const factor = REVERSE_SPLIT_FACTORS[Math.floor(rv * REVERSE_SPLIT_FACTORS.length)];
        const oldPrice = st.price;
        const newPrice = roundCentUp(oldPrice * factor);
        const scale = newPrice / Math.max(0.01, oldPrice);

        // Split-adjust historical chart prices and prevPrice so the chart never jumps up
        st.history = st.history.map((p) => Number((p * scale).toFixed(4)));
        st.prevPrice = roundCent(st.prevPrice * scale);
        st.price = newPrice;
        st.dividend = capDividend(roundCent(st.dividend * factor), newPrice);
        st.sharesOutstanding = Math.max(1, Math.round(st.sharesOutstanding / factor));
        st.reverseSplits = (st.reverseSplits ?? 0) + 1;
        st.recentSplits = [
          ...(st.recentSplits ?? []),
          {
            id: `rs-${state.round}-${state.currentPlayerIndex}-${t}-${st.reverseSplits}`,
            label: `1:${factor}`,
            kind: "reverse",
            triggeredByPlayerIndex: state.currentPlayerIndex,
          },
        ];
        reverseSplitOccurred = true;
        anyDivisorEvent = true;

        for (const p of state.players) {
          if (p.holdings[t] > 0) {
            p.holdings[t] = Math.ceil(p.holdings[t] / factor);
            p.avgCost[t] = roundCentUp(p.avgCost[t] * factor);
          }
          const sh = p.shorts[t];
          if (sh && sh.shares > 0) {
            sh.shares = Math.ceil(sh.shares / factor);
            sh.entryPrice = roundCentUp(sh.entryPrice * factor);
          }
        }

        state.log.unshift({
          id: `rsplit-${state.round}-${t}-${state.log.length}`,
          round: state.round,
          headline: `1:${factor} REVERSE SPLIT: ${st.name} (${st.displayTicker})`,
          detail: `Consolidated from ${formatMoney(oldPrice)} to ${formatMoney(newPrice)}/sh (fractional shares rounded up).`,
          kind: "bear",
        });
      }
    } else if (st.price > 100) {
      const candidateRatio = chooseForwardSplitRatio(st.price);
      // Lowered probability of random forward split above $100 when a $50-$65 post-split target exists
      const splitChance =
        st.price >= 220 ? 0.24 : st.price >= 165 ? 0.16 : st.price >= 125 ? 0.10 : 0.06;
      let chanceRoll: number;
      [chanceRoll, rng] = nextRandom(rng);

      if (candidateRatio !== null && chanceRoll < splitChance) {
        const oldPrice = st.price;
        const ratio = candidateRatio;
        // Round UP to the cent on split
        const newPrice = roundCentUp(oldPrice / ratio);
        const scale = newPrice / Math.max(0.01, oldPrice);

        // Split-adjust historical chart prices and prevPrice so the chart never jumps down
        st.history = st.history.map((p) => Number((p * scale).toFixed(4)));
        st.prevPrice = roundCent(st.prevPrice * scale);
        st.price = newPrice;
        // Dividend splits at the same ratio as the stock price, capped at 10%
        st.dividend = capDividend(roundCent(st.dividend / ratio), newPrice);
        st.sharesOutstanding = Math.round(st.sharesOutstanding * ratio);
        st.splits += 1;
        st.recentSplits = [
          ...(st.recentSplits ?? []),
          {
            id: `fs-${state.round}-${state.currentPlayerIndex}-${t}-${st.splits}`,
            label: `${ratio}:1`,
            kind: "forward",
            triggeredByPlayerIndex: state.currentPlayerIndex,
          },
        ];
        splitOccurred = true;
        anyDivisorEvent = true;

        for (const p of state.players) {
          if (p.holdings[t] > 0) {
            p.holdings[t] *= ratio;
            p.avgCost[t] = roundCentUp(p.avgCost[t] / ratio);
            p.splitsCaught += 1;
          }
          const sh = p.shorts[t];
          if (sh && sh.shares > 0) {
            sh.shares *= ratio;
            sh.entryPrice = roundCentUp(sh.entryPrice / ratio);
          }
        }

        state.log.unshift({
          id: `split-${state.round}-${t}-${state.log.length}`,
          round: state.round,
          headline: `${ratio}:1 SPLIT: ${st.name} (${st.displayTicker})!`,
          detail: `Split ${formatMoney(oldPrice)} → ${formatMoney(newPrice)}/sh; dividend adjusted to ${formatMoney(st.dividend)}/sh; shares ×${ratio}.`,
          kind: "split",
        });
      }
    }

    st.history = [...st.history.slice(-19), st.price];
    st.analystRating = computeAnalystRating(st, state.marketCycle);
  }

  // Step 3: Update Jones 20 weighted index with exact divisor continuity
  const sumAfterDivisorEvents = sumWeightedStockPrices(state.stocks);
  state.prevIndexValue = state.indexValue;

  if (anyDivisorEvent && sumBeforeDivisorEvents > 0 && sumAfterDivisorEvents > 0) {
    state.indexDivisor =
      state.indexDivisor * (sumAfterDivisorEvents / sumBeforeDivisorEvents);
  }

  const nextIndex = roundCent(
    sumAfterDivisorEvents / Math.max(0.0001, state.indexDivisor),
  );
  state.indexValue = nextIndex;
  state.indexHistory = [...state.indexHistory.slice(-23), nextIndex];

  return { splitOccurred, reverseSplitOccurred, rng };
}

// Staggered quarterly earnings (EPS in $/sh) and dividend policy decisions:
// Each company reports every 3 months on its own staggered month cohort (0=Jan/Apr/Jul/Oct, 1=Feb/May/Aug/Nov, 2=Mar/Jun/Sep/Dec)
function runStaggeredMonthlyEarningsAndDividends(
  state: GameState,
  rngStart: number,
): number {
  let rng = rngStart;
  const earningsPctMoves: Partial<Record<StockTicker, number>> = {};
  const highlights: string[] = [];
  const divChanges: string[] = [];
  const monthCohort = (state.round - 1) % 3;
  const monthAbbr = MONTH_NAMES[(state.round - 1) % 12];
  let reportedCount = 0;

  for (const def of STOCK_DEFS) {
    const t = def.ticker;
    const st = state.stocks[t];
    if ((st.earningsOffset ?? 0) !== monthCohort) continue;
    reportedCount += 1;

    let eRoll: number;
    let dRoll: number;
    [eRoll, rng] = nextRandom(rng);
    [dRoll, rng] = nextRandom(rng);

    // Cycle-adjusted surprise factor (-1 to +1)
    const cycleTilt =
      state.marketCycle === "bull" ? 0.22 : state.marketCycle === "bear" ? -0.22 : 0.04;
    const volScale =
      st.volatility === "high" ? 1.35 : st.volatility === "medium" ? 1.0 : 0.65;
    const surprise = (eRoll * 2 - 1 + cycleTilt) * volScale;

    // Quarterly EPS in dollars per share (~2.2% of stock price baseline +/- surprise)
    const baseEps = st.price * 0.022;
    const eps = roundCent(baseEps * (1 + surprise * 1.45));
    st.lastEps = eps;
    st.lastEarningsRound = state.round;
    st.lastEarningsMonth = monthAbbr;

    // Earnings directly influence stock price (0.01% quantized percentage)
    const priceImpactPct = quantizePct(
      Math.max(-0.14, Math.min(0.14, surprise * 0.065)),
    );
    earningsPctMoves[t] = priceImpactPct;

    if (Math.abs(priceImpactPct) >= 0.055) {
      highlights.push(
        `${st.displayTicker} EPS ${eps >= 0 ? formatMoney(eps) : `-${formatMoney(Math.abs(eps))}`}/sh (${priceImpactPct >= 0 ? "+" : ""}${(priceImpactPct * 100).toFixed(2)}%)`,
      );
    }

    // Quarterly Dividend Decision driven by market cap, company preference, and earnings; capped at 10%
    const oldDiv = st.dividend;
    const mktCap = computeMarketCap(st);
    const targetDiv = computeTargetDividend(st.price, st.sharesOutstanding, st.dividendPreference);
    let nextDiv = oldDiv;
    const struggling = eps < 0 || st.price < st.startPrice * 0.35 || mktCap < 250_000_000 || st.price <= 5;
    const thriving = eps > baseEps * 1.15 && st.price >= st.startPrice * 0.7 && mktCap >= 1_000_000_000;

    if (struggling && oldDiv > 0) {
      if (dRoll < 0.4 || st.price <= 2 || mktCap < 50_000_000) {
        nextDiv = 0;
        divChanges.push(`${st.displayTicker} dropped div`);
      } else if (dRoll < 0.82) {
        nextDiv = roundCent(oldDiv * (0.6 + dRoll * 0.25));
        if (nextDiv < oldDiv) {
          divChanges.push(`${st.displayTicker} cut div → ${formatMoney(nextDiv)}`);
        }
      }
    } else if (thriving) {
      if (oldDiv === 0) {
        const initChance =
          st.dividendPreference === "none"
            ? mktCap >= 15_000_000_000
              ? 0.15
              : 0.0
            : 0.55;
        if (dRoll < initChance) {
          nextDiv = capDividend(
            Math.max(targetDiv, roundCent(st.price * 0.015)),
            st.price,
          );
          if (nextDiv > 0) {
            divChanges.push(`${st.displayTicker} started div ${formatMoney(nextDiv)}`);
          }
        }
      } else if (oldDiv > 0 && dRoll < 0.45) {
        const desired = Math.max(oldDiv * (1.06 + dRoll * 0.18), targetDiv);
        nextDiv = capDividend(roundCent(desired), st.price);
        if (nextDiv > oldDiv) {
          divChanges.push(`${st.displayTicker} raised div → ${formatMoney(nextDiv)}`);
        }
      }
    }

    st.dividend = capDividend(nextDiv, st.price);
  }

  if (reportedCount === 0) return rng;

  const moveRes = applyPricePctMovesSplitsAndIndex(state, earningsPctMoves, rng);
  rng = moveRes.rng;

  const summaryParts: string[] = [];
  if (highlights.length > 0) {
    summaryParts.push(`Top movers: ${highlights.slice(0, 4).join(", ")}.`);
  } else {
    summaryParts.push(`${reportedCount} companies reported ${monthAbbr} quarterly EPS.`);
  }
  if (divChanges.length > 0) {
    summaryParts.push(`Dividends: ${divChanges.slice(0, 4).join(", ")}.`);
  }

  state.log.unshift({
    id: `earnings-${state.round}-${state.log.length}`,
    round: state.round,
    headline: `${monthAbbr} Quarterly Earnings & Dividend Review (${formatGameMonth(state.round)})`,
    detail: summaryParts.join(" "),
    kind: "news",
  });

  return rng;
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
    const divPerShare = capDividend(stocks[t].dividend, stocks[t].price);
    if (divPerShare <= 0) continue;
    total += shares * divPerShare * multiplier;
  }
  total = roundCent(total);
  if (total > 0) {
    player.cash = roundCent(player.cash + total);
    player.totalDividends = roundCent(player.totalDividends + total);
  }
  return total;
}

function flushPendingTurnTrades(state: GameState, player: PlayerState): void {
  const entries = Object.values(state.pendingTurnTrades);
  if (entries.length === 0) return;

  // Record one consolidated entry per stock/action at the end of the turn
  for (const acc of entries) {
    if (acc.shares <= 0) continue;
    const avgPx = formatMoney(acc.price);
    const feeNote = acc.totalFees > 0 ? ` (incl. ${formatMoney(acc.totalFees)} broker fee)` : "";
    let headline = "";
    let detail = "";

    const sym = state.stocks[acc.ticker]?.displayTicker ?? acc.ticker;
    if (acc.type === "buy") {
      headline = `${player.name} bought +${acc.shares} ${sym} @ ${avgPx}`;
      detail = `Spent ${formatMoney(acc.totalCashImpact)}${feeNote}.`;
    } else if (acc.type === "sell") {
      headline = `${player.name} sold ${acc.shares} ${sym} @ ${avgPx}`;
      detail = `Net proceeds ${formatMoney(acc.totalCashImpact)}${feeNote}.`;
    } else if (acc.type === "short") {
      headline = `${player.name} shorted -${acc.shares} ${sym} @ ${avgPx}`;
      detail = `Shorted ${acc.shares} shares${feeNote}.`;
    } else {
      headline = `${player.name} covered ${acc.shares} ${sym} @ ${avgPx}`;
      detail = `Short P&L: ${acc.totalCashImpact >= 0 ? "+" : ""}${formatMoney(acc.totalCashImpact)}${feeNote}.`;
    }

    state.log.unshift({
      id: `turn-trade-${state.round}-${player.id}-${acc.ticker}-${acc.type}-${state.log.length}`,
      round: state.round,
      headline,
      detail,
      kind: "trade",
    });
  }

  state.pendingTurnTrades = {};
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    indexHistory: [...state.indexHistory],
    stocks: Object.fromEntries(
      STOCK_DEFS.map((s) => [
        s.ticker,
        {
          ...state.stocks[s.ticker],
          history: [...state.stocks[s.ticker].history],
          recentSplits: (state.stocks[s.ticker].recentSplits ?? []).map((sp) => ({ ...sp })),
        },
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
    pendingTurnTrades: Object.fromEntries(
      Object.entries(state.pendingTurnTrades ?? {}).map(([k, v]) => [k, { ...v }]),
    ),
    // Save ALL play history (no 45-action truncation)
    log: [...state.log],
  };
}

export function rollDiceAndAdvance(state: GameState): GameState {
  if (state.phase !== "roll") return state;
  const next = cloneState(state);
  next.pendingTurnTrades = {};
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

  // Base market tick on every monthly roll using 0.01% percentage increments
  const basePctDeltas: Partial<Record<StockTicker, number>> = {};
  for (const def of STOCK_DEFS) {
    let dirRoll: number;
    let magRoll: number;
    [dirRoll, rng] = nextRandom(rng);
    [magRoll, rng] = nextRandom(rng);

    const cycleBias =
      next.marketCycle === "bull" ? 0.62 : next.marketCycle === "bear" ? 0.36 : 0.5;
    const vol = next.stocks[def.ticker].volatility;
    const maxPct =
      vol === "high" ? 0.115 : vol === "medium" ? 0.0725 : 0.0425;
    const stepPct = quantizePct(0.0025 + magRoll * maxPct);

    if (dirRoll < cycleBias - 0.1) {
      basePctDeltas[def.ticker] = stepPct;
    } else if (dirRoll > cycleBias + 0.15) {
      basePctDeltas[def.ticker] = -stepPct;
    } else {
      const drift = quantizePct(0.001 + magRoll * 0.012);
      basePctDeltas[def.ticker] = dirRoll < cycleBias ? drift : -drift;
    }
  }

  let impactKind: GameState["lastImpactKind"] = "none";
  const notes: string[] = [];

  if (passedStart && newPos !== 0) {
    const annualDiv = payDividendsToPlayer(player, next.stocks);
    const interest = roundCent(player.loan * 0.1);
    if (interest > 0) {
      player.cash = roundCent(player.cash - interest);
      player.loanInterestPaid = roundCent(player.loanInterestPaid + interest);
    }
    notes.push(
      `Passed Exchange Bell: +${formatMoney(annualDiv)} dividends${interest > 0 ? `, -${formatMoney(interest)} loan interest` : ""}.`,
    );
    if (annualDiv > 0) impactKind = "dividend";
  }

  const space = BOARD_SPACES[newPos];
  next.brokerFeeActive = space.type === "broker";

  switch (space.type) {
    case "start": {
      const annualDiv = payDividendsToPlayer(player, next.stocks);
      const interest = roundCent(player.loan * 0.1);
      if (interest > 0) {
        player.cash = roundCent(player.cash - interest);
        player.loanInterestPaid = roundCent(player.loanInterestPaid + interest);
      }
      let cr: number;
      [cr, rng] = nextRandom(rng);
      next.marketCycle = cr < 0.42 ? "bull" : cr < 0.76 ? "normal" : "bear";
      notes.push(
        `Exchange Bell! +${formatMoney(annualDiv)} dividends${interest > 0 ? `, -${formatMoney(interest)} interest` : ""}. Market turns ${next.marketCycle.toUpperCase()}.`,
      );
      impactKind = annualDiv > 0 ? "dividend" : next.marketCycle === "bull" ? "bull" : "none";
      break;
    }
    case "bull": {
      for (const def of STOCK_DEFS) {
        const boost = next.stocks[def.ticker].volatility === "high" ? 0.085 : 0.0475;
        basePctDeltas[def.ticker] = quantizePct((basePctDeltas[def.ticker] ?? 0) + boost);
      }
      notes.push(`${space.label}! Broad rally lifts stock prices across Wall Street.`);
      impactKind = "bull";
      break;
    }
    case "bear": {
      for (const def of STOCK_DEFS) {
        const drop = next.stocks[def.ticker].volatility === "high" ? -0.0925 : -0.0525;
        basePctDeltas[def.ticker] = quantizePct((basePctDeltas[def.ticker] ?? 0) + drop);
      }
      notes.push(`${space.label}! Sellers pressure the tape — dip-buying & short profits!`);
      impactKind = "bear";
      break;
    }
    case "dividend": {
      const div = payDividendsToPlayer(player, next.stocks);
      notes.push(
        div > 0
          ? `Dividend Day! ${player.name} collects ${formatMoney(div)} in cash dividends.`
          : `Dividend Day! ${player.name} holds no dividend shares yet.`,
      );
      if (div > 0) impactKind = "dividend";
      break;
    }
    case "utility_div": {
      const div = payDividendsToPlayer(player, next.stocks, ["T", "MYG", "TY", "KO", "PG"], 2);
      notes.push(
        div > 0
          ? `Double Trust Payout! ${player.name} collects ${formatMoney(div)} from defensive dividend leaders.`
          : `Double Trust Payout! (No shares held in T, MYG, TY, KO, or PG.)`,
      );
      if (div > 0) impactKind = "dividend";
      break;
    }
    case "sector_tech": {
      for (const tk of ["IBM", "XRX", "EK", "GE", "SO"] as StockTicker[]) {
        basePctDeltas[tk] = quantizePct((basePctDeltas[tk] ?? 0) + 0.075);
      }
      notes.push("Growth Boom! Tech & Growth leaders surge.");
      impactKind = "bull";
      break;
    }
    case "sector_auto": {
      for (const tk of ["GM", "AMO", "X", "BA", "MMM"] as StockTicker[]) {
        basePctDeltas[tk] = quantizePct((basePctDeltas[tk] ?? 0) + 0.0725);
      }
      notes.push("Industrial Rally! Auto, Steel, and Aerospace names advance.");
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
        if (next.stocks[def.ticker].volatility === "high") {
          let sr: number;
          [sr, rng] = nextRandom(rng);
          const swing = sr > 0.45 ? 0.095 : -0.1075;
          basePctDeltas[def.ticker] = quantizePct((basePctDeltas[def.ticker] ?? 0) + swing);
        }
      }
      notes.push("Market Shakeout! High-volatility stocks swing sharply.");
      impactKind = "bear";
      break;
    }
    case "news": {
      let nr: number;
      [nr, rng] = nextRandom(rng);
      const card = NEWS_CARDS[Math.floor(nr * NEWS_CARDS.length)];
      const result = card.apply(next.marketCycle);
      next.marketCycle = result.cycle;
      for (const [k, v] of Object.entries(result.pctDeltas)) {
        const ticker = k as StockTicker;
        basePctDeltas[ticker] = quantizePct((basePctDeltas[ticker] ?? 0) + (v ?? 0));
      }
      notes.push(`WIRE: ${card.headline} — ${card.detail}`);
      impactKind = card.kind === "bull" ? "bull" : card.kind === "bear" ? "bear" : "none";
      break;
    }
    case "closing_bell": {
      player.cash = roundCent(player.cash + 300);
      notes.push(`Closing Bell Bonus! ${player.name} earns a $300.00 floor stipend.`);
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

  const splitResult = applyPricePctMovesSplitsAndIndex(next, basePctDeltas, rng);
  rng = splitResult.rng;
  if (splitResult.splitOccurred) {
    impactKind = "split";
  } else if (splitResult.reverseSplitOccurred) {
    impactKind = "bear";
  }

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
    headline: `${player.name} (${formatGameMonth(next.round)}) rolled ${d1}+${d2} → ${space.label}`,
    detail: summary,
    kind:
      impactKind === "bull"
        ? "bull"
        : impactKind === "bear"
          ? "bear"
          : impactKind === "split"
            ? "split"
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
    player.loan = roundCent(player.loan + 2000);
    player.cash = roundCent(player.cash + 2000);
    next.log.unshift({
      id: `loan-${next.round}-${player.id}-${next.log.length}`,
      round: next.round,
      headline: `${player.name} borrowed $2,000.00 margin loan`,
      detail: `Total loan: ${formatMoney(player.loan)} (10% interest on Exchange Bell).`,
      kind: "info",
    });
    return next;
  }

  if (action.type === "repay_loan") {
    if (player.loan < 2000 || player.cash < 2000) return state;
    player.loan = roundCent(player.loan - 2000);
    player.cash = roundCent(player.cash - 2000);
    next.log.unshift({
      id: `repay-${next.round}-${player.id}-${next.log.length}`,
      round: next.round,
      headline: `${player.name} repaid $2,000.00 margin loan`,
      detail: `Remaining loan: ${formatMoney(player.loan)}.`,
      kind: "info",
    });
    return next;
  }

  const shares = Math.max(1, Math.floor(action.shares));
  const price = next.stocks[action.ticker].price;

  const recordTurnTrade = (
    type: "buy" | "sell" | "short" | "cover",
    ticker: StockTicker,
    qty: number,
    cashImpact: number,
    tradeFee: number,
  ) => {
    const key = `${ticker}:${type}`;
    const existing = next.pendingTurnTrades[key];
    if (existing) {
      existing.shares += qty;
      existing.totalCashImpact = roundCent(existing.totalCashImpact + cashImpact);
      existing.totalFees = roundCent(existing.totalFees + tradeFee);
      existing.price = price;
    } else {
      next.pendingTurnTrades[key] = {
        ticker,
        type,
        shares: qty,
        totalCashImpact: roundCent(cashImpact),
        totalFees: roundCent(tradeFee),
        price,
      };
    }
  };

  if (action.type === "buy") {
    // Cannot buy while holding a short position on this stock
    if ((player.shorts[action.ticker]?.shares ?? 0) > 0) return state;
    const cost = roundCent(shares * price + fee);
    if (player.cash < cost) return state;
    const prevShares = player.holdings[action.ticker] || 0;
    const prevCost = prevShares * (player.avgCost[action.ticker] || price);
    player.cash = roundCent(player.cash - cost);
    player.holdings[action.ticker] = prevShares + shares;
    player.avgCost[action.ticker] = roundCent((prevCost + shares * price) / (prevShares + shares));
    player.tradesThisTurn += 1;
    recordTurnTrade("buy", action.ticker, shares, cost, fee);
    return next;
  }

  if (action.type === "sell") {
    const held = player.holdings[action.ticker] || 0;
    const qty = Math.min(held, shares);
    if (qty <= 0) return state;
    const proceeds = roundCent(qty * price - fee);
    const basis = player.avgCost[action.ticker] || price;
    player.cash = roundCent(player.cash + proceeds);
    player.holdings[action.ticker] = held - qty;
    if (player.holdings[action.ticker] === 0) {
      player.avgCost[action.ticker] = 0;
    }
    if (price > basis) player.profitableTrades += 1;
    else if (price < basis) player.lossTrades += 1;
    player.tradesThisTurn += 1;
    recordTurnTrade("sell", action.ticker, qty, proceeds, fee);
    return next;
  }

  if (action.type === "short") {
    // Cannot short while holding a long position on this stock
    if ((player.holdings[action.ticker] || 0) > 0) return state;
    if (player.cash < fee) return state;

    // 50% of total value (excluding short positions) cap
    const remainingCapacity = computeRemainingShortCapacity(player, next.stocks);
    if (roundCent(shares * price) > remainingCapacity) return state;

    const existing = player.shorts[action.ticker];
    const totalShares = (existing?.shares ?? 0) + shares;
    const weightedEntry = existing
      ? roundCent((existing.shares * existing.entryPrice + shares * price) / totalShares)
      : price;
    player.cash = roundCent(player.cash - fee);
    player.shorts[action.ticker] = { shares: totalShares, entryPrice: weightedEntry };
    player.tradesThisTurn += 1;
    recordTurnTrade("short", action.ticker, shares, fee, fee);
    return next;
  }

  if (action.type === "cover") {
    const existing = player.shorts[action.ticker];
    if (!existing || existing.shares <= 0) return state;
    const qty = Math.min(existing.shares, shares);
    const pnl = roundCent((existing.entryPrice - price) * qty - fee);
    player.cash = roundCent(player.cash + pnl);
    if (pnl > 0) player.profitableTrades += 1;
    else if (pnl < 0) player.lossTrades += 1;
    const remaining = existing.shares - qty;
    if (remaining <= 0) {
      delete player.shorts[action.ticker];
    } else {
      player.shorts[action.ticker] = { ...existing, shares: remaining };
    }
    player.tradesThisTurn += 1;
    recordTurnTrade("cover", action.ticker, qty, pnl, fee);
    return next;
  }

  return state;
}

export function finishGameNow(state: GameState): GameState {
  if (state.phase === "finished") return state;
  const next = cloneState(state);
  const curr = next.players[next.currentPlayerIndex];
  if (curr) flushPendingTurnTrades(next, curr);

  next.phase = "finished";
  const ranked = [...next.players].sort(
    (a, b) => computePlayerNetWorth(b, next.stocks) - computePlayerNetWorth(a, next.stocks),
  );
  next.winnerId = ranked[0]?.id ?? null;
  next.log.unshift({
    id: `finish-now-${next.round}`,
    round: next.round,
    headline: `Closing Bell (${formatGameMonth(next.round)})! ${ranked[0]?.name ?? "Winner"} leads Wall Street!`,
    detail: `Winning Net Worth: ${formatMoney(computePlayerNetWorth(ranked[0], next.stocks))}.`,
    kind: "split",
  });
  return next;
}

export function endPlayerTurn(state: GameState): GameState {
  if (state.phase !== "trade") return state;
  const next = cloneState(state);

  const curr = next.players[next.currentPlayerIndex];
  // Flush consolidated turn trades for this player at the end of their turn
  flushPendingTurnTrades(next, curr);

  const currNw = computePlayerNetWorth(curr, next.stocks);
  if (currNw > curr.peakNetWorth) curr.peakNetWorth = currNw;

  if (next.config.targetWealth && currNw >= next.config.targetWealth) {
    next.phase = "finished";
    next.winnerId = curr.id;
    next.log.unshift({
      id: `win-${next.round}-${curr.id}`,
      round: next.round,
      headline: `${curr.name} hits ${formatMoney(next.config.targetWealth)} Target!`,
      detail: `Final Net Worth: ${formatMoney(currNw)} (${formatGameMonth(next.round)}).`,
      kind: "split",
    });
    return next;
  }

  const nextIndex = (next.currentPlayerIndex + 1) % next.players.length;

  // Clear any split indicators that originated on nextIndex's previous turn
  // right before nextIndex starts their new turn (after all other players have seen them).
  for (const def of STOCK_DEFS) {
    const st = next.stocks[def.ticker];
    if (st.recentSplits && st.recentSplits.length > 0) {
      st.recentSplits = st.recentSplits.filter(
        (sp) => sp.triggeredByPlayerIndex !== nextIndex,
      );
    }
  }

  if (nextIndex === 0) {
    if (next.config.maxRounds !== null && next.round >= next.config.maxRounds) {
      next.phase = "finished";
      const ranked = [...next.players].sort(
        (a, b) =>
          computePlayerNetWorth(b, next.stocks) - computePlayerNetWorth(a, next.stocks),
      );
      next.winnerId = ranked[0]?.id ?? null;
      next.log.unshift({
        id: `finish-${next.round}`,
        round: next.round,
        headline: `Final Closing Bell (${formatGameMonth(next.round)})! ${ranked[0]?.name ?? "Winner"} takes Wall Street!`,
        detail: `Winning Net Worth: ${formatMoney(computePlayerNetWorth(ranked[0], next.stocks))}.`,
        kind: "split",
      });
      return next;
    }
    next.round += 1;
    next.currentPlayerIndex = 0;

    // Staggered quarterly earnings: each month, the cohort of companies due this month reports EPS & dividend changes
    next.rngState = runStaggeredMonthlyEarningsAndDividends(next, next.rngState);
  } else {
    next.currentPlayerIndex = nextIndex;
  }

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
  const profitPct = roundCent(
    ((netWorth - state.config.startingCash) / state.config.startingCash) * 100,
  );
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
          ? `You caught ${player.splitsCaught} stock split${player.splitsCaught > 1 ? "s" : ""} and collected ${formatMoney(player.totalDividends)} in dividends.`
          : `Disciplined trading delivered ${profitPct >= 0 ? "+" : ""}${profitPct.toFixed(1)}% return with ${formatMoney(player.totalDividends)} in dividends.`,
      counterStrategy: "Step up CPU difficulty to Shark or Tycoon, or try a 5-year run.",
    };
  }

  const gap = roundCent(leaderNw - netWorth);
  let keyInsight = `Finished #${rank} (${formatMoney(gap)} behind ${leader.name}).`;
  let counterStrategy = "Watch quarterly earnings and hold strong growers above $100 for splits.";

  if (player.cash > netWorth * 0.55) {
    keyInsight = `Too much idle cash (${formatMoney(player.cash)} uninvested) missed compounding gains.`;
    counterStrategy = "Deploy 70%+ of your cash early into Blue Chips (T, SO, IBM, KO) to capture dividends and rallies.";
  } else if (player.loanInterestPaid >= 600 || player.loan >= 4000) {
    keyInsight = `Margin loan drag (${formatMoney(player.loanInterestPaid)} paid in interest) eroded your returns.`;
    counterStrategy = "Only borrow margin during Bull Cycles, and repay loans before passing Exchange Bell.";
  } else if (player.totalDividends < 400) {
    keyInsight = `Low dividend income (${formatMoney(player.totalDividends)}) left free cash on the table.`;
    counterStrategy = "Hold high-yield dividend stocks to collect steady cash on every Dividend Day.";
  } else if (leader.splitsCaught > player.splitsCaught) {
    keyInsight = `${leader.name} caught ${leader.splitsCaught} stock split(s) above $100 to pull ahead.`;
    counterStrategy = "Hold stocks trading above $100 — splits multiply your shares while adjusting price to ~$50–$65.";
  }

  return {
    rank,
    totalPlayers: ranked.length,
    netWorth,
    profitPct,
    won: false,
    headline: `Finished #${rank} of ${ranked.length} (${profitPct >= 0 ? "+" : ""}${profitPct.toFixed(1)}%)`,
    keyInsight,
    counterStrategy,
  };
}
