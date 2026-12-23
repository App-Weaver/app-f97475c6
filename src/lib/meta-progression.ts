export interface CareerRank {
  id: string;
  title: string;
  minXp: number;
  badgeColor: string;
}

export const CAREER_RANKS: CareerRank[] = [
  { id: "clerk", title: "Tape Clerk", minXp: 0, badgeColor: "#64748b" },
  { id: "runner", title: "Floor Runner", minXp: 150, badgeColor: "#0d9488" },
  { id: "broker", title: "Registered Broker", minXp: 400, badgeColor: "#0284c7" },
  { id: "partner", title: "Floor Partner", minXp: 850, badgeColor: "#4f46e5" },
  { id: "director", title: "Managing Director", minXp: 1500, badgeColor: "#d97706" },
  { id: "tycoon", title: "1970 Wall Street Legend", minXp: 2600, badgeColor: "#b45309" },
];

export interface MetaBadge {
  id: string;
  title: string;
  description: string;
}

export const META_BADGES: MetaBadge[] = [
  { id: "first_bell", title: "Opening Bell", description: "Complete your first trading session." },
  { id: "bull_winner", title: "Floor Champion", description: "Finish #1 in any game." },
  { id: "split_hunter", title: "Split Hunter", description: "Catch a 2-for-1 stock split." },
  { id: "dividend_baron", title: "Dividend Baron", description: "Earn $1,500+ in dividends in one run." },
  { id: "twenty_five_k", title: "$25K Portfolio", description: "Finish a game with $25,000+ net worth." },
  { id: "tycoon_slayer", title: "Tycoon Slayer", description: "Beat a Tycoon-difficulty CPU." },
  { id: "full_floor", title: "Full 12-Seat Floor", description: "Play a game with 8+ total traders." },
  { id: "daily_trader", title: "Daily Bell", description: "Complete a Daily Wall Street Challenge." },
];

export interface CareerProgress {
  xp: number;
  gamesPlayed: number;
  gamesWon: number;
  bestNetWorth: number;
  unlockedBadges: string[];
  dailyCompletedDates: string[];
}

export const DEFAULT_CAREER: CareerProgress = {
  xp: 0,
  gamesPlayed: 0,
  gamesWon: 0,
  bestNetWorth: 10000,
  unlockedBadges: [],
  dailyCompletedDates: [],
};

export function getRankForXp(xp: number): {
  current: CareerRank;
  next: CareerRank | null;
  progressPct: number;
  xpNeeded: number;
} {
  let current = CAREER_RANKS[0];
  let next: CareerRank | null = CAREER_RANKS[1] ?? null;

  for (let i = 0; i < CAREER_RANKS.length; i++) {
    if (xp >= CAREER_RANKS[i].minXp) {
      current = CAREER_RANKS[i];
      next = CAREER_RANKS[i + 1] ?? null;
    }
  }

  if (!next) {
    return { current, next: null, progressPct: 100, xpNeeded: 0 };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)));
  return {
    current,
    next,
    progressPct,
    xpNeeded: Math.max(0, next.minXp - xp),
  };
}

export function applyRunToCareer(
  prev: CareerProgress,
  run: {
    won: boolean;
    netWorth: number;
    totalDividends: number;
    splitsCaught: number;
    totalPlayers: number;
    beatTycoon: boolean;
    isDaily: boolean;
    dateKey?: string;
  },
): { updated: CareerProgress; xpGained: number; newlyUnlocked: MetaBadge[] } {
  let xpGained = 60; // Base completion XP
  if (run.won) xpGained += 90;
  if (run.netWorth >= 15000) xpGained += 30;
  if (run.netWorth >= 25000) xpGained += 50;
  if (run.splitsCaught > 0) xpGained += 25 * run.splitsCaught;
  if (run.beatTycoon) xpGained += 60;

  const badgeSet = new Set(prev.unlockedBadges);
  const newlyUnlocked: MetaBadge[] = [];

  const maybeUnlock = (id: string, condition: boolean) => {
    if (condition && !badgeSet.has(id)) {
      badgeSet.add(id);
      const found = META_BADGES.find((b) => b.id === id);
      if (found) newlyUnlocked.push(found);
    }
  };

  maybeUnlock("first_bell", true);
  maybeUnlock("bull_winner", run.won);
  maybeUnlock("split_hunter", run.splitsCaught > 0);
  maybeUnlock("dividend_baron", run.totalDividends >= 1500);
  maybeUnlock("twenty_five_k", run.netWorth >= 25000);
  maybeUnlock("tycoon_slayer", run.beatTycoon);
  maybeUnlock("full_floor", run.totalPlayers >= 8);
  maybeUnlock("daily_trader", run.isDaily);

  const dailyDates = new Set(prev.dailyCompletedDates);
  if (run.isDaily && run.dateKey) {
    dailyDates.add(run.dateKey);
  }

  return {
    updated: {
      xp: prev.xp + xpGained,
      gamesPlayed: prev.gamesPlayed + 1,
      gamesWon: prev.gamesWon + (run.won ? 1 : 0),
      bestNetWorth: Math.max(prev.bestNetWorth, run.netWorth),
      unlockedBadges: Array.from(badgeSet),
      dailyCompletedDates: Array.from(dailyDates).slice(-60),
    },
    xpGained,
    newlyUnlocked,
  };
}
