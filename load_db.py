"""
CLI entry point for database loading.
"""

import argparse
import logging

from pipeline.config import DB_PATH, PROCESSED_DIR
from pipeline.database import init_db
from pipeline.loader import load_from_json

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)
logger = logging.getLogger(__name__)

def main():
    parser = argparse.ArgumentParser(description="Bio-Pulse SQLite loader")
    parser.add_argument("--json-file", default=str(PROCESSED_DIR / "studies.json"), help="Path to studies.json")
    parser.add_argument("--db-path", default=DB_PATH, help="Path to SQLite database file")
    parser.add_argument("--drop-first", action="store_true", help="Drop and recreate all tables before loading")
    parser.add_argument("--init-only", action="store_true", help="Only initialize the schema, do not load data")
    parser.add_argument("--log-level", default="INFO", help="Logging level")

    args = parser.parse_args()
    logging.getLogger().setLevel(args.log_level.upper())

    logger.info(f"Initializing database at {args.db_path}...")
    init_db(args.db_path, args.drop_first)

    if not args.init_only:
        logger.info("Starting data load...")
        load_from_json(args.json_file, args.db_path)
        logger.info("Load complete.")

if __name__ == "__main__":
    main()
