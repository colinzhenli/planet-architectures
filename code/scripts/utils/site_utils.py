"""Builds the database that the project web page reads (site/data/planets.sqlite).

The page runs real SQL in the browser, so the database keeps the archive's own
column names (pl_name, hostname, pl_orbper, ...). Its tables:

    planets       one row per planet: planets_clean.csv plus the group and tag of each branch
    systems       one row per system: counts, discovery, host star, samples
    classes       one row per system and branch: class and descriptors
                  (only the pilot systems until the full catalogue is unlocked)
    solar_system  the eight planets, for the reference row of every plot
    membership_audit, sample_audit, provenance_audit
                  the checks of the data (steps 03, 05 and 06), shown in the report
    catalogue_ids how many hosts carry a number in each star catalogue, and how
                  many numbers are shared; the report draws one check from it
    columns       what every column means; the page builds its search form from it
    meta          the snapshot, the settings and a few functions the report quotes
"""
import inspect
import json
import shutil
import sqlite3

import pandas as pd

from utils import classify_utils, data_utils

SITE_DIR = data_utils.PROJECT_DIR.parent / "site"
DATABASE_FILE = SITE_DIR / "data" / "planets.sqlite"

# Columns that exist only in the database: (table, column, group, meaning, unit).
EXTRA_COLUMNS = [
    ("planets", "radius_group", "Planet labels", "S (small) or L (larger) by radius; ? without a measured radius", ""),
    ("planets", "radius_tag", "Planet labels", "Finer radius tag: T, V, N, G or ?", ""),
    ("planets", "mass_group", "Planet labels", "S (small) or L (larger) by mass; ? without a usable mass", ""),
    ("planets", "mass_tag", "Planet labels", "Finer mass tag: S, N, G or ?", ""),
    ("systems", "system_id", "Identity", "Name of the system: the host star, or the pair for circumbinary planets", ""),
    ("systems", "hostname", "Identity", "Host name as the archive writes it", ""),
    ("systems", "orbit_center", "Identity", "What the planets orbit: one star, or a binary", ""),
    ("systems", "n_planets", "Counts", "Planets in the archive, disputed ones included", "planets"),
    ("systems", "n_primary", "Counts", "Planets kept for the analysis", "planets"),
    ("systems", "n_controversial", "Counts", "Planets set aside because the archive marks them as disputed", "planets"),
    ("systems", "n_stars", "Host star", "Stars in the stellar system (sy_snum)", "stars"),
    ("systems", "ra_deg", "Host star", "Position on the sky: right ascension", "degrees"),
    ("systems", "dec_deg", "Host star", "Position on the sky: declination", "degrees"),
    ("systems", "main_method", "Discovery", "Method that found most of the planets", ""),
    ("systems", "methods", "Discovery", "Every method that found a planet of the system", ""),
    ("systems", "first_year", "Discovery", "Year the first planet was announced", "year"),
    ("systems", "last_year", "Discovery", "Year the latest planet was announced", "year"),
    ("systems", "st_mass_host", "Host star", "Mass of the host star", "solar masses"),
    ("systems", "st_teff", "Host star", "Temperature of the host star", "K"),
    ("systems", "st_rad", "Host star", "Radius of the host star", "solar radii"),
    ("systems", "st_met", "Host star", "Metal content of the host star, [Fe/H]", "dex"),
    ("systems", "n_radius_measured", "Usable values", "Planets with a measured radius", "planets"),
    ("systems", "n_true_mass", "Usable values", "Planets with a true mass", "planets"),
    ("systems", "n_minimum_mass", "Usable values", "Planets with only a minimum mass", "planets"),
    ("systems", "n_eccentricity_fitted", "Usable values", "Planets with a fitted eccentricity", "planets"),
    ("systems", "shortest_period_days", "Orbits", "Shortest measured period", "days"),
    ("systems", "longest_period_days", "Orbits", "Longest measured period", "days"),
    ("systems", "innermost_au", "Orbits", "Smallest distance from the star", "AU"),
    ("systems", "outermost_au", "Orbits", "Largest distance from the star", "AU"),
    ("systems", "largest_radius", "Sizes", "Largest measured radius", "Earth radii"),
    ("systems", "largest_mass", "Sizes", "Largest usable mass (true or minimum)", "Earth masses"),
    ("systems", "radius_sample", "Samples", "1 if two or more planets and every planet has a measured period and radius", ""),
    ("systems", "true_mass_sample", "Samples", "1 if two or more planets and every planet has a period and a true mass", ""),
    ("systems", "minimum_mass_sample", "Samples", "1 if every planet has a mass and at least one is a minimum mass", ""),
    ("systems", "common_sample", "Samples", "1 if in both the radius sample and the true-mass sample", ""),
    ("systems", "is_classified", "Samples", "1 if the system has a row in the classes table", ""),
    ("classes", "system_id", "Class", "Name of the system", ""),
    ("classes", "branch", "Class", "radius or mass: which value the planets were labelled by", ""),
    ("classes", "n_members", "Class", "Planets used for the class", "planets"),
    ("classes", "members", "Class", "The planets, from the inside out; planets without a period come last", ""),
    ("classes", "sequence", "Class", "S, L or ? for each planet, from the inside out", ""),
    ("classes", "tag_sequence", "Class", "Finer tags for each planet, from the inside out", ""),
    ("classes", "primary_class", "Class", "Class of the system: S, L, O, I, X, D or U", ""),
    ("classes", "reason_if_unresolved", "Class", "Why the class is U, when it is", ""),
    ("classes", "measurement_kinds", "Class", "What kind of value each planet has in this branch", ""),
    ("classes", "n_near_boundary", "Class", "Planets closer than 2 error bars to the S | L boundary", "planets"),
    ("classes", "sample", "Class", "The sample the system belongs to in this branch, if any", ""),
    ("classes", "n_controversial_left_out", "Class", "Disputed planets that were set aside", "planets"),
    ("classes", "snapshot", "Class", "The frozen copy of the archive the row was made from", ""),
    ("classes", "n_small", "Descriptors: content", "Small planets (T and V by radius, S by mass)", "planets"),
    ("classes", "n_intermediate", "Descriptors: content", "Intermediate planets (tag N)", "planets"),
    ("classes", "n_giant", "Descriptors: content", "Giant planets (tag G)", "planets"),
    ("classes", "content", "Descriptors: content", "all-T, all-V, all-N, all-G, all-S, mixed, or unknown", ""),
    ("classes", "giant_positions", "Descriptors: content", "Positions of the giant planets, innermost planet = 1", ""),
    ("classes", "hot_giant", "Descriptors: tags", "yes if a giant planet has a period below 10 days", ""),
    ("classes", "compact", "Descriptors: tags", "yes if every period is below 100 days", ""),
    ("classes", "large_gap", "Descriptors: tags", "yes if the largest neighbouring period ratio is above 5", ""),
    ("classes", "n_periods_used", "Descriptors: orbits", "Planets with a measured period", "planets"),
    ("classes", "shortest_period_days", "Descriptors: orbits", "Shortest measured period", "days"),
    ("classes", "longest_period_days", "Descriptors: orbits", "Longest measured period", "days"),
    ("classes", "log_period_span", "Descriptors: orbits", "log10 of longest period over shortest period", ""),
    ("classes", "period_ratios", "Descriptors: orbits", "Each period divided by the next shorter one", ""),
    ("classes", "largest_period_ratio", "Descriptors: orbits", "Largest ratio of neighbouring periods", ""),
    ("classes", "largest_gap_after", "Descriptors: orbits", "The planet on the inner side of the largest gap", ""),
    ("classes", "median_period_ratio", "Descriptors: orbits", "Middle value of the neighbouring period ratios", ""),
    ("classes", "spacing_scatter", "Descriptors: orbits", "Scatter of log10 of the period ratios; needs three planets", ""),
    ("classes", "n_sizes_used", "Descriptors: sizes", "Planets with a usable radius (or mass)", "planets"),
    ("classes", "size_scatter", "Descriptors: sizes", "Scatter of log10 of the radii (or masses)", ""),
    ("classes", "ordering_score", "Descriptors: sizes", "+1 for class O, -1 for class I, in between for X; empty otherwise", ""),
    ("classes", "n_eccentricities_measured", "Descriptors: eccentricity", "Planets with a fitted eccentricity", "planets"),
    ("classes", "max_eccentricity", "Descriptors: eccentricity", "Largest fitted eccentricity", ""),
    ("classes", "high_eccentricity", "Descriptors: eccentricity", "yes if an eccentricity is above 0.2 even at the bottom of its error bar", ""),
    ("classes", "n_hill_pairs", "Descriptors: Hill spacing", "Neighbouring pairs with a Hill spacing (mass branch only)", "pairs"),
    ("classes", "min_hill_spacing", "Descriptors: Hill spacing", "Smallest mutual Hill spacing between neighbours", "Hill radii"),
]


