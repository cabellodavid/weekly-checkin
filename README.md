# Weekly Tech Check-In

A lightweight internal tool for the Innovation team to collect weekly status updates and emerging-tech evaluations.

**Stack:** Vanilla HTML/CSS/JS (no build step) + Firebase Firestore + GitHub Pages — entirely free.

---

## Deploy in ~10 minutes

You're going to do three things in order: **Firebase setup → GitHub repo → GitHub Pages**. ~10 min if you've used GitHub before, ~20 if it's your first time.

### Part 1 — Firebase setup (5 min)

1. Go to **[console.firebase.google.com](https://console.firebase.google.com/)** and sign in with any Google account.
2. Click **Add project**. Name it `weekly-checkin` (or whatever). When asked about Google Analytics, **disable it** — you don't need it. Click **Create project**.
3. On the project home, click the **`</>` Web icon** (it says "Add app"). Give the app any nickname like "checkin-app". **Don't** check "Set up Firebase Hosting" — we're using GitHub Pages instead. Click **Register app**.
4. Firebase shows you a code block with a `firebaseConfig = { ... }` object. **Copy those values** into `firebase-config.js` in this folder, replacing the `YOUR_*` placeholders. Save the file.
5. In the Firebase console left sidebar, go to **Build → Firestore Database**. Click **Create database**. Choose **Start in test mode** (allows reads/writes for 30 days — fine for class). Pick any region near you. Click **Enable**.

That's it for Firebase. The database is live.

### Part 2 — Push to GitHub (3 min)

You need a GitHub account ([sign up free](https://github.com/signup) if you don't have one).

1. On GitHub, click **+ → New repository**. Name it `weekly-checkin`. Make it **Public** (required for free GitHub Pages). **Don't** initialize with a README — we already have files. Click **Create repository**.
2. In your terminal, from this folder:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/weekly-checkin.git
   git push -u origin main
   ```
   (Replace `YOUR_USERNAME` with your actual GitHub username.)

### Part 3 — Enable GitHub Pages (2 min)

1. On your GitHub repo page, go to **Settings → Pages** (left sidebar).
2. Under **Source**, choose **Deploy from a branch**.
3. Branch: `main`, folder: `/ (root)`. Click **Save**.
4. Wait ~1 minute. Refresh the Pages settings page — your live URL appears: `https://YOUR_USERNAME.github.io/weekly-checkin/`

Open that URL. The header pill should say **"Firebase Connected"** in green. Submit a test entry. Open the URL on your phone or have a friend open it — they should see the same data. Done.

---

## Run locally (VS Code)

After cloning the repo:

```bash
# Option A — VS Code Live Server extension
# Right-click index.html → "Open with Live Server"

# Option B — Python's built-in server
cd weekly-checkin
python -m http.server 8000
# then open http://localhost:8000

# Option C — Node http-server
npx http-server -p 8000
```

Don't open `index.html` directly with `file://` — Firebase's SDK needs the `http://` protocol. Use a local server.

---

## Project Structure

```
weekly-checkin/
├── index.html           # Form + dashboard markup
├── styles.css           # Custom styles (Tailwind via CDN handles the rest)
├── app.js               # All app logic — form, storage, export, render
├── firebase-config.js   # Firebase keys (with localStorage fallback baked in)
├── README.md            # This file
└── SUBMISSION.md        # AI prompts, tools, and process writeup
```

No `node_modules`, no build artifacts. Open in VS Code, it just works.

---

## Data Model

Each check-in is one document in the `checkins` Firestore collection:

```json
{
  "name": "Jane Doe",
  "team": "Innovation",
  "weekOf": "2026-04-27",
  "accomplishments": "...",
  "goals": "...",
  "challenges": "...",
  "technologies": [
    {
      "name": "Claude Sonnet 4.7",
      "description": "Tested for code generation",
      "link": "https://anthropic.com",
      "rating": 5
    }
  ],
  "submittedAt": "2026-05-04T15:30:00.000Z"
}
```

---

## About the localStorage fallback

If `firebase-config.js` still has the `YOUR_*` placeholders, the app falls back to browser localStorage so you can demo it without setup. The header pill says **"Local Mode"** in amber. Data only lives in *your* browser in this mode — useful for development, **not** for the assignment requirement that data is shared across users. You need real Firebase config for that.

---

## About Firebase API keys in a public repo

Firebase Web API keys are safe to commit to a public repo. They identify your project but don't grant access — security is enforced server-side by Firestore Rules. This is the official Firebase pattern. For a classroom internal tool, leaving it committed is normal practice.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Header stays on "Local Mode" after Firebase setup | `firebase-config.js` still has `YOUR_*` placeholders. Check you saved the file before pushing. |
| Submitting throws PERMISSION_DENIED | Firestore rules are still on default deny. Confirm you picked **test mode** in Part 1 step 5. |
| Friend opens URL, doesn't see my entry | Have them check the header pill. If it says "Local Mode", the deployed file still has placeholder config — make sure your real config got pushed and the Pages site rebuilt (Settings → Pages shows latest deploy time). |
| Excel mangles non-ASCII characters in CSV | The CSV has a UTF-8 BOM, but if Excel still misreads, open via *Data → From Text/CSV* and pick UTF-8. |
| Test mode expires after 30 days | In Firestore Rules tab, change the timestamp condition to `allow read, write: if true;` for unlimited access. For real production, add Firebase Auth. |

---

## License

MIT — do whatever you want with it.
