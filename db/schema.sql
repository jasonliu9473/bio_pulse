-- ============================================================================
-- Bio-Pulse — PostgreSQL Schema
-- Week 2: Normalized clinical trial data storage (Pruned)
-- ============================================================================

-- ── Studies (main entity) ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS studies (
    nct_id                  VARCHAR(15)     PRIMARY KEY,
    brief_title             TEXT,
    sponsor                 VARCHAR(500),
    sponsor_class           VARCHAR(50),

    -- Status & Dates
    overall_status          VARCHAR(50),
    start_date              VARCHAR(20),
    completion_date         VARCHAR(20),

    -- Study Design
    study_type              VARCHAR(50),
    phases                  VARCHAR(100),
    enrollment              INTEGER,

    -- Conditions & Interventions (pipe-separated flat summaries)
    conditions              TEXT,
    interventions           TEXT,

    -- Free-text (cleaned)
    brief_summary           TEXT,
    detailed_description    TEXT,
    eligibility_criteria    TEXT,

    -- Eligibility
    sex                     VARCHAR(10),
    age_groups              VARCHAR(100),
    healthy_volunteers      BOOLEAN,

    -- Timestamps
    created_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);


-- ── Interventions (one row per intervention per study) ────────────────────

CREATE TABLE IF NOT EXISTS interventions (
    id                      SERIAL          PRIMARY KEY,
    nct_id                  VARCHAR(15)     NOT NULL REFERENCES studies(nct_id) ON DELETE CASCADE,
    type                    VARCHAR(100),
    name                    VARCHAR(500),
    description             TEXT
);


-- ── Locations (one row per site per study) ────────────────────────────────

CREATE TABLE IF NOT EXISTS locations (
    id                      SERIAL          PRIMARY KEY,
    nct_id                  VARCHAR(15)     NOT NULL REFERENCES studies(nct_id) ON DELETE CASCADE,
    facility                VARCHAR(500),
    city                    VARCHAR(200),
    state                   VARCHAR(100),
    zip                     VARCHAR(20),
    country                 VARCHAR(100),
    lat                     DOUBLE PRECISION,
    lon                     DOUBLE PRECISION
);


-- ── Outcomes (primary + secondary unified) ────────────────────────────────

CREATE TABLE IF NOT EXISTS outcomes (
    id                      SERIAL          PRIMARY KEY,
    nct_id                  VARCHAR(15)     NOT NULL REFERENCES studies(nct_id) ON DELETE CASCADE,
    category                VARCHAR(10)     NOT NULL CHECK (category IN ('primary', 'secondary')),
    measure                 TEXT,
    description             TEXT,
    time_frame              VARCHAR(200)
);


-- ============================================================================
-- Indexes
-- ============================================================================

-- Studies — common filter / GROUP BY columns
CREATE INDEX IF NOT EXISTS idx_studies_status          ON studies (overall_status);
CREATE INDEX IF NOT EXISTS idx_studies_sponsor         ON studies (sponsor);
CREATE INDEX IF NOT EXISTS idx_studies_phases          ON studies (phases);
CREATE INDEX IF NOT EXISTS idx_studies_study_type      ON studies (study_type);

-- Child tables — FK lookups
CREATE INDEX IF NOT EXISTS idx_interventions_nct_id    ON interventions (nct_id);
CREATE INDEX IF NOT EXISTS idx_locations_nct_id        ON locations (nct_id);
CREATE INDEX IF NOT EXISTS idx_outcomes_nct_id         ON outcomes (nct_id);

-- Locations — geo + country queries
CREATE INDEX IF NOT EXISTS idx_locations_country       ON locations (country);
CREATE INDEX IF NOT EXISTS idx_locations_geo           ON locations (lat, lon);

-- Outcomes — filter by category
CREATE INDEX IF NOT EXISTS idx_outcomes_category       ON outcomes (category);


-- ============================================================================
-- Trigger: auto-update updated_at on studies
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_studies_updated_at ON studies;
CREATE TRIGGER trg_studies_updated_at
    BEFORE UPDATE ON studies
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
