# TrueFalse: handoff (3 Dec 2026)

Everything below is on `main`. Due: **Dec 3, 11:59 pm**.

## Links

| What | Where |
|---|---|
| Live app | https://arushish5-cyber.github.io/truefalse |
| 3D explainer | https://arushish5-cyber.github.io/truefalse/how-it-works-3d.html |
| Web slides | https://arushish5-cyber.github.io/truefalse/slides/ |
| **Everything in one place (Drive folder)** | https://drive.google.com/drive/folders/1oJoBerG0fn72Q3IYOtAzUOEq5Zw95nym |
| Class slides (Google, final) | https://docs.google.com/presentation/d/1imk_yW0lA4_oVoTkPrRT184Cf7MqPYX2-1XnMJHTgdU/edit |
| Report (Google, final, 5 pages) | https://docs.google.com/document/d/1caBuJJ1nQi7sY0dHZPCFZfRTxusE1c40ESMzVX7R91o/edit |
| Report PDF and slides in the repo | `docs/submission/` |
| Demo photo (10% brain forward) | `web/public/demo-kit/forward-screenshot.png` (also at `/truefalse/demo-kit/forward-screenshot.png` on the site) |

## Demo plan (about 3 minutes)

1. Open the live app. Point out it installs like an app (Add to Home Screen).
2. **Instant examples.** These are real answers the live checker gave earlier, saved because the free server is slow. All three cite on-topic sources:
   - Type: `Bananas are slightly radioactive.` → **True** (Banana equivalent dose, Potassium-40)
   - Type: `Eating carrots helps you see in the dark.` → **Misleading** (Carrot, common misconceptions)
   - Tap **Upload** and pick `forward-screenshot.png` (a forward saying we only use 10% of our brain) → **False** (a paper on the ten-percent myth)
   - Or tap any of them under "Try one (instant answer)" on the home page.
3. **One live check.** Type something new and say: "A new claim takes about 40 to 70 seconds on our free server." Talk while it runs.
4. Show the **Quiz** tab (true-or-false game, no AI, instant) and the **For you** tab (myth busters and real fact-checker articles).
5. Optional: open the 3D explainer and press **Play the tour**.

Don't let the whole class check new messages at the same moment. One free server handles them all, and 5 at once took 1 to 3 minutes today.

Before presenting, open the app once so the server is awake (it sleeps after about 15 minutes idle and then takes about 50 s to wake).

## Honest answers to likely questions

- **"Why not just ask ChatGPT?"** For famous myths, ChatGPT and Gemini are as accurate as we are, with sources. We don't claim to be more accurate (no big accuracy test yet). We differ on four things:
  - No question to type: forward the screenshot, voice note or video.
  - A reply that's ready to send back to the group, in your language.
  - Rules enforced by code: no source means Unverified, and links can't be made up.
  - The same answer for the same claim for 7 days.
- **Cost:** about 30,000 tokens per new check, roughly $0.30 on top paid models (estimate). Free on Gemini's free tier, capped at 100 checks a day.
- **Speed:** about 10 to 15 s for a repeat, about 40 s for a new claim, plus about 50 s if the server was asleep.
- **Is the Gemini key working?** Yes. The live checks today returned AI-written answers with sources.

## What's left (yours)

- [ ] **Report:** add team names and "who did what" (marked with brackets in the Google Doc).
- [ ] **Report:** one line still says chatbots "often give no sources". Soften it to match the slides ("chatbots can answer well, with sources, if you think to ask"). Edit it in the Google Doc.
- [ ] **Re-export the report PDF** after those edits and replace `docs/submission/TrueFalse-report.pdf`.
- [ ] **Drive cleanup:** submit only what's in the "TrueFalse – Final Submission (CS-152)" folder. Outside it, delete the old copies:
  - report: original, simple, v3, both "OLD DRAFT" v4 files
  - slides: v1, v2, v3, v4, and "OLD – slides v5 – delete"
- [ ] **Submit** the slides, the report and the repo link.

## What's left (after the deadline, optional)

- **Speed and token fixes** (on the slides as "the real plan", none built yet):
  - send the saved reply for repeats
  - stop searching early
  - verdict first
  - smaller models for the easy steps
  - trim the evidence and use prompt caching for the judges
- **Accuracy test:** the eval harness exists (`backend/eval`), but it needs an Anthropic key, or the judge settings in `.env` switched to Gemini, before it can run. The 68 claim labels should be reviewed by a second person first.
- **Security alerts:** GitHub shows 2 (1 critical, 1 moderate). Dependabot has update branches ready.
- **Backend cleanup:** the `/api/ai-check` endpoint and `backend/app/ai_detect` are no longer used by the app and can be removed.
- **Old backup branch:** `backup/main-with-claude-trailers` (local only) holds the history from before the cleanup. Delete it once you're sure you don't need it.

## Done today

- **3D explainer:** pastel redesign, live on the site; the 2D page was removed.
- **Slides (final):**
  - honest "Why not just ask ChatGPT?"
  - token burn with a worked example
  - latency with measured times
  - concrete fix plans with estimates
  - overclaims removed
- **Report v4 FINAL:** 5 pages, simple words.
- **App:**
  - Quiz tab
  - instant demo answers (bananas, carrots, brain photo)
  - all 413 backend tests pass; CI and the Pages build pass
- **Git history:** cleaned, so the repo shows a single contributor.
