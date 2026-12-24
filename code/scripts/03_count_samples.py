"""Step 3: count which systems each analysis sample can use (guideline Table 2).

Run from the code folder:  python scripts/03_count_samples.py

Reads   data/derived/planets_clean.csv, data/raw/<snapshot>/pscomppars.csv.gz
Writes  data/derived/systems_coverage.csv    one row per system: which samples it can join
        data/derived/sample_audit.csv        planets and systems left at each step
        data/derived/coverage_by_method.csv  usable measurements by discovery method
        data/derived/default_row_gaps.csv    values missing from the default row but published elsewhere
"""
import pandas as pd

from utils import data_utils


def main():
    config = data_utils.load_config()
    planets = pd.read_csv(data_utils.DERIVED_DIR / "planets_clean.csv", low_memory=False)
    primary = planets[planets["in_primary"]]

    systems = data_utils.system_coverage(primary)
    audit = data_utils.sample_audit(planets, primary, systems, config)
    coverage = data_utils.coverage_by_method(primary)
    gaps = data_utils.default_row_gaps(primary, data_utils.read_composite(config))

    systems.reset_index().to_csv(data_utils.DERIVED_DIR / "systems_coverage.csv", index=False)
    audit.to_csv(data_utils.DERIVED_DIR / "sample_audit.csv", index=False)
    coverage.round(3).to_csv(data_utils.DERIVED_DIR / "coverage_by_method.csv")
    gaps.to_csv(data_utils.DERIVED_DIR / "default_row_gaps.csv", index=False)

    print(audit.to_string(index=False))
    print()
    print("Share of planets with each usable measurement, by discovery method:")
    print(coverage.round(2).to_string())
    print()
    multi_ids = set(systems.index[systems["n_members"] >= 2])
    for quantity in ["radius", "mass"]:
        part = gaps[gaps["quantity"] == quantity]
        print("No %s in the default row but published elsewhere: %d planets (%d multi-planet systems)"
              % (quantity, len(part), len(set(part["system_id"]) & multi_ids)))


if __name__ == "__main__":
    main()
