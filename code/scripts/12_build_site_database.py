"""Step 12: build the database behind the project web page.

Run from the code folder:  python scripts/12_build_site_database.py

Reads   data/derived/planets_clean.csv, systems_coverage.csv, data_dictionary.csv,
        systems_classified_pilot.csv (or systems_classified.csv once the full
        catalogue is unlocked), membership_audit.csv, sample_audit.csv,
        provenance_audit.csv, data/reference/solar_system.csv
Writes  ../site/data/planets.sqlite
        ../site/img/*.png                 copies of the figures the page shows

The page (site/index.html) runs SQL on this file in the browser. To look at the
page, see "The web page" in the README.
"""
import pandas as pd

from utils import data_utils, site_utils


def main():
    config = data_utils.load_config()
    manifest = data_utils.load_manifest(config)
    planets = pd.read_csv(data_utils.DERIVED_DIR / "planets_clean.csv", low_memory=False)
    coverage = pd.read_csv(data_utils.DERIVED_DIR / "systems_coverage.csv")
    dictionary = pd.read_csv(data_utils.DERIVED_DIR / "data_dictionary.csv")

    # Classes exist for the pilot systems only, until the supervisor agrees
    # on the main question and step 09 is run on the full catalogue.
    everything = config["full_catalog_approved"]
    classes_file = "systems_classified.csv" if everything else "systems_classified_pilot.csv"
    classes = pd.read_csv(data_utils.DERIVED_DIR / classes_file)
    # The cleaned table does not keep positions or catalogue numbers; the page
    # needs them only to draw two of the membership checks.
    raw = pd.read_csv(data_utils.snapshot_file(config, "ps_default.csv"), low_memory=False,
                      usecols=["hostname", "ra", "dec", "gaia_dr3_id", "gaia_dr2_id", "tic_id",
                               "hip_name", "hd_name"])

    tables = {
        "planets": site_utils.planet_table(planets, config),
        "systems": site_utils.system_table(planets, coverage, set(classes["system_id"]), raw),
        "classes": classes,
        "solar_system": data_utils.load_solar_system(),
    }
    for name in ["membership_audit", "sample_audit", "provenance_audit"]:
        tables[name] = pd.read_csv(data_utils.DERIVED_DIR / (name + ".csv"))
    tables["catalogue_ids"] = site_utils.catalogue_id_table(raw)
    tables["columns"] = site_utils.column_table(tables, dictionary)
    tables["meta"] = site_utils.meta_table(config, manifest, everything)
    site_utils.write_database(tables)
    site_utils.copy_figures()

    print("Wrote %s" % site_utils.DATABASE_FILE.relative_to(data_utils.PROJECT_DIR.parent))
    for name, table in tables.items():
        print("  %-17s %5d rows, %2d columns" % (name, len(table), table.shape[1]))
    print("Classes: %s" % ("every system" if everything else "the %d pilot systems only" % classes["system_id"].nunique()))


if __name__ == "__main__":
    main()
