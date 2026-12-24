"""Step 7: the data figures, draft guideline Figure 2 and the planet-table example.

Run from the code folder:  python scripts/07_plot_data_figures.py

Reads   data/derived/sample_audit.csv, data/derived/planets_clean.csv
Writes  figures/fig2_sample_selection.png and .pdf   sample selection and measurement coverage
        figures/data_structure.png and .pdf          what the planet table looks like
"""
import pandas as pd

from utils import data_utils, plot_utils

EXAMPLE_SYSTEMS = ["Kepler-36", "LP 890-9", "55 Cnc", "Kepler-20"]


def main():
    config = data_utils.load_config()
    manifest = data_utils.load_manifest(config)
    audit = pd.read_csv(data_utils.DERIVED_DIR / "sample_audit.csv").set_index("step")
    planets = pd.read_csv(data_utils.DERIVED_DIR / "planets_clean.csv", low_memory=False)
    plot_utils.plot_figure2(audit, planets[planets["in_primary"]], manifest["downloaded_utc"])
    plot_utils.plot_data_structure(planets, config, EXAMPLE_SYSTEMS)


if __name__ == "__main__":
    main()
