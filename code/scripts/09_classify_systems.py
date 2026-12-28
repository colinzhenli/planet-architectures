"""Step 9: classify systems in the radius and mass branches (guideline Tables 3 and 4).

Run from the code folder:  python scripts/09_classify_systems.py

Reads   data/derived/planets_clean.csv, systems_coverage.csv, default_row_gaps.csv,
        membership_check.csv
Writes  data/derived/systems_classified_pilot.csv   two rows per system (radius, mass)
        data/derived/pilot_report.md                the same, for checking by hand

Each row holds the class and, next to it, the descriptors of guideline
sections 4.3 and 5.1: extra notes such as "has a hot giant" or the largest
period ratio. A descriptor never changes the class.

While full_catalog_approved is false in the config, only the pilot systems
are classified: the supervisor has to agree on the primary question first.
"""
import pandas as pd

from utils import audit_utils, classify_utils, data_utils


def main():
    config = data_utils.load_config()
    planets = pd.read_csv(data_utils.DERIVED_DIR / "planets_clean.csv", low_memory=False)
    coverage = pd.read_csv(data_utils.DERIVED_DIR / "systems_coverage.csv").set_index("system_id")
    primary = planets[planets["in_primary"]]

    pilot_reasons = {entry["name"]: entry["why"] for entry in config["pilot_systems"]}
    if config["full_catalog_approved"]:
        system_ids = sorted(primary["system_id"].unique())
        output_name = "systems_classified.csv"
    else:
        system_ids = list(pilot_reasons)
        output_name = "systems_classified_pilot.csv"

    rows = []
    for system_id in system_ids:
        members = primary[primary["system_id"] == system_id]
        n_left_out = int(((planets["system_id"] == system_id) & ~planets["in_primary"]).sum())
        for branch in ["radius", "mass"]:
            row = classify_utils.classify_system(members, branch, config)
            row["sample"] = classify_utils.which_sample(coverage.loc[system_id], branch)
            row["n_controversial_left_out"] = n_left_out
            row["snapshot"] = config["snapshot_dir"]
            row.update(classify_utils.describe_system(members, branch, config))
            rows.append(row)
    results = pd.DataFrame(rows)
    # This count is empty in the radius branch. "Int64" is a whole-number column
    # that allows empty cells; without it pandas would write 3 as 3.0.
    results["n_hill_pairs"] = results["n_hill_pairs"].astype("Int64")
    results.to_csv(data_utils.DERIVED_DIR / output_name, index=False)
    print("Wrote data/derived/%s (%d systems)" % (output_name, len(system_ids)))

    if not config["full_catalog_approved"]:
        gaps = pd.read_csv(data_utils.DERIVED_DIR / "default_row_gaps.csv")
        mismatch = pd.read_csv(data_utils.DERIVED_DIR / "membership_check.csv")
        report = audit_utils.pilot_report(results, planets, pilot_reasons, gaps, mismatch, config)
        (data_utils.DERIVED_DIR / "pilot_report.md").write_text(report, encoding="utf-8")
        print("Wrote data/derived/pilot_report.md")
        print()
        print(results[["system_id", "branch", "n_members", "sequence", "primary_class",
                       "sample", "n_near_boundary"]].to_string(index=False))
        print()
        print("Some of the descriptors (a dash means the number cannot be worked out):")
        print(results[["system_id", "branch", "content", "hot_giant", "compact", "largest_period_ratio",
                       "ordering_score", "min_hill_spacing"]].to_string(index=False, na_rep="-"))


if __name__ == "__main__":
    main()
