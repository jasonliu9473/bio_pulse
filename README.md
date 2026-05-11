# Bio-Pulse 🧬

**Clinical Trial Analytics & RAG Research Engine**

A full-stack platform that extracts clinical trial data from the [ClinicalTrials.gov API v2](https://clinicaltrials.gov/data-api/about-api), stores it in a local SQLite database, visualizes it through an interactive Next.js analytics dashboard, and enables natural-language research queries via a local LLM-powered RAG engine backed by ChromaDB.

---

## Architecture

```
ClinicalTrials.gov API
        │
        ▼
  Python ETL Pipeline  ──────────►  SQLite (biopulse.db)
  (main.py / pipeline/)                    │
                                           ▼
                               Next.js Dashboard (port 3000)
                               ├── Analytics & Charts (Recharts)
                               ├── Interactive Map (Leaflet)
                               ├── Study Search & Drill-down
                               └── RAG Chat Interface
                                           │
                              ┌────────────┴────────────┐
                              ▼                         ▼
                     ChromaDB (port 8000)        Ollama LLM
                     Vector Store                (gemma4:31b)
                     (Docker)                    (remote host)
```

---

## Quick Start

### 1. Python ETL Pipeline

```bash
# Clone and set up virtual environment
cd bio-pulse
python -m venv .venv
source .venv/bin/activate        # Linux/macOS
# .venv\Scripts\activate         # Windows

# Install Python dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env — set DB_PATH, OLLAMA_HOST, OLLAMA_MODEL

# Run the full pipeline (fetch → parse → store)
python main.py --condition "Immunotherapy" --max-pages 2 --load-db
```

### 2. Vector Store (ChromaDB via Docker)

```bash
# Start ChromaDB container
docker compose up -d chromadb

# Verify it's running
curl http://localhost:8000/api/v1/heartbeat

# Ingest studies into the vector store
python -m pipeline.embeddings
```

### 3. Next.js Dashboard

```bash
cd dashboard
npm install
npm run dev       # Starts on http://localhost:3000
```

---

## Environment Variables

### Root `.env`
```env
DB_PATH=data/biopulse.db
OLLAMA_HOST=http://<your-ollama-host>:11434
OLLAMA_MODEL=gemma4:31b
```

### `dashboard/.env.local`
```env
OLLAMA_HOST=http://<your-ollama-host>:11434
OLLAMA_MODEL=gemma4:31b
CHROMA_HOST=localhost
CHROMA_PORT=8000
```

---

## Project Structure

```
bio-pulse/
├── pipeline/                     # Core Python ETL package
│   ├── __init__.py
│   ├── config.py                 # Centralised path & env config
│   ├── api_client.py             # ClinicalTrials.gov API client (pagination, retry)
│   ├── parser.py                 # JSON → flat record extractor
│   ├── cleaner.py                # HTML/Markdown → plain text
│   ├── storage.py                # CSV & JSON writer
│   ├── database.py               # SQLite upsert logic
│   ├── loader.py                 # High-level DB loaders
│   ├── transform.py              # Data transformation helpers
│   └── embeddings.py             # ChromaDB ingestion & text chunking
│
├── dashboard/                    # Next.js 16 frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.js           # Main analytics dashboard
│   │   │   ├── research/         # RAG chat interface
│   │   │   ├── studies/          # Study search & drill-down
│   │   │   └── api/
│   │   │       ├── chat/         # RAG query endpoint → Ollama
│   │   │       ├── charts/       # Chart data endpoints
│   │   │       ├── stats/        # Summary stats endpoint
│   │   │       └── studies/      # Study CRUD endpoints
│   │   ├── components/           # Shared React components
│   │   └── lib/
│   │       ├── db.js             # better-sqlite3 connection
│   │       ├── vector.js         # ChromaDB client (searchStudies)
│   │       └── utils.js          # Shared utilities
│   ├── .env.local                # Runtime environment variables
│   └── package.json
│
├── data/                         # Pipeline output (gitignored)
│   ├── biopulse.db               # SQLite database
│   └── vector_store/             # ChromaDB persistent volume
│
├── db/
│   └── schema.sql                # Reference SQL schema
│
├── main.py                       # ETL pipeline CLI
├── load_db.py                    # Standalone DB loader CLI
├── run_pipeline.py               # Orchestration helper
├── test_vector.mjs               # ChromaDB connectivity test
├── requirements.txt
├── pyrightconfig.json
└── .env
```

---

## CLI Reference

### `main.py` — Data Pipeline
```
python main.py [OPTIONS]

  -c, --condition TEXT    Medical condition to search (default: Immunotherapy)
  -m, --max-pages INT     Max API pages to fetch (default: 10)
  -p, --page-size INT     Studies per page (default: 100)
  -o, --output-dir PATH   Override output directory
  --no-raw                Skip saving raw API responses
  --load-db               Load results into SQLite
  --log-level LEVEL       DEBUG | INFO | WARNING | ERROR
```

### `pipeline/embeddings.py` — RAG Ingestion
```
python -m pipeline.embeddings

Reads studies from SQLite, chunks text, generates embeddings via
SentenceTransformers (all-MiniLM-L6-v2), and upserts into ChromaDB.
```

---

## Database Schema

Four normalized SQLite tables:

| Table | Description |
|-------|-------------|
| `studies` | Trial-level metadata: status, phase, dates, summary, eligibility |
| `interventions` | 1-to-many — drugs, procedures, biologics per trial |
| `locations` | 1-to-many — sites with lat/lng for map visualisation |
| `outcomes` | 1-to-many — primary & secondary endpoints |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| ETL | Python 3.11, requests, BeautifulSoup |
| Database | SQLite via `better-sqlite3` |
| Vector Store | ChromaDB (Docker), SentenceTransformers |
| LLM | Ollama (`gemma4:31b`), OpenAI-compatible API |
| Dashboard | Next.js 16, React 19, Tailwind CSS v4 |
| Charts | Recharts |
| Map | Leaflet + react-leaflet |
| Animations | Framer Motion |# bio_pulse
