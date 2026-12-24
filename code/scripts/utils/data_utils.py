"""Data functions: project paths, settings, download, cleaning and sample counts."""
import gzip
import hashlib
import html
import json
import math
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd
import yaml

from utils import classify_utils

PROJECT_DIR = Path(__file__).resolve().parents[2]
RAW_DIR = PROJECT_DIR / "data" / "raw"
DERIVED_DIR = PROJECT_DIR / "data" / "derived"
REFERENCE_DIR = PROJECT_DIR / "data" / "reference"
FIGURES_DIR = PROJECT_DIR / "figures"

TAP_URL = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"

# File name -> archive query (guideline Appendix B1).
QUERIES = {
    "ps_default.csv": "SELECT * FROM ps WHERE default_flag = 1",
    "pscomppars.csv": "SELECT * FROM pscomppars",
    "ps_columns.csv": "SELECT * FROM TAP_SCHEMA.columns WHERE table_name = 'ps'",
}
COMPRESS_ABOVE_BYTES = 50_000_000

# Archive columns kept in planets_clean.csv (guideline Appendix B, Table B1).
KEEP_COLUMNS = [
    # identity and membership
    "pl_name", "hostname", "sy_pnum", "sy_snum", "cb_flag", "pl_controv_flag", "soltype",
    # discovery
    "discoverymethod", "disc_year", "disc_facility", "tran_flag", "rv_flag", "ttv_flag",
    # orbit: value, upper error, lower error, limit flag
    "pl_orbper", "pl_orbpererr1", "pl_orbpererr2", "pl_orbperlim",
    "pl_orbsmax", "pl_orbsmaxerr1", "pl_orbsmaxerr2", "pl_orbsmaxlim",
    "pl_orbeccen", "pl_orbeccenerr1", "pl_orbeccenerr2", "pl_orbeccenlim",
    "pl_orbincl",
    # planet size and mass
    "pl_rade", "pl_radeerr1", "pl_radeerr2", "pl_radelim",
    "pl_bmasse", "pl_bmasseerr1", "pl_bmasseerr2", "pl_bmasselim", "pl_bmassprov",
    "pl_dens",
    # host star
    "st_mass", "st_masserr1", "st_masserr2", "st_rad", "st_teff", "st_logg",
    "st_met", "st_metratio", "st_age",
    # sources
    "pl_refname", "st_refname", "rowupdate",
]

SAMPLES = ["radius_sample", "true_mass_sample", "minimum_mass_sample", "common_sample"]
MAIN_METHODS = ["Transit", "Radial Velocity", "Microlensing", "Imaging"]


# ----------------------------------------------------------------------
# Settings and snapshot files
# ----------------------------------------------------------------------
def load_config():
    """Reads config/classification_config.yaml.

    Returns:
        The settings as a dictionary.
    """
    with open(PROJECT_DIR / "config" / "classification_config.yaml", encoding="utf-8") as f:
        return yaml.safe_load(f)


def snapshot_dir(config):
    """Returns the folder of the frozen download named in the config."""
    return PROJECT_DIR / config["snapshot_dir"]


def load_manifest(config):
    """Reads manifest.json of the snapshot (queries, download time, checksums)."""
    with open(snapshot_dir(config) / "manifest.json", encoding="utf-8") as f:
        return json.load(f)


def snapshot_file(config, name):
    """Returns the path of one snapshot file; large files are stored as .gz."""
    plain_path = snapshot_dir(config) / name
    if plain_path.exists():
        return plain_path
    return snapshot_dir(config) / (name + ".gz")


def strip_html(text):
    """Removes HTML links from archive reference text, keeping the citation.

    Args:
        text: A pandas Series of text.

    Returns:
        The same Series as plain text ("&amp;" becomes "&").
    """
    plain = text.fillna("").str.replace(r"<[^>]+>", "", regex=True).str.strip()
    return plain.apply(html.unescape)


