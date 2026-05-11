-- ============================================================================
-- Bio-Pulse — SQLite Schema
-- Adapted from the PostgreSQL schema for local development
-- ============================================================================

-- ── Studies (main entity) ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS studies (
    nct_id                  TEXT     PRIMARY KEY,
    brief_title             TEXT,
    sponsor                 TEXT,
    sponsor_class           TEXT,

    -- Status & Dates
    overall_status          TEXT,
    start_date              TEXT,
    completion_date         TEXT,

    -- Study Design
    study_type              TEXT,
    phases                  TEXT,
    enrollment              INTEGER,

    -- Conditions & Interventions (pipe-separated flat summaries)
    conditions              TEXT,
    interventions           TEXT,

    -- Free-text (cleaned)
    brief_summary           TEXT,
    detailed_description    TEXT,
    eligibility_criteria    TEXT,

    -- Eligibility
    sex                     TEXT,
    age_groups              TEXT,
    healthy_volunteers      INTEGER,  -- 0/1 boolean

    -- Timestamps
    created_at              TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at              TEXT    NOT NULL DEFAULT (datetime('now'))
);


-- ── Interventions (one row per intervention per study) ────────────────────

CREATE TABLE IF NOT EXISTS interventions (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    nct_id                  TEXT    NOT NULL REFERENCES studies(nct_id) ON DELETE CASCADE,
    type                    TEXT,
    name                    TEXT,
    description             TEXT
);


-- ── Locations (one row per site per study) ────────────────────────────────

CREATE TABLE IF NOT EXISTS locations (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    nct_id                  TEXT    NOT NULL REFERENCES studies(nct_id) ON DELETE CASCADE,
    facility                TEXT,
    city                    TEXT,
    state                   TEXT,
    zip                     TEXT,
    country                 TEXT,
    lat                     REAL,
    lon                     REAL
);


-- ── Outcomes (primary + secondary unified) ────────────────────────────────

CREATE TABLE IF NOT EXISTS outcomes (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    nct_id                  TEXT    NOT NULL REFERENCES studies(nct_id) ON DELETE CASCADE,
    category                TEXT    NOT NULL CHECK (category IN ('primary', 'secondary')),
    measure                 TEXT,
    description             TEXT,
    time_frame              TEXT
);


-- ============================================================================
-- Indexes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_studies_status          ON studies (overall_status);
CREATE INDEX IF NOT EXISTS idx_studies_sponsor         ON studies (sponsor);
CREATE INDEX IF NOT EXISTS idx_studies_phases          ON studies (phases);
CREATE INDEX IF NOT EXISTS idx_studies_study_type      ON studies (study_type);

CREATE INDEX IF NOT EXISTS idx_interventions_nct_id    ON interventions (nct_id);
CREATE INDEX IF NOT EXISTS idx_locations_nct_id        ON locations (nct_id);
CREATE INDEX IF NOT EXISTS idx_outcomes_nct_id         ON outcomes (nct_id);

CREATE INDEX IF NOT EXISTS idx_locations_country       ON locations (country);
CREATE INDEX IF NOT EXISTS idx_locations_geo           ON locations (lat, lon);

CREATE INDEX IF NOT EXISTS idx_outcomes_category       ON outcomes (category);


-- ============================================================================
-- Trigger: auto-update updated_at on studies
-- ============================================================================

CREATE TRIGGER IF NOT EXISTS trg_studies_updated_at
    AFTER UPDATE ON studies
    FOR EACH ROW
BEGIN
    UPDATE studies SET updated_at = datetime('now') WHERE nct_id = OLD.nct_id;
END;
