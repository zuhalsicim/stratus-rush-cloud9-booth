import { describe, expect, it } from "vitest";
import { computeScoutingReport } from "../game/coach";
import {
  comboMultiplier,
  createGameState,
  firePlayerShot,
  spawnEnemy,
  stepGame,
  triggerDash,
  triggerOverdrive,
} from "../game/engine";

const idleInput = { up: false, down: false, left: false, right: false, firing: false, aimX: 600, aimY: 280 };

describe("STRATUS RUSH Game Engine", () => {
  it("scales combo multipliers cleanly up to SKYLINE x12", () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(3)).toBe(2);
    expect(comboMultiplier(7)).toBe(4);
    expect(comboMultiplier(14)).toBe(8);
    expect(comboMultiplier(24)).toBe(12);
  });

  it("fires player projectile and tracks shotsFired telemetry", () => {
    const s = createGameState("playing");
    expect(firePlayerShot(s, true)).toBe(true);
    expect(s.projectiles.length).toBe(1);
    expect(s.telemetry.shotsFired).toBe(1);
    // Cooldown prevents instant double-shot
    expect(firePlayerShot(s, true)).toBe(false);
  });

  it("triggers phase dash invulnerability and overdrive wave clear", () => {
    const s = createGameState("playing");
    expect(triggerDash(s, { ...idleInput, right: true }, true)).toBe(true);
    expect(s.player.invulnTimer).toBeGreaterThan(0);

    spawnEnemy(s, "drone");
    spawnEnemy(s, "splitter");
    s.player.overdrive = 100;
    expect(triggerOverdrive(s, true)).toBe(true);
    expect(s.enemies.length).toBe(0);
    expect(s.telemetry.kills).toBe(2);
    expect(s.score).toBeGreaterThan(0);
  });

  it("spawns Act 3 Apex Overlord boss at 42s and finishes round at 60s", () => {
    const s = createGameState("playing");
    s.elapsedSec = 41.98;
    stepGame(s, 0.04, idleInput, true);
    expect(s.act).toBe(3);
    expect(s.bossSpawned).toBe(true);
    expect(s.enemies.some((e) => e.kind === "boss")).toBe(true);

    s.elapsedSec = 59.98;
    stepGame(s, 0.04, idleInput, true);
    expect(s.phase).toBe("summary");

    const rep = computeScoutingReport(s);
    expect(["STRATUS PRO", "CHALLENGER", "DIAMOND", "PLATINUM", "CONTENDER"]).toContain(rep.rank);
    expect(rep.tips.length).toBe(3);
  });
});
