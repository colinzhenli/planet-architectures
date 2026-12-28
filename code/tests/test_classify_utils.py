"""Checks of the classification rules (guideline Appendix B4).

Run from the project folder:  pytest
Each test is a small made-up case with a known answer.
"""
import math

import pandas as pd
import pytest

from utils import classify_utils as cu
from utils import data_utils


def make_members(rows, star_mass=1.0):
    """Builds a made-up system in the shape of planets_clean.csv.

    Args:
        rows: Dictionaries such as {"name": "b", "period": 3.0, "radius": 1.2, "mass": 2.0}.
            A left-out key is a missing value; "mass_kind" defaults to "true_mass".
            The descriptors also read "distance" (in AU), "distance_source"
            ("reported" unless given), "eccentricity" and
            "eccentricity_error" (the lower error bar, a negative number).
        star_mass: Mass of the host star in solar masses.
    """
    table = []
    for row in rows:
        period, radius, mass = row.get("period"), row.get("radius"), row.get("mass")
        table.append({
            "system_id": "Test",
            "pl_name": "Test " + row["name"],
            "pl_orbper": math.nan if period is None else period,
            "period_status": "missing" if period is None else "measured",
            "pl_rade": math.nan if radius is None else radius,
            "radius_status": "missing" if radius is None else "measured",
            "radius_sigma_to_boundary": math.nan,
            "pl_bmasse": math.nan if mass is None else mass,
            "mass_kind": row.get("mass_kind", "missing" if mass is None else "true_mass"),
            "mass_sigma_to_boundary": math.nan,
            "a_au": row.get("distance", math.nan),
            "a_source": row.get("distance_source", "reported"),
            "st_mass_host": star_mass,
            "pl_orbeccen": row.get("eccentricity", math.nan),
            "pl_orbeccenerr2": row.get("eccentricity_error", math.nan),
            "ecc_status": "measured" if "eccentricity" in row else "missing",
        })
    return pd.DataFrame(table)


@pytest.fixture(scope="module")
def config():
    return data_utils.load_config()


# ---- one planet ----
def test_exact_boundary_values():
    assert cu.planet_group(1.999, 2.0) == "S"
    assert cu.planet_group(2.0, 2.0) == "L"
    assert cu.planet_group(10.0, 10.0) == "L"
    assert cu.planet_group(math.nan, 2.0) == "?"


def test_tags():
    assert [cu.radius_tag(r) for r in [1.0, 1.6, 1.99, 2.0, 6.0]] == ["T", "V", "V", "N", "G"]
    assert [cu.mass_tag(m) for m in [9.9, 10.0, 49.9, 50.0]] == ["S", "N", "N", "G"]
    # A puffy planet is giant by radius but not by mass.
    assert cu.radius_tag(7.0) == "G" and cu.mass_tag(30.0) == "N"


def test_measurement_status():
    assert cu.measurement_status(13.2, 0) == "measured"
    assert cu.measurement_status(13.2, 1) == "upper_limit"
    assert cu.measurement_status(447.0, -1) == "lower_limit"
    assert cu.measurement_status(math.nan, 0) == "missing"
    assert cu.radius_status(13.0, 0, 0) == "model_estimate"      # does not transit
    assert cu.eccentricity_status(0.0, 0, math.nan, math.nan) == "fixed_at_zero"
    assert cu.eccentricity_status(0.0, 0, 0.05, 0.0) == "measured"


def test_mass_kind():
    assert cu.mass_kind("measured", "Mass") == "true_mass"
    assert cu.mass_kind("measured", "Msin(i)/sin(i)") == "true_mass"
    assert cu.mass_kind("measured", "Msini") == "minimum_mass"
    assert cu.mass_kind("upper_limit", "Mass") == "upper_limit"


def test_host_stellar_mass():
    assert cu.host_stellar_mass([1.0, 0.9, 1.0], ["2020-01-01"] * 3) == 1.0        # most quoted
    assert cu.host_stellar_mass([0.9, 1.1], ["2023-05-01", "2020-01-01"]) == 0.9   # tie: latest row
    assert math.isnan(cu.host_stellar_mass([math.nan], ["2020-01-01"]))


def test_sigma_to_boundary():
    assert cu.sigma_to_boundary(1.90, 0.10, -0.08, 2.0) == pytest.approx(1.0)
    assert math.isnan(cu.sigma_to_boundary(1.90, math.nan, math.nan, 2.0))


# ---- one system ----
def test_primary_classes():
    assert cu.primary_class(["S", "S"]) == "S"
    assert cu.primary_class(["L", "L", "L"]) == "L"
    assert cu.primary_class(["S", "L"]) == "O"
    assert cu.primary_class(["L", "S"]) == "I"
    assert cu.primary_class(["S", "S", "L", "L"]) == "O"
    assert cu.primary_class(["L", "L", "S", "S"]) == "I"
    assert cu.primary_class(["S", "L", "S"]) == "X"
    assert cu.primary_class(["L", "S", "L"]) == "X"
    assert cu.primary_class(["?"]) == "D"
    assert cu.primary_class(["S", "?", "L"]) == "U"


