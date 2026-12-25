"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BoardTrack } from "@/components/board-track";
import { LeaderboardPanel } from "@/components/leaderboard-panel";
import { OnlineLobbyPanel } from "@/components/online-lobby-panel";
import { SoloSetupPanel, type CpuSeatConfig, type SavedEndlessMeta } from "@/components/solo-setup-panel";
import { StockTickerBoard } from "@/components/stock-ticker-board";
import { runCompleteCpuTurn } from "@/lib/cpu-ai";
import {
  CPU_NAMES,
  INDEX_NAME,
  PLAYER_COLORS,
  STOCK_DEFS,
  STOCK_MAP,
  computePlayerNetWorth,
  computeRemainingShortCapacity,
  createInitialGameState,
  diagnosePlayerRun,
  endPlayerTurn,
  executeTrade,
  finishGameNow,
  formatGameMonth,
  formatMoney,
  hashStringToSeed,
  rollDiceAndAdvance,
  type GameState,
  type StockTicker,
  type TradeAction,
} from "@/lib/game-engine";
import { createHubBridge } from "@/lib/hub-bridge";
import {
  DEFAULT_CAREER,
  applyRunToCareer,
  getRankForXp,
  type CareerProgress,
  type MetaBadge,
} from "@/lib/meta-progression";
import type { RoomStatePayload, RoomSummary } from "@/lib/room-types";
import {
  loadMutePreference,
  playBearCrash,
  playDiceRoll,
  playDividendChime,
  playSplitBell,
  playTradeChime,
  playWinFanfare,
  setMuted,
} from "@/lib/sound";
import { getLocalDateKey, sanitizeDisplayName } from "@/lib/validation";

type ViewTab = "play" | "solo" | "online" | "ranks";

const GUEST_ID_KEY = "smg70_guest_id";
const GUEST_NAME_KEY = "smg70_guest_name";
const CAREER_KEY = "smg70_career_v1";
const ENDLESS_SAVE_KEY = "smg70_endless_save_v1";

function loadSavedEndlessMeta(): SavedEndlessMeta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ENDLESS_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: string; game?: GameState };
    if (!parsed?.game || parsed.game.config?.maxRounds !== null) return null;
    const human = parsed.game.players.find((p) => p.id === "human");
    const nw = human ? computePlayerNetWorth(human, parsed.game.stocks) : 10000;
    return {
      savedAt: parsed.savedAt ?? new Date().toISOString(),
      round: parsed.game.round,
      netWorth: nw,
      playersCount: parsed.game.players.length,
    };
  } catch {
    return null;
  }
}

function defaultCpuRoster(): CpuSeatConfig[] {
  return [
    { id: "cpu-1", name: CPU_NAMES[0], difficulty: "rookie", color: PLAYER_COLORS[1] },
    { id: "cpu-2", name: CPU_NAMES[1], difficulty: "broker", color: PLAYER_COLORS[2] },
    { id: "cpu-3", name: CPU_NAMES[2], difficulty: "shark", color: PLAYER_COLORS[3] },
  ];
}

function getOrCreateGuestId(): string {
  if (typeof window === "undefined") return "guest-ssr";
  try {
    const existing = window.localStorage.getItem(GUEST_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(GUEST_ID_KEY, generated);
    return generated;
  } catch {
    return `g-${Date.now().toString(36)}`;
  }
}

function loadLocalCareer(): CareerProgress {
  if (typeof window === "undefined") return DEFAULT_CAREER;
  try {
    const raw = window.localStorage.getItem(CAREER_KEY);
    if (!raw) return DEFAULT_CAREER;
    const parsed = JSON.parse(raw) as Partial<CareerProgress>;
    return {
      xp: Number(parsed.xp ?? 0) || 0,
      gamesPlayed: Number(parsed.gamesPlayed ?? 0) || 0,
      gamesWon: Number(parsed.gamesWon ?? 0) || 0,
      bestNetWorth: Number(parsed.bestNetWorth ?? 10000) || 10000,
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      dailyCompletedDates: Array.isArray(parsed.dailyCompletedDates) ? parsed.dailyCompletedDates : [],
    };
  } catch {
    return DEFAULT_CAREER;
  }
}

function msUntilNextLocalMidnight(): number {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1, 0);
  return Math.max(1000, next.getTime() - now.getTime());
}

