"""Checks of the classification rules (guideline Appendix B4).

Run from the project folder:  pytest
Each test is a small made-up case with a known answer.
"""
import math

import pandas as pd
import pytest

from utils import classify_utils as cu
from utils import data_utils


def make_members(rows):
    """Builds a made-up system in the shape of planets_clean.csv.

    Args:
        rows: Dictionaries such as {"name": "b", "period": 3.0, "radius": 1.2, "mass": 2.0}.
            A left-out key is a missing value; "mass_kind" defaults to "true_mass".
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


# ---- orbital descriptors ----
def test_largest_period_ratio():
    assert cu.largest_period_ratio([10, 3, 40]) == pytest.approx(4.0)
    assert cu.largest_period_ratio([7.0]) is None


def test_is_compact():
    assert cu.is_compact([1.5, 2.4, 6.1], 100) is True
    assert cu.is_compact([3.0, 100.0], 100) is False
    assert cu.is_compact([3.0, None], 100) is None
    assert cu.is_compact([3.0, None, 500.0], 100) is False


def test_ordering_score():
    assert cu.ordering_score(["S", "S", "L", "L"]) == pytest.approx(1.0)
    assert cu.ordering_score(["L", "S"]) == pytest.approx(-1.0)
    assert cu.ordering_score(["S", "L", "S"]) == pytest.approx(0.0)
    assert cu.ordering_score(["S", "L", "S", "S", "L"]) == pytest.approx(2.0 / 6.0)
    assert cu.ordering_score(["S", "S"]) is None
    assert cu.ordering_score(["S", "?", "L"]) is None
