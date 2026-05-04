# Submission Writeup — Weekly Tech Check-In App

## Tutorial (1–2 paragraphs)

The Weekly Tech Check-In is a single-page web app for the Innovation team to capture weekly status updates and emerging-tech evaluations. Employees fill out a form covering their name, team, accomplishments, upcoming goals, blockers, and any new tools or AI products they evaluated that week (with description, link, and 1–5 star rating). Submissions land in a Firestore database in real time and surface on a dashboard with stats, search, team filter, and CSV/JSON export. The whole stack is vanilla HTML, CSS, and JavaScript — no build step — so it runs locally by just opening `index.html` and deploys to GitHub Pages with no config.

To use it: pick the **Submit Check-In** tab, fill in the required fields, optionally add as many tech evaluations as needed, and submit. The app jumps to the **Dashboard** tab where every submission shows up as an expandable card with summary stats at the top. Click any card to expand the full details. Use the search bar to filter across names, teams, and tool names; switch sort order; or export the full dataset with one click. The header pill shows whether you're connected to Firebase (green) or running in Local Mode (amber). See `README.md` for the 5-minute Firebase setup that flips it to multi-user mode.

> **Loom video:** *(Record a 2–3 minute walkthrough showing form submission, dashboard, expand/collapse, search, and export. Replace this line with your Loom URL before submitting.)*

---

## AI Tools Used

- **Claude (Opus 4.7)** via Claude.ai — primary code generation, architecture, and design
- **Browser DevTools** — manual testing of Firestore reads/writes (not strictly an AI tool, but the workflow used Claude to interpret error logs)

---

## AI Prompts Used

Below are the actual prompts (or close paraphrases) used during the build, in order. Each block notes how Claude's output influenced the final code.

### 1. Initial scoping & architecture
> *"I need to build a small internal web app that collects weekly check-ins from employees: name, team, accomplishments, goals, blockers, and a list of tech they evaluated (name, description, link, 1–5 rating). It needs to persist data across users, run on GitHub Pages (so static only), be free to host, and eventually open in VS Code locally. Recommend a stack and tell me what to avoid."*

**Impact:** Claude recommended vanilla JS + Firebase Firestore over heavier options (React + Supabase, Next.js, etc.) because of the static-hosting constraint and the "no build step" goal. It also flagged that GitHub Pages can't run a backend, which ruled out using SQLite directly. This shaped the entire architecture.

### 2. Storage abstraction
> *"Write a JavaScript Storage module that uses Firebase Firestore if a config is present, but falls back to localStorage if Firebase isn't initialized. Same async interface either way: `getAll()`, `add(entry)`, `remove(id)`, `onChange(cb)`. I want to be able to demo locally without setting up Firebase first."*

**Impact:** Produced the `Storage` adapter in `app.js`. The fallback design meant the app is testable in 0 seconds (open the HTML) and upgradeable to multi-user with a 5-minute config swap. Without this, demoing would have required Firebase setup as a prerequisite.

### 3. UI / form scaffolding
> *"Build a Tailwind-styled form for these fields: name, team, week-of date, accomplishments (textarea), goals (textarea), challenges (textarea), and a dynamic list of 'tech evaluated' rows where each row has name, description, link, and a 1–5 star rating component. Stars should be clickable and accessible. Use Inter font and a clean indigo/purple gradient accent."*

**Impact:** Generated the form layout and the click-to-rate star component. I had Claude iterate twice — once to add `aria-label`s for accessibility, once to make the "remove tech row" button less prominent (originally it was a destructive red button; we softened it to a slate-to-red hover transition).

### 4. Dashboard cards
> *"Render each submission as an expandable card. Collapsed view: avatar with initials, name, team chip, week-of date, one-line accomplishment preview, and a chip showing how many tools were evaluated. Expanded view: full accomplishments, goals, challenges, and a grid of tech cards each showing the star rating. Include a delete button with confirm."*

**Impact:** This produced the entire `renderEntryCard()` function. I asked Claude to refine the empty-state copy and to handle the case where a search returns zero results vs. there being zero entries at all (different messages).

### 5. CSV export design
> *"Implement CSV export. The catch: each submission can have multiple tech evaluations. Decide whether to flatten one row per tech or one row per submission with comma-joined tech, and explain the trade-off. Also handle the case where a submission has zero tech entries."*

**Impact:** Claude recommended flattening (one row per tech) so the data is analysis-ready in Excel/Sheets without further parsing — the right call for "this may feed into an analytics dashboard later" mentioned in the assignment. Also added the UTF-8 BOM (`\uFEFF`) so Excel doesn't mangle non-ASCII characters, which I wouldn't have remembered.

### 6. Debugging
> *"My Firebase calls are throwing 'PERMISSION_DENIED' even though I'm in test mode. Here's the error stack: [pasted]. What did I miss?"*

**Impact:** Claude pointed out that test mode rules expire after 30 days and walked me through checking the Firestore Rules tab. Saved 20 minutes of digging.

### 7. README polish
> *"Write a README that assumes the reader is a teammate who has cloned the repo and wants to either (a) run it locally in 60 seconds or (b) deploy it to GitHub Pages with Firebase. Include a troubleshooting table."*

**Impact:** Produced the structured README with the Quick Start / Firebase / Deploy / Troubleshooting sections. I edited it down — Claude initially included a "Contributing" section that didn't make sense for a single-author class project.

---

## How AI Improved the Design, Code, and Debugging

**Design.** Claude's first pass on the form was a single tall column of inputs. I pushed back asking for a more "internal-tool" feel — sectioned cards, clear visual hierarchy between Personal Info / Status Updates / Tech Evaluations. The result is the three-section card with sticky tab nav, which feels professional rather than form-like. I would not have arrived at the gradient avatar + team chip pattern on my own as fast.

**Code.** Two specific places where the AI changed my approach materially:
1. The **storage adapter pattern** — my instinct was to write the Firebase code directly inline. Claude proposed the abstraction layer, which means the rest of the app has zero awareness of where data lives. This made the localStorage fallback trivial and would make swapping in Supabase later a 30-line change instead of a rewrite.
2. The **CSV flattening** decision — I would have written one row per submission with tech crammed into a single cell. Claude's recommendation to flatten produced an Excel-ready output that's directly usable for the "later analytics dashboard" mentioned in the brief.

**Debugging.** The Firestore PERMISSION_DENIED issue was the only real blocker, and Claude diagnosed it from the stack trace alone. Without that, I'd have re-read the Firebase docs trying to find what I'd misconfigured.

**What AI didn't do well.** First-pass star rating was buggy — clicking star 3 then star 1 left stars 2 and 3 highlighted. I had to hand-fix the `setStars` function to clear all stars before re-applying. Also, Claude initially added a `<form>` tag inside a React-style render; I caught it and converted to a real DOM-based form because we're not using React.

---

## Submission Checklist Status

| Item | Status |
|---|---|
| Live URL | *(deploy via GitHub Pages — instructions in `README.md`. Paste your URL here once live.)* |
| ZIP of project | This folder zipped — see `weekly-checkin.zip` |
| Tutorial paragraphs | ✅ above |
| Loom video | *(record and paste link above)* |
| AI prompts section | ✅ above |
| AI tools section | ✅ above |
| AI improvement narrative | ✅ above |
| Dashboard screenshots | *(take from your live deployment after submitting test entries)* |
| Form screenshots | *(take from your live deployment with form filled in)* |
