"use client";

let audioCtx: AudioContext | null = null;
let muted = false;

const MUTE_KEY = "smg70_sound_muted";

export function loadMutePreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    muted = false;
  }
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(MUTE_KEY, next ? "1" : "0");
    } catch {
      // ignore storage errors
    }
  }
}

export function isMuted(): boolean {
  return muted;
}

function getContext(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function triggerHaptic(pattern: number | number[]): void {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = "triangle",
  gainPeak = 0.09,
  delaySec = 0,
): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playDiceRoll(): void {
  triggerHaptic([12, 24, 16]);
  playTone(320, 0.05, "square", 0.04, 0);
  playTone(440, 0.05, "square", 0.045, 0.055);
  playTone(580, 0.07, "triangle", 0.06, 0.11);
}

export function playTradeChime(comboStep = 0): void {
  triggerHaptic(14);
  const clamped = Math.min(8, Math.max(0, comboStep));
  const semitoneRatio = Math.pow(2, (clamped * 1.5) / 12);
  playTone(523.25 * semitoneRatio, 0.11, "triangle", 0.08, 0);
  playTone(659.25 * semitoneRatio, 0.14, "sine", 0.07, 0.055);
}

export function playDividendChime(): void {
  triggerHaptic([15, 25, 20]);
  playTone(587.33, 0.11, "triangle", 0.075, 0);
  playTone(739.99, 0.12, "triangle", 0.075, 0.07);
  playTone(880, 0.18, "sine", 0.08, 0.14);
}

export function playSplitBell(): void {
  triggerHaptic([30, 30, 50]);
  playTone(784, 0.35, "sine", 0.1, 0);
  playTone(1174.66, 0.35, "triangle", 0.07, 0.04);
  playTone(1567.98, 0.42, "sine", 0.06, 0.09);
}

export function playBearCrash(): void {
  triggerHaptic([35, 20, 25]);
  playTone(220, 0.18, "sawtooth", 0.06, 0);
  playTone(164.8, 0.24, "sawtooth", 0.055, 0.09);
}

export function playWinFanfare(): void {
  triggerHaptic([25, 30, 25, 30, 60]);
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, idx) => {
    playTone(f, 0.22, "triangle", 0.08, idx * 0.09);
  });
}