def test_row_order_does_not_matter(config):
    rows = [{"name": "b", "period": 3.0, "radius": 1.2},
            {"name": "c", "period": 10.0, "radius": 1.5},
            {"name": "d", "period": 40.0, "radius": 4.0}]
    shuffled = [rows[2], rows[0], rows[1]]
    for members in [make_members(rows), make_members(shuffled)]:
        result = cu.classify_system(members, "radius", config)
        assert result["sequence"] == "S S L"
        assert result["primary_class"] == "O"


def test_untyped_planet_stays_in_the_system(config):
    members = make_members([{"name": "b", "period": 3.0, "radius": 1.2},
                            {"name": "c", "period": 10.0},
                            {"name": "d", "period": 40.0, "radius": 4.0}])
    result = cu.classify_system(members, "radius", config)
    assert result["sequence"] == "S ? L"
    assert result["primary_class"] == "U"
    assert result["n_members"] == 3


def test_missing_period_gives_U(config):
    members = make_members([{"name": "b", "period": 3.0, "radius": 1.2},
                            {"name": "c", "radius": 4.0}])
    result = cu.classify_system(members, "radius", config)
    assert result["primary_class"] == "U"
    assert "Test c" in result["members"]


def test_a_limit_does_not_type_a_planet(config):
    # Like LP 890-9: mass upper limits.
    members = make_members([
        {"name": "b", "period": 2.7, "radius": 1.32, "mass": 13.2, "mass_kind": "upper_limit"},
        {"name": "c", "period": 8.5, "radius": 1.37, "mass": 25.3, "mass_kind": "upper_limit"}])
    assert cu.classify_system(members, "mass", config)["primary_class"] == "U"
    assert cu.classify_system(members, "radius", config)["primary_class"] == "S"


def test_radius_and_mass_branches_can_disagree(config):
    members = make_members([{"name": "b", "period": 5.0, "radius": 1.5, "mass": 4.0},
                            {"name": "c", "period": 12.0, "radius": 3.0, "mass": 6.0}])
    assert cu.classify_system(members, "radius", config)["primary_class"] == "O"
    assert cu.classify_system(members, "mass", config)["primary_class"] == "S"


def test_removing_planets_can_give_D(config):
    members = make_members([{"name": "b", "period": 4.2, "radius": 1.0}])
    assert cu.classify_system(members, "radius", config)["primary_class"] == "D"


def test_solar_system(config):
    result = cu.classify_known_planets(data_utils.load_solar_system(), config)
    assert result["radius_sequence"] == "S S S S L L L L"
    assert result["radius_tags"] == "T T T T G G N N"
    assert result["radius_class"] == "O"
    assert result["mass_class"] == "O"


# ---- descriptors: the small functions ----
def test_period_ratios():
    assert cu.period_ratios([10, 3, 40]) == pytest.approx([10 / 3, 4.0])
    assert cu.period_ratios([7.0]) == []


def test_largest_period_ratio():
    assert cu.largest_period_ratio([10, 3, 40]) == pytest.approx(4.0)
    assert cu.largest_period_ratio([7.0]) is None


def test_median_period_ratio():
    assert cu.median_period_ratio([3, 10, 40, 400]) == pytest.approx(4.0)   # ratios 3.33, 4 and 10
    assert cu.median_period_ratio([7.0]) is None


def test_log_period_span():
    assert cu.log_period_span([1, 10, 1000]) == pytest.approx(3.0)
    assert cu.log_period_span([7.0]) is None


def test_spacing_scatter():
    assert cu.spacing_scatter([1, 2, 4, 8]) == pytest.approx(0.0)           # perfectly regular
    assert cu.spacing_scatter([1, 10, 1000]) == pytest.approx(0.7071, abs=1e-4)   # logs of the ratios: 1 and 2
    assert cu.spacing_scatter([1, 2]) is None                               # one spacing has no regularity


def test_log_scatter():
    assert cu.log_scatter([1, 10, 100]) == pytest.approx(1.0)               # logs 0, 1 and 2
    assert cu.log_scatter([2.0, 2.0, 2.0]) == pytest.approx(0.0)
    assert cu.log_scatter([3.0]) is None


def test_is_compact():
    assert cu.is_compact([1.5, 2.4, 6.1], 100) is True
    assert cu.is_compact([3.0, 100.0], 100) is False
    assert cu.is_compact([3.0, None], 100) is None
    assert cu.is_compact([3.0, None, 500.0], 100) is False


