# Canada Housing Simple — Canada & GTA Real Estate Explained Simply

A production-ready, mobile-responsive **Progressive Web App (PWA)** built with **React + Vite + Tailwind CSS**, hosted for **\$0/month** on **Cloudflare Pages**:

- **Live App:** https://canada-housing-simple.pages.dev/

## Highlights
- **Live Bank of Canada Interest Rates (`/api/rates` + Weekday Backup):** Fetches Policy Rate, Prime Rate, 5-Year Posted Rate, and Uninsured 5-Year Fixed & Variable Mortgage Rates directly from the free **Bank of Canada Valet API**, cached at the Cloudflare Edge with a static fallback in `public/data/rates.json`.
- **154 Canadian Markets & 465+ Neighbourhoods:** Covers all 10 provinces & 3 territories — including all 13 Brampton TRREB communities, Toronto, Mississauga, Caledon, Tottenham, Alliston, Barrie, Ottawa, Calgary, Vancouver, Montreal, Halifax, and small commuter towns — with typo-forgiving fuzzy search.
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

All hand-maintained housing estimates (prices, rents, and market stats — not official CREA, TRREB, or Statistics Canada figures) live in `public/data/housing.json` (`cities -> [cityId] -> { stats, history, rent, neighbourhoods }`):

1. **City Estimates (hand-maintained):** Update `"lastUpdatedCity"`, `"reportMonth"`, and `stats.all` fields (`averagePrice`, `previousMonthPrice`, `monthsOfInventory`, `daysOnMarket`, `salesToNewListingsRatio`).
2. **Neighbourhood Estimates (hand-maintained):** Update `"lastUpdatedNeighbourhood"` and entries under `cities.[cityId].neighbourhoods.[areaId]`.
3. **Modelled breakdowns (not measured):** Detached/townhouse/condo `stats` are constant offsets from `stats.all`; neighbourhood-by-type figures are synthesized in `resolveSelectionMetrics` (area price × type multiplier, MOI/DOM/SNLR = area + 0.6 × city type delta); neighbourhood/type price history is the city curve rescaled. The UI labels all of these as modelled estimates. There is no measured prior-month MOI/DOM, so the UI shows "No prior-month data" instead of a trend — do not re-add `previousMonthsOfInventory`/`previousDaysOnMarket` offsets as if they were data.
4. **Commit & Push to GitHub:** Once connected to Cloudflare Pages, every push auto-deploys in ~30 seconds.

### Scores & Mood Counts (no invented precision)

- **Contract scanner:** counts-based verdict only (red-flag / watch-out / protection counts, checks run, words scanned). There is no numeric safety score — it is a keyword heuristic over the text provided, a no-flags verdict requires ≥300 words, and no-flags never means "clean". Do not re-add a clamped 0–100 score.
- **Lifestyle notes:** no x.x/10 ratings. The app holds no sourced transit/walkability/school data, so those rows say "Not rated" with what to verify; the only derived row is a plain price band from the modelled typical-price estimate, labelled as not a value rating.
- **YouTube commentator mood:** percentages are computed in the browser from the `tone` field of videos actually loaded from the feed, with counts shown (e.g. 2/12). No hard-coded fallback counts and no pre-load video count — loading/unavailable states show instead. Tone itself is a keyword match on title + description in the feed generators, disclosed in the UI.

---

## Edit From Any PC (GitHub + Auto-Deploy)

This project is hosted on GitHub at **https://github.com/sourav5360/canada-housing-simple**.

### Clone on Any New PC
```bash
git clone https://github.com/sourav5360/canada-housing-simple.git
cd canada-housing-simple
npm install
npm run dev
```

### Save & Push Changes From Any PC
```bash
git add .
git commit -m "Update monthly housing stats"
git push
```

> **Tip:** You can also edit `public/data/housing.json` or `public/data/ron-butler.json` directly in your web browser on GitHub.com (click the pencil icon → **Commit changes**) from any phone, tablet, or computer!

### Connect Auto-Deploy on Cloudflare Pages (Optional — 1 Minute)
1. Open [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **`canada-housing-simple`** (or create a Git-connected Pages project).
2. Connect **`sourav5360/canada-housing-simple`** (`main` branch, build command `npm run build`, output directory `dist`).
3. Bind your free D1 database `canada-housing-feedback` as `FEEDBACK_DB` (and optionally add a free `YOUTUBE_API_KEY` secret for live YouTube viewer comments). Every `git push` from any PC will auto-deploy in ~30 seconds!
