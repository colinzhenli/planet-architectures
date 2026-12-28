"""Checks on the real outputs. Run scripts 02 to 09 and 12 first, then:  pytest"""
import sqlite3

import pandas as pd

from utils import data_utils, site_utils


def read(name):
    return pd.read_csv(data_utils.DERIVED_DIR / name, low_memory=False)


def test_one_row_per_planet():
    planets = read("planets_clean.csv")
    raw = pd.read_csv(data_utils.snapshot_file(data_utils.load_config(), "ps_default.csv"),
                      usecols=["pl_name"])
    assert len(planets) == len(raw)
    assert planets["pl_name"].is_unique


def test_left_out_planets_have_a_reason():
    planets = read("planets_clean.csv")
    assert (planets.loc[~planets["in_primary"], "exclusion_reason"].fillna("") != "").all()


def test_radius_without_transit_is_never_used():
    planets = read("planets_clean.csv")
    assert (planets.loc[planets["radius_status"] == "measured", "tran_flag"] == 1).all()


def test_one_stellar_mass_per_host():
    planets = read("planets_clean.csv")
    assert (planets.groupby("system_id")["st_mass_host"].nunique() <= 1).all()


def test_every_column_is_in_the_data_dictionary():
    assert list(read("data_dictionary.csv")["column"]) == list(read("planets_clean.csv").columns)


def test_gj_876_keeps_its_small_inner_planet():
    # Guideline Appendix D4.
    pilot = read("systems_classified_pilot.csv")
    row = pilot[(pilot["system_id"] == "GJ 876") & (pilot["branch"] == "mass")].iloc[0]
    assert row["sequence"] == "S L L L" and row["primary_class"] == "O"


def test_lp_890_9_mass_limits_are_not_used():
    # Guideline Appendix D4.
    pilot = read("systems_classified_pilot.csv").set_index(["system_id", "branch"])
    assert pilot.loc[("LP 890-9", "mass"), "primary_class"] == "U"
    assert pilot.loc[("LP 890-9", "radius"), "primary_class"] == "S"


def test_no_pilot_member_disappears():
    pilot = read("systems_classified_pilot.csv")
    assert (pilot["members"].str.split("; ").str.len() == pilot["n_members"]).all()


def test_no_host_mixes_circumbinary_and_single_star_planets():
    planets = read("planets_clean.csv")
    assert (planets.groupby("system_id")["orbit_center"].nunique() == 1).all()


# ---- descriptors (guideline sections 4.3 and 5.1) ----
def test_pilot_table_ends_with_the_descriptor_columns():
    expected = ["n_small", "n_intermediate", "n_giant", "content", "giant_positions",
                "hot_giant", "compact", "large_gap", "n_periods_used", "shortest_period_days",
                "longest_period_days", "log_period_span", "period_ratios", "largest_period_ratio",
                "largest_gap_after", "median_period_ratio", "spacing_scatter", "n_sizes_used",
                "size_scatter", "ordering_score", "n_eccentricities_measured", "max_eccentricity",
                "high_eccentricity", "n_hill_pairs", "min_hill_spacing"]
    pilot = read("systems_classified_pilot.csv")
    assert list(pilot.columns[-len(expected):]) == expected
    for column in ["hot_giant", "compact", "large_gap", "high_eccentricity"]:
        assert pilot[column].isin(["yes", "no", "unknown"]).all()
    assert (pilot["n_small"] + pilot["n_intermediate"] + pilot["n_giant"] == pilot["n_sizes_used"]).all()


def test_wasp_47_has_a_hot_giant_and_a_large_gap():
    pilot = read("systems_classified_pilot.csv").set_index(["system_id", "branch"])
    row = pilot.loc[("WASP-47", "radius")]
    assert row["hot_giant"] == "yes"                 # WASP-47 b: 12.9 Earth radii, 4.2 days
    assert row["large_gap"] == "yes" and row["largest_gap_after"] == "WASP-47 d"
    assert row["primary_class"] == "U"               # the descriptors do not change the class


def test_51_peg_is_a_hot_giant_only_where_its_size_is_known():
    # 51 Peg b has a measured mass but no measured radius (it does not transit).
    pilot = read("systems_classified_pilot.csv").set_index(["system_id", "branch"])
    assert pilot.loc[("51 Peg", "radius"), "hot_giant"] == "unknown"
    assert pilot.loc[("51 Peg", "mass"), "hot_giant"] == "yes"


def test_descriptors_that_cannot_be_computed_stay_empty():
    pilot = read("systems_classified_pilot.csv").set_index(["system_id", "branch"])
    assert pd.isna(pilot.loc[("51 Peg", "mass"), "largest_period_ratio"])     # one planet: no ratio
    assert pd.isna(pilot.loc[("TRAPPIST-1", "radius"), "ordering_score"])     # S only: no score, not 0
    assert pd.isna(pilot.loc[("55 Cnc B", "mass"), "spacing_scatter"])        # two planets: one spacing
    table = read("systems_classified_pilot.csv")
    radius_rows = table[table["branch"] == "radius"]
    assert radius_rows["min_hill_spacing"].isna().all()                       # Hill spacing: mass branch only


def test_site_database_matches_the_tables():
    # The web page reads site/data/planets.sqlite; rerun step 12 after any table changes.
    connection = sqlite3.connect(site_utils.DATABASE_FILE)
    n_planets = connection.execute("SELECT COUNT(*) FROM planets").fetchone()[0]
    n_classes = connection.execute("SELECT COUNT(*) FROM classes").fetchone()[0]
    n_radius_sample = connection.execute("SELECT SUM(radius_sample) FROM systems").fetchone()[0]
    connection.close()
    assert n_planets == len(read("planets_clean.csv"))
    assert n_classes == len(read("systems_classified_pilot.csv"))
    assert n_radius_sample == read("systems_coverage.csv")["radius_sample"].sum()


def test_site_database_explains_every_column():
    # The search form of the page is built from the "columns" table.
    connection = sqlite3.connect(site_utils.DATABASE_FILE)
    for table in ["planets", "systems", "classes"]:
        in_table = [row[1] for row in connection.execute("PRAGMA table_info(%s)" % table)]
        explained = [row[0] for row in connection.execute(
            "SELECT column_name FROM columns WHERE table_name = ? AND column_group <> 'Other'", (table,))]
        assert in_table == explained
    connection.close()
