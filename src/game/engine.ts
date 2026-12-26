import { synth } from "./audio";
import type { Enemy, EnemyKind, GamePhase, GameState, InputSnapshot } from "./types";

export const ARENA_W = 960;
export const ARENA_H = 560;
export const ROUND_DURATION_SEC = 60;

export function createGameState(phase: GamePhase = "attract"): GameState {
  return {
    phase,
    width: ARENA_W,
    height: ARENA_H,
    durationSec: ROUND_DURATION_SEC,
    elapsedSec: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    hitstopTimer: 0,
    slowMoTimer: 0,
    shakeMag: 0,
    flashAlpha: 0,
    nextEntityId: 1,
    spawnAccum: 0,
    bossSpawned: false,
    act: 1,
    player: {
      x: ARENA_W / 2,
      y: ARENA_H / 2,
      vx: 0,
      vy: 0,
      aimX: ARENA_W / 2 + 120,
      aimY: ARENA_H / 2,
      hp: 5,
      maxHp: 5,
      dashCooldown: 0,
      dashTimer: 0,
      invulnTimer: 0,
      overdrive: 30,
      fireCooldown: 0,
    },
    enemies: [],
    projectiles: [],
    particles: [],
    popups: [],
    telemetry: {
      shotsFired: 0,
      shotsHit: 0,
      kills: 0,
      bossDefeated: false,
      clutchDodges: 0,
      overdrivesUsed: 0,
      peakCombo: 0,
      reactionSamplesMs: [],
      heatmapPoints: [],
      actionsCount: 0,
    },
  };
}

export function comboMultiplier(combo: number): number {
  if (combo >= 24) return 12;
  if (combo >= 14) return 8;
  if (combo >= 7) return 4;
  if (combo >= 3) return 2;
  return 1;
}

function addParticles(state: GameState, x: number, y: number, color: string, count = 12, speed = 220): void {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const s = speed * (0.4 + Math.random() * 0.85);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.42 + Math.random() * 0.25,
      maxLife: 0.65,
      color,
      size: 2 + Math.random() * 3.5,
    });
  }
}

function addPopup(state: GameState, x: number, y: number, text: string, color: string): void {
  state.popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
}

export function spawnEnemy(state: GameState, kind: EnemyKind): Enemy {
  const edge = Math.floor(Math.random() * 4);
  let x = 0;
  let y = 0;
  if (edge === 0) {
    x = Math.random() * state.width;
    y = -24;
  } else if (edge === 1) {
    x = state.width + 24;
    y = Math.random() * state.height;
  } else if (edge === 2) {
    x = Math.random() * state.width;
    y = state.height + 24;
  } else {
    x = -24;
    y = Math.random() * state.height;
  }

  if (kind === "boss") {
    x = state.width / 2;
    y = 74;
  }

  const spec: Record<EnemyKind, { r: number; hp: number; pts: number }> = {
    drone: { r: 16, hp: 1, pts: 120 },
    splitter: { r: 21, hp: 2, pts: 240 },
    sniper: { r: 18, hp: 2, pts: 300 },
    boss: { r: 42, hp: 34, pts: 4500 },
  };
  const cfg = spec[kind];
  const e: Enemy = {
    id: state.nextEntityId++,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: cfg.r,
    hp: cfg.hp,
    maxHp: cfg.hp,
    spawnTime: state.elapsedSec,
    shootTimer: kind === "boss" ? 0.9 : 1.4 + Math.random() * 0.9,
    points: cfg.pts,
  };
  state.enemies.push(e);
  return e;
}

export function firePlayerShot(state: GameState, silent = false): boolean {
  if (state.player.fireCooldown > 0) return false;
  const dx = state.player.aimX - state.player.x;
  const dy = state.player.aimY - state.player.y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = 780;
  state.projectiles.push({
    id: state.nextEntityId++,
    x: state.player.x + (dx / len) * 20,
    y: state.player.y + (dy / len) * 20,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    radius: 5.5,
    fromPlayer: true,
    life: 1.2,
  });
  state.player.fireCooldown = 0.13;
  state.telemetry.shotsFired += 1;
  state.telemetry.actionsCount += 1;
  if (!silent) synth.shoot();
  return true;
}

