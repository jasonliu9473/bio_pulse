"""
Storage module -- writes parsed records to CSV and JSON.

CSV export includes only scalar fields (strings, numbers) for easy
spreadsheet / SQL import.  JSON export preserves the full nested
detail fields (interventions, locations, outcomes) for downstream
use by the vector DB and analytics engine.
"""

import csv
import json
import logging
from pathlib import Path

from pipeline import config

logger = logging.getLogger(__name__)

# Fields that contain nested structures -- excluded from CSV, kept in JSON
_DETAIL_FIELDS = {
    "_interventions_detail",
    "_locations_detail",
    "_primary_outcomes_detail",
    "_secondary_outcomes_detail",
}


def save_to_csv(
    records: list[dict],
    output_path: Path | None = None,
) -> Path:
    """
    Write records to a CSV file (scalar fields only).

    Parameters
    ----------
    records : list[dict]
        Parsed study records from ``parser.parse_study``.
    output_path : Path, optional
        Destination file.  Defaults to ``data/processed/studies.csv``.

    Returns
    -------
    Path
        The path of the written file.
    """
    if not records:
        logger.warning("No records to write -- skipping CSV export.")
        return output_path or config.PROCESSED_DIR / "studies.csv"

    output_path = output_path or config.PROCESSED_DIR / "studies.csv"
    output_path.parent.mkdir(parents=True, exist_ok=True)

    # Use the union of all record keys (minus detail fields) as column headers
    # so columns are never silently dropped when records have varying shapes.
    all_keys: dict = {}
    for r in records:
        for k in r:
            if k not in _DETAIL_FIELDS:
                all_keys[k] = None  # ordered dict trick to preserve insertion order
    fieldnames = list(all_keys)

    with open(output_path, "w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(
            fh,
            fieldnames=fieldnames,
            extrasaction="ignore",        # silently drop detail fields
            quoting=csv.QUOTE_MINIMAL,
        )
        writer.writeheader()
        writer.writerows(records)

    logger.info("CSV saved -> %s  (%d rows)", output_path, len(records))
    return output_path


def save_to_json(
    records: list[dict],
    output_path: Path | None = None,
) -> Path:
    """
    Write records to a JSON file (full fidelity, including nested detail).

    Parameters
    ----------
    records : list[dict]
        Parsed study records from ``parser.parse_study``.
    output_path : Path, optional
        Destination file.  Defaults to ``data/processed/studies.json``.

    Returns
    -------
    Path
        The path of the written file.
    """
    if not records:
        logger.warning("No records to write -- skipping JSON export.")
        return output_path or config.PROCESSED_DIR / "studies.json"

    output_path = output_path or config.PROCESSED_DIR / "studies.json"
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with open(output_path, "w", encoding="utf-8") as fh:
        json.dump(records, fh, indent=2, ensure_ascii=False, default=str)

    logger.info("JSON saved -> %s  (%d records)", output_path, len(records))
    return output_path


def save_raw_response(data: dict, filename: str) -> Path:
    """
    Dump a raw API response dict to ``data/raw/<filename>``.

    Parameters
    ----------
    data : dict
        The raw JSON response from the API.
    filename : str
        Output filename (e.g. ``"page_001.json"``).

    Returns
    -------
    Path
        The path of the written file.
    """
    out = config.RAW_DIR / filename
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2, ensure_ascii=False)
    logger.debug("Raw response saved -> %s", out)
    return out
