"""
Parser that flattens deeply nested ClinicalTrials.gov study JSON
into clean, tabular records.

Each public function accepts a *raw study dict* (the object inside
the ``studies`` array returned by the API) and returns a flat
dictionary ready for CSV / database insertion.
"""

import logging
from typing import Any, Optional

from pipeline.cleaner import clean_text
from pipeline.transform import transform_study

logger = logging.getLogger(__name__)


#  Helpers 

def _get(data: dict, *keys: str, default: Any = None) -> Any:
    """Safely traverse nested dicts."""
    current = data
    for key in keys:
        if isinstance(current, dict):
            current = current.get(key, default)
        else:
            return default
    return current


def _join_list(items: list | None, sep: str = " | ") -> str:
    """Join a list of strings; return empty string if None."""
    if not items:
        return ""
    return sep.join(str(i) for i in items)


#  Extraction helpers for complex sub-structures 

def _parse_interventions(arms_module: dict | None) -> str:
    """Extract intervention names + types as a joined string."""
    if not arms_module:
        return ""
    interventions = arms_module.get("interventions", [])
    parts = []
    for iv in interventions:
        iv_type = iv.get("type", "")
        iv_name = iv.get("name", "")
        parts.append(f"{iv_type}: {iv_name}" if iv_type else iv_name)
    return " | ".join(parts)


def _parse_interventions_detailed(arms_module: dict | None) -> list[dict]:
    """Return a list of intervention dicts with name, type, and description."""
    if not arms_module:
        return []
    interventions = arms_module.get("interventions", [])
    return [
        {
            "type": iv.get("type", ""),
            "name": iv.get("name", ""),
            "description": clean_text(iv.get("description", "")),
            "other_names": iv.get("otherNames", []),
        }
        for iv in interventions
    ]


def _parse_locations(contacts_module: dict | None) -> str:
    """Extract locations as 'City, Country (lat, lon)' joined string."""
    if not contacts_module:
        return ""
    locations = contacts_module.get("locations", [])
    parts = []
    for loc in locations:
        city = loc.get("city", "")
        country = loc.get("country", "")
        geo = loc.get("geoPoint", {})
        lat = geo.get("lat", "")
        lon = geo.get("lon", "")
        label = f"{city}, {country}"
        if lat and lon:
            label += f" ({lat}, {lon})"
        parts.append(label)
    return " | ".join(parts)


def _parse_locations_detailed(contacts_module: dict | None) -> list[dict]:
    """Return a list of location dicts with facility, city, country, lat, lon."""
    if not contacts_module:
        return []
    locations = contacts_module.get("locations", [])
    return [
        {
            "facility": loc.get("facility", ""),
            "city": loc.get("city", ""),
            "state": loc.get("state", ""),
            "zip": loc.get("zip", ""),
            "country": loc.get("country", ""),
            "lat": _get(loc, "geoPoint", "lat", default=None),
            "lon": _get(loc, "geoPoint", "lon", default=None),
        }
        for loc in locations
    ]


def _parse_outcomes(outcomes: list | None) -> str:
    """Extract outcome measures as a joined string."""
    if not outcomes:
        return ""
    return " | ".join(o.get("measure", "") for o in outcomes)


def _parse_outcomes_detailed(outcomes: list | None) -> list[dict]:
    """Return a list of outcome dicts with measure, description, timeFrame."""
    if not outcomes:
        return []
    return [
        {
            "measure": o.get("measure", ""),
            "description": clean_text(o.get("description", "")),
            "time_frame": o.get("timeFrame", ""),
        }
        for o in outcomes
    ]


#  Main parser 