export function StockMarketApp() {
  const [view, setView] = useState<ViewTab>("play");
  const [localDateKey, setLocalDateKey] = useState<string>(() => getLocalDateKey());
  const [rolloverNotice, setRolloverNotice] = useState<string | null>(null);

  // Identity (Signed-in or Guest)
  const [guestId, setGuestId] = useState<string>("guest-local");
  const [authenticated, setAuthenticated] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string>("You");

  const playerKey = authenticated && userId ? `user:${userId}` : `guest:${guestId}`;

  // Sound & juice
  const [soundMuted, setSoundMuted] = useState(false);
  const [shakeActive, setShakeActive] = useState(false);
  const [diceAnimating, setDiceAnimating] = useState(false);
  const [burstText, setBurstText] = useState<{ id: number; text: string; tone: "emerald" | "amber" | "rose" } | null>(null);
  const [tradeCombo, setTradeCombo] = useState(0);

  // Solo configuration (1 turn = 1 month; default 1 Year = 12 months)
  const [cpuRoster, setCpuRoster] = useState<CpuSeatConfig[]>(() => defaultCpuRoster());
  const [soloMaxRounds, setSoloMaxRounds] = useState<number | null>(12);
  const [soloTargetWealth, setSoloTargetWealth] = useState<number | null>(null);

  // Active local game state (instant 1-tap boot!)
  const [localGame, setLocalGame] = useState<GameState>(() =>
    createInitialGameState(
      [
        { id: "human", name: "You", isCpu: false, difficulty: "broker", color: PLAYER_COLORS[0] },
        ...defaultCpuRoster().map((c) => ({
          id: c.id,
          name: c.name,
          isCpu: true,
          difficulty: c.difficulty,
          color: c.color,
        })),
      ],
      { mode: "solo", maxRounds: 12, startingCash: 10000, targetWealth: null, seed: 197001 },
    ),
  );

  // Online multiplayer state
  const [activeRoom, setActiveRoom] = useState<RoomStatePayload | null>(null);
  const [publicRooms, setPublicRooms] = useState<RoomSummary[]>([]);
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);

  // Selected stock & UI panels
  const [selectedTicker, setSelectedTicker] = useState<StockTicker>("IBM");
  const [showStandings, setShowStandings] = useState(false);
  const [showTapeLog, setShowTapeLog] = useState(false);

  // Meta career & end-of-run state
  const [career, setCareer] = useState<CareerProgress>(DEFAULT_CAREER);
  const [lastXpGained, setLastXpGained] = useState(0);
  const [lastUnlockedBadges, setLastUnlockedBadges] = useState<MetaBadge[]>([]);
  const [scoreSubmittedForGameId, setScoreSubmittedForGameId] = useState<string | null>(null);
  const [guestScoreName, setGuestScoreName] = useState("");
  const [scoreSubmitMsg, setScoreSubmitMsg] = useState<string | null>(null);

  // AI 1970 Floor Analyst state
  const [analystLoading, setAnalystLoading] = useState(false);
  const [analystBrief, setAnalystBrief] = useState<string | null>(null);
  const [analystError, setAnalystError] = useState<string | null>(null);

  // Local Endless Mode save/resume
  const [savedEndlessMeta, setSavedEndlessMeta] = useState<SavedEndlessMeta | null>(null);

  const processedFinishedIdRef = useRef<string | null>(null);
  const hubBridgeRef = useRef<ReturnType<typeof createHubBridge> | null>(null);

  const isOnlineGame = Boolean(activeRoom && activeRoom.game && activeRoom.status !== "lobby");
  const activeGame = isOnlineGame && activeRoom?.game ? activeRoom.game : localGame;
  const myPlayerId = isOnlineGame ? playerKey : "human";
  const myPlayer = activeGame.players.find((p) => p.id === myPlayerId);
  const activeTurnPlayer = activeGame.players[activeGame.currentPlayerIndex];
  const isMyTurn = activeTurnPlayer?.id === myPlayerId && activeGame.phase !== "finished";

  const triggerBurst = useCallback((text: string, tone: "emerald" | "amber" | "rose" = "emerald") => {
    setBurstText({ id: Date.now(), text, tone });
    setTimeout(() => {
      setBurstText((prev) => (prev && Date.now() - prev.id >= 850 ? null : prev));
    }, 900);
  }, []);

  const triggerShake = useCallback(() => {
    setShakeActive(true);
    setTimeout(() => setShakeActive(false), 280);
  }, []);

  // Init client identity, mute preference, career, HubBridge, and profile sync
  useEffect(() => {
    let active = true;
    const bridge = createHubBridge();
    hubBridgeRef.current = bridge;

    queueMicrotask(() => {
      if (!active) return;
      setSoundMuted(loadMutePreference());
      setGuestId(getOrCreateGuestId());
      setCareer(loadLocalCareer());
      setSavedEndlessMeta(loadSavedEndlessMeta());
      try {
        const savedGuestName = window.localStorage.getItem(GUEST_NAME_KEY);
        if (savedGuestName) {
          setDisplayName(savedGuestName);
          setGuestScoreName(savedGuestName);
        }
      } catch {
        // ignore
      }
    });

    void fetch("/api/profile", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            user?: { id: string; email: string; name: string } | null;
            displayName?: string | null;
            career?: Partial<CareerProgress> | null;
          } | null,
        ) => {
          if (!active || !data) return;
          if (data.authenticated && data.user) {
            setAuthenticated(true);
            setUserId(data.user.id);
            setUserEmail(data.user.email);
            if (data.displayName) {
              setDisplayName(data.displayName);
              setGuestScoreName(data.displayName);
            }
            if (data.career) {
              setCareer((prev) => {
                const merged: CareerProgress = {
                  xp: Math.max(prev.xp, Number(data.career?.xp ?? 0)),
                  gamesPlayed: Math.max(prev.gamesPlayed, Number(data.career?.gamesPlayed ?? 0)),
                  gamesWon: Math.max(prev.gamesWon, Number(data.career?.gamesWon ?? 0)),
                  bestNetWorth: Math.max(prev.bestNetWorth, Number(data.career?.bestNetWorth ?? 10000)),
                  unlockedBadges: Array.from(
                    new Set([...prev.unlockedBadges, ...(data.career?.unlockedBadges ?? [])]),
                  ),
                  dailyCompletedDates: prev.dailyCompletedDates,
                };
                try {
                  window.localStorage.setItem(CAREER_KEY, JSON.stringify(merged));
                } catch {
                  // ignore
                }
                return merged;
              });
            }
          }
        },
      )
      .catch(() => {});

    return () => {
      active = false;
      bridge.destroy();
      hubBridgeRef.current = null;
    };
  }, []);

  // Local-midnight daily challenge rollover detection (load, focus, visibility, midnight timer)
  useEffect(() => {
    const checkRollover = () => {
      const nextKey = getLocalDateKey();
      setLocalDateKey((prev) => {
        if (prev !== nextKey) {
          setRolloverNotice(`New Daily Wall Street Challenge (${nextKey}) is live!`);
          return nextKey;
        }
        return prev;
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") checkRollover();
    };
    window.addEventListener("focus", checkRollover);
    document.addEventListener("visibilitychange", onVisibility);

    let timer: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      timer = setTimeout(() => {
        checkRollover();
        scheduleMidnight();
      }, msUntilNextLocalMidnight());
    };
    scheduleMidnight();

    return () => {
      window.removeEventListener("focus", checkRollover);
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(timer);
    };
  }, []);

  // Auto-advance CPU turns smoothly in Solo/Daily mode
  useEffect(() => {
    if (isOnlineGame) return;
    if (localGame.phase === "finished") return;
    const curr = localGame.players[localGame.currentPlayerIndex];
    if (!curr || !curr.isCpu) return;

    // Fast pacing: 320ms per CPU when <= 4 players, 160ms when 5-12 players
    const delay = localGame.players.length > 5 ? 160 : 320;
    const timer = setTimeout(() => {
      setLocalGame((prev) => runCompleteCpuTurn(prev));
    }, delay);

    return () => clearTimeout(timer);
  }, [isOnlineGame, localGame]);

  // Poll active online room every 2.2s
  useEffect(() => {
    if (!activeRoom) return;
    const code = activeRoom.code;
    const interval = setInterval(() => {
      void fetch(`/api/rooms/${encodeURIComponent(code)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { ok?: boolean; room?: RoomStatePayload } | null) => {
          if (data?.ok && data.room) {
            setActiveRoom(data.room);
          }
        })
        .catch(() => {});
    }, 2200);
    return () => clearInterval(interval);
  }, [activeRoom?.code]); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle end-of-game Career XP, Badges, Sound, Hub Bridge, and Auto Leaderboard Post for signed-in users
  useEffect(() => {
    if (activeGame.phase !== "finished") return;
    if (processedFinishedIdRef.current === activeGame.id) return;
    processedFinishedIdRef.current = activeGame.id;

    const diag = diagnosePlayerRun(activeGame, myPlayerId);
    const me = activeGame.players.find((p) => p.id === myPlayerId);
    if (diag.won) playWinFanfare();
    else playBearCrash();

    const beatTycoon =
      diag.won && activeGame.players.some((p) => p.isCpu && p.difficulty === "tycoon");

    const { updated, xpGained, newlyUnlocked } = applyRunToCareer(career, {
      won: diag.won,
      netWorth: diag.netWorth,
      totalDividends: me?.totalDividends ?? 0,
      splitsCaught: me?.splitsCaught ?? 0,
      totalPlayers: activeGame.players.length,
      beatTycoon,
      isDaily: activeGame.config.mode === "daily",
      dateKey: activeGame.config.dateKey ?? localDateKey,
    });

    setCareer(updated);
    setLastXpGained(xpGained);
    setLastUnlockedBadges(newlyUnlocked);
    setAnalystBrief(null);
    setAnalystError(null);

    try {
      window.localStorage.setItem(CAREER_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }

    // Report progress to Game Hub if embedded
    void hubBridgeRef.current?.reportProgress({
      date: activeGame.config.dateKey ?? localDateKey,
      status: "solved",
      summaryNote: `${diag.won ? "Won" : `Placed #${diag.rank}`} ($${diag.netWorth.toLocaleString()})`,
      metrics: { score: diag.netWorth },
      updatedAt: new Date().toISOString(),
    });

    if (authenticated) {
      // Sync career & post leaderboard score automatically for signed-in players
      void fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ career: updated }),
      }).catch(() => {});

      void fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: activeGame.config.mode,
          dateKey: activeGame.config.dateKey ?? localDateKey,
          netWorth: diag.netWorth,
          profitPct: diag.profitPct,
          playersCount: activeGame.players.length,
          rounds: activeGame.config.maxRounds ?? activeGame.round,
          won: diag.won,
          displayName,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.ok) {
            setScoreSubmittedForGameId(activeGame.id);
            setScoreSubmitMsg("Score posted to Wall Street Leaderboard!");
          }
        })
        .catch(() => {});
    }
  }, [activeGame, authenticated, career, displayName, localDateKey, myPlayerId]);

  const startSoloGame = useCallback(
    (customCpus?: CpuSeatConfig[], rounds?: number | null, target?: number | null) => {
      const roster = customCpus ?? cpuRoster;
      const rds = rounds !== undefined ? rounds : soloMaxRounds;
      const tgt = target !== undefined ? target : soloTargetWealth;
      setActiveRoom(null);
      setScoreSubmitMsg(null);
      setAnalystBrief(null);
      setAnalystError(null);
      setTradeCombo(0);

      const seed = Math.floor(Math.random() * 9_000_000) + 1970;
      const next = createInitialGameState(
        [
          {
            id: "human",
            name: displayName || "You",
            isCpu: false,
            difficulty: "broker",
            color: PLAYER_COLORS[0],
          },
          ...roster.map((c) => ({
            id: c.id,
            name: c.name,
            isCpu: true,
            difficulty: c.difficulty,
            color: c.color,
          })),
        ],
        {
          mode: "solo",
          maxRounds: rds,
          startingCash: 10000,
          targetWealth: tgt,
          seed,
        },
      );
      setLocalGame(next);
      setView("play");
    },
    [cpuRoster, displayName, soloMaxRounds, soloTargetWealth],
  );

  const startDailyChallenge = useCallback(() => {
    const todayKey = getLocalDateKey();
    setLocalDateKey(todayKey);
    setRolloverNotice(null);
    setActiveRoom(null);
    setScoreSubmitMsg(null);
    setAnalystBrief(null);
    setAnalystError(null);
    setTradeCombo(0);

    const seed = hashStringToSeed(`smg1970-daily-${todayKey}`);
    const next = createInitialGameState(
      [
        {
          id: "human",
          name: displayName || "You",
          isCpu: false,
          difficulty: "broker",
          color: PLAYER_COLORS[0],
        },
        { id: "cpu-d1", name: "B. Graham", isCpu: true, difficulty: "broker", color: PLAYER_COLORS[1] },
        { id: "cpu-d2", name: "V. Vance", isCpu: true, difficulty: "shark", color: PLAYER_COLORS[2] },
        { id: "cpu-d3", name: "M. Sterling", isCpu: true, difficulty: "tycoon", color: PLAYER_COLORS[3] },
      ],
      {
        mode: "daily",
        maxRounds: 12,
        startingCash: 10000,
        targetWealth: null,
        seed,
        dateKey: todayKey,
      },
    );
    setLocalGame(next);
    setView("play");
  }, [displayName]);

  // Fast-forward all waiting CPUs in 1 tap (zero unskippable dead time!)
  function skipCpuTurns() {
    if (isOnlineGame) return;
    setLocalGame((prev) => {
      let cur = prev;
      let guard = 0;
      while (
        cur.phase !== "finished" &&
        cur.players[cur.currentPlayerIndex]?.isCpu &&
        guard < 16
      ) {
        cur = runCompleteCpuTurn(cur);
        guard += 1;
      }
      return cur;
    });
  }

  async function handleRoll() {
    if (!isMyTurn || activeGame.phase !== "roll") return;
    playDiceRoll();
    setDiceAnimating(true);
    setTimeout(() => setDiceAnimating(false), 280);

    if (isOnlineGame && activeRoom) {
      const res = await fetch(`/api/rooms/${encodeURIComponent(activeRoom.code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "roll", guestId, displayName }),
      });
      const data = (await res.json()) as { ok?: boolean; room?: RoomStatePayload; error?: string };
      if (data.ok && data.room) {
        setActiveRoom(data.room);
        applyImpactJuice(data.room.game);
      } else if (data.error) {
        setRoomError(data.error);
      }
      return;
    }

    const updated = rollDiceAndAdvance(localGame);
    setLocalGame(updated);
    applyImpactJuice(updated);
  }

  function applyImpactJuice(updated: GameState | null) {
    if (!updated) return;
    if (updated.lastImpactKind === "split") {
      playSplitBell();
      triggerShake();
      triggerBurst("2-FOR-1 STOCK SPLIT!", "amber");
    } else if (updated.lastImpactKind === "bear") {
      playBearCrash();
      triggerShake();
      triggerBurst("BEAR MARKET DIP!", "rose");
    } else if (updated.lastImpactKind === "dividend") {
      playDividendChime();
      triggerBurst("DIVIDENDS PAID!", "emerald");
    } else if (updated.lastImpactKind === "bull") {
      playTradeChime(3);
      triggerBurst("BULL RALLY!", "emerald");
    }
  }

  async function handleTrade(action: TradeAction) {
    if (!isMyTurn || activeGame.phase !== "trade") return;

    if (isOnlineGame && activeRoom) {
      const res = await fetch(`/api/rooms/${encodeURIComponent(activeRoom.code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "trade", trade: action, guestId, displayName }),
      });
      const data = (await res.json()) as { ok?: boolean; room?: RoomStatePayload };
      if (data.ok && data.room) {
        setActiveRoom(data.room);
        playTradeChime(tradeCombo);
        setTradeCombo((c) => Math.min(8, c + 1));
      }
      return;
    }

    const updated = executeTrade(localGame, action);
    if (updated !== localGame) {
      setLocalGame(updated);
      playTradeChime(tradeCombo);
      setTradeCombo((c) => Math.min(8, c + 1));
      if (action.type === "buy") triggerBurst(`+${action.shares} ${action.ticker}`, "emerald");
      else if (action.type === "sell") triggerBurst(`SOLD ${action.shares} ${action.ticker}`, "amber");
      else if (action.type === "short") triggerBurst(`SHORT ${action.shares} ${action.ticker}`, "rose");
      else if (action.type === "cover") triggerBurst(`COVERED ${action.ticker}`, "emerald");
      else if (action.type === "borrow_loan") triggerBurst("+$2,000 MARGIN", "amber");
      else if (action.type === "repay_loan") triggerBurst("REPAID $2,000", "emerald");
    }
  }

  async function handleEndTurn() {
    if (!isMyTurn || activeGame.phase !== "trade") return;
    setTradeCombo(0);

    if (isOnlineGame && activeRoom) {
      const res = await fetch(`/api/rooms/${encodeURIComponent(activeRoom.code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "end_turn", guestId, displayName }),
      });
      const data = (await res.json()) as { ok?: boolean; room?: RoomStatePayload };
      if (data.ok && data.room) {
        setActiveRoom(data.room);
      }
      return;
    }

    setLocalGame((prev) => endPlayerTurn(prev));
  }

  // Online Room Handlers
  const refreshPublicRooms = useCallback(async () => {
    setRoomLoading(true);
    setRoomError(null);
    try {
      const res = await fetch("/api/rooms", { cache: "no-store" });
      const data = (await res.json()) as { rooms?: RoomSummary[]; error?: string };
      if (data.rooms) setPublicRooms(data.rooms);
      if (data.error) setRoomError(data.error);
    } catch {
      setRoomError("Unable to reach online multiplayer server.");
    } finally {
      setRoomLoading(false);
    }
  }, []);

  useEffect(() => {
    if (view !== "online" || activeRoom) return;
    let active = true;
    void fetch("/api/rooms", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { rooms?: RoomSummary[]; error?: string }) => {
        if (!active) return;
        if (data.rooms) setPublicRooms(data.rooms);
        if (data.error) setRoomError(data.error);
      })
      .catch(() => {
        if (!active) return;
        setRoomError("Unable to reach online multiplayer server.");
      });
    return () => {
      active = false;
    };
  }, [view, activeRoom]);

  const saveLocalEndlessGame = useCallback(() => {
    if (isOnlineGame || localGame.config.maxRounds !== null) return;
    try {
      const savedAt = new Date().toISOString();
      window.localStorage.setItem(
        ENDLESS_SAVE_KEY,
        JSON.stringify({ savedAt, game: localGame }),
      );
      const human = localGame.players.find((p) => p.id === "human");
      const nw = human ? computePlayerNetWorth(human, localGame.stocks) : 10000;
      setSavedEndlessMeta({
        savedAt,
        round: localGame.round,
        netWorth: nw,
        playersCount: localGame.players.length,
      });
      triggerBurst("ENDLESS SAVED!", "emerald");
    } catch {
      triggerBurst("SAVE FAILED", "rose");
    }
  }, [isOnlineGame, localGame, triggerBurst]);

  const resumeLocalEndlessGame = useCallback(() => {
    try {
      const raw = window.localStorage.getItem(ENDLESS_SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { game?: GameState };
      if (!parsed?.game || parsed.game.config?.maxRounds !== null) return;
      setActiveRoom(null);
      setLocalGame(parsed.game);
      setSoloMaxRounds(null);
      setView("play");
      triggerBurst(`RESUMED · ${formatGameMonth(parsed.game.round)}`, "amber");
    } catch {
      triggerBurst("COULD NOT LOAD SAVE", "rose");
    }
  }, [triggerBurst]);

  async function handleCreateRoom(opts: { roomName: string; maxRounds: number; isPublic: boolean }) {
    setRoomLoading(true);
    setRoomError(null);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomName: opts.roomName,
          maxRounds: opts.maxRounds,
          isPublic: opts.isPublic,
          guestId,
          displayName,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; room?: RoomStatePayload; error?: string };
      if (data.ok && data.room) {
        setActiveRoom(data.room);
      } else {
        setRoomError(data.error ?? "Failed to create room.");
      }
    } catch {
      setRoomError("Network error while creating room.");
    } finally {
      setRoomLoading(false);
    }
  }

  async function handleJoinRoom(code: string) {
    setRoomLoading(true);
    setRoomError(null);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "join", guestId, displayName }),
      });
      const data = (await res.json()) as { ok?: boolean; room?: RoomStatePayload; error?: string };
      if (data.ok && data.room) {
        setActiveRoom(data.room);
        if (data.room.status !== "lobby") {
          setView("play");
        }
      } else {
        setRoomError(data.error ?? "Could not join room.");
      }
    } catch {
      setRoomError("Network error while joining room.");
    } finally {
      setRoomLoading(false);
    }
  }

  async function roomPost(payload: Record<string, unknown>) {
    if (!activeRoom) return;
    setRoomLoading(true);
    setRoomError(null);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(activeRoom.code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, guestId, displayName }),
      });
      const data = (await res.json()) as { ok?: boolean; room?: RoomStatePayload; error?: string };
      if (data.ok && data.room) {
        setActiveRoom(data.room);
        if (payload.action === "start" || payload.action === "rematch") {
          setView("play");
        }
      } else if (data.error) {
        setRoomError(data.error);
      }
    } catch {
      setRoomError("Connection error.");
    } finally {
      setRoomLoading(false);
    }
  }

  async function handleUpdateDisplayName(nextName: string): Promise<boolean> {
    const clean = sanitizeDisplayName(nextName);
    if (!clean) return false;
    setDisplayName(clean);
    setGuestScoreName(clean);
    try {
      window.localStorage.setItem(GUEST_NAME_KEY, clean);
    } catch {
      // ignore
    }

    // Update human player name in current local game too
    setLocalGame((prev) => ({
      ...prev,
      players: prev.players.map((p) => (p.id === "human" ? { ...p, name: clean } : p)),
    }));

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: clean, guestId }),
      });
      return res.ok;
    } catch {
      return true;
    }
  }

  async function handleGuestSubmitScore(e: React.FormEvent) {
    e.preventDefault();
    const clean = sanitizeDisplayName(guestScoreName);
    if (!clean) {
      setScoreSubmitMsg("Enter a valid display name (1–24 chars).");
      return;
    }
    await handleUpdateDisplayName(clean);
    const diag = diagnosePlayerRun(activeGame, myPlayerId);
    const res = await fetch("/api/leaderboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: activeGame.config.mode,
        dateKey: activeGame.config.dateKey ?? localDateKey,
        netWorth: diag.netWorth,
        profitPct: diag.profitPct,
        playersCount: activeGame.players.length,
        rounds: activeGame.config.maxRounds ?? activeGame.round,
        won: diag.won,
        guestId,
        displayName: clean,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (data.ok) {
      setScoreSubmittedForGameId(activeGame.id);
      setScoreSubmitMsg(`Posted as ${clean} on the leaderboard!`);
    } else {
      setScoreSubmitMsg(data.error ?? "Unable to post score right now.");
    }
  }

  async function handleRequestAnalystBrief() {
    setAnalystLoading(true);
    setAnalystError(null);
    const me = myPlayer;
    const holdingsSummary = me
      ? STOCK_DEFS.filter((d) => (me.holdings[d.ticker] ?? 0) > 0)
          .map((d) => `${d.ticker}:${me.holdings[d.ticker]}sh@$${activeGame.stocks[d.ticker].price}`)
          .join(", ") || "No stocks held"
      : "Unknown";
    const marketSummary = STOCK_DEFS.map((d) => {
      const st = activeGame.stocks[d.ticker];
      return `${st.displayTicker ?? d.ticker}=${formatMoney(st.price)}(div${formatMoney(st.dividend)},${st.analystRating ?? "Hold"})`;
    }).join(" ");
    const snapshot = `Month ${formatGameMonth(activeGame.round)} (${activeGame.round}/${activeGame.config.maxRounds ?? "Endless"}). ${INDEX_NAME}: ${activeGame.indexValue.toFixed(2)}. Cycle: ${activeGame.marketCycle}. Player cash: ${formatMoney(me?.cash ?? 0)}, loan: ${formatMoney(me?.loan ?? 0)}, net worth: ${formatMoney(me ? computePlayerNetWorth(me, activeGame.stocks) : 0)}. Holdings: ${holdingsSummary}. Tape: ${marketSummary}.`;

    try {
      const res = await fetch("/api/analyst", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketSnapshot: snapshot,
          idempotencyKey: `brief:${activeGame.id}:${activeGame.round}:${activeGame.phase}`,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; brief?: string; message?: string };
      if (data.ok && data.brief) {
        setAnalystBrief(data.brief);
      } else {
        setAnalystError(data.message ?? "Floor Analyst is unavailable right now.");
      }
    } catch {
      setAnalystError("Could not reach the 1970 Floor Analyst.");
    } finally {
      setAnalystLoading(false);
    }
  }

  const rankedPlayers = useMemo(() => {
    return [...activeGame.players].sort(
      (a, b) => computePlayerNetWorth(b, activeGame.stocks) - computePlayerNetWorth(a, activeGame.stocks),
    );
  }, [activeGame.players, activeGame.stocks]);

  const myNetWorth = myPlayer ? computePlayerNetWorth(myPlayer, activeGame.stocks) : 10000;
  const remainingShortCap = myPlayer
    ? computeRemainingShortCapacity(myPlayer, activeGame.stocks)
    : 0;
  const selectedStock = activeGame.stocks[selectedTicker];
  const selectedDef = STOCK_MAP[selectedTicker];
  const selectedHeld = myPlayer?.holdings[selectedTicker] ?? 0;
  const selectedShort = myPlayer?.shorts[selectedTicker];
  const selectedShortShares = selectedShort?.shares ?? 0;
  const fee = activeGame.brokerFeeActive ? 200 : 0;
  const maxBuyShares =
    myPlayer && selectedShortShares === 0
      ? Math.floor(Math.max(0, myPlayer.cash - fee) / Math.max(0.01, selectedStock.price))
      : 0;
  const maxShortShares =
    myPlayer && selectedHeld === 0 && myPlayer.cash >= fee
      ? Math.floor(remainingShortCap / Math.max(0.01, selectedStock.price))
      : 0;

  const diagnosis = useMemo(
    () => (activeGame.phase === "finished" ? diagnosePlayerRun(activeGame, myPlayerId) : null),
    [activeGame, myPlayerId],
  );
  const rankInfo = useMemo(() => getRankForXp(career.xp), [career.xp]);

  return (
    <div
      className={`relative flex min-h-screen flex-col bg-[#081116] text-slate-100 ${
        shakeActive ? "animate-micro-shake" : ""
      }`}
    >
      {/* Floating Particle / Callout Burst */}
      {burstText && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center">
          <div
            key={burstText.id}
            className={`animate-float-burst rounded-full border px-4 py-1.5 font-mono text-sm font-black shadow-2xl ${
              burstText.tone === "amber"
                ? "border-amber-300 bg-amber-500 text-slate-950"
                : burstText.tone === "rose"
                  ? "border-rose-300 bg-rose-600 text-white"
                  : "border-emerald-300 bg-emerald-600 text-white"
            }`}
          >
            {burstText.text}
          </div>
        </div>
      )}

      {/* Compact Top Wall Street Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-950/90 bg-[#081318]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/70 bg-emerald-900 font-mono text-xs font-black text-amber-300 shadow">
              &apos;70
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-black tracking-tight text-white">
                Stock Market Game
              </div>
              <div className="truncate font-mono text-[10px] text-emerald-400">
                {isOnlineGame && activeRoom
                  ? `ONLINE · ${activeRoom.code} · ${activeGame.players.length}P`
                  : activeGame.config.mode === "daily"
                    ? `DAILY SEED · ${activeGame.config.dateKey ?? localDateKey}`
                    : `AVALON HILL 1970 · ${activeGame.players.length}P`}
              </div>
            </div>
          </div>

          {/* Live Player Net Worth & Sound/Auth */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-right font-mono">
              <div className="text-[11px] font-black text-emerald-300">
                {formatMoney(myNetWorth)}
              </div>
              <div className="text-[9px] text-slate-400">
                Cash {formatMoney(myPlayer?.cash ?? 0)}
              </div>
            </div>

            <button
              type="button"
              aria-label={soundMuted ? "Unmute sound" : "Mute sound"}
              onClick={() => {
                const next = !soundMuted;
                setSoundMuted(next);
                setMuted(next);
              }}
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-xs font-bold text-slate-300 hover:border-slate-600"
            >
              {soundMuted ? "MUTE" : "SFX"}
            </button>

            {!authenticated ? (
              <Link
                href="/auth"
                className="hidden min-h-[38px] items-center rounded-lg border border-emerald-700/70 bg-emerald-950/60 px-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-900/70 sm:inline-flex"
              >
                Sign In
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setView("ranks")}
                className="hidden min-h-[38px] items-center rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 text-xs font-bold text-amber-200 sm:inline-flex"
              >
                {displayName}
              </button>
            )}
          </div>
        </div>

        {/* Mode Navigation Pills */}
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2">
          {(
            [
              { id: "play", label: "Floor" },
              { id: "solo", label: "Solo (1–11 CPUs)" },
              { id: "online", label: activeRoom ? `Online (${activeRoom.code})` : "Online (12P)" },
              { id: "ranks", label: "Daily & Ranks" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className={`min-h-[36px] shrink-0 rounded-lg px-3 text-xs font-bold transition ${
                view === tab.id
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-900/80 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Local-Midnight Rollover Banner */}
      {rolloverNotice && (
        <div className="mx-auto mt-2 flex w-full max-w-6xl items-center justify-between gap-2 px-3">
          <div className="flex w-full items-center justify-between rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
            <span>{rolloverNotice}</span>
            <button
              type="button"
              onClick={startDailyChallenge}
              className="rounded-lg bg-amber-400 px-2.5 py-1 font-bold text-slate-950"
            >
              Play Now
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3 px-3 pt-3 pb-36 sm:pb-28">
        {view === "solo" && (
          <SoloSetupPanel
            cpus={cpuRoster}
            maxRounds={soloMaxRounds}
            targetWealth={soloTargetWealth}
            savedEndlessMeta={savedEndlessMeta}
            onChangeCpus={setCpuRoster}
            onChangeMaxRounds={setSoloMaxRounds}
            onChangeTargetWealth={setSoloTargetWealth}
            onStartGame={() => startSoloGame()}
            onResumeEndless={resumeLocalEndlessGame}
          />
        )}

        {view === "online" && (
          <OnlineLobbyPanel
            playerKey={playerKey}
            displayName={displayName}
            activeRoom={activeRoom}
            publicRooms={publicRooms}
            loading={roomLoading}
            error={roomError}
            onRefreshRooms={() => void refreshPublicRooms()}
            onCreateRoom={(opts) => void handleCreateRoom(opts)}
            onJoinRoom={(code) => void handleJoinRoom(code)}
            onLeaveRoom={() => {
              void roomPost({ action: "leave" }).then(() => setActiveRoom(null));
            }}
            onAddCpu={(diff) => void roomPost({ action: "add_cpu", difficulty: diff })}
            onRemoveSeat={(seatId) => void roomPost({ action: "remove_seat", seatId })}
            onSetCpuDiff={(seatId, diff) =>
              void roomPost({ action: "set_cpu_difficulty", seatId, difficulty: diff })
            }
            onStartRoomGame={() => void roomPost({ action: "start" })}
          />
        )}

        {view === "ranks" && (
          <LeaderboardPanel
            localDateKey={localDateKey}
            authenticated={authenticated}
            userEmail={userEmail}
            displayName={displayName}
            playerKey={playerKey}
            career={career}
            onUpdateDisplayName={handleUpdateDisplayName}
            onStartDaily={startDailyChallenge}
          />
        )}

        {view === "play" && (
          <>
            {/* End-of-Run Summary Card (Readable Failure/Victory + Closest Milestone + 1-Tap Retry) */}
            {activeGame.phase === "finished" && diagnosis && (
              <section className="animate-pop-spring space-y-3 rounded-2xl border-2 border-amber-400/70 bg-gradient-to-b from-[#102328] to-[#0a1419] p-4 shadow-2xl">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Closing Bell — Final Audit
                    </span>
                    <h1 className="text-xl font-black text-white">{diagnosis.headline}</h1>
                    <p className="mt-0.5 text-sm text-emerald-200">{diagnosis.keyInsight}</p>
                    <p className="mt-1 text-xs text-slate-300">
                      <span className="font-bold text-amber-300">Next-Run Tip:</span>{" "}
                      {diagnosis.counterStrategy}
                    </p>
                  </div>

                  <div className="text-right font-mono">
                    <div className="text-2xl font-black text-emerald-300">
                      ${diagnosis.netWorth.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-400">
                      {diagnosis.profitPct >= 0 ? "+" : ""}
                      {diagnosis.profitPct}% · +{lastXpGained} Career XP
                    </div>
                  </div>
                </div>

                {/* Single Closest Upcoming Milestone (Unfinished Momentum) */}
                <div className="rounded-xl border border-emerald-800/60 bg-slate-950/70 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">
                      Rank: {rankInfo.current.title}
                      {rankInfo.next ? ` -> ${rankInfo.next.title}` : " (Max Rank)"}
                    </span>
                    <span className="font-mono text-amber-300">
                      {rankInfo.next ? `${rankInfo.progressPct}% (${rankInfo.xpNeeded} XP left)` : "100%"}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-500"
                      style={{ width: `${rankInfo.progressPct}%` }}
                    />
                  </div>
                  {lastUnlockedBadges.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {lastUnlockedBadges.map((b) => (
                        <span
                          key={b.id}
                          className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200"
                        >
                          ★ Unlocked: {b.title}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Final Standings (Up to 12 Players) */}
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {rankedPlayers.map((p, idx) => {
                    const nw = computePlayerNetWorth(p, activeGame.stocks);
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                          p.id === myPlayerId
                            ? "border-emerald-400/70 bg-emerald-950/50"
                            : "border-slate-800 bg-slate-900/60"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono font-black text-amber-300">#{idx + 1}</span>
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                          <span className="truncate font-bold text-white">{p.name}</span>
                        </div>
                        <span className="font-mono font-black text-emerald-300">
                          ${nw.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Guest Leaderboard Post (No Login Required) */}
                {!authenticated && scoreSubmittedForGameId !== activeGame.id && (
                  <form onSubmit={handleGuestSubmitScore} className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={guestScoreName}
                      onChange={(e) => setGuestScoreName(e.target.value.slice(0, 24))}
                      placeholder="Enter display name for leaderboard"
                      className="min-h-[44px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] rounded-xl bg-amber-500 px-4 text-xs font-black text-slate-950 hover:bg-amber-400"
                    >
                      Post Score
                    </button>
                  </form>
                )}
                {scoreSubmitMsg && (
                  <p className="text-xs font-semibold text-emerald-300">{scoreSubmitMsg}</p>
                )}

                {/* 1-Tap Instant Play Again + AI Analyst Brief */}
                <div className="flex flex-wrap gap-2">
                  {isOnlineGame && activeRoom ? (
                    activeRoom.hostKey === playerKey ? (
                      <button
                        type="button"
                        onClick={() => void roomPost({ action: "rematch" })}
                        className="min-h-[48px] flex-1 rounded-xl bg-emerald-600 px-4 text-sm font-black text-white shadow-lg transition hover:bg-emerald-500 active:scale-[0.98]"
                      >
                        Play Again (Rematch)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startSoloGame()}
                        className="min-h-[48px] flex-1 rounded-xl bg-emerald-600 px-4 text-sm font-black text-white"
                      >
                        New Solo Floor
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        activeGame.config.mode === "daily"
                          ? startDailyChallenge()
                          : startSoloGame()
                      }
                      className="min-h-[48px] flex-1 rounded-xl bg-emerald-600 px-4 text-sm font-black text-white shadow-lg transition hover:bg-emerald-500 active:scale-[0.98]"
                    >
                      Play Again (1 Tap)
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={analystLoading}
                    onClick={() => void handleRequestAnalystBrief()}
                    className="min-h-[48px] rounded-xl border border-indigo-400/50 bg-indigo-950/60 px-4 text-xs font-bold text-indigo-200 transition hover:bg-indigo-900/70 disabled:opacity-50"
                  >
                    {analystLoading ? "Wiring Tape…" : "1970 AI Floor Brief"}
                  </button>
                </div>

                {analystBrief && (
                  <div className="rounded-xl border border-indigo-400/40 bg-slate-950/80 p-3 font-mono text-xs leading-relaxed text-indigo-100">
                    {analystBrief}
                  </div>
                )}
                {analystError && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-950/40 p-2.5 text-xs text-amber-200">
                    {analystError}
                  </div>
                )}
              </section>
            )}

            {/* Main Play Grid: Board + Live Ticker */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
              {/* Left Column: 24-Space Avalon Hill Ring Board + Standings Toggle */}
              <div className="space-y-2.5 lg:col-span-5">
                <BoardTrack game={activeGame} diceAnimating={diceAnimating} />

                {/* Compact Standings & Ticker Log Toggles */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowStandings((v) => !v)}
                    className="min-h-[38px] flex-1 rounded-xl border border-slate-800 bg-slate-900/80 px-3 text-xs font-bold text-slate-200 hover:border-emerald-700"
                  >
                    {showStandings ? "Hide" : "Standings"} ({activeGame.players.length}P)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTapeLog((v) => !v)}
                    className="min-h-[38px] flex-1 rounded-xl border border-slate-800 bg-slate-900/80 px-3 text-xs font-bold text-slate-200 hover:border-emerald-700"
                  >
                    {showTapeLog ? "Hide Tape" : "Ticker Tape"} ({activeGame.log.length})
                  </button>
                  <button
                    type="button"
                    disabled={analystLoading}
                    onClick={() => void handleRequestAnalystBrief()}
                    className="min-h-[38px] rounded-xl border border-indigo-500/40 bg-indigo-950/50 px-3 text-xs font-bold text-indigo-200 hover:bg-indigo-900/60"
                  >
                    {analystLoading ? "…" : "AI Tip"}
                  </button>
                  {!isOnlineGame &&
                    activeGame.config.maxRounds === null &&
                    activeGame.phase !== "finished" && (
                      <>
                        <button
                          type="button"
                          onClick={saveLocalEndlessGame}
                          className="min-h-[38px] rounded-xl border border-emerald-500/50 bg-emerald-600/20 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-600/35"
                        >
                          Save Game
                        </button>
                        <button
                          type="button"
                          onClick={() => setLocalGame((prev) => finishGameNow(prev))}
                          className="min-h-[38px] rounded-xl border border-amber-500/50 bg-amber-500/15 px-3 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
                        >
                          Cash Out
                        </button>
                      </>
                    )}
                  {!isOnlineGame &&
                    activeGame.config.maxRounds !== null &&
                    savedEndlessMeta && (
                      <button
                        type="button"
                        onClick={resumeLocalEndlessGame}
                        className="min-h-[38px] rounded-xl border border-amber-500/40 bg-amber-950/50 px-3 text-xs font-bold text-amber-200 hover:bg-amber-900/60"
                      >
                        Resume Endless
                      </button>
                    )}
                </div>

                {analystBrief && activeGame.phase !== "finished" && (
                  <div className="rounded-xl border border-indigo-500/40 bg-slate-950/90 p-2.5 font-mono text-[11px] leading-relaxed text-indigo-100">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-indigo-300">
                      <span>1970 FLOOR ANALYST WIRE</span>
                      <button type="button" onClick={() => setAnalystBrief(null)}>
                        ✕
                      </button>
                    </div>
                    {analystBrief}
                  </div>
                )}
                {analystError && activeGame.phase !== "finished" && (
                  <div className="flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-[11px] text-amber-200">
                    <span>{analystError}</span>
                    <button type="button" onClick={() => setAnalystError(null)} className="ml-2 font-bold">
                      ✕
                    </button>
                  </div>
                )}

                {showStandings && (
                  <div className="space-y-1 rounded-2xl border border-slate-800 bg-[#0c161c] p-2.5">
                    {rankedPlayers.map((p, idx) => {
                      const nw = computePlayerNetWorth(p, activeGame.stocks);
                      const isTurn = activeTurnPlayer?.id === p.id;
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs ${
                            isTurn
                              ? "border border-amber-400/50 bg-amber-500/10"
                              : "bg-slate-900/60"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-slate-400">
                              #{idx + 1}
                            </span>
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: p.color }}
                            />
                            <span className="truncate font-semibold text-white">
                              {p.name}
                              {p.isCpu ? ` (${p.difficulty.slice(0, 3).toUpperCase()})` : ""}
                            </span>
                          </div>
                          <div className="font-mono font-bold text-emerald-300">
                            ${nw.toLocaleString()}
                            {p.loan > 0 && (
                              <span className="ml-1 text-[10px] text-rose-400">(-${p.loan / 1000}K)</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {showTapeLog && (
                  <div className="max-h-72 space-y-1 overflow-y-auto rounded-2xl border border-slate-800 bg-[#0c161c] p-2.5 font-mono text-[11px]">
                    {activeGame.log.map((ev) => (
                      <div key={ev.id} className="border-b border-slate-800/70 pb-1 last:border-none">
                        <span className="text-amber-300">[{formatGameMonth(ev.round)}] </span>
                        <span className="font-bold text-slate-100">{ev.headline}</span>
                        <div className="text-[10px] text-slate-400">{ev.detail}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: 10 Classic 1970 Stocks */}
              <div className="lg:col-span-7">
                <StockTickerBoard
                  game={activeGame}
                  humanPlayer={myPlayer}
                  selectedTicker={selectedTicker}
                  onSelectTicker={setSelectedTicker}
                  canTrade={isMyTurn && activeGame.phase === "trade"}
                  onQuickBuy={(ticker, shares) => void handleTrade({ type: "buy", ticker, shares })}
                  onQuickSell={(ticker, shares) => void handleTrade({ type: "sell", ticker, shares })}
                  onQuickCover={(ticker, shares) => void handleTrade({ type: "cover", ticker, shares })}
                />
              </div>
            </div>
          </>
        )}
      </main>

      {/* Bottom Thumb-Zone Action Dock (One-Handed Mobile Ergonomics >= 44px Targets) */}
      {view === "play" && activeGame.phase !== "finished" && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-900/80 bg-[#09151a]/95 px-3 py-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.6)] backdrop-blur">
          <div className="mx-auto max-w-6xl">
            {isMyTurn && activeGame.phase === "roll" && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleRoll()}
                  className="min-h-[52px] flex-1 rounded-xl bg-emerald-600 px-5 text-base font-black tracking-wide text-white shadow-lg shadow-emerald-950/70 transition hover:bg-emerald-500 active:scale-[0.98]"
                >
                  ROLL DICE · {formatGameMonth(activeGame.round)}
                  {activeGame.config.maxRounds !== null
                    ? ` (${activeGame.round}/${activeGame.config.maxRounds})`
                    : " (Endless)"}
                </button>
              </div>
            )}

            {isMyTurn && activeGame.phase === "trade" && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 truncate">
                    <span
                      style={{ backgroundColor: selectedStock.accent ?? selectedDef.accent }}
                      className="rounded px-1.5 py-0.5 font-mono text-[11px] font-black text-white"
                    >
                      {selectedStock.displayTicker ?? selectedTicker}
                    </span>
                    <span className="font-mono font-bold text-white">{formatMoney(selectedStock.price)}</span>
                    <span
                      className={`rounded border px-1 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        selectedStock.analystRating === "Buy"
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : selectedStock.analystRating === "Sell"
                            ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                            : "border-amber-500/35 bg-amber-500/10 text-amber-200"
                      }`}
                    >
                      {selectedStock.analystRating ?? "Hold"}
                    </span>
                    {selectedHeld > 0 ? (
                      <span className="font-mono font-semibold text-emerald-400">
                        Long +{selectedHeld}sh
                      </span>
                    ) : selectedShortShares > 0 ? (
                      <span className="font-mono font-semibold text-rose-400">
                        Short -{selectedShortShares}sh
                      </span>
                    ) : (
                      <span className="font-mono text-slate-400">
                        0sh · Short Cap {formatMoney(remainingShortCap)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    {(myPlayer?.loan ?? 0) < 6000 && (
                      <button
                        type="button"
                        onClick={() => void handleTrade({ type: "borrow_loan" })}
                        className="min-h-[30px] rounded-md border border-amber-500/40 bg-amber-500/15 px-2 font-bold text-amber-200 hover:bg-amber-500/25"
                      >
                        +$2K Loan
                      </button>
                    )}
                    {(myPlayer?.loan ?? 0) >= 2000 && (myPlayer?.cash ?? 0) >= 2000 && (
                      <button
                        type="button"
                        onClick={() => void handleTrade({ type: "repay_loan" })}
                        className="min-h-[30px] rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 font-bold text-emerald-200"
                      >
                        Repay $2K
                      </button>
                    )}
                  </div>
                </div>

                {/* Exclusive Position Controls: Long OR Flat OR Short (10, 100, Max/All) */}
                <div className="flex flex-col gap-1.5 sm:flex-row">
                  {selectedShortShares > 0 ? (
                    <div className="grid flex-1 grid-cols-3 gap-1.5 sm:grid-cols-6">
                      <button
                        type="button"
                        disabled={maxShortShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "short",
                            ticker: selectedTicker,
                            shares: Math.min(10, maxShortShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl border border-rose-500/60 bg-rose-950/70 px-1.5 font-mono text-[11px] font-black text-rose-200 transition hover:bg-rose-900/80 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Short {Math.min(10, maxShortShares || 10)}
                      </button>
                      <button
                        type="button"
                        disabled={maxShortShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "short",
                            ticker: selectedTicker,
                            shares: Math.min(100, maxShortShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl border border-rose-500/55 bg-rose-950/85 px-1.5 font-mono text-[11px] font-black text-rose-100 transition hover:bg-rose-900/85 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Short {Math.min(100, maxShortShares || 100)}
                      </button>
                      <button
                        type="button"
                        disabled={maxShortShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "short",
                            ticker: selectedTicker,
                            shares: maxShortShares,
                          })
                        }
                        className="min-h-[44px] rounded-xl border border-rose-500/50 bg-rose-900/60 px-1.5 font-mono text-[11px] font-black text-rose-100 transition hover:bg-rose-800/70 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Max ({maxShortShares})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleTrade({
                            type: "cover",
                            ticker: selectedTicker,
                            shares: Math.min(10, selectedShortShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-indigo-500 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-indigo-400 active:scale-95 sm:text-xs"
                      >
                        Cover {Math.min(10, selectedShortShares)}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleTrade({
                            type: "cover",
                            ticker: selectedTicker,
                            shares: Math.min(100, selectedShortShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-indigo-600 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-indigo-500 active:scale-95 sm:text-xs"
                      >
                        Cover {Math.min(100, selectedShortShares)}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleTrade({
                            type: "cover",
                            ticker: selectedTicker,
                            shares: selectedShortShares,
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-indigo-700 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-indigo-600 active:scale-95 sm:text-xs"
                      >
                        Cover All
                      </button>
                    </div>
                  ) : selectedHeld > 0 ? (
                    <div className="grid flex-1 grid-cols-3 gap-1.5 sm:grid-cols-6">
                      <button
                        type="button"
                        disabled={maxBuyShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "buy",
                            ticker: selectedTicker,
                            shares: Math.min(10, maxBuyShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-emerald-600 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-emerald-500 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Buy {Math.min(10, maxBuyShares || 10)}
                      </button>
                      <button
                        type="button"
                        disabled={maxBuyShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "buy",
                            ticker: selectedTicker,
                            shares: Math.min(100, maxBuyShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-emerald-600/90 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-emerald-500 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Buy {Math.min(100, maxBuyShares || 100)}
                      </button>
                      <button
                        type="button"
                        disabled={maxBuyShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "buy",
                            ticker: selectedTicker,
                            shares: maxBuyShares,
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-emerald-700 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-emerald-600 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Max ({maxBuyShares})
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleTrade({
                            type: "sell",
                            ticker: selectedTicker,
                            shares: Math.min(10, selectedHeld),
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-rose-500 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-rose-400 active:scale-95 sm:text-xs"
                      >
                        Sell {Math.min(10, selectedHeld)}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleTrade({
                            type: "sell",
                            ticker: selectedTicker,
                            shares: Math.min(100, selectedHeld),
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-rose-600 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-rose-500 active:scale-95 sm:text-xs"
                      >
                        Sell {Math.min(100, selectedHeld)}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleTrade({
                            type: "sell",
                            ticker: selectedTicker,
                            shares: selectedHeld,
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-rose-700 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-rose-600 active:scale-95 sm:text-xs"
                      >
                        Sell All
                      </button>
                    </div>
                  ) : (
                    <div className="grid flex-1 grid-cols-3 gap-1.5 sm:grid-cols-5">
                      <button
                        type="button"
                        disabled={maxBuyShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "buy",
                            ticker: selectedTicker,
                            shares: Math.min(10, maxBuyShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-emerald-600 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-emerald-500 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Buy {Math.min(10, maxBuyShares || 10)}
                      </button>
                      <button
                        type="button"
                        disabled={maxBuyShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "buy",
                            ticker: selectedTicker,
                            shares: Math.min(100, maxBuyShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-emerald-600/90 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-emerald-500 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Buy {Math.min(100, maxBuyShares || 100)}
                      </button>
                      <button
                        type="button"
                        disabled={maxBuyShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "buy",
                            ticker: selectedTicker,
                            shares: maxBuyShares,
                          })
                        }
                        className="min-h-[44px] rounded-xl bg-emerald-700 px-1.5 font-mono text-[11px] font-black text-white transition hover:bg-emerald-600 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Max ({maxBuyShares})
                      </button>
                      <button
                        type="button"
                        disabled={maxShortShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "short",
                            ticker: selectedTicker,
                            shares: Math.min(10, maxShortShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl border border-rose-500/60 bg-rose-950/60 px-1.5 font-mono text-[11px] font-black text-rose-200 transition hover:bg-rose-900/70 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Short {Math.min(10, maxShortShares || 10)}
                      </button>
                      <button
                        type="button"
                        disabled={maxShortShares < 1}
                        onClick={() =>
                          void handleTrade({
                            type: "short",
                            ticker: selectedTicker,
                            shares: Math.min(100, maxShortShares),
                          })
                        }
                        className="min-h-[44px] rounded-xl border border-rose-500/55 bg-rose-950/80 px-1.5 font-mono text-[11px] font-black text-rose-100 transition hover:bg-rose-900/80 active:scale-95 disabled:opacity-35 sm:text-xs"
                      >
                        Short {Math.min(100, maxShortShares || 100)}
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleEndTurn()}
                    className="min-h-[44px] rounded-xl bg-amber-500 px-4 text-xs font-black tracking-wide text-slate-950 shadow transition hover:bg-amber-400 active:scale-95 sm:w-36 sm:shrink-0"
                  >
                    END TURN →
                  </button>
                </div>
              </div>
            )}

            {!isMyTurn && activeTurnPlayer && (
              <div className="flex min-h-[48px] items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2 text-xs">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full border border-white/80"
                    style={{ backgroundColor: activeTurnPlayer.color }}
                  />
                  <span className="truncate font-bold text-white">
                    {activeTurnPlayer.name}
                    {activeTurnPlayer.isCpu
                      ? ` (${activeTurnPlayer.difficulty.toUpperCase()} CPU)`
                      : ""}
                    {" is trading…"}
                  </span>
                </div>
                {!isOnlineGame && activeTurnPlayer.isCpu && (
                  <button
                    type="button"
                    onClick={skipCpuTurns}
                    className="min-h-[42px] shrink-0 rounded-xl border border-amber-400/60 bg-amber-500/15 px-3 text-xs font-black text-amber-200 hover:bg-amber-500/25"
                  >
                    Skip CPUs ⏭
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
