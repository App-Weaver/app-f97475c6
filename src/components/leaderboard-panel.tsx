"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import {
  META_BADGES,
  getRankForXp,
  type CareerProgress,
} from "@/lib/meta-progression";

export interface LeaderboardRow {
  id: number | string;
  player_key: string;
  display_name: string;
  mode: string;
  date_key: string;
  net_worth: number;
  profit_pct: number;
  players_count: number;
  rounds: number;
  won: boolean;
}

interface LeaderboardPanelProps {
  localDateKey: string;
  authenticated: boolean;
  userEmail: string | null;
  displayName: string;
  playerKey: string;
  career: CareerProgress;
  onUpdateDisplayName: (nextName: string) => Promise<boolean>;
  onStartDaily: () => void;
}

export function LeaderboardPanel({
  localDateKey,
  authenticated,
  userEmail,
  displayName,
  playerKey,
  career,
  onUpdateDisplayName,
  onStartDaily,
}: LeaderboardPanelProps) {
  const [tab, setTab] = useState<"daily" | "all-time" | "online">("daily");
  const [entries, setEntries] = useState<LeaderboardRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState<string | null>(null);

  const nameInput = nameDraft ?? displayName;

  const fetchBoard = useCallback(async (activeTab: "daily" | "all-time" | "online", dateKey: string) => {
    const qs =
      activeTab === "daily"
        ? `mode=daily&dateKey=${encodeURIComponent(dateKey)}`
        : `mode=${activeTab}`;
    const res = await fetch(`/api/leaderboard?${qs}`, { cache: "no-store" });
    return (await res.json()) as {
      configured?: boolean;
      entries?: LeaderboardRow[];
    };
  }, []);

  useEffect(() => {
    let active = true;
    void fetchBoard(tab, localDateKey)
      .then((data) => {
        if (!active) return;
        setConfigured(data.configured !== false);
        setEntries(Array.isArray(data.entries) ? data.entries : []);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setEntries([]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, localDateKey, fetchBoard]);

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    setSavingName(true);
    setNameMsg(null);
    const ok = await onUpdateDisplayName(nameInput);
    setSavingName(false);
    if (ok) {
      setNameDraft(null);
      setNameMsg("Display name saved & updated on leaderboard.");
      setLoading(true);
      void fetchBoard(tab, localDateKey)
        .then((data) => {
          setConfigured(data.configured !== false);
          setEntries(Array.isArray(data.entries) ? data.entries : []);
        })
        .finally(() => setLoading(false));
    } else {
      setNameMsg("Enter 1–24 visible characters.");
    }
  }

  const rankInfo = getRankForXp(career.xp);

  return (
    <div className="animate-pop-spring space-y-4">
      {/* Trader Identity & Display Name Card */}
      <div className="rounded-2xl border border-emerald-900/70 bg-[#0c171d] p-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">Trader Profile &amp; Display Name</h2>
            <p className="text-xs text-slate-400">
              {authenticated
                ? `Signed in (${userEmail ?? "Account"}) — your custom name & career sync across devices.`
                : "Playing as Guest — set your display name to appear on the leaderboard without signing in."}
            </p>
          </div>
          {authenticated ? (
            <SignOutButton className="min-h-[38px] rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs font-semibold text-slate-200 hover:border-rose-500/60 hover:text-rose-200" />
          ) : (
            <Link
              href="/auth"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-emerald-500/60 bg-emerald-600/20 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-600/35"
            >
              Sign In / Create Account
            </Link>
          )}
        </div>

        <form onSubmit={handleSaveName} className="mt-3 flex gap-2">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameDraft(e.target.value.slice(0, 24))}
            placeholder="Your Floor Name (1–24 chars)"
            className="min-h-[44px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={savingName || !nameInput.trim()}
            className="min-h-[44px] rounded-xl bg-emerald-600 px-4 text-xs font-black text-white transition hover:bg-emerald-500 disabled:opacity-45"
          >
            {savingName ? "Saving…" : "Save Name"}
          </button>
        </form>
        {nameMsg && <p className="mt-1.5 text-xs text-emerald-300">{nameMsg}</p>}
      </div>

      {/* Career Meta Progression */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c171d] p-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Wall Street Career
            </span>
            <h3 className="text-base font-black text-white">{rankInfo.current.title}</h3>
          </div>
          <div className="text-right font-mono text-xs text-slate-300">
            <div>{career.xp.toLocaleString()} XP</div>
            <div className="text-[11px] text-slate-400">
              {career.gamesWon}W / {career.gamesPlayed}G · Best ${career.bestNetWorth.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="mt-2.5">
          <div className="mb-1 flex justify-between text-[11px] text-slate-400">
            <span>
              {rankInfo.next ? `Next Rank: ${rankInfo.next.title}` : "Maximum Rank Reached!"}
            </span>
            <span className="font-mono text-amber-300">
              {rankInfo.next ? `${rankInfo.xpNeeded} XP to go (${rankInfo.progressPct}%)` : "100%"}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-500"
              style={{ width: `${rankInfo.progressPct}%` }}
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {META_BADGES.map((badge) => {
            const unlocked = career.unlockedBadges.includes(badge.id);
            return (
              <div
                key={badge.id}
                title={badge.description}
                className={`rounded-xl border px-2.5 py-2 transition ${
                  unlocked
                    ? "border-amber-500/50 bg-amber-500/10 text-amber-200"
                    : "border-slate-800 bg-slate-900/50 text-slate-500"
                }`}
              >
                <div className="truncate text-xs font-bold">
                  {unlocked ? "★ " : "○ "}
                  {badge.title}
                </div>
                <div className="mt-0.5 line-clamp-2 text-[10px] leading-tight opacity-85">
                  {badge.description}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Leaderboard */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c171d] p-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">Wall Street Leaderboard</h3>
            <p className="text-xs text-slate-400">
              Daily Challenge ({localDateKey}) resets at 12:00 AM local time.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartDaily}
            className="min-h-[38px] rounded-xl bg-amber-500 px-3 text-xs font-black text-slate-950 transition hover:bg-amber-400 active:scale-95"
          >
            Play Today&apos;s Seed
          </button>
        </div>

        <div className="mt-3 flex gap-1.5">
          {(
            [
              { id: "daily", label: `Daily (${localDateKey})` },
              { id: "all-time", label: "All-Time Best" },
              { id: "online", label: "Online Floors" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[38px] flex-1 rounded-xl border text-xs font-bold transition ${
                tab === t.id
                  ? "border-emerald-400 bg-emerald-600/25 text-emerald-200"
                  : "border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {!configured ? (
          <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-950/30 p-3 text-center text-xs text-amber-200">
            Leaderboard database will activate once DATABASE_URL is configured.
          </p>
        ) : loading ? (
          <p className="mt-4 p-4 text-center text-xs text-slate-400">Loading rankings…</p>
        ) : entries.length === 0 ? (
          <p className="mt-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-center text-xs text-slate-400">
            No scores posted yet for this board — finish a run to claim #1!
          </p>
        ) : (
          <div className="mt-3 space-y-1.5">
            {entries.map((row, idx) => {
              const isMe = row.player_key === playerKey;
              return (
                <div
                  key={`${row.id}-${row.player_key}`}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                    isMe
                      ? "border-emerald-400/70 bg-emerald-950/45"
                      : "border-slate-800/80 bg-slate-900/60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-black ${
                        idx === 0
                          ? "bg-amber-400 text-slate-950"
                          : idx === 1
                            ? "bg-slate-300 text-slate-950"
                            : idx === 2
                              ? "bg-amber-700 text-white"
                              : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">
                        {row.display_name} {isMe ? "(You)" : ""}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {row.players_count}P · {row.rounds} Rd · {row.won ? "Winner" : "Finisher"}
                      </div>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-sm font-black text-emerald-300">
                      ${Number(row.net_worth).toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {Number(row.profit_pct) >= 0 ? "+" : ""}
                      {Number(row.profit_pct).toFixed(0)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
