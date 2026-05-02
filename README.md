# Monthly Budget

A simple "what's left over each month" calculator. Set your monthly income, list your fixed expenses, and the app shows your leftover. Save a snapshot per month so you can look back at what your budget looked like in, say, January.

All data lives in your browser via `localStorage`. Export/import a JSON file to back up or move between devices.

## How it works

- **Setup** — your default month: income at the top, an editable list of expenses (Rent $1200, Spotify $10, ...), and a big "leftover" number that updates as you type. The setup is persistent — it doesn't reset.
- **Snapshot** — when a month ends (or whenever something changes), pick a month and click *Save snapshot*. That captures the current numbers for that specific month. Your default setup stays exactly as it was.
- **Snapshots tab** — list of all saved months. Expand one to see the full breakdown. Delete the ones you don't want.
- Re-saving the same month asks for confirmation before overwriting.

## Run locally

Just open `index.html` in any modern browser. Or:

```bash
python -m http.server 8000
# then visit http://localhost:8000
```

No build step. No npm. No backend.

## Deploy to GitHub Pages

Already deployed to https://leogard55.github.io/BudgetApp/. Pushes to `master` redeploy automatically.

For a fresh fork:
1. Push to a GitHub repo.
2. **Settings → Pages → Deploy from a branch → `master` / `/ (root)`**.
3. Wait ~1 min, app is live at `https://<username>.github.io/<repo>/`.

The `.nojekyll` file disables Jekyll processing so any future `_underscore` files are served as-is.

## Tech

- Vanilla HTML/CSS/JS — no framework, no build step
- [Tailwind CSS](https://tailwindcss.com) via CDN

## Data

Stored under the `localStorage` key `budgetApp.v2`. Schema:

```json
{
  "version": 2,
  "settings": { "currency": "USD" },
  "current": {
    "income": 3000,
    "expenses": [
      { "id": "...", "name": "Rent", "amount": 1200 },
      { "id": "...", "name": "Spotify", "amount": 10 }
    ]
  },
  "snapshots": [
    {
      "id": "...",
      "month": "2026-01",
      "savedAt": "2026-01-31T12:00:00Z",
      "income": 3000,
      "expenses": [ { "id": "...", "name": "Rent", "amount": 1200 } ]
    }
  ]
}
```

Clearing your browser's site data or switching browsers/devices means starting fresh — that's why the JSON export exists.