def planet_table(planets, config):
    """Adds the group and tag of both branches to the planet table.

    A planet is labelled only from a usable value: a measured radius, or a true
    or minimum mass. Every other planet gets '?'.

    Args:
        planets: planets_clean.csv.
        config: The settings from classification_config.yaml.

    Returns:
        A copy of the table with radius_group, radius_tag, mass_group, mass_tag.
    """
    r, m = config["radius_branch"], config["mass_branch"]
    table = planets.copy()
    radii = table["pl_rade"].where(table["radius_status"] == "measured")
    masses = table["pl_bmasse"].where(table["mass_kind"].isin(["true_mass", "minimum_mass"]))
    table["radius_group"] = [classify_utils.planet_group(v, r["small_below"]) for v in radii]
    table["radius_tag"] = [classify_utils.radius_tag(v, r["terrestrial_below"], r["small_below"],
                                                     r["intermediate_below"]) for v in radii]
    table["mass_group"] = [classify_utils.planet_group(v, m["small_below"]) for v in masses]
    table["mass_tag"] = [classify_utils.mass_tag(v, m["small_below"], m["intermediate_below"]) for v in masses]
    return table


def middle_value(values):
    """Median of the filled cells of a column, or None when every cell is empty.

    Planet rows of one host can quote different papers, so the star's
    temperature, radius and metal content can differ a little from row to row.
    """
    filled = values.dropna()
    if len(filled) == 0:
        return None
    return float(filled.median())


