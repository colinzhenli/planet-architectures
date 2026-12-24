"""Step 11: does the radius branch give the same class as the mass branch? (pilot)

Run from the code folder:  python scripts/11_plot_crosstab.py

Reads   data/derived/systems_classified_pilot.csv
Writes  figures/pilot_crosstab.png and .pdf

The pilot systems were picked by hand to show special cases, so these
numbers are a check of the method, not a statistic of the archive.
"""
import pandas as pd

from utils import data_utils, plot_utils


def main():
    config = data_utils.load_config()
    table = pd.read_csv(data_utils.DERIVED_DIR / "systems_classified_pilot.csv")
    radius = table[table["branch"] == "radius"].set_index("system_id")["primary_class"]
    mass = table[table["branch"] == "mass"].set_index("system_id")["primary_class"]

    plot_utils.plot_crosstab(radius, mass, config["snapshot_dir"].split("/")[-1])
    same = sum(radius[s] == mass[s] for s in radius.index)
    both_u = sum(radius[s] == "U" and mass[s] == "U" for s in radius.index)
    typed = [s for s in radius.index if radius[s] != "U" and mass[s] != "U"]
    differ = [s for s in typed if radius[s] != mass[s]]
    print("Same class in both branches: %d of %d systems (%d of them U in both)" % (same, len(radius), both_u))
    print("Class other than U in both branches: %d systems, of which %d differ: %s"
          % (len(typed), len(differ), ", ".join(differ)))


if __name__ == "__main__":
    main()
