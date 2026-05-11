"""
High-level database loader.
"""

import json
import logging
from typing import List, Dict, Any, Optional

from pipeline.database import load_records

logger = logging.getLogger(__name__)

def load_from_json(json_path: str, db_path: Optional[str] = None):
    """Reads studies.json and loads it into SQLite."""
    logger.info(f"Loading data from {json_path}")
    with open(json_path, "r", encoding="utf-8") as f:
        records = json.load(f)

    logger.info(f"Read {len(records)} records from JSON.")
    if db_path:
        return load_records(records, db_path)
    return load_records(records)

def load_from_records(records: List[Dict[str, Any]], db_path: Optional[str] = None):
    """Loads in-memory records directly into SQLite."""
    logger.info(f"Loading {len(records)} in-memory records to DB.")
    if db_path:
        return load_records(records, db_path)
    return load_records(records)
