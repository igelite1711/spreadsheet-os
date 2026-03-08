# SpreadsheetOS

**Turn any spreadsheet into software — instantly.**

> Upload a CSV from Google Sheets, Excel, or Airtable.  
> Get a CRM, Kanban board, dashboard, invoice tracker, or inventory manager in one click.  
> No migration. No coding. No backend.

---

## What's Inside

```
spreadsheet-os/
├── extension/          # Chrome Extension (Manifest V3)
│   ├── manifest.json
│   ├── content.js      # Injects "View as App" button into Google Sheets / Excel
│   ├── content.css     # Styles for injected UI
│   ├── background.js   # Service worker
│   ├── popup.html      # Extension popup
│   └── popup.js
│
├── app/                # React Web Application
│   ├── src/
│   │   ├── App.jsx
│   │   ├── store/useStore.js           # Zustand global state
│   │   ├── utils/
│   │   │   ├── columnDetector.js       # AI column type detection engine
│   │   │   └── dataTransformer.js      # Data → view-specific shapes
│   │   └── components/
│   │       ├── Header.jsx
│   │       ├── Sidebar.jsx             # View switcher with smart suggestions
│   │       ├── FileUploader.jsx        # Drag & drop CSV import
│   │       ├── RecordModal.jsx         # Record detail panel
│   │       └── views/
│   │           ├── TableView.jsx       # Filterable, sortable data grid
│   │           ├── KanbanView.jsx      # Drag & drop board (dnd-kit)
│   │           ├── DashboardView.jsx   # Auto-charts (Recharts)
│   │           ├── CRMView.jsx         # Lead pipeline + stats
│   │           ├── InvoiceView.jsx     # Billing tracker
│   │           └── InventoryView.jsx   # Stock management
│   └── package.json
│
└── landing/            # Marketing site (standalone HTML, zero deps)
    └── index.html
```

---

## Quick Start

### 1. Run the Web App (Development)

```bash
cd app
npm install
npm run dev
# Open http://localhost:5173
```

### 2. Build for Production

```bash
cd app
npm run build
# Deploy the dist/ folder to Vercel, Netlify, or any static host
```

### 3. Deploy to Vercel (Free — Recommended)

```bash
npm install -g vercel
cd app
vercel --prod
```

Your app will be live at `https://your-project.vercel.app`

### 4. Load the Chrome Extension

1. Open Chrome → `chrome://extensions`
2. Enable **Developer Mode** (toggle, top right)
3. Click **Load Unpacked**
4. Select the `extension/` folder

> **Important:** Update `APP_URL` in `extension/content.js` and `extension/popup.js`  
> to your deployed Vercel URL before loading the extension.

---

## How It Works

### Column Detection Engine (`utils/columnDetector.js`)

The brain of SpreadsheetOS. Analyzes each column using a 3-layer approach:

**Layer 1 — Header keyword matching**
Maps column header names to known type vocabularies:
- "email", "e-mail", "mail" → `email`
- "amount", "price", "revenue", "salary", "cost" → `money`
- "status", "stage", "pipeline", "phase" → `status`
- "date", "created", "due", "deadline", "timestamp" → `date`

**Layer 2 — Value regex matching**
Validates actual cell values against type-specific patterns:
- Money: `/^[\$€£¥]?\s*[\d,]+(\.\d{1,2})?$/`
- Email: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
- Date: `/^\d{1,4}[-\/\.]\d{1,2}[-\/\.]\d{1,4}$/`
- Phone: `/^[\+\-\(\)\s\d]{7,20}$/`

**Layer 3 — Semantic value analysis**
For status columns: checks if unique values match known status vocabularies (New, Won, Lost, Pending, etc.) and whether cardinality is low (≤8 unique values).

**Confidence scoring:** Each type has a confidence multiplier. Final type = argmax across weighted scores.

Detected types: `email` · `phone` · `money` · `date` · `status` · `name` · `company` · `url` · `number` · `percent` · `boolean` · `tags` · `text`

---

### App Suggestion Algorithm (`suggestApps()`)

Scores each app type based on column composition:

| App Type  | Strong Signals                              | Score Threshold |
|-----------|---------------------------------------------|-----------------|
| CRM       | email + status + name + company + money     | ≥ 2             |
| Kanban    | status + name + date + task keywords        | ≥ 2             |
| Dashboard | money + date + number + percent             | ≥ 2             |
| Invoice   | money + date + invoice/payment keywords     | ≥ 2             |
| Inventory | qty/stock keywords + product + money        | ≥ 2             |
| Table     | always available                            | 1               |

The highest-scored view opens automatically. The sidebar marks suggested views with a green dot.

---

### Data Transformation (`utils/dataTransformer.js`)

Each view receives purpose-built, normalized data:

| View | Transform |
|------|-----------|
| **Kanban** | Groups records by status value, sorts columns by semantic order (New → Contacted → Won → Lost), maps money column to card amounts |
| **CRM** | Extracts contacts with avatar initials, computes win rate, pipeline total, stage distribution |
| **Dashboard** | Aggregates time series by month (date + money columns), status pie data, top-N records, KPI totals |
| **Invoice** | Auto-numbers with INV-XXXX format, separates paid vs outstanding, flags overdue |
| **Inventory** | Calculates total stock value (qty × price), classifies In Stock / Low Stock / Out of Stock |

---

## Tech Stack

| Layer       | Technology                          | Cost |
|-------------|-------------------------------------|------|
| Frontend    | React 18 + Vite                     | Free |
| State       | Zustand                             | Free |
| Styling     | Tailwind CSS + CSS variables        | Free |
| Charts      | Recharts                            | Free |
| Drag & Drop | dnd-kit                             | Free |
| CSV Parsing | PapaParse                           | Free |
| Hosting     | Vercel                              | Free |
| Extension   | Chrome Manifest V3                  | Free |
| Fonts       | Google Fonts (Syne + DM Sans)       | Free |
| **Total**   |                                     | **$0** |

