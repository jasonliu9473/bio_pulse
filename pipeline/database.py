"""
Core database operations for Bio-Pulse (SQLite backend).
"""

import logging
import sqlite3
from typing import Dict, Any, List, Optional

from pipeline.config import DB_PATH, DB_DIR

logger = logging.getLogger(__name__)


def get_connection(db_path: Optional[str] = None) -> sqlite3.Connection:
    """Returns a new SQLite connection with row-factory enabled."""
    path = db_path or str(DB_PATH)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def init_db(db_path: Optional[str] = None, drop_first: bool = False):
    """Initializes the SQLite schema."""
    schema_path = DB_DIR / "schema.sqlite.sql"
    if not schema_path.exists():
        raise FileNotFoundError(f"Schema file not found at {schema_path}")

    with open(schema_path, "r", encoding="utf-8") as f:
        schema_sql = f.read()

    conn = get_connection(db_path)
    try:
        if drop_first:
            logger.info("Dropping existing tables...")
            conn.executescript("""
                DROP TABLE IF EXISTS outcomes;
                DROP TABLE IF EXISTS locations;
                DROP TABLE IF EXISTS interventions;
                DROP TABLE IF EXISTS studies;
            """)

        logger.info("Executing schema.sqlite.sql...")
        conn.executescript(schema_sql)
        conn.commit()
    finally:
        conn.close()
    logger.info("Database initialization complete.")


def upsert_study(conn: sqlite3.Connection, record: Dict[str, Any]):
    """Upserts the main study record."""
    conn.execute("""
        INSERT INTO studies (
            nct_id, brief_title, sponsor, sponsor_class,
            overall_status, start_date, completion_date,
            study_type, phases, enrollment,
            conditions, interventions, brief_summary, detailed_description, eligibility_criteria,
            sex, age_groups, healthy_volunteers
        ) VALUES (
            :nct_id, :brief_title, :sponsor, :sponsor_class,
            :overall_status, :start_date, :completion_date,
            :study_type, :phases, :enrollment,
            :conditions, :interventions, :brief_summary, :detailed_description, :eligibility_criteria,
            :sex, :age_groups, :healthy_volunteers
        )
        ON CONFLICT (nct_id) DO UPDATE SET
            brief_title = excluded.brief_title,
            sponsor = excluded.sponsor,
            sponsor_class = excluded.sponsor_class,
            overall_status = excluded.overall_status,
            start_date = excluded.start_date,
            completion_date = excluded.completion_date,
            study_type = excluded.study_type,
            phases = excluded.phases,
            enrollment = excluded.enrollment,
            conditions = excluded.conditions,
            interventions = excluded.interventions,
            brief_summary = excluded.brief_summary,
            detailed_description = excluded.detailed_description,
            eligibility_criteria = excluded.eligibility_criteria,
            sex = excluded.sex,
            age_groups = excluded.age_groups,
            healthy_volunteers = excluded.healthy_volunteers;
    """, record)


def insert_interventions(conn: sqlite3.Connection, nct_id: str, details: List[Dict[str, Any]]):
    conn.execute("DELETE FROM interventions WHERE nct_id = ?", (nct_id,))
    for inv in details:
        conn.execute("""
            INSERT INTO interventions (nct_id, type, name, description)
            VALUES (?, ?, ?, ?)
        """, (nct_id, inv.get("type"), inv.get("name"), inv.get("description")))


def insert_locations(conn: sqlite3.Connection, nct_id: str, details: List[Dict[str, Any]]):
    conn.execute("DELETE FROM locations WHERE nct_id = ?", (nct_id,))
    for loc in details:
        conn.execute("""
            INSERT INTO locations (nct_id, facility, city, state, zip, country, lat, lon)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (nct_id, loc.get("facility"), loc.get("city"), loc.get("state"),
              loc.get("zip"), loc.get("country"), loc.get("lat"), loc.get("lon")))


def insert_outcomes(conn: sqlite3.Connection, nct_id: str, category: str, details: List[Dict[str, Any]]):
    conn.execute("DELETE FROM outcomes WHERE nct_id = ? AND category = ?", (nct_id, category))
    for out in details:
        conn.execute("""
            INSERT INTO outcomes (nct_id, category, measure, description, time_frame)
            VALUES (?, ?, ?, ?, ?)
        """, (nct_id, category, out.get("measure"), out.get("description"), out.get("time_frame")))


def load_records(records: List[Dict[str, Any]], db_path: Optional[str] = None) -> Dict[str, int]:
    """Loads a batch of records into the database within atomic transactions per record."""
    stats = {"processed": 0, "success": 0, "failed": 0}
    conn = get_connection(db_path)
    try:
        for record in records:
            stats["processed"] += 1
            try:
                nct_id = record["nct_id"]

                # Extract detail lists
                interventions = record.get("_interventions_detail", [])
                locations = record.get("_locations_detail", [])
                primary_outcomes = record.get("_primary_outcomes_detail", [])
                secondary_outcomes = record.get("_secondary_outcomes_detail", [])

                # Execute atomically per study
                upsert_study(conn, record)
                insert_interventions(conn, nct_id, interventions)
                insert_locations(conn, nct_id, locations)
                insert_outcomes(conn, nct_id, "primary", primary_outcomes)
                insert_outcomes(conn, nct_id, "secondary", secondary_outcomes)

                conn.commit()
                stats["success"] += 1
            except Exception as e:
                conn.rollback()
                stats["failed"] += 1
                logger.error(f"Failed to load record {record.get('nct_id')}: {e}")
    finally:
        conn.close()

    logger.info(f"Load complete. Success: {stats['success']}, Failed: {stats['failed']}")
    return stats
