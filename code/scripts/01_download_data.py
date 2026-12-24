"""Step 1: download a dated snapshot of the NASA Exoplanet Archive.

Run from the code folder:  python scripts/01_download_data.py

Writes data/raw/<today's UTC date>/ with the three query answers and
manifest.json (queries, download time, checksums). The snapshot is never
edited afterwards (guideline section 3.1).
"""
from datetime import datetime, timezone

from utils import data_utils


def main():
    folder = data_utils.RAW_DIR / datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if folder.exists():
        print("%s already exists; a snapshot is never overwritten." % folder)
        return
    data_utils.download_snapshot(folder)
    print("Snapshot saved in %s" % folder.relative_to(data_utils.PROJECT_DIR))
    print("Put this folder in config/classification_config.yaml (snapshot_dir) to use it.")


if __name__ == "__main__":
    main()
