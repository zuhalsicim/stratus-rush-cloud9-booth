import type { GameState, LeaderboardEntry, ScoutingReport } from "./types";

const STORAGE_KEY = "stratus_rush_c9_leaderboard_v1";

const SEED_LEADERBOARD: LeaderboardEntry[] = [
  { tag: "C9X", score: 42800, rank: "STRATUS PRO", accuracy: 84, peakCombo: 28, bossClear: true, ts: 1798200000000 },
  { tag: "JBR", score: 31400, rank: "CHALLENGER", accuracy: 76, peakCombo: 21, bossClear: true, ts: 1798200001000 },
  { tag: "SKY", score: 22950, rank: "DIAMOND", accuracy: 68, peakCombo: 15, bossClear: false, ts: 1798200002000 },
  { tag: "BLZ", score: 14600, rank: "PLATINUM", accuracy: 61, peakCombo: 10, bossClear: false, ts: 1798200003000 },
];

export function computeScoutingReport(state: GameState): ScoutingReport {
  const t = state.telemetry;
  const accuracyPct = t.shotsFired > 0 ? Math.min(100, Math.round((t.shotsHit / t.shotsFired) * 100)) : 0;
  const avgReactionMs =
    t.reactionSamplesMs.length > 0
      ? Math.round(t.reactionSamplesMs.reduce((a, b) => a + b, 0) / t.reactionSamplesMs.length)
      : 0;
  const mins = Math.max(0.1, state.elapsedSec / 60);
  const apm = Math.round(t.actionsCount / mins);
  const clutchScore = t.clutchDodges * 25 + (t.bossDefeated ? 40 : 0) + Math.min(35, t.peakCombo);

  let rank: ScoutingReport["rank"] = "CONTENDER";
  let rankColor = "#94a3b8";
  if (state.score >= 38000 || (state.score >= 28000 && t.bossDefeated)) {
    rank = "STRATUS PRO";
    rankColor = "#38e8ff";
  } else if (state.score >= 24000) {
    rank = "CHALLENGER";
    rankColor = "#fbbf24";
  } else if (state.score >= 15000) {
    rank = "DIAMOND";
    rankColor = "#a78bfa";
  } else if (state.score >= 7500) {
    rank = "PLATINUM";
    rankColor = "#34d399";
  }

  let archetype = "Balanced Tactician";
  if (accuracyPct >= 75 && avgReactionMs > 0 && avgReactionMs < 850) archetype = "Precision Flick Duelist";
  else if (t.clutchDodges >= 4) archetype = "Phase-Clutch Specialist";
  else if (t.overdrivesUsed >= 2) archetype = "Wave-Clear Macro Carry";

  const tips: string[] = [];
  if (accuracyPct < 60) tips.push("Lead sniper strafes slightly — tighter bursts preserve combo multiplier above x4.");
  else tips.push(`Sharp ${accuracyPct}% flick accuracy — keep chaining kills inside 3.6s to sustain SKYLINE x12.`);

  if (t.clutchDodges < 2) tips.push("Use SPACE Phase Dash right through plasma orbs to trigger Clutch Slow-Mo (+200 pts & +12% Overdrive).");
  else tips.push(`Pro-grade spatial discipline: ${t.clutchDodges} Phase Clutch dodges converted danger into Overdrive charge.`);

  if (!t.bossDefeated) tips.push("Save a 100% Cloudburst Overdrive (E) for Act 3 (0:42) to burst the Apex Overlord's shield immediately.");
  else tips.push("Apex Overlord eliminated — ready for main-stage Cloud9 booth finals!");

  return { rank, rankColor, accuracyPct, avgReactionMs, apm, clutchScore, archetype, tips };
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...SEED_LEADERBOARD];
    const parsed = JSON.parse(raw) as LeaderboardEntry[];
    return Array.isArray(parsed) && parsed.length ? parsed : [...SEED_LEADERBOARD];
  } catch {
    return [...SEED_LEADERBOARD];
  }
}

export function saveLeaderboardScore(entry: LeaderboardEntry): LeaderboardEntry[] {
  const list = [...loadLeaderboard(), entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors in restricted environments
  }
  return list;
}
