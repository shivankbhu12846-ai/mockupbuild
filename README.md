# VIE Innovate – concept prototype

Concept prototype of an employee innovation platform for Vienna Airport, built by team **SkyShift** (Clara, Shivank, Mariella) at WU Vienna. It is **not** the official VIE platform; all people, ideas and startups are fictional.

## What is in it
- Entry portal with a decision tree (BV, Problem Box, challenge, idea collection), Problem Box, structured idea templates, @department tagging, AI writing helper (simulated), AI pre-screening (text similarity in the browser)
- Challenge page: topic, countdown, prominent "Submit your idea now!" call to action, project board with four stages (idea stage, feasibility check, PoC, done) and a posterchild
- Social features: profiles with skills and interests, connection suggestions, activity feed, upvotable solutions to problems, direct messages
- Pictures: photo upload or illustration for every idea
- "Did you know?" box with 18 historical examples of employee ideas that became breakthroughs
- German / English

## How data is stored
- **On Netlify** (`netlify/functions/api.mjs`): one shared database in Netlify Blobs, so every visitor sees the same entries.
- **Without the function** (e.g. opened as a file or via Netlify Drop): falls back to the browser's local storage.

There is no real login. Anyone can pick or create a profile, and messages are not private. Use demo content only.

## Deploy on Netlify
1. On Netlify, choose **Add new site → Import an existing project → GitHub** and pick this repository.
2. Keep the settings from `netlify.toml`: publish directory `site`, no build command.
3. Click **Deploy**. Blobs needs no extra setup.

## Local development
```bash
npm install
npm run dev            # serves site/ + the API on http://localhost:8888
python3 build.py       # rebuild site/index.html after editing src/ (needs @tabler/icons; set TABLER_DIR)
python3 test/e2e.py    # two-user browser test (needs Playwright)
```

Source lives in `src/`. `build.py` inlines the icons and the shared reducer into `site/index.html` and writes the function files.