def test_has_hot_giant():
    assert cu.has_hot_giant(["V", "G", "N"], [0.8, 4.2, 9.0], 10) is True
    assert cu.has_hot_giant(["T", "G"], [3.0, 300.0], 10) is False          # the giant is far out
    assert cu.has_hot_giant(["T", "N"], [3.0, 5.0], 10) is False            # no giant at all
    assert cu.has_hot_giant(["T", "?"], [3.0, 300.0], 10) is False          # unknown size, but far out
    # Unknown: it could still be true.
    assert cu.has_hot_giant(["T", "G"], [3.0, None], 10) is None            # a giant without a period
    assert cu.has_hot_giant(["?", "N"], [4.2, 30.0], 10) is None            # close in, size unknown
    assert cu.has_hot_giant(["?", "N"], [None, 30.0], 10) is None           # size and period unknown


def test_content_descriptor():
    assert cu.content_descriptor(["G", "G"]) == "all-G"
    assert cu.content_descriptor(["T", "T", "T"]) == "all-T"
    assert cu.content_descriptor(["S"]) == "all-S"
    assert cu.content_descriptor(["T", "V"]) == "mixed"
    assert cu.content_descriptor(["T", "?"]) == "unknown"


def test_giant_positions():
    assert cu.giant_positions(["T", "T", "G", "G", "N"]) == [3, 4]
    assert cu.giant_positions(["T", "N"]) == []


def test_ordering_score():
    assert cu.ordering_score(["S", "S", "L", "L"]) == pytest.approx(1.0)
    assert cu.ordering_score(["L", "S"]) == pytest.approx(-1.0)
    assert cu.ordering_score(["S", "L", "S"]) == pytest.approx(0.0)
    assert cu.ordering_score(["S", "L", "S", "S", "L"]) == pytest.approx(2.0 / 6.0)
    assert cu.ordering_score(["S", "S"]) is None
    assert cu.ordering_score(["S", "?", "L"]) is None


def test_has_high_eccentricity():
    assert cu.has_high_eccentricity([0.05, 0.26], [-0.02, -0.01], 0.2) is True
    assert cu.has_high_eccentricity([0.31], [-0.15], 0.2) is False          # 0.16 at the bottom of the error bar
    assert cu.has_high_eccentricity([0.9], [-0.7], 0.2) is False            # exactly 0.2 is not above 0.2
    assert cu.has_high_eccentricity([0.5], [None], 0.2) is False            # no error bar
    assert cu.has_high_eccentricity([], [], 0.2) is None                    # nothing measured


def test_hill_spacings():
    # Jupiter and Saturn around the Sun.
    assert cu.hill_spacings([317.8, 95.2], [5.203, 9.537], 1.0) == pytest.approx([7.9], abs=0.05)
    # A missing mass empties both pairs it belongs to.
    spacings = cu.hill_spacings([1.0, None, 3.0, 4.0], [0.1, 0.2, 0.3, 0.4], 1.0)
    assert spacings[0] is None and spacings[1] is None and spacings[2] is not None
    assert cu.hill_spacings([1.0, 2.0], [0.1, None], 1.0) == [None]         # a missing distance
    assert cu.hill_spacings([1.0, 2.0], [0.1, 0.2], None) == [None]         # no stellar mass
    assert cu.hill_spacings([1.0], [0.1], 1.0) == []                        # one planet, no pair


def test_table_helpers():
    assert cu.none_for_missing(pd.Series([1.5, math.nan])) == [1.5, None]
    assert [cu.yes_no_unknown(answer) for answer in [True, False, None]] == ["yes", "no", "unknown"]
    assert cu.rounded(2 / 3) == 0.6667
    assert cu.rounded(None) is None


def test_solar_system_descriptors():
    solar = data_utils.load_solar_system()
    periods = list(solar["period_days"])
    assert cu.largest_period_ratio(periods) == pytest.approx(6.3, abs=0.05)   # from Mars to Jupiter
    assert cu.is_compact(periods, 100) is False
    assert cu.has_hot_giant(["T", "T", "T", "T", "G", "G", "N", "N"], periods, 10) is False
    assert cu.ordering_score(["S", "S", "S", "S", "L", "L", "L", "L"]) == pytest.approx(1.0)
    spacings = cu.hill_spacings(list(solar["mass_mearth"]), list(solar["a_au"]), 1.0)
    assert spacings[4] == pytest.approx(7.9, abs=0.05)                        # Jupiter and Saturn


# ---- descriptors: one system ----
def test_place_and_tag(config):
    members = make_members([{"name": "c", "period": 10.0, "radius": 7.0},
                            {"name": "b", "period": 3.0, "radius": 1.2},
                            {"name": "d", "radius": 4.0}])
    placed, unplaced = cu.place_and_tag(members, "radius", config)
    assert list(placed["pl_name"]) == ["Test b", "Test c"]                  # sorted from the inside out
    assert list(placed["tag"]) == ["T", "G"]
    assert list(placed["group"]) == ["S", "L"]
    assert list(unplaced["pl_name"]) == ["Test d"]                          # no period, so no place
    assert list(unplaced["tag"]) == ["N"]


