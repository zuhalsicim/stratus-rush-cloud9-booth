import React, { useEffect, useRef, useState } from "react";
import { Award, Download, Flame, Monitor, Play, RotateCcw, Shield, Trophy, Volume2, VolumeX, Zap } from "lucide-react";
import { synth } from "./game/audio";
import { computeScoutingReport, loadLeaderboard, saveLeaderboardScore } from "./game/coach";
import {
  ARENA_H,
  ARENA_W,
  comboMultiplier,
  createGameState,
  stepGame,
  triggerDash,
  triggerOverdrive,
} from "./game/engine";
import type { GameState, InputSnapshot, LeaderboardEntry, ScoutingReport } from "./game/types";

function drawArena(ctx: CanvasRenderingContext2D, state: GameState): void {
  const { width: w, height: h, player: p } = state;
  ctx.save();
  if (state.shakeMag > 0.3) {
    ctx.translate((Math.random() - 0.5) * state.shakeMag, (Math.random() - 0.5) * state.shakeMag);
  }

  // Deep stadium background
  const bg = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.7);
  bg.addColorStop(0, "#091833");
  bg.addColorStop(1, "#030711");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Perspective cyber grid
  ctx.strokeStyle = "rgba(0, 168, 252, 0.1)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Center emblem ring
  ctx.strokeStyle = state.act === 3 ? "rgba(244, 63, 94, 0.28)" : "rgba(56, 232, 255, 0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 110, 0, Math.PI * 2);
  ctx.stroke();

  // Particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Enemies
  for (const e of state.enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.kind === "boss") {
      ctx.fillStyle = "#f43f5e";
      ctx.shadowColor = "#f43f5e";
      ctx.shadowBlur = 22;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + state.elapsedSec;
        const rx = Math.cos(a) * e.radius;
        const ry = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      // Boss HP bar
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-46, -e.radius - 16, 92, 7);
      ctx.fillStyle = "#fb7185";
      ctx.fillRect(-46, -e.radius - 16, 92 * Math.max(0, e.hp / e.maxHp), 7);
    } else {
      const col = e.kind === "drone" ? "#fb923c" : e.kind === "splitter" ? "#c084fc" : "#f43f5e";
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#040914";
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Projectiles
  for (const pr of state.projectiles) {
    ctx.fillStyle = pr.fromPlayer ? "#38e8ff" : "#fb7185";
    ctx.shadowColor = pr.fromPlayer ? "#00a8fc" : "#f43f5e";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Player STRATUS-9 ship
  const ang = Math.atan2(p.aimY - p.y, p.aimX - p.x);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ang);
  ctx.fillStyle = p.invulnTimer > 0 ? "#ffffff" : "#38e8ff";
  ctx.shadowColor = "#00a8fc";
  ctx.shadowBlur = p.dashTimer > 0 ? 28 : 16;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-14, -12);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-14, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crosshair
  if (state.phase === "playing") {
    ctx.strokeStyle = "rgba(56, 232, 255, 0.85)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.aimX, p.aimY, 11, 0, Math.PI * 2);
    ctx.moveTo(p.aimX - 16, p.aimY);
    ctx.lineTo(p.aimX + 16, p.aimY);
    ctx.moveTo(p.aimX, p.aimY - 16);
    ctx.lineTo(p.aimX, p.aimY + 16);
    ctx.stroke();
  }

  // Floating score popups
  ctx.font = "700 14px 'JetBrains Mono', monospace";
  ctx.textAlign = "center";
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  // Overdrive flash
  if (state.flashAlpha > 0.01) {
    ctx.fillStyle = `rgba(56, 232, 255, ${state.flashAlpha})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

export default function App() {
  const isSpectator = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("spectator") === "1";
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(createGameState("attract"));
  const inputRef = useRef<InputSnapshot>({
    up: false,
    down: false,
    left: false,
    right: false,
    firing: false,
    aimX: ARENA_W / 2 + 120,
    aimY: ARENA_H / 2,
  });

  const [hud, setHud] = useState({
    phase: "attract" as GameState["phase"],
    score: 0,
    combo: 0,
    hp: 5,
    overdrive: 30,
    timeLeft: 60,
    act: 1,
  });
  const [muted, setMuted] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [tag, setTag] = useState("PRO");
  const [savedScore, setSavedScore] = useState(false);
  const [report, setReport] = useState<ScoutingReport | null>(null);

  // Sync offline local booth leaderboard live across dual monitors (no Wi-Fi required)
  useEffect(() => {
    const syncBoard = () => setLeaderboard(loadLeaderboard());
    window.addEventListener("storage", syncBoard);
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel("stratus-rush-booth-board");
      bc.onmessage = syncBoard;
    }
    const poll = isSpectator ? window.setInterval(syncBoard, 1500) : 0;
    return () => {
      window.removeEventListener("storage", syncBoard);
      if (bc) bc.close();
      if (poll) window.clearInterval(poll);
    };
  }, [isSpectator]);

  const startMatch = () => {
    stateRef.current = createGameState("playing");
    setHud({ phase: "playing", score: 0, combo: 0, hp: 5, overdrive: 30, timeLeft: 60, act: 1 });
    setReport(null);
    setSavedScore(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (stateRef.current.phase === "attract" && (k === " " || k === "enter")) {
        e.preventDefault();
        startMatch();
        return;
      }
      if (k === "w" || k === "arrowup") inputRef.current.up = true;
      if (k === "s" || k === "arrowdown") inputRef.current.down = true;
      if (k === "a" || k === "arrowleft") inputRef.current.left = true;
      if (k === "d" || k === "arrowright") inputRef.current.right = true;
      if (k === " " || k === "shift") {
        e.preventDefault();
        if (stateRef.current.phase === "playing") triggerDash(stateRef.current, inputRef.current);
      }
      if (k === "e" || k === "q") {
        if (stateRef.current.phase === "playing") triggerOverdrive(stateRef.current);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") inputRef.current.up = false;
      if (k === "s" || k === "arrowdown") inputRef.current.down = false;
      if (k === "a" || k === "arrowleft") inputRef.current.left = false;
      if (k === "d" || k === "arrowright") inputRef.current.right = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    let animId = 0;
    let lastTs = performance.now();
    let hudTick = 0;

    const loop = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      // Optional Gamepad API support for physical Cloud9 booth controllers
      const gp = navigator.getGamepads ? navigator.getGamepads()[0] : null;
      if (gp && stateRef.current.phase === "playing") {
        inputRef.current.left = gp.axes[0] < -0.25;
        inputRef.current.right = gp.axes[0] > 0.25;
        inputRef.current.up = gp.axes[1] < -0.25;
        inputRef.current.down = gp.axes[1] > 0.25;
        if (Math.abs(gp.axes[2]) > 0.2 || Math.abs(gp.axes[3]) > 0.2) {
          inputRef.current.aimX = stateRef.current.player.x + gp.axes[2] * 180;
          inputRef.current.aimY = stateRef.current.player.y + gp.axes[3] * 180;
          inputRef.current.firing = true;
        }
        if (gp.buttons[0]?.pressed || gp.buttons[4]?.pressed) triggerDash(stateRef.current, inputRef.current);
        if (gp.buttons[3]?.pressed || gp.buttons[5]?.pressed) triggerOverdrive(stateRef.current);
      }

      const prevPhase = stateRef.current.phase;
      stepGame(stateRef.current, dt, inputRef.current);
      if (prevPhase === "playing" && stateRef.current.phase === "summary") {
        setReport(computeScoutingReport(stateRef.current));
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) drawArena(ctx, stateRef.current);
      }

      hudTick += dt;
      if (hudTick >= 0.08 || prevPhase !== stateRef.current.phase) {
        hudTick = 0;
        const s = stateRef.current;
        setHud({
          phase: s.phase,
          score: s.score,
          combo: s.combo,
          hp: s.player.hp,
          overdrive: Math.round(s.player.overdrive),
          timeLeft: Math.max(0, Math.ceil(s.durationSec - s.elapsedSec)),
          act: s.act,
        });
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    inputRef.current.aimX = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    inputRef.current.aimY = ((e.clientY - rect.top) / rect.height) * ARENA_H;
  };

  const handleSaveLeaderboard = () => {
    if (!report || savedScore) return;
    const cleanTag = (tag.toUpperCase().replace(/[^A-Z0-9]/g, "") || "C9F").slice(0, 3);
    const updated = saveLeaderboardScore({
      tag: cleanTag,
      score: stateRef.current.score,
      rank: report.rank,
      accuracy: report.accuracyPct,
      peakCombo: stateRef.current.telemetry.peakCombo,
      bossClear: stateRef.current.telemetry.bossDefeated,
      ts: Date.now(),
    });
    setLeaderboard(updated);
    setSavedScore(true);
    if (typeof BroadcastChannel !== "undefined") {
      const bc = new BroadcastChannel("stratus-rush-booth-board");
      bc.postMessage({ type: "score_updated", ts: Date.now() });
      bc.close();
    }
  };

  const downloadTrophyCard = () => {
    if (!report) return;
    const c = document.createElement("canvas");
    c.width = 720;
    c.height = 400;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 720, 400);
    g.addColorStop(0, "#040914");
    g.addColorStop(1, "#003966");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 720, 400);
    ctx.strokeStyle = "#38e8ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 696, 376);
    ctx.fillStyle = "#38e8ff";
    ctx.font = "bold 20px monospace";
    ctx.fillText("STRATUS RUSH · CLOUD9 x JETBRAINS BOOTH TROPHY CARD", 36, 56);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px sans-serif";
    ctx.fillText(`${tag.toUpperCase().slice(0, 3) || "PRO"}  ·  ${stateRef.current.score.toLocaleString()} PTS`, 36, 132);
    ctx.fillStyle = report.rankColor;
    ctx.font = "bold 26px monospace";
    ctx.fillText(`RANK: ${report.rank} (${report.archetype})`, 36, 180);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "18px monospace";
    ctx.fillText(`Accuracy: ${report.accuracyPct}%   |   Reaction: ${report.avgReactionMs}ms   |   Peak Combo: x${comboMultiplier(stateRef.current.telemetry.peakCombo)}`, 36, 238);
    ctx.fillText(`Clutch Dodges: ${stateRef.current.telemetry.clutchDodges}   |   Boss Eliminated: ${stateRef.current.telemetry.bossDefeated ? "YES" : "NO"}`, 36, 272);
    ctx.fillStyle = "#7dd3fc";
    ctx.font = "15px sans-serif";
    ctx.fillText(`AI Coach: ${report.tips[0] || ""}`, 36, 336);
    const a = document.createElement("a");
    a.download = `stratus-rush-${tag || "pro"}-${stateRef.current.score}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  };

  if (isSpectator) {
    return (
      <div className="shell" style={{ maxWidth: 1180, paddingTop: 28 }}>
        <header className="topbar" style={{ marginBottom: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 52, height: 52, borderRadius: 12, background: "linear-gradient(135deg,#0082d4,#38e8ff)", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 22, color: "#02101d" }}>
              C9
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 28 }}>STRATUS RUSH — LIVE BOOTH SPECTATOR BOARD</h1>
                <span className="pill">100% OFFLINE DUAL-MONITOR SYNC · ZERO WI-FI</span>
              </div>
              <div style={{ fontSize: 14, color: "var(--muted)", marginTop: 3 }}>
                Cloud9 × JetBrains Event Booth Display · Auto-updates instantly via localStorage + BroadcastChannel
              </div>
            </div>
          </div>
          <a className="btn btn-c9" href={window.location.pathname} style={{ textDecoration: "none" }}>
            <Play size={15} /> Back to Kiosk Arena
          </a>
        </header>
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: "grid", gap: 12 }}>
            {leaderboard.map((row, idx) => (
              <div
                key={`spec-${row.tag}-${row.ts}`}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "16px 20px",
                  borderRadius: 12,
                  background: idx === 0 ? "rgba(0,168,252,0.22)" : "var(--panel-2)",
                  border: `1.5px solid ${idx === 0 ? "var(--c9)" : "var(--border)"}`,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  <span className="mono" style={{ fontSize: 28, fontWeight: 900, color: idx === 0 ? "var(--gold)" : "var(--cyan)", width: 52 }}>
                    #{idx + 1}
                  </span>
                  <div>
                    <div className="mono" style={{ fontSize: 24, fontWeight: 900, color: "#fff" }}>{row.tag}</div>
                    <div style={{ fontSize: 13.5, color: "var(--muted)" }}>
                      {row.rank} · {row.accuracy}% Flick Accuracy · Peak Combo x{comboMultiplier(row.peakCombo)} {row.bossClear ? "· APEX BOSS CLEARED ★" : ""}
                    </div>
                  </div>
                </div>
                <strong className="mono" style={{ fontSize: 30, color: "var(--gold)" }}>{row.score.toLocaleString()} PTS</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: "linear-gradient(135deg,#0082d4,#38e8ff)", display: "grid", placeItems: "center", fontWeight: 900, color: "#02101d" }}>
            C9
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
              <h1 style={{ margin: 0, fontSize: 19 }}>STRATUS RUSH — Sky&apos;s The Limit Booth Blitz</h1>
              <span className="pill">Cloud9 x JetBrains Category 3 · Event Mini Game</span>
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>
              60-Second Booth Arcade · Original IP · Procedural WebAudio · Gamepad + Keyboard/Mouse · Live Esports Telemetry Coach
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="btn"
            title="Open live offline leaderboard on a 2nd booth monitor (zero Wi-Fi required)"
            onClick={() => window.open(`${window.location.pathname}?spectator=1`, "_blank", "noopener")}
          >
            <Monitor size={15} /> 2nd Monitor Board
          </button>
          <button
            className="btn"
            onClick={() => {
              synth.muted = !muted;
              setMuted(!muted);
            }}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />} {muted ? "Muted" : "Synth Audio"}
          </button>
          <button className="btn btn-c9" onClick={startMatch}>
            <Play size={15} /> {hud.phase === "playing" ? "Restart Run" : "Start 60s Booth Run"}
          </button>
        </div>
      </header>

      <div className="arena-layout">
        <div>
          {/* Live Esports HUD */}
          <div className="hud-bar">
            <div className="hud-cell">
              <div style={{ fontSize: 11, color: "var(--muted)" }}>SCORE</div>
              <div className="mono" style={{ fontSize: 21, fontWeight: 800, color: "var(--cyan)" }}>{hud.score.toLocaleString()}</div>
            </div>
            <div className="hud-cell">
              <div style={{ fontSize: 11, color: "var(--muted)" }}>COMBO MULT</div>
              <div className="mono" style={{ fontSize: 21, fontWeight: 800, color: "var(--gold)" }}>
                x{comboMultiplier(hud.combo)} <span style={{ fontSize: 12, color: "var(--muted)" }}>({hud.combo})</span>
              </div>
            </div>
            <div className="hud-cell">
              <div style={{ fontSize: 11, color: "var(--muted)" }}>BOOTH CLOCK</div>
              <div className="mono" style={{ fontSize: 21, fontWeight: 800, color: hud.timeLeft <= 15 ? "var(--rose)" : "#fff" }}>
                0:{String(hud.timeLeft).padStart(2, "0")} <span style={{ fontSize: 11 }}>ACT {hud.act}</span>
              </div>
            </div>
            <div className="hud-cell">
              <div style={{ fontSize: 11, color: "var(--muted)" }}>SHIELD HP</div>
              <div style={{ fontSize: 18, marginTop: 2, color: "#38e8ff" }}>{"◆".repeat(Math.max(0, hud.hp))}{"◇".repeat(Math.max(0, 5 - hud.hp))}</div>
            </div>
            <div className="hud-cell">
              <div style={{ fontSize: 11, color: "var(--muted)" }}>OVERDRIVE (E)</div>
              <div className="mono" style={{ fontSize: 19, fontWeight: 800, color: hud.overdrive >= 100 ? "#34d399" : "#fff" }}>
                {hud.overdrive}% {hud.overdrive >= 100 ? "READY!" : ""}
              </div>
            </div>
          </div>

          {/* 60fps Canvas Arena */}
          <div className="stage-wrap">
            <canvas
              ref={canvasRef}
              width={ARENA_W}
              height={ARENA_H}
              style={{ width: "100%", display: "block", cursor: hud.phase === "playing" ? "crosshair" : "pointer" }}
              onMouseMove={handleMouseMove}
              onMouseDown={(e) => {
                if (hud.phase === "attract") {
                  startMatch();
                  return;
                }
                if (e.button === 2) {
                  triggerDash(stateRef.current, inputRef.current);
                } else {
                  inputRef.current.firing = true;
                }
              }}
              onMouseUp={() => {
                inputRef.current.firing = false;
              }}
              onContextMenu={(e) => e.preventDefault()}
            />

            {hud.phase === "attract" && (
              <div className="overlay">
                <span className="pill" style={{ marginBottom: 12 }}>KIOSK ATTRACT MODE · LIVE AI DEMO PILOT</span>
                <h2 style={{ fontSize: 40, margin: "0 0 8px", letterSpacing: "-0.03em", textShadow: "0 0 28px rgba(0,168,252,0.8)" }}>
                  STRATUS RUSH
                </h2>
                <p style={{ maxWidth: 520, color: "#cbd5e1", margin: "0 0 20px", lineHeight: 1.55 }}>
                  Survive 60 seconds of escalating waves, phase-clutch enemy plasma for slow-mo Overdrive, and take down the <strong>Apex Overlord</strong> at 0:42 to claim the #1 Cloud9 Booth rank!
                </p>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginBottom: 22, fontSize: 12.5, color: "#93c5fd" }} className="mono">
                  <span>[WASD] Move</span>
                  <span>[Mouse / Left-Click] Aim &amp; Fire</span>
                  <span>[SPACE / Right-Click] Phase Dash</span>
                  <span>[E] Cloudburst Overdrive</span>
                </div>
                <button className="btn btn-c9" style={{ fontSize: 16, padding: "13px 28px" }} onClick={startMatch}>
                  <Play size={18} /> PRESS SPACE OR CLICK TO PLAY
                </button>
              </div>
            )}

            {hud.phase === "summary" && report && (
              <div className="overlay" style={{ overflowY: "auto" }}>
                <span className="pill" style={{ marginBottom: 8 }}>POST-MATCH ESPORTS SCOUTING REPORT</span>
                <div style={{ fontSize: 34, fontWeight: 900, color: report.rankColor }}>{report.rank}</div>
                <div className="mono" style={{ fontSize: 22, margin: "4px 0 10px" }}>
                  {stateRef.current.score.toLocaleString()} PTS · {report.archetype}
                </div>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", marginBottom: 14, fontSize: 13 }} className="mono">
                  <span>Accuracy: <strong>{report.accuracyPct}%</strong></span>
                  <span>Avg Reaction: <strong>{report.avgReactionMs}ms</strong></span>
                  <span>Clutch Dodges: <strong>{stateRef.current.telemetry.clutchDodges}</strong></span>
                  <span>APM: <strong>{report.apm}</strong></span>
                </div>
                <div style={{ maxWidth: 580, textAlign: "left", background: "rgba(10,20,38,0.92)", border: "1px solid var(--border)", borderRadius: 12, padding: 12, marginBottom: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: "var(--cyan)", marginBottom: 6 }}>AI TACTICAL COACH FEEDBACK</div>
                  {report.tips.map((tip, idx) => (
                    <div key={idx} style={{ fontSize: 12.5, color: "#e2e8f0", marginBottom: 4 }}>• {tip}</div>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", justifyContent: "center" }}>
                  <input
                    value={tag}
                    onChange={(e) => setTag(e.target.value.toUpperCase().slice(0, 3))}
                    maxLength={3}
                    className="mono"
                    style={{ width: 78, textAlign: "center", padding: "9px", borderRadius: 8, background: "#050b16", border: "1px solid var(--c9)", color: "#fff", fontWeight: 800, fontSize: 16 }}
                  />
                  <button className="btn btn-c9" disabled={savedScore} onClick={handleSaveLeaderboard}>
                    <Trophy size={15} /> {savedScore ? "Posted to Booth Board!" : "Post Score"}
                  </button>
                  <button className="btn" onClick={downloadTrophyCard}>
                    <Download size={15} /> Download Trophy Card (.png)
                  </button>
                  <button className="btn" onClick={startMatch}>
                    <RotateCcw size={15} /> Play Again
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Booth Leaderboard & Controls Rail */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="card">
            <h2 style={{ margin: "0 0 10px", fontSize: 15, display: "flex", alignItems: "center", gap: 7 }}>
              <Trophy size={16} color="#fbbf24" /> Live Cloud9 Booth Leaderboard
            </h2>
            <div style={{ display: "grid", gap: 7 }}>
              {leaderboard.map((row, idx) => (
                <div
                  key={`${row.tag}-${row.ts}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 10px",
                    borderRadius: 9,
                    background: idx === 0 ? "rgba(0,168,252,0.16)" : "var(--panel-2)",
                    border: `1px solid ${idx === 0 ? "var(--c9)" : "var(--border)"}`,
                  }}
                >
                  <div>
                    <span className="mono" style={{ fontWeight: 800, color: idx === 0 ? "var(--cyan)" : "#fff" }}>
                      #{idx + 1} {row.tag}
                    </span>
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>
                      {row.rank} · {row.accuracy}% acc {row.bossClear ? "· BOSS ★" : ""}
                    </div>
                  </div>
                  <strong className="mono" style={{ fontSize: 14, color: "var(--gold)" }}>{row.score.toLocaleString()}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ margin: "0 0 8px", fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}>
              <Zap size={15} color="#38e8ff" /> Booth Mechanics Guide
            </h3>
            <div style={{ fontSize: 12.5, color: "var(--muted)", display: "grid", gap: 7, lineHeight: 1.45 }}>
              <div><strong style={{ color: "#fff" }}><Flame size={12} /> Combo Multiplier:</strong> Chain kills within 3.6s to scale x2 → x4 → x8 → SKYLINE x12!</div>
              <div><strong style={{ color: "#fff" }}><Shield size={12} /> Phase Clutch:</strong> Press SPACE to dash straight through enemy orbs for slow-mo + bonus Overdrive!</div>
              <div><strong style={{ color: "#fff" }}><Award size={12} /> Act 3 Boss (0:42):</strong> Unleash E (Cloudburst Overdrive) to shatter the Apex Overlord and earn a downloadable PNG Trophy Card!</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
