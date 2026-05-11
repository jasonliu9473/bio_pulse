# Bio-Pulse Dashboard

The **Next.js 16** frontend for the Bio-Pulse Clinical Trial Analytics platform. Provides an interactive analytics dashboard, study search & drill-down, and a local LLM-powered RAG research assistant.

---

## Getting Started

### Prerequisites
- Node.js 16+
- ChromaDB running via Docker (`docker compose up -d chromadb`)
- Ollama accessible at the host defined in `.env.local`

### Install & Run

```bash
npm install
npm run dev     # http://localhost:3000
```

### Environment Variables

Create `dashboard/.env.local`:

```env
OLLAMA_HOST=http://<your-ollama-host>:11434
OLLAMA_MODEL=<your-ollama-model>

# ChromaDB HTTP server (Docker)
CHROMA_HOST=localhost
CHROMA_PORT=8000
```

> **Note:** `DB_PATH` is read from the root `.env` by the Python pipeline. The dashboard reads the SQLite file directly from `../data/biopulse.db` via `better-sqlite3`.

---

## Pages

| Route | Description |
|-------|-------------|
| `/` | Main analytics dashboard — KPI cards, charts, interactive map |
| `/studies` | Paginated study index with search & phase/status filters |
| `/studies/[nctId]` | Individual study drill-down with tabbed sections (Overview, Outcomes, Interventions, Locations) |
| `/research` | RAG chat interface — natural-language queries against the vector store |

---

## API Routes

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/stats` | GET | Aggregate KPIs (total studies, enrollment, phases breakdown) |
| `/api/charts` | GET | Time-series and distribution data for Recharts |
| `/api/studies` | GET | Paginated study list with search/filter params |
| `/api/studies/[nctId]` | GET | Single study record with interventions, outcomes & locations |
| `/api/chat` | POST | RAG query: embeds question → ChromaDB search → Ollama completion |

---

## Project Structure

```
dashboard/
├── src/
│   ├── app/
│   │   ├── layout.js             # Root layout (nav, theme)
│   │   ├── page.js               # Analytics dashboard
│   │   ├── globals.css           # Global styles & Tailwind tokens
│   │   ├── research/             # RAG chat page
│   │   ├── studies/
│   │   │   ├── page.js           # Study index & search
│   │   │   └── [nctId]/page.js   # Study detail drill-down
│   │   └── api/
│   │       ├── stats/route.js
│   │       ├── charts/route.js
│   │       ├── studies/route.js
│   │       ├── studies/[nctId]/route.js
│   │       └── chat/route.js     # RAG endpoint
│   ├── components/
│   │   ├── ChartsSection.js      # Recharts wrappers
│   │   ├── StudyCard.js          # Study list card
│   │   ├── StudyMap.js           # Leaflet map (SSR-disabled)
│   │   └── ui/                   # Primitive components
│   │       ├── badge.js
│   │       ├── card.js
│   │       ├── input.js
│   │       ├── pagination.js
│   │       ├── select.js
│   │       ├── table.js
│   │       └── tabs.js           # Context-based tabs (no DOM prop leakage)
│   └── lib/
│       ├── db.js                 # better-sqlite3 singleton
│       ├── vector.js             # ChromaDB HTTP client (searchStudies)
│       └── utils.js              # cn() and shared helpers
├── .env.local                    # Runtime secrets (gitignored)
├── next.config.mjs
├── postcss.config.mjs
└── package.json
```

---

## Tech Stack

| Concern | Library |
|---------|---------|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS v4 |
| Charts | Recharts |
| Map | Leaflet + react-leaflet |
| Animations | Framer Motion |
| Icons | Lucide React |
| Database | better-sqlite3 |
| Vector Store | chromadb (HTTP client) |
| Embeddings | @xenova/transformers (`all-MiniLM-L6-v2`) |
| LLM | Ollama via OpenAI-compatible `/v1/chat/completions` |
