# 🏆 SUBMISSION GUIDE — Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 (Deadline: Jan 12, 2027)

**Prize Target**: **$6,000 Cash (1st) / $2,000 Cash (2nd)** + **GDC 2027 Flight & Hotel** + **$1,000 Bonus Cash (*Best AI-Powered Workflow Story*)**  
**Devpost URL**: https://cloud9.devpost.com/  
**Category**: **Category 3 — Event Mini Game** (+ opt-in to the **$1,000 Bonus AI Workflow Story**!)

---

## ⚠️ MANDATORY JETBRAINS TOOL REQUIREMENT (DO THIS BEFORE SUBMITTING!)

Cloud9 x JetBrains rules **require** using at least one JetBrains tool (WebStorm, Rider, IntelliJ, JetBrains Air, or Junie):
1. Download **JetBrains WebStorm** (100% FREE for non-commercial use at https://www.jetbrains.com/webstorm/).
2. Open `03-cloud9-booth-arcade` directly in **WebStorm** (the `.idea/runConfigurations/` we created will appear automatically in the top toolbar!).
3. Run **`Test Game Engine (Vitest)`** and **`Run STRATUS RUSH (Dev Kiosk)`** inside WebStorm, and optionally use **JetBrains AI Assistant / Junie** to add one personal polish tweak (e.g. a custom Cloud9 shoutout banner or extra power-up) and commit it to git!
4. Capture 1–2 screenshots of WebStorm running the tests & your AI workflow — **this also qualifies you for the extra $1,000 Cash Bonus (*Best AI-Powered Workflow Story*)**!

---

## 10-Minute Launch & Deploy Checklist

1. **Push to GitHub (Public, MIT Licensed)**:
   ```powershell
   cd "c:\Users\7600X PC\Downloads\TheUltimateGamingSetup\03-cloud9-booth-arcade"
   git init; git add .; git commit -m "feat: STRATUS RUSH Cloud9 x JetBrains Event Booth Mini Game"
   gh repo create stratus-rush-cloud9-booth --public --source=. --push
   ```
2. **Deploy Live Static URL (Free, 30 Seconds)**:
   - Connect repo to **Cloudflare Pages** or **Vercel** or **GitHub Pages** (`Build command: npm run build`, `Output dir: dist`).
   - Now judges can play STRATUS RUSH directly in their browser with 1 click!
3. **Record 2.5-Minute Demo Video (YouTube Public/Unlisted)**:
   - **0:00–0:25**: Show the Kiosk Attract Mode with the autonomous AI pilot running live! Explain how fans walk up to a Cloud9 booth and understand the game in 3 seconds.
   - **0:25–1:30**: Play a live 60-second run (show Phase Dash slow-mo clutch dodge, x4/x8 combo pops, Cloudburst Overdrive `E`, and the 0:42 Apex Overlord boss!).
   - **1:30–2:00**: Show the Post-Match Esports Scouting Report, AI Coach feedback, posting your 3-letter tag to the Booth Leaderboard, and clicking **Download Trophy Card (.png)**!
   - **2:00–2:30**: Switch briefly to **JetBrains WebStorm** showing the Vitest Game Engine tests passing green + how JetBrains tools accelerated your build!
