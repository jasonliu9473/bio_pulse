"""
Central configuration for the Bio-Pulse data pipeline.

All tuneable parameters live here so the rest of the codebase
can import them from a single source of truth.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

#  API 
API_BASE_URL = "https://clinicaltrials.gov/api/v2"
STUDIES_ENDPOINT = f"{API_BASE_URL}/studies"

#  Database 
DB_PATH = os.getenv("DB_PATH", str(Path(__file__).resolve().parent.parent / "data" / "biopulse.db"))

# Default search condition (can be overridden via CLI)
DEFAULT_CONDITION = "Immunotherapy"

# Pagination
DEFAULT_PAGE_SIZE = 100          # Studies per API page (max 1000)
DEFAULT_MAX_PAGES = 10           # Safety cap on number of pages fetched

# HTTP resilience
REQUEST_TIMEOUT = 30             # Seconds per request
MAX_RETRIES = 3                  # Retry count on transient failures
RETRY_BACKOFF_FACTOR = 1.0       # Exponential back-off multiplier

#  Paths 
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
DB_DIR = PROJECT_ROOT / "db"

# Ensure output directories exist at import time
RAW_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

#  Logging 
LOG_LEVEL = os.getenv("BIOPULSE_LOG_LEVEL", "INFO")
