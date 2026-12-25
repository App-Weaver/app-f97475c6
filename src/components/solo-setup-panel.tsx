"use client";

import { useState } from "react";
import { DIFFICULTY_META } from "@/lib/cpu-ai";
import {
  CPU_NAMES,
  PLAYER_COLORS,
  formatDurationLabel,
  type CpuDifficulty,
} from "@/lib/game-engine";

export interface CpuSeatConfig {
  id: string;
  name: string;
  difficulty: CpuDifficulty;
  color: string;
}

export interface SavedEndlessMeta {
  savedAt: string;
  round: number;
  netWorth: number;
  playersCount: number;
}

interface SoloSetupPanelProps {
  cpus: CpuSeatConfig[];
  maxRounds: number | null; // Monthly turns; null = Endless (local only)
  targetWealth: number | null;
  savedEndlessMeta?: SavedEndlessMeta | null;
  onChangeCpus: (next: CpuSeatConfig[]) => void;
  onChangeMaxRounds: (rounds: number | null) => void;
  onChangeTargetWealth: (target: number | null) => void;
  onStartGame: () => void;
  onResumeEndless?: () => void;
}

const DIFFICULTIES: CpuDifficulty[] = ["rookie", "broker", "shark", "tycoon"];

const DURATION_PRESETS: Array<{ label: string; months: number | null }> = [
  { label: "1 Yr", months: 12 },
  { label: "2 Yrs", months: 24 },
  { label: "5 Yrs", months: 60 },
  { label: "10 Yrs", months: 120 },
  { label: "Endless", months: null },
];

