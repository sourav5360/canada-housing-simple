# Canada Housing Simple — Canada & GTA Real Estate Explained Simply

A production-ready, mobile-responsive **Progressive Web App (PWA)** built with **React + Vite + Tailwind CSS**, hosted for **\$0/month** on **Cloudflare Pages**:

- **Live App:** https://canada-housing-simple.pages.dev/

## Highlights
- **Live Bank of Canada Interest Rates (`/api/rates` + Weekday Backup):** Fetches Policy Rate, Prime Rate, 5-Year Posted Rate, and Uninsured 5-Year Fixed & Variable Mortgage Rates directly from the free **Bank of Canada Valet API**, cached at the Cloudflare Edge with a static fallback in `public/data/rates.json`.
- **155 Canadian Markets & 465+ Neighbourhoods:** Covers all 10 provinces & 3 territories — including all 13 Brampton TRREB communities, Toronto, Mississauga, Caledon, Tottenham, Alliston, Barrie, Ottawa, Calgary, Vancouver, Montreal, Halifax, and small commuter towns — with typo-forgiving fuzzy search.
- **Plain-English ELI5 Tools:**
  - Market Weather Report (Green / Amber / Red) & 4 Big Numbers with live rate-change badges
  - "What Can I Afford?" Reverse Canadian Stress-Test Budget Finder & 154-Town Smart Screener
  - Interactive Canada & GTA/Simcoe Market Map
  - Sortable Neighbourhood Explorer & Live MLS Portal Links + Example Listings
  - Competition Meter Speedometer, Role Advice Tabs + Mortgage Renewal Shock Tool, 5-Year Price Story Chart
  - Monthly Cost Calculator (25/30-yr amortization, Rate Shock simulator, True Monthly Cost / Hidden Bills, **Basement Suite Rental Income Offset**, Cash Needed on Closing Day w/ Provincial & Toronto LTT, FHSA + Down Payment Savings Timeline)
  - 5-Year Rent vs. Buy Wealth Check, City/Area Side-by-Side Comparison, Next Big Dates Bar, Watchlist, Print/PDF, Bilingual `EN / FR` toggle, and Floating Jargon Buster.
- **Permanent Free Feedback Storage (`Cloudflare D1`):** Footer form submissions (`POST /api/feedback`) are stored in the free `canada-housing-feedback` D1 SQLite database.
- **Free Cookie-Free Analytics:** Privacy-first Cloudflare Web Analytics enabled in `index.html` (no cookies, no banner required).
- **Installable PWA:** Standalone app manifest (`public/manifest.json`), PNG/SVG icons, PNG social preview (`public/og-image.png`), and offline-capable Service Worker (`public/sw.js`).

---

## Local Development

```bash
bun install   # or npm install
bun run dev   # or npm run dev
```

To refresh static fallback rates from the Bank of Canada Valet API:

```bash
bun run update-rates   # or npm run update-rates
```

To build the production bundle:

```bash
bun run build   # or npm run build
```

---

## How to Edit `public/data/housing.json` in 2 Minutes

All resale stats live in `public/data/housing.json` (`cities -> [cityId] -> { stats, history, rent, neighbourhoods }`):

1. **Monthly City Stats (~5th for TRREB / ~15th for CREA):** Update `"lastUpdatedCity"`, `"reportMonth"`, and `stats.all` fields (`averagePrice`, `previousMonthPrice`, `monthsOfInventory`, `daysOnMarket`, `salesToNewListingsRatio`).
2. **Quarterly Neighbourhood Stats:** Update `"lastUpdatedNeighbourhood"` and entries under `cities.[cityId].neighbourhoods.[areaId]`.
3. **Commit & Push to GitHub:** Once connected to Cloudflare Pages, every push auto-deploys in ~30 seconds.

---

## Connect to GitHub for Automatic Deploys (Optional — 2 Minutes)

This folder is already initialized as a Git repo on `main`. To push to GitHub:

```bash
git remote add origin https://github.com/<your-username>/canada-housing-simple.git
git push -u origin main
```

Then in Cloudflare Dashboard → **Workers & Pages** → **canada-housing-simple** → connect your GitHub repo (`npm run build` / `dist`), and in GitHub **Settings → Actions → General → Workflow permissions**, enable **Read and write permissions** so `.github/workflows/update-data.yml` keeps `public/data/rates.json` updated every weekday at 18:00 UTC.
