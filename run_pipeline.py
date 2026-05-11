#!/usr/bin/env python3
"""
Automated Pipeline Runner for Bio-Pulse.
Intended to be run via Cron or Windows Task Scheduler.
Logs output to the `logs/` directory.
"""

import datetime
import logging
import os
import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
DB_PATH = PROJECT_ROOT / "data" / "biopulse.db"

# Setup specialized logging for the cron job
LOG_DIR = Path(__file__).parent / "logs"
LOG_DIR.mkdir(parents=True, exist_ok=True)

# Create a log file with today's date
today = datetime.datetime.now().strftime("%Y-%m-%d")
log_file = LOG_DIR / f"pipeline_run_{today}.log"

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.FileHandler(log_file),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger("cron_runner")

def run_pipeline():
    logger.info("="*50)
    logger.info("Starting Automated ETL Run")
    logger.info("="*50)
    
    # We will run the main logic and pipe it to standard out, but keep the log level at INFO
    # We load directly into DB, use default max-pages
    cmd = [
        sys.executable, "main.py",
        "--load-db",
        "--db-path", str(DB_PATH),
        "--log-level", "INFO"
    ]
    
    try:
        # Run process, streaming output
        process = subprocess.run(
            cmd,
            cwd=str(LOG_DIR.parent),
            check=True,
            capture_output=True,
            text=True
        )
        
        # Log the output
        for line in process.stdout.splitlines():
            if line.strip():
                logger.info(line.strip())
                
        logger.info("Automated ETL Run Completed Successfully.")
        
    except subprocess.CalledProcessError as e:
        logger.error(f"ETL Pipeline Failed with Exit Code {e.returncode}")
        logger.error("---- STDERR ----")
        for line in e.stderr.splitlines():
            logger.error(line.strip())
        logger.error("----------------")
        sys.exit(1)

if __name__ == "__main__":
    run_pipeline()