def system_table(planets, coverage, classified_ids, positions):
    """Builds one row per system for the gallery.

    Counts and ranges use the planets kept for the analysis; n_planets and
    n_controversial also count the planets that were set aside.

    Args:
        planets: planets_clean.csv.
        coverage: systems_coverage.csv (the sample of each system).
        classified_ids: Names of the systems that have a class.
        positions: ps_default.csv with the columns hostname, ra and dec.

    Returns:
        A table with one row per system, sorted by name.
    """
    coverage = coverage.set_index("system_id")
    sky = positions.groupby("hostname")[["ra", "dec"]].mean()
    rows = []
    for system_id, everyone in planets.groupby("system_id"):
        members = everyone[everyone["in_primary"]]
        methods = sorted(everyone["discoverymethod"].unique())
        row = {
            "system_id": system_id,
            "hostname": everyone["hostname"].iloc[0],
            "orbit_center": everyone["orbit_center"].iloc[0],
            "n_planets": len(everyone),
            "n_primary": len(members),
            "n_controversial": len(everyone) - len(members),
            "n_stars": everyone["sy_snum"].max(),
            "ra_deg": sky.loc[everyone["hostname"].iloc[0], "ra"],
            "dec_deg": sky.loc[everyone["hostname"].iloc[0], "dec"],
            "main_method": everyone["discoverymethod"].mode().iloc[0],
            "methods": "; ".join(methods),
            "first_year": everyone["disc_year"].min(),
            "last_year": everyone["disc_year"].max(),
            "st_mass_host": everyone["st_mass_host"].iloc[0],
            "st_teff": middle_value(everyone["st_teff"]),
            "st_rad": middle_value(everyone["st_rad"]),
            "st_met": middle_value(everyone["st_met"]),
            "n_radius_measured": int((members["radius_status"] == "measured").sum()),
            "n_true_mass": int((members["mass_kind"] == "true_mass").sum()),
            "n_minimum_mass": int((members["mass_kind"] == "minimum_mass").sum()),
            "n_eccentricity_fitted": int((members["ecc_status"] == "measured").sum()),
            "shortest_period_days": members["pl_orbper"].where(members["period_status"] == "measured").min(),
            "longest_period_days": members["pl_orbper"].where(members["period_status"] == "measured").max(),
            "innermost_au": members["a_au"].min(),
            "outermost_au": members["a_au"].max(),
            "largest_radius": members["pl_rade"].where(members["radius_status"] == "measured").max(),
            "largest_mass": members["pl_bmasse"].where(
                members["mass_kind"].isin(["true_mass", "minimum_mass"])).max(),
        }
        for sample in data_utils.SAMPLES:
            row[sample] = int(system_id in coverage.index and bool(coverage.loc[system_id, sample]))
        row["is_classified"] = int(system_id in classified_ids)
        rows.append(row)
    return pd.DataFrame(rows).sort_values("system_id").reset_index(drop=True)


def catalogue_id_table(raw):
    """Counts, for each star catalogue, the hosts that carry a number in it.

    One star should have one number per catalogue, and one number should
    belong to one host name (the check of step 05). The page draws this table.

    Args:
        raw: ps_default.csv with hostname and the five catalogue columns.

    Returns:
        One row per catalogue: catalogue, column, hosts_with_id, hosts_without_id,
        ids_shared_by_two_hosts, hosts_with_two_ids.
    """
    names = {"gaia_dr3_id": "Gaia DR3", "gaia_dr2_id": "Gaia DR2", "tic_id": "TESS Input Catalog",
             "hip_name": "Hipparcos (HIP)", "hd_name": "Henry Draper (HD)"}
    n_hosts = raw["hostname"].nunique()
    rows = []
    for column, catalogue in names.items():
        known = raw.dropna(subset=[column])
        ids_per_host = known.groupby("hostname")[column].nunique()
        hosts_per_id = known.groupby(column)["hostname"].nunique()
        rows.append({"catalogue": catalogue, "column": column,
                     "hosts_with_id": len(ids_per_host),
                     "hosts_without_id": n_hosts - len(ids_per_host),
                     "ids_shared_by_two_hosts": int((hosts_per_id > 1).sum()),
                     "hosts_with_two_ids": int((ids_per_host > 1).sum())})
    return pd.DataFrame(rows)