export function triggerDash(state: GameState, input: InputSnapshot, silent = false): boolean {
  if (state.player.dashCooldown > 0) return false;
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (dx === 0 && dy === 0) {
    dx = state.player.aimX - state.player.x;
    dy = state.player.aimY - state.player.y;
  }
  const len = Math.hypot(dx, dy) || 1;
  state.player.vx = (dx / len) * 840;
  state.player.vy = (dy / len) * 840;
  state.player.dashTimer = 0.17;
  state.player.invulnTimer = 0.28;
  state.player.dashCooldown = 1.05;
  state.telemetry.actionsCount += 1;
  addParticles(state, state.player.x, state.player.y, "#38e8ff", 14, 240);
  if (!silent) synth.dash();
  return true;
}

export function triggerOverdrive(state: GameState, silent = false): boolean {
  if (state.player.overdrive < 100) return false;
  state.player.overdrive = 0;
  state.telemetry.overdrivesUsed += 1;
  state.telemetry.actionsCount += 1;
  state.flashAlpha = 0.65;
  state.shakeMag = 14;
  state.hitstopTimer = 0.06;

  // Clear all enemy projectiles & blast all active enemies
  state.projectiles = state.projectiles.filter((p) => p.fromPlayer);
  for (const e of state.enemies) {
    const dmg = e.kind === "boss" ? 12 : 999;
    e.hp -= dmg;
    addParticles(state, e.x, e.y, "#00a8fc", 18, 320);
  }
  const defeated = state.enemies.filter((e) => e.hp <= 0);
  for (const d of defeated) {
    state.combo += 1;
    state.comboTimer = 4.0;
    state.telemetry.peakCombo = Math.max(state.telemetry.peakCombo, state.combo);
    state.telemetry.kills += 1;
    if (d.kind === "boss") state.telemetry.bossDefeated = true;
    const pts = d.points * comboMultiplier(state.combo);
    state.score += pts;
    addPopup(state, d.x, d.y, `+${pts}`, "#38e8ff");
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);
  addPopup(state, state.player.x, state.player.y - 32, "CLOUDBURST OVERDRIVE!", "#ffffff");
  if (!silent) synth.overdrive();
  return true;
}

function computeAttractBotInput(state: GameState): InputSnapshot {
  const target = state.enemies[0];
  const t = state.elapsedSec;
  const cx = state.width / 2 + Math.cos(t * 1.1) * 190;
  const cy = state.height / 2 + Math.sin(t * 1.5) * 120;
  return {
    left: state.player.x > cx + 18,
    right: state.player.x < cx - 18,
    up: state.player.y > cy + 18,
    down: state.player.y < cy - 18,
    firing: Boolean(target),
    aimX: target ? target.x : state.width / 2 + Math.cos(t * 2) * 150,
    aimY: target ? target.y : state.height / 2 + Math.sin(t * 2) * 150,
  };
}