---

## Supported Input Platforms

### Chrome Extension
Injects a "View as App" button directly into the toolbar of:

| Platform       | URL Pattern                            |
|----------------|----------------------------------------|
| Google Sheets  | `docs.google.com/spreadsheets/*`      |
| Excel Online   | `excel.cloud.microsoft/*`             |
| SharePoint     | `*.sharepoint.com/*excel*`            |
| OneDrive       | `onedrive.live.com/*`                 |
| Airtable       | `airtable.com/*`                      |

### Web App
- CSV files (comma-separated)
- TSV files (tab-separated)
- TXT files with delimiter data
- Extension-pushed data (via `chrome.storage.local`)

---

## Monetization Model

### Free Tier (Default)
- All 6 view types (Table, Kanban, CRM, Dashboard, Invoices, Inventory)
- Up to 1,000 rows per sheet
- CSV / TSV file upload
- Chrome extension
- Search & filter
- Record detail panel

### Pro — $10/month
- Unlimited rows
- Live sync from Google Sheets API (auto-refresh)
- Automation rules engine: `if [column] = [value] → [action]`
- Email/webhook notifications
- Export to embeddable app
- Custom branding & domain
- Priority support

### Revenue Math

```
Google Sheets users: ~500M
Microsoft Excel users: ~1B
Total addressable: ~1.5B

Conservative conversion: 0.01% (1 in 10,000)
Paying users: 150,000
Revenue at $10/mo: $1,500,000 MRR = $18M ARR
```

Even at 0.001% conversion: **$150K MRR**

---

## Project Roadmap

### Phase 1 — MVP (Weeks 1–2)
- [x] Column detection engine
- [x] CSV upload + Papa Parse
- [x] Table view
- [x] Kanban board with drag & drop
- [x] Dashboard with Recharts
- [x] CRM view with pipeline stats
- [x] Invoice tracker
- [x] Inventory manager
- [x] Chrome extension (injection)
- [x] Record detail modal

### Phase 2 — Growth (Months 1–3)
- [ ] Google Sheets API live sync (OAuth)
- [ ] User accounts + saved sheets (Supabase free tier)
- [ ] Share sheet as read-only link
- [ ] Row editing inline
- [ ] Column type overrides (user can correct detection)
- [ ] Export views as PDF / PNG

### Phase 3 — Monetization (Months 3–6)
- [ ] Stripe payment integration
- [ ] Pro tier gate (Supabase RLS)
- [ ] Automation rules engine
- [ ] Email triggers (Resend.com — free tier)
- [ ] Webhook actions
- [ ] Embeddable app mode (iframe widget)

### Phase 4 — Platform (Months 6–12)
- [ ] Team workspaces
- [ ] Multi-sheet projects
- [ ] White-label for agencies
- [ ] Zapier / Make integration
- [ ] Mobile app (React Native / Expo)
- [ ] AI row suggestions (Claude API)

---

## Architecture Decisions

**Why no backend for V1?**  
The entire app runs client-side. Zero server costs, zero infrastructure maintenance, zero auth complexity. Data never leaves the user's browser. This enables a $0/month operating cost while you validate the idea. When you add Google Sheets API sync (Phase 2), you'll add a thin edge function — still essentially free on Vercel.

**Why Zustand over Redux?**  
Minimal boilerplate. The entire global state for this app is ~80 lines. Zustand's flat store model is perfect for a single-page data app.

**Why dnd-kit over react-beautiful-dnd?**  
`react-beautiful-dnd` is unmaintained. `dnd-kit` is the modern standard — actively maintained, accessibility-first, and works with virtualized lists.

**Why Recharts over Chart.js?**  
Recharts is React-native (components, not canvas). Easier to style, easier to compose, better TypeScript support. Chart.js requires imperative DOM manipulation.

**Why PapaParse?**  
The gold standard for CSV parsing in the browser. Handles edge cases like quoted commas, BOM characters, mixed line endings, and encoding issues that raw `split(',')` misses entirely.

**Why Vite over CRA?**  
Create React App is deprecated. Vite is 10-100x faster for dev builds, has first-class ESM support, and produces smaller production bundles.

---

## Validation Playbook

Once deployed, validate with this exact sequence:

### Week 1 — Reddit
Post in:
- r/entrepreneur — "I built a tool that turns any Google Sheet into a CRM in one click — roast it"
- r/googlesheets — "Made a Chrome extension that adds a 'View as App' button to Sheets"
- r/nocode — "Spreadsheet → full app, no migration needed"
- r/smallbusiness — "Stop using spreadsheets as poor-man CRMs — I built the bridge"

**Success signal:** 100+ upvotes, 20+ comments, 500+ web app visits

### Week 2 — Product Hunt
Launch on Product Hunt. Target top 5 Product of the Day.

**Success signal:** 300+ upvotes, top 5 position

### Week 3 — Indie Hackers
Post "Show IH" with MRR update (even $0 is authentic).

**Success signal:** 50+ upvotes, milestone post featured

---

## Environment Variables

For Phase 2 (Google Sheets API sync), create `app/.env.local`:

```env
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_STRIPE_PUBLISHABLE_KEY=pk_live_...
```

---

## Contributing

This is a solo-developer project designed to be owned and operated by one person. The codebase is intentionally kept simple — no microservices, no monorepos, no unnecessary abstraction.

If you fork this and build something with it, the author would love to hear about it.

---

## License

MIT — use it however you want. Build your fortune.

---

*Built with zero budget. Infinite ambition.*