def describe_column(values):
    """Says how the search form should treat a column.

    Args:
        values: One column of a table.

    Returns:
        (kind, smallest, largest, choices): kind is 'number', 'choice' (a few
        different texts, listed in choices and separated by '|') or 'text'.
    """
    filled = values.dropna()
    if pd.api.types.is_bool_dtype(filled) or pd.api.types.is_numeric_dtype(filled):
        if len(filled) == 0:
            return "number", None, None, ""
        return "number", float(filled.min()), float(filled.max()), ""
    different = sorted(str(value) for value in filled.unique())
    if len(different) <= 15:
        return "choice", None, None, "|".join(different)
    return "text", None, None, ""


def column_table(tables, dictionary):
    """Builds the table that explains every column of every table.

    Args:
        tables: Dictionary of table name -> table.
        dictionary: data_dictionary.csv, which explains planets_clean.csv.

    Returns:
        One row per column: table, column, group, meaning, unit, kind,
        smallest, largest, choices, empty_rows.
    """
    known = {}
    for _, row in dictionary.iterrows():
        unit = "" if pd.isna(row["unit"]) else row["unit"]
        known[("planets", row["column"])] = (row["group"], row["meaning"], unit)
    for table_name, column, group, meaning, unit in EXTRA_COLUMNS:
        known[(table_name, column)] = (group, meaning, unit)

    rows = []
    for table_name, table in tables.items():
        for column in table.columns:
            group, meaning, unit = known.get((table_name, column), ("Other", column.replace("_", " "), ""))
            kind, smallest, largest, choices = describe_column(table[column])
            rows.append({"table_name": table_name, "column_name": column, "column_group": group,
                         "meaning": meaning, "unit": unit, "kind": kind, "smallest": smallest,
                         "largest": largest, "choices": choices,
                         "empty_rows": int(table[column].isna().sum())})
    return pd.DataFrame(rows)


def meta_table(config, manifest, classes_cover_everything):
    """The settings the page needs, as rows of key and value (values stored as JSON text).

    Args:
        config: The settings from classification_config.yaml.
        manifest: The manifest of the snapshot (download time and queries).
        classes_cover_everything: True when the classes table holds every system.

    Returns:
        A table with the columns key and value.
    """
    values = {
        "snapshot": config["snapshot_dir"].split("/")[-1],
        "downloaded_utc": manifest["downloaded_utc"],
        "full_catalog_approved": bool(classes_cover_everything),
        "radius_branch": config["radius_branch"],
        "mass_branch": config["mass_branch"],
        "descriptors": config["descriptors"],
        "display": config["display"],
        "pilot_systems": config["pilot_systems"],
        "snapshot_files": manifest["files"],
        "n_tests": sum((data_utils.PROJECT_DIR / "tests" / name).read_text(encoding="utf-8").count("\ndef test_")
                       for name in ["test_classify_utils.py", "test_outputs.py"]),
        # The report shows these functions as examples; copying them here keeps it in step with the code.
        "code_examples": {
            "radius_status": inspect.getsource(classify_utils.radius_status),
            "mass_kind": inspect.getsource(classify_utils.mass_kind),
            "primary_class": inspect.getsource(classify_utils.primary_class),
        },
    }
    return pd.DataFrame({"key": list(values), "value": [json.dumps(value) for value in values.values()]})


def copy_figures():
    """Copies the figures that the page shows from code/figures to site/img."""
    target = SITE_DIR / "img"
    target.mkdir(parents=True, exist_ok=True)
    for name in ["fig2_sample_selection", "data_structure", "pilot_radius", "pilot_mass", "pilot_crosstab"]:
        shutil.copyfile(data_utils.FIGURES_DIR / (name + ".png"), target / (name + ".png"))


def write_database(tables):
    """Writes the tables to site/data/planets.sqlite, replacing the old file.

    Args:
        tables: Dictionary of table name -> table, in the order to write them.
    """
    DATABASE_FILE.parent.mkdir(parents=True, exist_ok=True)
    if DATABASE_FILE.exists():
        DATABASE_FILE.unlink()
    connection = sqlite3.connect(DATABASE_FILE)
    for name, table in tables.items():
        table.to_sql(name, connection, index=False)
    # Indexes make "all planets of one system" fast in the browser.
    connection.execute("CREATE INDEX planets_by_system ON planets (system_id)")
    connection.execute("CREATE INDEX classes_by_system ON classes (system_id)")
    connection.commit()
    connection.execute("VACUUM")
    connection.close()