export function stepGame(state: GameState, rawDt: number, rawInput: InputSnapshot, silent = false): void {
  if (state.phase === "summary") return;

  const dtBase = Math.min(0.05, Math.max(0.001, rawDt));
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dtBase);
    return;
  }

  const timeScale = state.slowMoTimer > 0 ? 0.42 : 1.0;
  if (state.slowMoTimer > 0) state.slowMoTimer = Math.max(0, state.slowMoTimer - dtBase);
  const dt = dtBase * timeScale;

  const input = state.phase === "attract" ? computeAttractBotInput(state) : rawInput;
  state.elapsedSec += dtBase;

  // Act progression for 60s Booth Pacing
  if (state.elapsedSec >= 42) {
    state.act = 3;
    if (!state.bossSpawned && state.phase === "playing") {
      state.bossSpawned = true;
      spawnEnemy(state, "boss");
      addPopup(state, state.width / 2, 120, "APEX OVERLORD INBOUND!", "#f43f5e");
      if (!silent) synth.bossAlert();
    }
  } else if (state.elapsedSec >= 20) {
    state.act = 2;
  } else {
    state.act = 1;
  }

  // Loop attract mode cleanly
  if (state.phase === "attract" && state.elapsedSec >= 25) {
    Object.assign(state, createGameState("attract"));
    return;
  }

  // End playing round at 60s
  if (state.phase === "playing" && state.elapsedSec >= state.durationSec) {
    state.phase = "summary";
    if (!silent) synth.fanfare();
    return;
  }

  // Timers & decay
  const p = state.player;
  p.aimX = input.aimX;
  p.aimY = input.aimY;
  p.dashCooldown = Math.max(0, p.dashCooldown - dtBase);
  p.dashTimer = Math.max(0, p.dashTimer - dtBase);
  p.invulnTimer = Math.max(0, p.invulnTimer - dtBase);
  p.fireCooldown = Math.max(0, p.fireCooldown - dtBase);
  state.shakeMag = Math.max(0, state.shakeMag - dtBase * 34);
  state.flashAlpha = Math.max(0, state.flashAlpha - dtBase * 2.1);

  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dtBase);
    if (state.comboTimer === 0) state.combo = 0;
  }

  // Player movement
  if (p.dashTimer <= 0) {
    const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(mx, my) || 1;
    const speed = 340;
    p.vx = mx !== 0 || my !== 0 ? (mx / len) * speed : p.vx * 0.72;
    p.vy = mx !== 0 || my !== 0 ? (my / len) * speed : p.vy * 0.72;
  }
  p.x = Math.max(22, Math.min(state.width - 22, p.x + p.vx * dt));
  p.y = Math.max(22, Math.min(state.height - 22, p.y + p.vy * dt));

  // Sample heatmap 3x/sec
  if (state.phase === "playing" && Math.floor(state.elapsedSec * 3) > state.telemetry.heatmapPoints.length) {
    state.telemetry.heatmapPoints.push({ x: Math.round(p.x), y: Math.round(p.y) });
  }

  if (input.firing) {
    firePlayerShot(state, silent || state.phase === "attract");
  }

  // Attract bot auto-overdrive
  if (state.phase === "attract" && p.overdrive >= 100) {
    triggerOverdrive(state, true);
  }

  // Enemy spawning
  const spawnInterval = state.act === 1 ? 1.05 : state.act === 2 ? 0.78 : 0.92;
  state.spawnAccum += dt;
  if (state.spawnAccum >= spawnInterval && state.enemies.length < 14) {
    state.spawnAccum = 0;
    const r = Math.random();
    const kind: EnemyKind =
      state.act === 1 ? "drone" : r < 0.48 ? "drone" : r < 0.76 ? "splitter" : "sniper";
    spawnEnemy(state, kind);
  }

  // Update enemies
  for (const e of state.enemies) {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (e.kind === "boss") {
      e.x = state.width / 2 + Math.sin(state.elapsedSec * 1.4) * 260;
      e.y = 92 + Math.cos(state.elapsedSec * 2.1) * 24;
      e.shootTimer -= dt;
      if (e.shootTimer <= 0) {
        e.shootTimer = 0.95;
        for (let k = -2; k <= 2; k++) {
          const baseAng = Math.atan2(dy, dx) + k * 0.24;
          state.projectiles.push({
            id: state.nextEntityId++,
            x: e.x,
            y: e.y + 20,
            vx: Math.cos(baseAng) * 260,
            vy: Math.sin(baseAng) * 260,
            radius: 7,
            fromPlayer: false,
            life: 3.4,
          });
        }
      }
    } else if (e.kind === "sniper") {
      const targetDist = 230;
      const move = dist > targetDist ? 115 : -50;
      e.x += (dx / dist) * move * dt;
      e.y += (dy / dist) * move * dt;
      e.shootTimer -= dt;
      if (e.shootTimer <= 0) {
        e.shootTimer = 1.65;
        state.projectiles.push({
          id: state.nextEntityId++,
          x: e.x,
          y: e.y,
          vx: (dx / dist) * 320,
          vy: (dy / dist) * 320,
          radius: 6,
          fromPlayer: false,
          life: 3.0,
        });
      }
    } else {
      const spd = e.kind === "drone" ? 145 : 112;
      e.x += (dx / dist) * spd * dt;
      e.y += (dy / dist) * spd * dt;
    }

    // Contact with player
    if (dist < e.radius + 15) {
      if (p.invulnTimer > 0) {
        // Clutch dodge through enemy!
        if (p.dashTimer > 0) {
          state.telemetry.clutchDodges += 1;
          state.score += 250;
          state.slowMoTimer = 0.22;
          p.overdrive = Math.min(100, p.overdrive + 14);
          addPopup(state, p.x, p.y - 24, "CLUTCH DODGE +250", "#38e8ff");
          if (!silent && state.phase === "playing") synth.clutch();
        }
      } else if (state.phase === "playing") {
        p.hp -= 1;
        p.invulnTimer = 1.1;
        state.combo = 0;
        state.shakeMag = 10;
        addParticles(state, p.x, p.y, "#f43f5e", 16, 260);
        if (!silent) synth.damage();
        if (p.hp <= 0) {
          state.phase = "summary";
          return;
        }
      }
    }
  }

  // Update projectiles & collisions
  const survivingProjs = [];
  for (const pr of state.projectiles) {
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;
    if (pr.life <= 0 || pr.x < -30 || pr.x > state.width + 30 || pr.y < -30 || pr.y > state.height + 30) {
      continue;
    }

    if (pr.fromPlayer) {
      let hit = false;
      for (const e of state.enemies) {
        if (Math.hypot(pr.x - e.x, pr.y - e.y) <= pr.radius + e.radius) {
          e.hp -= 1;
          hit = true;
          state.telemetry.shotsHit += 1;
          addParticles(state, pr.x, pr.y, "#38e8ff", 7, 170);
          if (e.hp <= 0) {
            state.combo += 1;
            state.comboTimer = 3.6;
            state.telemetry.peakCombo = Math.max(state.telemetry.peakCombo, state.combo);
            state.telemetry.kills += 1;
            const reactMs = Math.max(120, Math.min(2400, Math.round((state.elapsedSec - e.spawnTime) * 1000)));
            state.telemetry.reactionSamplesMs.push(reactMs);
            if (e.kind === "boss") state.telemetry.bossDefeated = true;
            const mult = comboMultiplier(state.combo);
            const pts = e.points * mult;
            state.score += pts;
            p.overdrive = Math.min(100, p.overdrive + (e.kind === "boss" ? 40 : 8));
            state.hitstopTimer = e.kind === "boss" ? 0.08 : 0.015;
            state.shakeMag = Math.max(state.shakeMag, e.kind === "boss" ? 16 : 4);
            addParticles(state, e.x, e.y, e.kind === "boss" ? "#f43f5e" : "#00a8fc", e.kind === "boss" ? 36 : 14, 280);
            addPopup(state, e.x, e.y - 10, `+${pts}${mult > 1 ? ` x${mult}` : ""}`, e.kind === "boss" ? "#fbbf24" : "#38e8ff");
            if (!silent && state.phase === "playing") synth.hit(state.combo);
          }
          break;
        }
      }
      if (!hit) survivingProjs.push(pr);
    } else {
      const d = Math.hypot(pr.x - p.x, pr.y - p.y);
      if (d <= pr.radius + 14) {
        if (p.invulnTimer > 0) {
          if (!pr.grazed) {
            pr.grazed = true;
            state.telemetry.clutchDodges += 1;
            state.score += 200;
            state.slowMoTimer = 0.2;
            p.overdrive = Math.min(100, p.overdrive + 12);
            addPopup(state, p.x, p.y - 24, "PHASE CLUTCH +200", "#38e8ff");
            if (!silent && state.phase === "playing") synth.clutch();
          }
          survivingProjs.push(pr);
        } else if (state.phase === "playing") {
          p.hp -= 1;
          p.invulnTimer = 1.0;
          state.combo = 0;
          state.shakeMag = 9;
          addParticles(state, p.x, p.y, "#f43f5e", 14, 220);
          if (!silent) synth.damage();
          if (p.hp <= 0) {
            state.phase = "summary";
            return;
          }
        }
      } else {
        survivingProjs.push(pr);
      }
    }
  }
  state.projectiles = survivingProjs;
  state.enemies = state.enemies.filter((e) => e.hp > 0);

  // Update particles & popups
  for (const pt of state.particles) {
    pt.x += pt.vx * dtBase;
    pt.y += pt.vy * dtBase;
    pt.life -= dtBase;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  for (const pop of state.popups) {
    pop.y -= 36 * dtBase;
    pop.life -= dtBase;
  }
  state.popups = state.popups.filter((pop) => pop.life > 0);
}
