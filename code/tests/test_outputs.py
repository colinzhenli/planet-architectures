"""Checks on the real outputs. Run scripts 02 to 09 first, then:  pytest"""
import pandas as pd

from utils import data_utils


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
