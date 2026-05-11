"""
Text cleaner for clinical trial descriptions.

ClinicalTrials.gov API v2 returns rich-text fields in CommonMark
Markdown format, and legacy records may still contain HTML fragments.
This module strips markup to produce clean plain text suitable for
CSV export and downstream NLP processing.
"""

import html
import re


#  Compiled patterns 
_HTML_TAG = re.compile(r"<[^>]+>")
_MARKDOWN_BOLD_ITALIC = re.compile(r"(\*{1,3}|_{1,3})")
_MARKDOWN_HEADING = re.compile(r"^#{1,6}\s+", re.MULTILINE)
_MARKDOWN_LINK = re.compile(r"\[([^\]]+)\]\([^)]+\)")
_MARKDOWN_IMAGE = re.compile(r"!\[([^\]]*)\]\([^)]+\)")
_EXCESSIVE_NEWLINES = re.compile(r"\n{3,}")
_EXCESSIVE_SPACES = re.compile(r"[ \t]{2,}")


def clean_text(text: str | None) -> str:
    """
    Strip HTML / Markdown markup and normalise whitespace.

    Parameters
    ----------
    text : str or None
        Raw text that may contain HTML tags, Markdown formatting,
        or HTML-escaped entities.

    Returns
    -------
    str
        Plain text with normalised whitespace.  Returns an empty
        string when *text* is ``None`` or blank.
    """
    if not text:
        return ""

    # 1. Unescape HTML entities  (&amp; -> &, &#8212; -> --, etc.)
    text = html.unescape(text)

    # 2. Remove HTML tags
    text = _HTML_TAG.sub("", text)

    # 3. Remove Markdown images (before links so ![alt](url) is caught first)
    text = _MARKDOWN_IMAGE.sub(r"\1", text)

    # 4. Convert Markdown links [label](url) -> label
    text = _MARKDOWN_LINK.sub(r"\1", text)

    # 5. Strip Markdown bold/italic markers
    text = _MARKDOWN_BOLD_ITALIC.sub("", text)

    # 6. Strip Markdown heading prefixes
    text = _MARKDOWN_HEADING.sub("", text)

    # 7. Collapse excessive whitespace
    text = _EXCESSIVE_NEWLINES.sub("\n\n", text)
    text = _EXCESSIVE_SPACES.sub(" ", text)

    return text.strip()
