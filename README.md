# MileSplit — Global Performance Report

Bulk import track and field performances, apply the full WA 2025 conversion pipeline, and generate a ranked report ready for publishing.

---

## Conversion pipeline

Every imported performance passes through four steps in order:

1. **Event normalisation** — maps CSV event strings (`800 SH`, `long jump`, `110h`, etc.) to canonical names
2. **Indoor conversion** (SH events) — multiplies indoor times by the USTF track-type factor to produce flat-track equivalents
3. **Wind adjustment** (100m, 200m, 100H/110H, LJ, TJ) — applies official WA wind-correction formulas
4. **WA 2025 scoring** — scores the adjusted mark using WA 2025 tables, or routes through Kyle's calculator endpoint

---

## Quick start

```bash
# Prerequisites: Node.js 18+

# 1. Install dependencies
npm install

# 2. Configure Kyle's calculator (optional)
cp .env.example .env.local
# edit .env.local and set VITE_KYLE_URL + auth values

# 3. Start dev server
npm run dev
# → http://localhost:3000
```

---

## Kyle's calculator endpoint

Set the following in `.env.local` to route WA conversions through Kyle Brazeil's calculator:

```env
VITE_KYLE_URL=https://your-kyle-calculator.milesplit.com/api/convert
VITE_KYLE_METHOD=POST
VITE_KYLE_AUTH_TYPE=bearer          # none | bearer | apikey | custom
VITE_KYLE_AUTH_VALUE=your-token
VITE_KYLE_RES_POINTS=points         # response field name
```

All values can also be changed in the UI at runtime without restarting.

The tool falls back to built-in WA 2025 scoring tables if the endpoint is unreachable.

### CORS requirement

Kyle's endpoint must respond with:
```
Access-Control-Allow-Origin: https://your-milesplit-domain.com
Access-Control-Allow-Headers: Content-Type, Authorization, x-api-key
Access-Control-Allow-Methods: POST, OPTIONS
```

---

## CSV format

Download the template from the app, or use this column order:

```
Athlete Name, Gender, Event, Mark, Wind (m/s), Track Type, School, City, State, Country, Date, Meet, Is PR
```

| Column | Required | Notes |
|---|---|---|
| Athlete Name | ✓ | Full display name |
| Gender | ✓ | M or F |
| Event | ✓ | See accepted names below |
| Mark | ✓ | `9.85` / `1:42.58` / `2.39` / `7.22m` |
| Wind (m/s) | — | `+1.2` / `-0.3` / `0.0` |
| Track Type | — | `undersized` / `flat` / `banked` (SH events only) |
| Country | — | IOC 3-letter code; defaults to USA |
| Is PR | — | `Y` if personal record |

### Accepted event names (case-insensitive)

**Outdoor:** `100m` `200m` `400m` `800m` `1000m` `1500m` `Mile` `3000m` `5000m` `10000m`
`110mH` `100mH` `400mH` `3000mSC`
`HJ` `PV` `LJ` `TJ` `SP` `DT` `HT` `JT`

**Indoor (SH):** append `SH` or ` sh` — e.g. `800mSH`, `Mile sh`, `LJSH`
Indoor sprint: `60m`, `60mH`

---

## Build and deploy

### Static hosting (Vercel, Netlify, Cloudflare Pages)

```bash
npm run build        # outputs to dist/
# Upload dist/ to your host, or connect your repo
```

Set environment variables in your host's dashboard using the keys from `.env.example`.

### Docker

```bash
# Build image
docker build -t milesplit-report .

# Run
docker run -p 8080:80 milesplit-report

# With env vars (pass at runtime via nginx env or build arg)
docker build \
  --build-arg VITE_KYLE_URL=https://calc.milesplit.com/api/convert \
  --build-arg VITE_KYLE_AUTH_TYPE=bearer \
  --build-arg VITE_KYLE_AUTH_VALUE=your-token \
  -t milesplit-report .
```

### Embed in existing MileSplit React app

```bash
npm install papaparse            # the one dependency

cp src/App.jsx path/to/your/components/MileSplitReport.jsx
```

```jsx
import MileSplitReport from './components/MileSplitReport';
// <MileSplitReport />
```

---

## Elevation adjustment (coming next)

College marks will pass through a TFRRS elevation correction step before WA scoring.
Endpoint: `https://tfrrs.org/conversion`

---

## Project structure

```
milesplit-report/
├── src/
│   ├── main.jsx          # React entry point
│   ├── App.jsx           # Main component (all logic)
│   └── index.css         # Design tokens + base styles
├── public/
│   └── favicon.svg
├── index.html
├── vite.config.js
├── package.json
├── .env.example          # Kyle's calculator config template
├── Dockerfile
├── nginx.conf
└── README.md
```

---

## Tech

- **React 18** + **Vite 5** — zero-config build
- **PapaParse** — client-side CSV parsing, no server needed
- **WA 2025 scoring tables** — built-in coefficients for 40+ events
- **USTF Indoor Conversion Chart** — undersized / flat / banked factors
- **WA wind formulas** — 100m, 200m, 100H/110H, LJ, TJ
