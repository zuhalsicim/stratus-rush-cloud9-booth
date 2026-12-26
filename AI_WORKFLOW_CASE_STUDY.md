# Best AI-Powered Workflow Story — Building STRATUS RUSH with JetBrains WebStorm & AI Agents

> **Primary Entry:** [STRATUS RUSH — Cloud9 × JetBrains Event Booth Arcade (Category 3)](https://github.com/zuhalsicim/stratus-rush-cloud9-booth)  
> **Live Playable Game:** https://stratus-rush-cloud9.sicimzuhal.workers.dev  
> **Recorded Gameplay Video (`v1.0.0`):** https://github.com/zuhalsicim/stratus-rush-cloud9-booth/releases/tag/v1.0.0

---

## 1. The Challenge: Building a Zero-Install 60-Second Esports Booth Game Under Tight Iteration Loops

Cloud9 event booths have a ruthless constraint: walk-up fans have **60 seconds**, zero patience for tutorials or downloads, and expect instant 60fps arcade polish with live leaderboards and esports coaching telemetry. Every minute spent on boilerplate audio engines, collision math debugging, or manual QA steals time from game feel and booth reliability.

## 2. Our JetBrains + AI-Powered Engineering Workflow

We structured our workflow around **JetBrains WebStorm** (tracked in `.idea/runConfigurations/`) paired with AI-assisted iteration across four tightly scoped loops:

| Build Phase | Human Design Decision | AI-Accelerated Execution | Verification Gate |
|---|---|---|---|
| **1. Core 60fps Engine (`src/game/engine.ts`)** | Fixed 3-act 60s booth arc (Act 1 Skirmish → Act 2 Crossfire → Act 3 Apex Overlord at `0:42`), Phase-Clutch slow-mo dodge (`SPACE`), and SKYLINE ×12 multiplier curve | Generated deterministic TypeScript game-loop architecture, typed entity pools, and vectorized projectile/hit-radius collision math | 4 deterministic **Vitest** unit tests run directly via JetBrains WebStorm Run Configuration (`Vitest — STRATUS RUSH Suite`) |
| **2. Zero-Asset Procedural Audio (`src/game/audio.ts`)** | 100% original IP (zero Riot/third-party assets) with punchy arcade audio feedback for booth kiosks | Synthesized a zero-dependency WebAudio oscillator/envelope engine (laser pulses, phase-dash whoosh, combo chimes, overdrive boom, boss shatter) | Audited in live Chrome DevTools with zero external audio fetches or copyright liabilities |
| **3. Autonomous Kiosk Attract Mode + AI Coach (`src/game/coach.ts`)** | Booth displays can never sit frozen on a static title screen; every run must end with shareable esports scouting feedback | Built an autonomous AI attract pilot that plays live behind the booth start overlay, plus a post-match tactical coach scoring Accuracy, Reaction Time (ms), Clutch Dodges, and APM + downloadable PNG Trophy Cards | Live end-to-end Chrome DevTools QA |
| **4. Live DevTools Bug Catch & Instant Fix** | Zero-lag start responsiveness when clicking **Start 60s Booth Run** | Live headless & interactive browser testing caught an 80ms React HUD overlay sync delay on click (`startMatch()` waited for the next `requestAnimationFrame` HUD tick); AI diagnosed the exact state boundary and applied a 4-line synchronous HUD flush | Verified frame-1 instant overlay dismissal + 0 console errors + GitHub Actions CI green |

## 3. Concrete Velocity & Quality Gains

- **Test-First Game Balance:** Instead of manually replaying 60-second runs to verify combo decay and Act 3 boss spawn timing at `t = 42s`, our JetBrains WebStorm Vitest configuration validates `stepSimulation()`, combo escalation (`x1 → x12`), Phase-Clutch slow-mo invulnerability, and boss spawn thresholds in **< 300ms**.
- **Zero-Friction Deployment:** Automated production Vite bundling + Cloudflare Workers edge delivery (`cacheTtl: 0` on HTML, immutable caching on hashed assets) with automated CI verification on every commit.
- **100% Original IP & Booth Readiness:** Every visual effect, synth sound, scoreboard rank tier, and PNG trophy card is procedurally generated in TypeScript/Canvas — zero external asset risk and instant booth load time.

## 4. Key Lesson Learned

AI agents shine brightest when paired with **JetBrains IDE structural refactoring + deterministic headless simulation tests**. Keeping game physics decoupled from React rendering in `src/game/engine.ts` let both WebStorm's TypeScript inspection and automated Vitest runs catch balance and timing regressions before a single pixel was deployed.
