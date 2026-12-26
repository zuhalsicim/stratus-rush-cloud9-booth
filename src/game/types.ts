export type GamePhase = "attract" | "playing" | "summary";

export type EnemyKind = "drone" | "splitter" | "sniper" | "boss";

export interface Vec2 {
  x: number;
  y: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  aimX: number;
  aimY: number;
  hp: number;
  maxHp: number;
  dashCooldown: number;
  dashTimer: number;
  invulnTimer: number;
  overdrive: number; // 0..100
  fireCooldown: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  spawnTime: number;
  shootTimer: number;
  points: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  fromPlayer: boolean;
  life: number;
  grazed?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface TelemetryStats {
  shotsFired: number;
  shotsHit: number;
  kills: number;
  bossDefeated: boolean;
  clutchDodges: number;
  overdrivesUsed: number;
  peakCombo: number;
  reactionSamplesMs: number[];
  heatmapPoints: Vec2[];
  actionsCount: number;
}

export interface GameState {
  phase: GamePhase;
  width: number;
  height: number;
  durationSec: number;
  elapsedSec: number;
  score: number;
  combo: number;
  comboTimer: number;
  hitstopTimer: number;
  slowMoTimer: number;
  shakeMag: number;
  flashAlpha: number;
  nextEntityId: number;
  spawnAccum: number;
  bossSpawned: boolean;
  act: 1 | 2 | 3;
  player: PlayerState;
  enemies: Enemy[];
  projectiles: Projectile[];
  particles: Particle[];
  popups: FloatingText[];
  telemetry: TelemetryStats;
}

export interface InputSnapshot {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  firing: boolean;
  aimX: number;
  aimY: number;
}

export interface LeaderboardEntry {
  tag: string;
  score: number;
  rank: string;
  accuracy: number;
  peakCombo: number;
  bossClear: boolean;
  ts: number;
}

export interface ScoutingReport {
  rank: "STRATUS PRO" | "CHALLENGER" | "DIAMOND" | "PLATINUM" | "CONTENDER";
  rankColor: string;
  accuracyPct: number;
  avgReactionMs: number;
  apm: number;
  clutchScore: number;
  archetype: string;
  tips: string[];
}
