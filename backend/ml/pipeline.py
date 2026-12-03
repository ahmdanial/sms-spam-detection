"""Shared preprocessing used by BOTH training and inference.

Keeping this in one module guarantees that a message is cleaned the same way
when the model is fitted and when a user submits a new SMS.
"""
import re

_NON_ALNUM = re.compile(r"[^a-z0-9\s]")
_SPACES = re.compile(r"\s+")


def preprocess_text(text) -> str:
    """Lowercase, replace punctuation/non-ASCII with spaces, collapse whitespace.

    Identical to `preprocess_text` in ML_SMS_Project_Report.ipynb (Section 4.1).
    """
    text = _NON_ALNUM.sub(" ", str(text).lower())
    return _SPACES.sub(" ", text).strip()