# ----------------------------------------------------------------------
# Download (guideline section 3.1)
# ----------------------------------------------------------------------
def run_query(query):
    """Sends one query to the NASA Exoplanet Archive.

    Args:
        query: An ADQL query, for example "SELECT * FROM pscomppars".

    Returns:
        The answer as CSV bytes.
    """
    import requests   # imported here: only step 01 needs the internet
    response = requests.get(TAP_URL, params={"query": query, "format": "csv"}, timeout=900)
    return response.content


def download_snapshot(folder):
    """Downloads every query in QUERIES into one folder and writes manifest.json.

    Files above 50 MB are stored compressed (.gz); 'bytes' and 'sha256' in the
    manifest always describe the original download.

    Args:
        folder: The new snapshot folder, for example data/raw/2026-11-23.
    """
    folder.mkdir(parents=True)
    manifest = {
        "service": TAP_URL,
        "downloaded_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "files": {},
    }
    for file_name, query in QUERIES.items():
        print("Downloading %s ..." % file_name)
        content = run_query(query)
        stored_as = file_name
        if len(content) > COMPRESS_ABOVE_BYTES:
            stored_as = file_name + ".gz"
            content_to_write = gzip.compress(content, mtime=0)
        else:
            content_to_write = content
        (folder / stored_as).write_bytes(content_to_write)
        manifest["files"][file_name] = {
            "query": query,
            "bytes": len(content),
            "sha256": hashlib.sha256(content).hexdigest(),
            "stored_as": stored_as,
        }
        n_rows = len(content.splitlines()) - 1
        print("  saved %s: %d rows, %.1f MB" % (stored_as, n_rows, len(content) / 1e6))
    (folder / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


# ----------------------------------------------------------------------
# Cleaning: one row per planet (guideline sections 3.2 and 3.4)
# ----------------------------------------------------------------------
def add_status_columns(planets):
    """Adds one column per quantity saying whether its value can be used.

    period_status, sma_status, radius_status, ecc_status and mass_kind; see
    the matching functions in classify_utils.
    """
    planets["period_status"] = [classify_utils.measurement_status(v, f)
                                for v, f in zip(planets["pl_orbper"], planets["pl_orbperlim"])]
    planets["sma_status"] = [classify_utils.measurement_status(v, f)
                             for v, f in zip(planets["pl_orbsmax"], planets["pl_orbsmaxlim"])]
    planets["radius_status"] = [
        classify_utils.radius_status(v, f, t)
        for v, f, t in zip(planets["pl_rade"], planets["pl_radelim"], planets["tran_flag"])]
    planets["ecc_status"] = [
        classify_utils.eccentricity_status(v, f, up, down)
        for v, f, up, down in zip(planets["pl_orbeccen"], planets["pl_orbeccenlim"],
                                  planets["pl_orbeccenerr1"], planets["pl_orbeccenerr2"])]
    mass_status = [classify_utils.measurement_status(v, f)
                   for v, f in zip(planets["pl_bmasse"], planets["pl_bmasselim"])]
    planets["mass_kind"] = [classify_utils.mass_kind(s, p)
                            for s, p in zip(mass_status, planets["pl_bmassprov"])]


def add_error_flags(planets):
    """Adds True/False columns for measured values that lack an error bar."""
    def no_error_bar(is_measured, error_up, error_down):
        return is_measured & (planets[error_up].isna() | planets[error_down].isna())

    planets["period_error_missing"] = no_error_bar(
        planets["period_status"] == "measured", "pl_orbpererr1", "pl_orbpererr2")
    planets["radius_error_missing"] = no_error_bar(
        planets["radius_status"] == "measured", "pl_radeerr1", "pl_radeerr2")
    planets["mass_error_missing"] = no_error_bar(
        planets["mass_kind"].isin(["true_mass", "minimum_mass"]), "pl_bmasseerr1", "pl_bmasseerr2")


def semi_major_axis(row):
    """Orbital distance in AU and where it came from.

    The reported value is used when there is one. Otherwise it is derived from
    the period and the host's stellar mass with Kepler's third law,
    a^3 = M_star * P^2 (AU, solar masses, years). Microlensing reports a
    separation on the sky, so its source is 'projected'.

    Args:
        row: One row of the planet table.

    Returns:
        (distance in AU, 'reported' / 'projected' / 'derived' / 'missing').
    """
    if row["sma_status"] == "measured":
        if row["discoverymethod"] == "Microlensing":
            return row["pl_orbsmax"], "projected"
        return row["pl_orbsmax"], "reported"
    if row["period_status"] == "measured" and not pd.isna(row["st_mass_host"]):
        period_years = row["pl_orbper"] / 365.25
        return (row["st_mass_host"] * period_years ** 2) ** (1.0 / 3.0), "derived"
    return math.nan, "missing"


def add_host_columns(planets):
    """Adds st_mass_host (one stellar mass per host), a_au and a_source."""
    host_mass = {host: classify_utils.host_stellar_mass(rows["st_mass"], rows["rowupdate"])
                 for host, rows in planets.groupby("system_id")}
    planets["st_mass_host"] = planets["system_id"].map(host_mass)
    distances = [semi_major_axis(row) for _, row in planets.iterrows()]
    planets["a_au"] = [a for a, _ in distances]
    planets["a_source"] = [source for _, source in distances]


def add_boundary_distance(planets, config):
    """Adds how many error bars each radius and mass lies from the S/L boundary."""
    radius_boundary = config["radius_branch"]["small_below"]
    mass_boundary = config["mass_branch"]["small_below"]
    planets["radius_sigma_to_boundary"] = [
        classify_utils.sigma_to_boundary(v, up, down, radius_boundary) if status == "measured" else math.nan
        for v, up, down, status in zip(planets["pl_rade"], planets["pl_radeerr1"],
                                       planets["pl_radeerr2"], planets["radius_status"])]
    planets["mass_sigma_to_boundary"] = [
        classify_utils.sigma_to_boundary(v, up, down, mass_boundary)
        if kind in ("true_mass", "minimum_mass") else math.nan
        for v, up, down, kind in zip(planets["pl_bmasse"], planets["pl_bmasseerr1"],
                                     planets["pl_bmasseerr2"], planets["mass_kind"])]


def mark_exclusions(planets, config):
    """Adds in_primary and exclusion_reason (controversial planets are left out)."""
    planets["in_primary"] = True
    planets["exclusion_reason"] = ""
    if config["membership"]["exclude_controversial"]:
        controversial = planets["pl_controv_flag"] == 1
        planets.loc[controversial, "in_primary"] = False
        planets.loc[controversial, "exclusion_reason"] = "controversial (pl_controv_flag = 1)"


def clean_planets(raw, config):
    """Builds the planet table: one row per planet, with our added columns.

    One system is one host star (stars A and B of a binary stay separate).
    A circumbinary planet has orbit_center 'binary'.

    Args:
        raw: The snapshot file ps_default.csv.
        config: The settings from classification_config.yaml.

    Returns:
        The table saved as planets_clean.csv.
    """
    planets = raw[KEEP_COLUMNS].copy()
    planets["pl_refname"] = strip_html(planets["pl_refname"])
    planets["st_refname"] = strip_html(planets["st_refname"])
    planets["system_id"] = planets["hostname"]
    planets["orbit_center"] = planets["cb_flag"].map({0: "star", 1: "binary"})
    add_status_columns(planets)
    add_error_flags(planets)
    add_host_columns(planets)
    add_boundary_distance(planets, config)
    mark_exclusions(planets, config)
    return planets.sort_values(["system_id", "pl_orbper", "pl_name"])


def count_mismatches(planets):
    """Hosts whose number of planet rows differs from the archive's sy_pnum."""
    per_host = planets.groupby("hostname").agg(
        n_rows=("pl_name", "size"), sy_pnum=("sy_pnum", "max"), sy_snum=("sy_snum", "max"))
    return per_host[per_host["n_rows"] != per_host["sy_pnum"]].reset_index()


# ----------------------------------------------------------------------
# Sample counts (guideline Table 2)
# ----------------------------------------------------------------------
def usable_flags(planets):
    """One True/False column per usable measurement, for every planet."""
    return pd.DataFrame({
        "period": planets["period_status"] == "measured",
        "radius": planets["radius_status"] == "measured",
        "true_mass": planets["mass_kind"] == "true_mass",
        "minimum_mass": planets["mass_kind"] == "minimum_mass",
        "eccentricity": planets["ecc_status"] == "measured",
    }, index=planets.index)


def system_coverage(primary):
    """Says which analysis samples each system can join.

    A system joins a sample when it has two or more planets and every planet
    has a usable period and the sample's quantity.

    Args:
        primary: Planets in the primary analysis.

    Returns:
        One row per system (saved as systems_coverage.csv).
    """
    flags = usable_flags(primary)
    flags["any_mass"] = flags["true_mass"] | flags["minimum_mass"]
    flags["system_id"] = primary["system_id"]
    flags["pl_name"] = primary["pl_name"]
    systems = flags.groupby("system_id").agg(
        n_members=("pl_name", "size"),
        all_period=("period", "all"),
        all_radius=("radius", "all"),
        all_true_mass=("true_mass", "all"),
        all_any_mass=("any_mass", "all"),
        any_min_mass=("minimum_mass", "any"),
    )
    multi = systems["n_members"] >= 2
    systems["radius_sample"] = multi & systems["all_period"] & systems["all_radius"]
    systems["true_mass_sample"] = multi & systems["all_period"] & systems["all_true_mass"]
    systems["minimum_mass_sample"] = (multi & systems["all_period"]
                                      & systems["all_any_mass"] & systems["any_min_mass"])
    systems["common_sample"] = systems["radius_sample"] & systems["true_mass_sample"]
    return systems


def sample_audit(planets, primary, systems, config):
    """Counts planets and systems left after every selection step.

    Args:
        planets: All planets.
        primary: Planets in the primary analysis.
        systems: The result of system_coverage().
        config: The settings from classification_config.yaml.

    Returns:
        The table saved as sample_audit.csv.
    """
    rows = []

    def add(step, n_planets, n_systems, note=""):
        rows.append({"step": step, "planets": n_planets, "systems": n_systems, "note": note})

    multi = systems["n_members"] >= 2
    single = systems["n_members"] == 1
    add("Downloaded (ps, default_flag = 1)", len(planets), planets["system_id"].nunique(),
        "snapshot " + config["snapshot_dir"])
    add("Controversial planets set aside", int((~planets["in_primary"]).sum()),
        planets["system_id"].nunique() - primary["system_id"].nunique(),
        "systems column = hosts left with no planet")
    add("Primary membership", len(primary), len(systems))
    add("One planet detected", int(single.sum()), int(single.sum()), "class D")
    add("Two or more planets detected", int(systems.loc[multi, "n_members"].sum()), int(multi.sum()))
    for name in SAMPLES:
        chosen = systems[systems[name]]
        two = chosen[chosen["n_members"] == 2]
        more = chosen[chosen["n_members"] >= 3]
        add(name, int(chosen["n_members"].sum()), len(chosen))
        add(name + " - exactly two planets", int(two["n_members"].sum()), len(two))
        add(name + " - three or more planets", int(more["n_members"].sum()), len(more))
    in_none = (multi & ~systems["radius_sample"] & ~systems["true_mass_sample"]
               & ~systems["minimum_mass_sample"])
    add("Multi-planet systems in no sample", int(systems.loc[in_none, "n_members"].sum()),
        int(in_none.sum()), "will be class U in every branch")
    return pd.DataFrame(rows)


def method_names(planets):
    """Discovery method of each planet, with the rare methods grouped as 'Other'."""
    return planets["discoverymethod"].where(planets["discoverymethod"].isin(MAIN_METHODS), "Other")


def coverage_by_method(primary):
    """Share of planets with each usable measurement, by discovery method.

    Returns:
        One row per method (saved as coverage_by_method.csv).
    """
    flags = usable_flags(primary)
    flags["planets"] = 1
    coverage = flags.groupby(method_names(primary)).agg(
        planets=("planets", "size"),
        period=("period", "mean"),
        radius=("radius", "mean"),
        true_mass=("true_mass", "mean"),
        minimum_mass=("minimum_mass", "mean"),
        eccentricity=("eccentricity", "mean"),
    )
    return coverage.sort_values("planets", ascending=False)


def default_row_gaps(primary, composite):
    """Values missing from the default row but published in another paper.

    The composite table (pscomppars) shows where such values exist. Values
    the archive calculated itself are not counted.

    Args:
        primary: Planets in the primary analysis.
        composite: pscomppars with the radius and mass columns.

    Returns:
        One row per missing value (saved as default_row_gaps.csv).
    """
    composite = composite.copy()
    composite["radius_ref"] = strip_html(composite["pl_rade_reflink"])
    composite["mass_ref"] = strip_html(composite["pl_bmasse_reflink"])
    both = primary.merge(composite, on="pl_name", suffixes=("", "_composite"))

    radius_gap = both[(both["radius_status"] == "missing") & both["pl_rade_composite"].notna()
                      & ~both["radius_ref"].str.contains("Calculated", case=False)]
    mass_gap = both[(both["mass_kind"] == "missing") & both["pl_bmasse_composite"].notna()
                    & (both["pl_bmassprov_composite"] != "M-R relationship")
                    & ~both["mass_ref"].str.contains("Calculated", case=False)]
    gaps = pd.concat([
        pd.DataFrame({"pl_name": radius_gap["pl_name"], "system_id": radius_gap["system_id"],
                      "quantity": "radius", "published_value": radius_gap["pl_rade_composite"],
                      "reference": radius_gap["radius_ref"]}),
        pd.DataFrame({"pl_name": mass_gap["pl_name"], "system_id": mass_gap["system_id"],
                      "quantity": "mass", "published_value": mass_gap["pl_bmasse_composite"],
                      "reference": mass_gap["mass_ref"]}),
    ])
    return gaps.sort_values(["quantity", "system_id", "pl_name"])


def read_composite(config):
    """Reads the radius and mass columns of the composite table (pscomppars)."""
    return pd.read_csv(snapshot_file(config, "pscomppars.csv"), low_memory=False,
                       usecols=["pl_name", "pl_rade", "pl_rade_reflink", "pl_bmasse",
                                "pl_bmasse_reflink", "pl_bmassprov"])


# ----------------------------------------------------------------------
# Solar System reference (guideline section 5.3)
# ----------------------------------------------------------------------
def load_solar_system():
    """Reads data/reference/solar_system.csv and converts to archive units.

    Returns:
        Eight planets sorted by period, with period_days, radius_rearth
        (equatorial, like the archive) and mass_mearth added.
    """
    solar = pd.read_csv(REFERENCE_DIR / "solar_system.csv", comment="#")
    earth = solar[solar["name"] == "Earth"].iloc[0]
    solar["period_days"] = solar["period_years"] * 365.25
    solar["radius_rearth"] = solar["equatorial_radius_km"] / earth["equatorial_radius_km"]
    solar["mass_mearth"] = solar["mass_1e24_kg"] / earth["mass_1e24_kg"]
    return solar.sort_values("period_days").reset_index(drop=True)