def test_describe_system(config):
    # A small inner planet, a hot giant, and a planet far out on a stretched orbit.
    members = make_members([
        {"name": "b", "period": 2.0, "radius": 1.0, "eccentricity": 0.05, "eccentricity_error": -0.02},
        {"name": "c", "period": 4.0, "radius": 12.0},
        {"name": "d", "period": 400.0, "radius": 3.0, "eccentricity": 0.40, "eccentricity_error": -0.10}])
    result = cu.describe_system(members, "radius", config)
    assert (result["n_small"], result["n_intermediate"], result["n_giant"]) == (1, 1, 1)
    assert result["content"] == "mixed"
    assert result["giant_positions"] == "2"
    assert result["hot_giant"] == "yes"
    assert result["compact"] == "no"
    assert result["large_gap"] == "yes"
    assert result["n_periods_used"] == 3
    assert (result["shortest_period_days"], result["longest_period_days"]) == (2.0, 400.0)
    assert result["log_period_span"] == 2.301                               # log10(400 / 2)
    assert result["period_ratios"] == "2.0; 100.0"
    assert result["largest_period_ratio"] == 100.0
    assert result["largest_gap_after"] == "Test c"
    assert result["median_period_ratio"] == 51.0
    assert result["n_sizes_used"] == 3
    assert result["ordering_score"] == 1.0
    assert result["n_eccentricities_measured"] == 2
    assert result["max_eccentricity"] == 0.4
    assert result["high_eccentricity"] == "yes"                             # 0.40 - 0.10 is above 0.2


def test_s_only_system_has_no_ordering_score(config):
    members = make_members([{"name": "b", "period": 3.0, "radius": 1.0},
                            {"name": "c", "period": 5.0, "radius": 1.2},
                            {"name": "d", "period": 9.0, "radius": 1.1}])
    result = cu.describe_system(members, "radius", config)
    assert cu.classify_system(members, "radius", config)["primary_class"] == "S"
    assert result["content"] == "all-T"
    assert result["ordering_score"] is None                                 # undefined, not 0
    assert (result["hot_giant"], result["compact"], result["large_gap"]) == ("no", "yes", "no")


def test_a_descriptor_that_cannot_be_computed_is_empty(config):
    # Two planets give one spacing; planet c has no radius; no eccentricity is measured.
    members = make_members([{"name": "b", "period": 3.0, "radius": 1.0, "mass": 2.0, "distance": 0.04},
                            {"name": "c", "period": 6.0, "mass": 300.0, "distance": 0.065}])
    radius = cu.describe_system(members, "radius", config)
    assert radius["spacing_scatter"] is None                                # needs three planets
    assert radius["n_sizes_used"] == 1 and radius["size_scatter"] is None   # needs two radii
    assert radius["ordering_score"] is None
    assert radius["n_eccentricities_measured"] == 0
    assert radius["max_eccentricity"] is None and radius["high_eccentricity"] == "unknown"
    assert radius["n_hill_pairs"] is None and radius["min_hill_spacing"] is None   # mass branch only
    assert radius["content"] == "unknown" and radius["hot_giant"] == "unknown"     # c is close in
    mass = cu.describe_system(members, "mass", config)
    assert mass["hot_giant"] == "yes"
    assert mass["n_hill_pairs"] == 1
    assert mass["min_hill_spacing"] == pytest.approx(7.09, abs=0.01)


def test_projected_separation_gives_no_hill_spacing(config):
    # Microlensing gives the separation as seen on the sky, not the true distance.
    members = make_members([
        {"name": "b", "period": 1800.0, "mass": 230.0, "distance": 2.3, "distance_source": "projected"},
        {"name": "c", "period": 5000.0, "mass": 86.0, "distance": 4.6, "distance_source": "projected"}])
    result = cu.describe_system(members, "mass", config)
    assert result["n_hill_pairs"] == 0 and result["min_hill_spacing"] is None


def test_a_planet_without_a_period_is_still_counted(config):
    members = make_members([{"name": "b", "period": 3.0, "radius": 1.0},
                            {"name": "c", "radius": 12.0}])
    result = cu.describe_system(members, "radius", config)
    assert result["n_giant"] == 1 and result["content"] == "mixed"
    assert result["giant_positions"] == ""                                  # no period, so no position
    assert (result["hot_giant"], result["compact"], result["large_gap"]) == ("unknown", "unknown", "unknown")
    assert result["n_periods_used"] == 1
    assert result["largest_period_ratio"] is None and result["largest_gap_after"] is None
    assert result["ordering_score"] is None
