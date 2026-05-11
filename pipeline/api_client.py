"""
ClinicalTrials.gov API v2 client.

Fetches study data with automatic pagination, retry logic, and raw
response archival.
"""

import json
import logging
import time
from typing import Generator

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from pipeline import config

logger = logging.getLogger(__name__)


def _build_session() -> requests.Session:
    """Create a requests session with retry / back-off."""
    session = requests.Session()
    retry_strategy = Retry(
        total=config.MAX_RETRIES,
        backoff_factor=config.RETRY_BACKOFF_FACTOR,
        status_forcelist=[429, 500, 502, 503, 504],
        allowed_methods=["GET"],
    )
    adapter = HTTPAdapter(max_retries=retry_strategy)
    session.mount("https://", adapter)
    session.mount("http://", adapter)
    return session


def fetch_studies(
    condition: str = config.DEFAULT_CONDITION,
    max_pages: int = config.DEFAULT_MAX_PAGES,
    page_size: int = config.DEFAULT_PAGE_SIZE,
    save_raw: bool = True,
) -> Generator[dict, None, None]:
    """
    Yield individual study dicts from the ClinicalTrials.gov API.

    Automatically paginates using ``nextPageToken`` and optionally saves
    each raw API response page to ``data/raw/``.

    Parameters
    ----------
    condition : str
        Medical condition to search for (maps to ``query.cond``).
    max_pages : int
        Maximum number of API pages to fetch.
    page_size : int
        Number of studies per page (API max is 1000).
    save_raw : bool
        If True, dump each page response to ``data/raw/page_NNN.json``.

    Yields
    ------
    dict
        A single study JSON object (the ``protocolSection`` + ``derivedSection``
        structure returned by the API).
    """
    session = _build_session()
    next_page_token = None
    total_yielded = 0

    for page_num in range(1, max_pages + 1):
        params: dict = {
            "query.cond": condition,
            "pageSize": page_size,
            "format": "json",
        }
        if next_page_token:
            params["pageToken"] = next_page_token

        logger.info(
            "Fetching page %d (condition=%r, pageSize=%d) ...",
            page_num, condition, page_size,
        )

        try:
            resp = session.get(
                config.STUDIES_ENDPOINT,
                params=params,
                timeout=config.REQUEST_TIMEOUT,
            )
            resp.raise_for_status()
        except requests.RequestException as exc:
            logger.error("Request failed on page %d: %s", page_num, exc)
            break

        data = resp.json()

        #  Archive raw response 
        if save_raw:
            raw_path = config.RAW_DIR / f"page_{page_num:03d}.json"
            with open(raw_path, "w", encoding="utf-8") as fh:
                json.dump(data, fh, indent=2, ensure_ascii=False)
            logger.debug("Saved raw response -> %s", raw_path)

        #  Yield studies 
        studies = data.get("studies", [])
        if not studies:
            logger.info("No studies returned on page %d -- stopping.", page_num)
            break

        for study in studies:
            total_yielded += 1
            yield study

        logger.info(
            "Page %d complete -- %d studies this page, %d total so far.",
            page_num, len(studies), total_yielded,
        )

        #  Pagination 
        next_page_token = data.get("nextPageToken")
        if not next_page_token:
            logger.info("No nextPageToken -- all pages fetched.")
            break

        # Polite delay between pages to avoid hammering the API
        time.sleep(0.5)

    logger.info("Extraction complete -- %d studies fetched.", total_yielded)
