# Budget

A quick, no-account-needed personal budget tracker. All data lives in your browser via `localStorage`. Export/import a JSON file to back up or move between devices.

## Features

- Income & expense transactions with categories, dates, notes
- User-defined categories with colors and optional monthly budget limits
- Dashboard: this month's income/expense/net, spending pie chart, last 6 months bar chart
- Per-category progress bars (green / amber / red)
- JSON export and import for backups

## Run locally

Just open `index.html` in any modern browser. Or, for a slightly nicer dev experience:

```bash
python -m http.server 8000
# then visit http://localhost:8000
```

No build step. No npm. No backend.

## Deploy to GitHub Pages

1. Push this folder to a new GitHub repo (e.g. `BudgetApp`).
2. On GitHub: **Settings → Pages → Build and deployment**
   - Source: **Deploy from a branch**
   - Branch: `master` (or `main`) / `/ (root)`
3. Wait ~1 minute. Your app is live at `https://<your-username>.github.io/BudgetApp/`.

The `.nojekyll` file in this repo prevents GitHub Pages from running Jekyll, so any file/folder starting with `_` is served as-is.

## Tech

- Vanilla HTML/CSS/JS — no framework, no build step
- [Tailwind CSS](https://tailwindcss.com) via CDN for styling
- [Chart.js](https://www.chartjs.org/) via CDN for the dashboard charts

## Data

Stored under the `localStorage` key `budgetApp.v1`. Schema:

```json
{
  "version": 1,
  "settings": { "currency": "USD" },
  "categories": [
    { "id": "...", "name": "Food", "color": "#ef4444", "monthlyBudget": 300 }
  ],
  "transactions": [
    { "id": "...", "type": "expense", "amount": 12.50, "categoryId": "...", "date": "2026-05-02", "note": "Coffee" }
  ]
}
```

Clearing your browser's site data or using a different browser/device means starting fresh — that's why the JSON export exists.
