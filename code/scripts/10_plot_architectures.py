"""Step 10: draw the classified systems under the Solar System (guideline Appendix D).

Run from the code folder:  python scripts/10_plot_architectures.py

Reads   data/derived/planets_clean.csv, systems_classified_pilot.csv,
        data/reference/solar_system.csv
Writes  figures/pilot_radius.png/.pdf and figures/pilot_mass.png/.pdf
"""
import pandas as pd

from utils import data_utils, plot_utils


def main():
    config = data_utils.load_config()
    planets = pd.read_csv(data_utils.DERIVED_DIR / "planets_clean.csv", low_memory=False)
    results = pd.read_csv(data_utils.DERIVED_DIR / "systems_classified_pilot.csv")
    solar = data_utils.load_solar_system()
    for branch in ["radius", "mass"]:
        plot_utils.plot_architectures(branch, planets, results, solar, config)


if __name__ == "__main__":
    main()
