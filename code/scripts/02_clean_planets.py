"""Step 2: one tidy table with one row per planet.

Run from the code folder:  python scripts/02_clean_planets.py

Reads   data/raw/<snapshot>/ps_default.csv
Writes  data/derived/planets_clean.csv     one row per planet, with our added columns
        data/derived/exclusions.csv        planets left out of the primary analysis, and why
        data/derived/membership_check.csv  hosts whose planet count differs from sy_pnum
"""
import pandas as pd

from utils import data_utils


def main():
    config = data_utils.load_config()
    manifest = data_utils.load_manifest(config)
    raw = pd.read_csv(data_utils.snapshot_file(config, "ps_default.csv"), low_memory=False)

    planets = data_utils.clean_planets(raw, config)
    excluded = planets.loc[~planets["in_primary"],
                           ["pl_name", "system_id", "discoverymethod", "exclusion_reason"]]
    mismatch = data_utils.count_mismatches(planets)

    data_utils.DERIVED_DIR.mkdir(parents=True, exist_ok=True)
    planets.to_csv(data_utils.DERIVED_DIR / "planets_clean.csv", index=False)
    excluded.to_csv(data_utils.DERIVED_DIR / "exclusions.csv", index=False)
    mismatch.to_csv(data_utils.DERIVED_DIR / "membership_check.csv", index=False)

    print("Snapshot:", config["snapshot_dir"], "downloaded", manifest["downloaded_utc"])
    print("Planets: %d    Host stars: %d" % (len(planets), planets["system_id"].nunique()))
    print("Left out of the primary analysis: %d planets" % len(excluded))
    print("Hosts whose planet count differs from sy_pnum: %d" % len(mismatch))
    for column in ["period_status", "radius_status", "mass_kind", "ecc_status", "a_source"]:
        print()
        print(planets[column].value_counts().to_string())


if __name__ == "__main__":
    main()