export function SoloSetupPanel({
  cpus,
  maxRounds,
  targetWealth,
  savedEndlessMeta,
  onChangeCpus,
  onChangeMaxRounds,
  onChangeTargetWealth,
  onStartGame,
  onResumeEndless,
}: SoloSetupPanelProps) {
  const [customYears, setCustomYears] = useState("3");

  const isPreset = DURATION_PRESETS.some((p) => p.months === maxRounds);

  function setCpuCount(count: number) {
    const clamped = Math.min(11, Math.max(1, count));
    const next: CpuSeatConfig[] = [];
    for (let i = 0; i < clamped; i++) {
      if (cpus[i]) {
        next.push(cpus[i]);
      } else {
        next.push({
          id: `cpu-${i + 1}`,
          name: CPU_NAMES[i % CPU_NAMES.length],
          difficulty: DIFFICULTIES[i % DIFFICULTIES.length],
          color: PLAYER_COLORS[(i + 1) % PLAYER_COLORS.length],
        });
      }
    }
    onChangeCpus(next);
  }

  function updateDifficulty(idx: number, diff: CpuDifficulty) {
    const next = cpus.map((c, i) => (i === idx ? { ...c, difficulty: diff } : c));
    onChangeCpus(next);
  }

  function setAllDifficulty(diff: CpuDifficulty) {
    onChangeCpus(cpus.map((c) => ({ ...c, difficulty: diff })));
  }

  function applyCustomYears(val: string) {
    setCustomYears(val);
    const parsed = Number(val);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 50) {
      onChangeMaxRounds(Math.round(parsed) * 12);
    }
  }

  return (
    <div className="animate-pop-spring space-y-4 rounded-2xl border border-emerald-900/70 bg-[#0c171d] p-4 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white">Solo Floor Setup (Up to 12 Players)</h2>
          <p className="text-xs text-slate-400">
            You + {cpus.length} CPU opponent{cpus.length === 1 ? "" : "s"} ({cpus.length + 1} total seats). Each turn is 1 month.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCpuCount(3)}
            className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold transition ${
              cpus.length === 3
                ? "border-emerald-400 bg-emerald-600/25 text-emerald-200"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
            }`}
          >
            4P Classic
          </button>
          <button
            type="button"
            onClick={() => setCpuCount(7)}
            className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold transition ${
              cpus.length === 7
                ? "border-emerald-400 bg-emerald-600/25 text-emerald-200"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
            }`}
          >
            8P Pit
          </button>
          <button
            type="button"
            onClick={() => setCpuCount(11)}
            className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold transition ${
              cpus.length === 11
                ? "border-amber-400 bg-amber-500/20 text-amber-200"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
            }`}
          >
            12P Full Floor
          </button>
        </div>
      </div>

      {/* CPU Count + Monthly Duration (1, 2, 5, 10 yrs, Custom, Endless) + Target */}
      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">CPU Opponents</span>
              <span className="font-mono font-bold text-amber-300">{cpus.length} / 11</span>
            </div>
            <input
              type="range"
              min={1}
              max={11}
              value={cpus.length}
              onChange={(e) => setCpuCount(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-emerald-500"
            />
          </div>

          <div>
            <span className="mb-1 block text-xs font-semibold text-slate-300">Win Target (Optional)</span>
            <div className="flex gap-1.5">
              {[
                { label: "Calendar", val: null },
                { label: "$25K", val: 25000 },
                { label: "$50K", val: 50000 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onChangeTargetWealth(opt.val)}
                  className={`min-h-[36px] flex-1 rounded-lg border font-mono text-xs font-bold transition ${
                    targetWealth === opt.val
                      ? "border-amber-400 bg-amber-500/20 text-amber-200"
                      : "border-slate-700 bg-slate-950 text-slate-400"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-300">Game Length (1 Turn = 1 Month)</span>
            <span className="font-mono text-emerald-300">
              {formatDurationLabel(maxRounds)}
              {maxRounds !== null ? ` (${maxRounds} mo)` : ""}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {DURATION_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChangeMaxRounds(preset.months)}
                className={`min-h-[36px] rounded-lg border px-2.5 font-mono text-xs font-bold transition ${
                  maxRounds === preset.months
                    ? "border-emerald-400 bg-emerald-600/30 text-emerald-200"
                    : "border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500"
                }`}
              >
                {preset.label}
              </button>
            ))}
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={50}
                value={customYears}
                onChange={(e) => applyCustomYears(e.target.value)}
                aria-label="Custom years"
                className={`min-h-[36px] w-16 rounded-lg border px-2 text-center font-mono text-xs font-bold text-white focus:outline-none ${
                  !isPreset
                    ? "border-amber-400 bg-amber-500/20"
                    : "border-slate-700 bg-slate-950"
                }`}
              />
              <button
                type="button"
                onClick={() => applyCustomYears(customYears)}
                className={`min-h-[36px] rounded-lg border px-2.5 font-mono text-xs font-bold transition ${
                  !isPreset
                    ? "border-amber-400 bg-amber-500/25 text-amber-200"
                    : "border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500"
                }`}
              >
                Custom Yrs
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Set All Difficulty */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Configure Each CPU ({cpus.length})
        </span>
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-[11px] text-slate-500">Set all:</span>
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setAllDifficulty(d)}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:border-amber-400/60 hover:text-white"
            >
              {DIFFICULTY_META[d].label}
            </button>
          ))}
        </div>
      </div>

      {/* Per-CPU Roster */}
      <div className="grid max-h-[310px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {cpus.map((cpu, idx) => (
          <div
            key={cpu.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/75 px-3 py-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/80"
                style={{ backgroundColor: cpu.color }}
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-slate-100">
                  #{idx + 2} {cpu.name}
                </div>
                <div className="truncate text-[10px] text-slate-400">
                  {DIFFICULTY_META[cpu.difficulty].blurb.split(";")[0]}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 gap-1">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => updateDifficulty(idx, d)}
                  className={`min-h-[34px] rounded-md px-2 text-[10px] font-bold transition ${
                    cpu.difficulty === d
                      ? "bg-amber-500 text-slate-950 shadow-sm"
                      : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                  }`}
                >
                  {DIFFICULTY_META[d].label.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {savedEndlessMeta && onResumeEndless && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/45 bg-amber-950/35 px-3 py-2.5">
          <div className="text-xs">
            <div className="font-bold text-amber-200">Saved Local Endless Game</div>
            <div className="font-mono text-[11px] text-slate-300">
              Month {savedEndlessMeta.round} · {savedEndlessMeta.playersCount}P · $
              {savedEndlessMeta.netWorth.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={onResumeEndless}
            className="min-h-[40px] rounded-xl bg-amber-500 px-3.5 text-xs font-black text-slate-950 transition hover:bg-amber-400 active:scale-95"
          >
            Resume Endless
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onStartGame}
        className="min-h-[48px] w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-black tracking-wide text-white shadow-lg shadow-emerald-950/60 transition hover:bg-emerald-500 active:scale-[0.98]"
      >
        Start {cpus.length + 1}-Player Floor ({formatDurationLabel(maxRounds)})
      </button>
    </div>
  );
}
