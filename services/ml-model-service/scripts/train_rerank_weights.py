#!/usr/bin/env python3
"""CLI: train CatalogRerank linear weights from rerank_train_dataset.csv."""

from __future__ import annotations

import sys
from pathlib import Path

_ROOT = Path(__file__).resolve().parents[1]
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))

from app.training.train_rerank_weights import main

if __name__ == "__main__":
    raise SystemExit(main())
