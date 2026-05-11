#!/usr/bin/env python3
"""
Bio-Pulse CLI -- Clinical Trial Data Extraction Pipeline.

Usage
-----
    python main.py --condition "Immunotherapy" --max-pages 5
    python main.py --condition "Alzheimer" --max-pages 3 --page-size 50
    python main.py --help
"""

import argparse
import logging
import sys
import time
from collections import Counter

from pipeline import config
from pipeline.api_client import fetch_studies
from pipeline.parser import parse_study
from pipeline.storage import save_to_csv, save_to_json
from pipeline.loader import load_from_records
from pipeline.database import init_db
from pipeline.embeddings import generate_embeddings


def _setup_logging(level: str = config.LOG_LEVEL) -> None:
    """Configure root logger with a clean console format."""
    logging.basicConfig(
        level=getattr(logging, level.upper(), logging.INFO),
        format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
        datefmt="%H:%M:%S",
    )


def _print_summary(records: list[dict]) -> None:
    """Print a human-readable summary of the extraction results."""
    if not records:
        print("\n[!] No studies were extracted.")
        return

    status_counts = Counter(r["overall_status"] for r in records)
    phase_counts = Counter(r["phases"] for r in records if r["phases"])

    # Collect unique conditions across all studies
    all_conditions: Counter = Counter()
    for r in records:
        for c in r["conditions"].split(" | "):
            c = c.strip()
            if c:
                all_conditions[c] += 1

    # Date range
    dates = [r["start_date"] for r in records if r["start_date"]]
    date_min = min(dates) if dates else "N/A"
    date_max = max(dates) if dates else "N/A"

    # Location countries
    countries: Counter = Counter()
    for r in records:
        for loc in r.get("_locations_detail", []):
            country = loc.get("country", "")
            if country:
                countries[country] += 1

    print("\n" + "=" * 60)
    print("  BIO-PULSE -- Extraction Summary")
    print("=" * 60)
    print(f"  Total studies extracted : {len(records)}")
    print(f"  Start-date range       : {date_min}  ->  {date_max}")
    print()

    print("  Status breakdown:")
    for status, count in status_counts.most_common():
        print(f"    {status:<30s} {count:>5d}")
    print()

    print("  Phase breakdown:")
    for phase, count in phase_counts.most_common():
        print(f"    {phase:<30s} {count:>5d}")
    print()

    if countries:
        print(f"  Countries represented  : {len(countries)}")
        for country, count in countries.most_common(10):
            print(f"    {country:<30s} {count:>5d}")
        print()

    print(f"  Unique conditions      : {len(all_conditions)}")
    print("  Top 10 conditions:")
    for cond, count in all_conditions.most_common(10):
        print(f"    {cond[:50]:<50s} {count:>5d}")
    print("=" * 60)


def main() -> None:
    """Entry point -- parse CLI args and run the pipeline."""
    parser = argparse.ArgumentParser(
        description="Bio-Pulse: Extract clinical trial data from ClinicalTrials.gov",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  python main.py --condition Immunotherapy --max-pages 2\n"
            "  python main.py --condition Alzheimer --page-size 50 --max-pages 5\n"
        ),
    )
    parser.add_argument(
        "--condition", "-c",
        default=config.DEFAULT_CONDITION,
        help=f"Medical condition to search for (default: {config.DEFAULT_CONDITION})",
    )
    parser.add_argument(
        "--max-pages", "-m",
        type=int,
        default=config.DEFAULT_MAX_PAGES,
        help=f"Maximum API pages to fetch (default: {config.DEFAULT_MAX_PAGES})",
    )
    parser.add_argument(
        "--page-size", "-p",
        type=int,
        default=config.DEFAULT_PAGE_SIZE,
        help=f"Studies per page (default: {config.DEFAULT_PAGE_SIZE})",
    )
    parser.add_argument(
        "--output-dir", "-o",
        default=None,
        help="Override output directory (default: data/processed/)",
    )
    parser.add_argument(
        "--no-raw",
        action="store_true",
        help="Skip saving raw API responses",
    )
    parser.add_argument(
        "--load-db",
        action="store_true",
        help="Load extracted data directly into SQLite",
    )
    parser.add_argument(
        "--db-path",
        default=None,
        help="Override SQLite database path (default: data/biopulse.db)",
    )
    parser.add_argument(
        "--embed",
        action="store_true",
        help="Update vector store with new study embeddings after DB load",
    )
    parser.add_argument(
        "--log-level",
        default=config.LOG_LEVEL,
        choices=["DEBUG", "INFO", "WARNING", "ERROR"],
        help="Logging verbosity",
    )

    args = parser.parse_args()
    _setup_logging(args.log_level)
    logger = logging.getLogger("bio-pulse")

    logger.info(
        "Starting Bio-Pulse pipeline  condition=%r  max_pages=%d  page_size=%d",
        args.condition, args.max_pages, args.page_size,
    )

    #  Extract 
    t0 = time.perf_counter()
    records: list[dict] = []

    for raw_study in fetch_studies(
        condition=args.condition,
        max_pages=args.max_pages,
        page_size=args.page_size,
        save_raw=not args.no_raw,
    ):
        record = parse_study(raw_study)
        if record:
            records.append(record)

    elapsed = time.perf_counter() - t0
    logger.info("Extraction + parsing completed in %.1f s", elapsed)

    #  Store 
    if args.output_dir:
        from pathlib import Path
        out = Path(args.output_dir)
        csv_path = save_to_csv(records, out / "studies.csv")
        json_path = save_to_json(records, out / "studies.json")
    else:
        csv_path = save_to_csv(records)
        json_path = save_to_json(records)

    #  Summary 
    _print_summary(records)
    print(f"\n  CSV  -> {csv_path}")
    print(f"  JSON -> {json_path}\n")

    #  Load to Database 
    if args.load_db:
        logger.info("Loading records into SQLite...")
        try:
            init_db(args.db_path)
            stats = load_from_records(records, args.db_path)
            print(f"  DB   -> Successfully loaded (Success: {stats['success']}, Failed: {stats['failed']})\n")
        except Exception as e:
            print(f"  DB   -> Load failed: {e}\n")

    #  Embed 
    if args.embed:
        logger.info("Updating vector store embeddings...")
        try:
            generate_embeddings(args.db_path)
            print(f"  RAG  -> Vector store updated at data/vector_store\n")
        except Exception as e:
            logger.error(f"Embedding failed: {e}")
            print(f"  RAG  -> Embedding failed: {e}\n")


if __name__ == "__main__":
    main()
