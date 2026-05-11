"""
Data transformation and validation module.
"""
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

def standardize_status(status: Optional[str]) -> str:
    """Normalizes the overall_status field."""
    if not status:
        return "unknown"
    
    # Lowercase and replace spaces/commas with underscores for consistency
    normalized = status.lower().strip().replace(", ", "_").replace(" ", "_").replace("-", "_")
    
    synonyms = {
        "active_not_recruiting": "active_not_recruiting",
        "completed": "completed",
        "enrolling_by_invitation": "enrolling_by_invitation",
        "not_yet_recruiting": "not_yet_recruiting",
        "recruiting": "recruiting",
        "suspended": "suspended",
        "terminated": "terminated",
        "withdrawn": "withdrawn",
        "available": "available",
        "no_longer_available": "no_longer_available",
        "approved_for_marketing": "approved_for_marketing",
        "withheld": "withheld"
    }
    
    return synonyms.get(normalized, "unknown")

def standardize_text(text: Optional[str], default: str = "") -> str:
    """Provides a safe default for textual fields."""
    if not text or not text.strip():
        return default
    return text.strip()

def transform_location(loc: Dict[str, Any]) -> Dict[str, Any]:
    """Validates and standardizes a single location record."""
    lat = loc.get("lat")
    lon = loc.get("lon")
    
    # If coordinates are missing or invalid, set to 0.0 to prevent dashboard crashes
    try:
        if lat is None or lon is None:
            lat, lon = 0.0, 0.0
        else:
            lat = float(lat)
            lon = float(lon)
            # Basic geographic bounds check
            if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
                lat, lon = 0.0, 0.0
    except (ValueError, TypeError):
        lat, lon = 0.0, 0.0
        
    loc["lat"] = lat
    loc["lon"] = lon
    return loc

def transform_study(record: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """
    Transforms and validates a parsed study record.
    Returns None if the record fails critical validation constraints.
    """
    if not record.get("nct_id"):
        logger.warning("Record dropped: Missing nct_id")
        return None
        
    # Standardize Status
    record["overall_status"] = standardize_status(record.get("overall_status"))
    
    # Null safety for textual fields
    record["brief_summary"] = standardize_text(record.get("brief_summary"), default="No summary provided.")
    record["detailed_description"] = standardize_text(record.get("detailed_description"), default="")
    record["eligibility_criteria"] = standardize_text(record.get("eligibility_criteria"), default="No criteria provided.")
    
    # Transform nested locations
    if "_locations_detail" in record:
        record["_locations_detail"] = [transform_location(loc) for loc in record["_locations_detail"]]
        
    return record
