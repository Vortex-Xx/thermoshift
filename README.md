# THERMOSHIFT

**Climate-Adaptive Industrial Decision Platform for Garment Factories (Bangladesh Focus)**

> *"Not another dashboard. A decision."*

THERMOSHIFT answers the operational question garment factory managers face during extreme heat and load-shedding:
**"Given a limited budget and grid power cap, which combination of building retrofits, targeted cooling, and shift changes keeps every worker safe while meeting daily production targets?"**

Worker safety (`WBGT <= 28°C`) is enforced as a **hard constraint** — never traded away for output.

---

## Screenshots

> *Placeholder: Add screenshots of `/`, `/simulate` (Factory Digital Twin), `/compare` (Strategy A vs B & Pareto frontier), and `/report` (Print-ready Action Plan) here.*

---

## How It Works

1. **Thermal Digital Twin (`src/engine/thermal.ts`)**: Models hourly indoor dry-bulb temperature, relative humidity, and solar roof radiant gain across three factory zones (**Sewing**, **Cutting**, **Ironing & Finishing**).
2. **WBGT & Productivity Models**: Uses the Stull (2011) wet-bulb approximation and ISO 7243 indoor WBGT weighting (`0.7 * Tnwb + 0.3 * Tg`), paired with a smooth piecewise heat-productivity curve.
3. **Multi-Objective Optimizer (`src/engine/optimizer.ts`)**: Evaluates combinations of passive retrofits (cool roof, cross-ventilation, HVLS fans), zone-targeted spot cooling, hydration/rest protocols, and shift/task rescheduling.
   - **Hard Constraint**: `maxWorkingWbgtC <= safetyLimitWbgt` at every active working hour.
   - **Objective**: Minimize capital cost + energy penalty subject to grid power availability and daily production target.
4. **Strategy A vs Strategy B**: Compares conventional full-floor cooling everywhere (Strategy A) against the THERMOSHIFT targeted plan (Strategy B), with a Pareto scatter plot of all evaluated plans.

---

## Run Locally

```bash
npm install
npm run dev
```

Run unit tests and production build:

```bash
npm test
npm run build
```

---

## Deploy to Vercel

`vercel.json` is pre-configured with an SPA rewrite so all React Router paths (`/simulate`, `/compare`, `/report`) resolve cleanly:

- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

---

## Limitations & Editable Assumptions

- This is a **client-side demonstration model** using illustrative assumptions, not measured factory sensor data.
- All thermal coefficients, equipment loads, intervention costs (BDT), and zone capacities are centralized and documented in [`src/data/interventions.ts`](src/data/interventions.ts) for calibration with real factory audit data.

---

## Team

- *Team Member 1 — Role / GitHub*
- *Team Member 2 — Role / GitHub*
- *Team Member 3 — Role / GitHub*