def parse_study(raw_study: dict) -> Optional[dict]:
    """
    Flatten a single study JSON into a record dict.

    Returns two categories of fields:
    - **Scalar fields** (str / int / None) -- suitable for CSV columns.
    - **Detailed fields** (lists of dicts) -- stored in the JSON export
      for full-fidelity downstream use.

    Parameters
    ----------
    raw_study : dict
        A single element from the API ``studies`` array.

    Returns
    -------
    Optional[dict]
        Flat record with all extracted fields, or None if validation fails.
    """
    proto = raw_study.get("protocolSection", {})

    ident = proto.get("identificationModule", {})
    status = proto.get("statusModule", {})
    desc = proto.get("descriptionModule", {})
    conds = proto.get("conditionsModule", {})
    design = proto.get("designModule", {})
    arms = proto.get("armsInterventionsModule", {})
    outcomes_mod = proto.get("outcomesModule", {})
    eligibility = proto.get("eligibilityModule", {})
    contacts = proto.get("contactsLocationsModule", {})
    sponsor_mod = proto.get("sponsorCollaboratorsModule", {})

    nct_id = ident.get("nctId", "")

    record = {
        #  Identification 
        "nct_id": nct_id,
        "brief_title": ident.get("briefTitle", ""),
        "official_title": ident.get("officialTitle", ""),
        "org_study_id": _get(ident, "orgStudyIdInfo", "id", default=""),
        "sponsor": _get(sponsor_mod, "leadSponsor", "name", default=""),
        "sponsor_class": _get(sponsor_mod, "leadSponsor", "class", default=""),

        #  Status & Dates 
        "overall_status": status.get("overallStatus", ""),
        "start_date": _get(status, "startDateStruct", "date", default=""),
        "primary_completion_date": _get(
            status, "primaryCompletionDateStruct", "date", default=""
        ),
        "completion_date": _get(
            status, "completionDateStruct", "date", default=""
        ),
        "study_first_post_date": _get(
            status, "studyFirstPostDateStruct", "date", default=""
        ),
        "last_update_post_date": _get(
            status, "lastUpdatePostDateStruct", "date", default=""
        ),

        #  Study Design 
        "study_type": _get(design, "studyType", default=""),
        "phases": _join_list(_get(design, "phases", default=[])),
        "enrollment": _get(design, "enrollmentInfo", "count", default=None),
        "enrollment_type": _get(
            design, "enrollmentInfo", "type", default=""
        ),
        "allocation": _get(design, "designInfo", "allocation", default=""),
        "intervention_model": _get(
            design, "designInfo", "interventionModel", default=""
        ),
        "primary_purpose": _get(
            design, "designInfo", "primaryPurpose", default=""
        ),
        "masking": _get(
            design, "designInfo", "maskingInfo", "masking", default=""
        ),

        #  Conditions 
        "conditions": _join_list(conds.get("conditions", [])),

        #  Interventions (flat) 
        "interventions": _parse_interventions(arms),

        #  Descriptions (cleaned) 
        "brief_summary": clean_text(desc.get("briefSummary", "")),
        "detailed_description": clean_text(
            desc.get("detailedDescription", "")
        ),

        #  Eligibility 
        "eligibility_criteria": clean_text(
            eligibility.get("eligibilityCriteria", "")
        ),
        "sex": eligibility.get("sex", ""),
        "age_groups": _join_list(eligibility.get("stdAges", [])),
        "healthy_volunteers": eligibility.get("healthyVolunteers", None),

        #  Outcomes (flat) 
        "primary_outcomes": _parse_outcomes(
            outcomes_mod.get("primaryOutcomes")
        ),
        "secondary_outcomes": _parse_outcomes(
            outcomes_mod.get("secondaryOutcomes")
        ),

        #  Locations (flat) 
        "locations": _parse_locations(contacts),

        #  Detailed sub-structures (for JSON export only) 
        "_interventions_detail": _parse_interventions_detailed(arms),
        "_locations_detail": _parse_locations_detailed(contacts),
        "_primary_outcomes_detail": _parse_outcomes_detailed(
            outcomes_mod.get("primaryOutcomes")
        ),
        "_secondary_outcomes_detail": _parse_outcomes_detailed(
            outcomes_mod.get("secondaryOutcomes")
        ),
    }

    logger.debug("Parsed study %s", nct_id)
    return transform_study(record)


def parse_studies(raw_studies: list[dict]) -> list[dict]:
    """Parse a list of raw study dicts into flat records, dropping invalid ones."""
    parsed = [parse_study(s) for s in raw_studies]
    return [p for p in parsed if p is not None]
