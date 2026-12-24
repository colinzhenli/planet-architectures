"""The classification rules (research guideline Tables 3 and 4, sections 4.3 and 5.1).

Reading order:
    1. measurement_status, radius_status, eccentricity_status, mass_kind
       -> can we use this number?
    2. planet_group, radius_tag, mass_tag   -> one planet gets a label
    3. primary_class                        -> one system gets a class
    4. classify_system                      -> the same, for a table of planets
    5. largest_period_ratio, is_compact, ordering_score -> orbital descriptors
"""
import math

import pandas as pd

UNKNOWN = "?"


# ----------------------------------------------------------------------
# 1. Can we use this number?
# ----------------------------------------------------------------------
def measurement_status(value, limit_flag):
    """Describes one archive value.

    The archive stores a limit flag next to each value: 0 means a measurement,
    1 an upper limit ("< 13.2") and -1 a lower limit ("> 447").

    Args:
        value: The number from the archive, or NaN.
        limit_flag: The matching *lim column.

    Returns:
        'measured', 'upper_limit', 'lower_limit' or 'missing'.
    """
    if pd.isna(value):
        return "missing"
    if limit_flag == 1:
        return "upper_limit"
    if limit_flag == -1:
        return "lower_limit"
    return "measured"


def radius_status(value, limit_flag, transits):
    """Like measurement_status(), but a radius also needs a transit.

    A radius is only measured when the planet passes in front of its star.
    For a planet that does not transit, the archive value comes from a model
    (guideline section 3.4), so it is called 'model_estimate' and not used.

    Args:
        value: pl_rade.
        limit_flag: pl_radelim.
        transits: tran_flag (1 if the planet transits).

    Returns:
        A status from measurement_status(), or 'model_estimate'.
    """
    status = measurement_status(value, limit_flag)
    if status == "measured" and transits != 1:
        return "model_estimate"
    return status


def eccentricity_status(value, limit_flag, error_up, error_down):
    """Like measurement_status(), but e = 0 without error bars is 'fixed_at_zero'.

    Many papers hold the orbit circular in the fit. The archive then shows
    e = 0 with no errors. That 0 is an assumption, not a measurement.

    Args:
        value: pl_orbeccen.
        limit_flag: pl_orbeccenlim.
        error_up: pl_orbeccenerr1.
        error_down: pl_orbeccenerr2.

    Returns:
        A status from measurement_status(), or 'fixed_at_zero'.
    """
    status = measurement_status(value, limit_flag)
    if status == "measured" and value == 0 and pd.isna(error_up) and pd.isna(error_down):
        return "fixed_at_zero"
    return status


def mass_kind(status, provenance):
    """Says what kind of mass a planet has.

    Radial velocity alone gives M*sin(i), a minimum mass. 'Mass' and
    'Msin(i)/sin(i)' (corrected with a known inclination) are true masses.

    Args:
        status: measurement_status() of the mass.
        provenance: pl_bmassprov.

    Returns:
        'true_mass' or 'minimum_mass' for a measured mass, otherwise the status.
    """
    if status != "measured":
        return status
    if provenance == "Msini":
        return "minimum_mass"
    return "true_mass"


def host_stellar_mass(masses, update_dates):
    """Chooses one stellar mass for a host star.

    Planet rows of one host can quote different papers, so different stellar
    masses. Rule: the value quoted most often; on a tie, the value from the
    most recently updated row.

    Args:
        masses: st_mass of each planet row of the host.
        update_dates: rowupdate of the same rows, as 'YYYY-MM-DD' text.

    Returns:
        The chosen mass in solar masses, or NaN if no row has one.
    """
    # A missing date becomes "", which sorts before every real date.
    rows = [(mass, "" if pd.isna(date) else str(date))
            for mass, date in zip(masses, update_dates) if not pd.isna(mass)]
    if not rows:
        return math.nan
    counts = {}
    for mass, _ in rows:
        counts[mass] = counts.get(mass, 0) + 1
    most = max(counts.values())
    candidates = sorted((date, mass) for mass, date in rows if counts[mass] == most)
    return candidates[-1][1]


def sigma_to_boundary(value, error_up, error_down, boundary):
    """Number of error bars between a value and the S/L boundary.

    Example: radius 1.90 (+0.10 / -0.08) and boundary 2.0 gives 1.0.

    Args:
        value: The radius or mass.
        error_up: Upper error bar.
        error_down: Lower error bar (stored as a negative number).
        boundary: 2.0 Earth radii or 10.0 Earth masses.

    Returns:
        The distance in error bars, rounded to 6 decimals so that tiny computer
        rounding errors cannot flip a comparison; NaN without a value or error bar.
    """
    if pd.isna(value):
        return math.nan
    # A small value must move up to cross the boundary, a large value down.
    error = error_up if value < boundary else error_down
    if pd.isna(error) or error == 0:
        return math.nan
    return round(abs(value - boundary) / abs(error), 6)


# ----------------------------------------------------------------------
# 2. One planet -> group and tag
# ----------------------------------------------------------------------
def planet_group(value, small_below):
    """Broad group of one planet (Table 3).

    Args:
        value: Radius in Earth radii or mass in Earth masses; NaN if unknown.
        small_below: 2.0 for the radius branch, 10.0 for the mass branch.

    Returns:
        'S' if value < small_below, 'L' if value >= small_below, '?' if unknown.
    """
    if pd.isna(value):
        return UNKNOWN
    if value < small_below:
        return "S"
    return "L"


def radius_tag(radius, terrestrial_below=1.6, small_below=2.0, intermediate_below=6.0):
    """Finer size tag (Table 3).

    T below 1.6, V 1.6 to 2.0, N 2.0 to 6.0, G 6.0 or more (Earth radii).
    T and V are in group S; N and G are in group L.

    Args:
        radius: Radius in Earth radii; NaN if unknown.
        terrestrial_below: Upper edge of T.
        small_below: Upper edge of V (the S/L boundary).
        intermediate_below: Upper edge of N.

    Returns:
        'T', 'V', 'N', 'G' or '?'.
    """
    if pd.isna(radius):
        return UNKNOWN
    if radius < terrestrial_below:
        return "T"
    if radius < small_below:
        return "V"
    if radius < intermediate_below:
        return "N"
    return "G"


def mass_tag(mass, small_below=10.0, intermediate_below=50.0):
    """Finer mass tag (Table 3).

    S below 10, N 10 to 50, G 50 or more (Earth masses). There is no rocky
    tag from mass alone, so small masses stay S.

    Args:
        mass: Mass in Earth masses; NaN if unknown.
        small_below: The S/L boundary.
        intermediate_below: Upper edge of N.

    Returns:
        'S', 'N', 'G' or '?'.
    """
    if pd.isna(mass):
        return UNKNOWN
    if mass < small_below:
        return "S"
    if mass < intermediate_below:
        return "N"
    return "G"


# ----------------------------------------------------------------------
# 3. One system -> primary class
# ----------------------------------------------------------------------
def primary_class(groups):
    """Primary class of one system (Table 4).

    D one planet; U at least one planet is '?'; S only small; L only larger;
    O all small inside all larger; I all larger inside all small; X interleaved.

    Args:
        groups: Planet groups from the innermost planet outwards,
            for example ['S', 'S', 'L', 'L'].

    Returns:
        One of 'S', 'L', 'O', 'I', 'X', 'D', 'U'.
    """
    if len(groups) == 1:
        return "D"
    if UNKNOWN in groups:
        return "U"
    text = "".join(groups)
    n_small = text.count("S")
    n_large = text.count("L")
    if n_large == 0:
        return "S"
    if n_small == 0:
        return "L"
    if text == "S" * n_small + "L" * n_large:
        return "O"
    if text == "L" * n_large + "S" * n_small:
        return "I"
    return "X"


# ----------------------------------------------------------------------
# 4. A table of planets -> one row of the classification table
# ----------------------------------------------------------------------
def classify_system(members, branch, config):
    """Classifies one system in one branch.

    Planets are sorted by period, typed from their radius (or mass), and the
    order of the types gives the class. A planet is never dropped: one without
    a usable value is '?', one without a period makes the system U.

    Args:
        members: Rows of planets_clean.csv for one system (primary members).
        branch: 'radius' or 'mass'.
        config: The settings from classification_config.yaml.

    Returns:
        A dictionary: one row of systems_classified_pilot.csv.
    """
    placed = members[members["period_status"] == "measured"].sort_values("pl_orbper")
    unplaced = members[members["period_status"] != "measured"]

    if branch == "radius":
        settings = config["radius_branch"]
        usable = placed["radius_status"] == "measured"
        values = placed["pl_rade"].where(usable)
        tags = [radius_tag(v, settings["terrestrial_below"], settings["small_below"],
                           settings["intermediate_below"]) for v in values]
        sigma = placed["radius_sigma_to_boundary"]
        kinds = list(placed["radius_status"])
    else:
        settings = config["mass_branch"]
        usable = placed["mass_kind"].isin(["true_mass", "minimum_mass"])
        values = placed["pl_bmasse"].where(usable)
        tags = [mass_tag(v, settings["small_below"], settings["intermediate_below"]) for v in values]
        sigma = placed["mass_sigma_to_boundary"]
        kinds = list(placed["mass_kind"])

    groups = [planet_group(v, settings["small_below"]) for v in values]

    reason = ""
    if len(members) == 1:
        primary = "D"
    elif len(unplaced) > 0:
        primary = "U"
        reason = "%d member(s) without a usable orbital period" % len(unplaced)
    else:
        primary = primary_class(groups)
        if primary == "U":
            reason = "%d member(s) without a usable %s" % (groups.count(UNKNOWN), branch)

    sequence = " ".join(groups)
    tag_sequence = " ".join(tags)
    if len(unplaced) > 0:
        sequence += "  [+%d not placed]" % len(unplaced)
        tag_sequence += "  [+%d not placed]" % len(unplaced)

    return {
        "system_id": members["system_id"].iloc[0],
        "branch": branch,
        "n_members": len(members),
        "members": "; ".join(list(placed["pl_name"]) + list(unplaced["pl_name"])),
        "sequence": sequence,
        "tag_sequence": tag_sequence,
        "primary_class": primary,
        "reason_if_unresolved": reason,
        "measurement_kinds": "; ".join(kinds),
        "n_near_boundary": int((sigma < config["near_boundary_sigma"]).sum()),
    }


def which_sample(coverage_row, branch):
    """Names the guideline Table 2 sample a system belongs to in one branch.

    Args:
        coverage_row: The system's row of systems_coverage.csv.
        branch: 'radius' or 'mass'.

    Returns:
        'radius_sample', 'true_mass_sample', 'minimum_mass_sample' or ''.
    """
    if branch == "radius":
        return "radius_sample" if coverage_row["radius_sample"] else ""
    if coverage_row["true_mass_sample"]:
        return "true_mass_sample"
    if coverage_row["minimum_mass_sample"]:
        return "minimum_mass_sample"
    return ""


def classify_known_planets(planets, config):
    """Classifies a fully known table of planets, such as the Solar System.

    Args:
        planets: Table with radius_rearth and mass_mearth, sorted by period.
        config: The settings from classification_config.yaml.

    Returns:
        A dictionary with the sequence, tags and class of both branches.
    """
    r = config["radius_branch"]
    m = config["mass_branch"]
    radius_groups = [planet_group(v, r["small_below"]) for v in planets["radius_rearth"]]
    mass_groups = [planet_group(v, m["small_below"]) for v in planets["mass_mearth"]]
    radius_tags = [radius_tag(v, r["terrestrial_below"], r["small_below"], r["intermediate_below"])
                   for v in planets["radius_rearth"]]
    mass_tags = [mass_tag(v, m["small_below"], m["intermediate_below"]) for v in planets["mass_mearth"]]
    return {
        "radius_sequence": " ".join(radius_groups),
        "radius_tags": " ".join(radius_tags),
        "radius_class": primary_class(radius_groups),
        "mass_sequence": " ".join(mass_groups),
        "mass_tags": " ".join(mass_tags),
        "mass_class": primary_class(mass_groups),
    }


# ----------------------------------------------------------------------
# 5. Orbital descriptors (guideline sections 4.3 and 5.1)
# ----------------------------------------------------------------------
def largest_period_ratio(periods):
    """Largest ratio between neighbouring orbital periods.

    Example: [10, 3, 40] -> sorted [3, 10, 40] -> ratios 3.33 and 4.0 -> 4.0.
    A ratio above 5 is a "large observed gap" (section 4.3).

    Args:
        periods: Orbital periods in days, in any order.

    Returns:
        The largest ratio, or None with fewer than two periods.
    """
    if len(periods) < 2:
        return None
    ordered = sorted(periods)
    return max(outer / inner for inner, outer in zip(ordered[:-1], ordered[1:]))


def is_compact(periods, max_period_days):
    """Says whether every period is below a limit ("compact observed extent").

    Args:
        periods: Orbital periods in days; None for a missing period.
        max_period_days: The limit, 100 days in the guideline.

    Returns:
        True if all periods are known and below the limit, False if any known
        period is at or above it, None if we cannot tell (a period is missing).
    """
    known = [p for p in periods if p is not None]
    if any(p >= max_period_days for p in known):
        return False
    if len(known) < len(periods):
        return None
    return True


def ordering_score(groups):
    """Cross-group ordering score (section 5.1).

    Every pair of one S and one L planet scores +1 when the L planet is
    farther out and -1 when it is farther in; the score is the average.
    It is +1 for class O, -1 for class I and in between for class X.

    Args:
        groups: Planet groups from the innermost planet outwards.

    Returns:
        The score, or None when there is no S-L pair or a planet is '?'.
        (Not 0: a score of 0 means perfectly interleaved.)
    """
    if UNKNOWN in groups:
        return None
    small_positions = [i for i, g in enumerate(groups) if g == "S"]
    large_positions = [i for i, g in enumerate(groups) if g == "L"]
    pair_scores = [1 if large > small else -1
                   for small in small_positions for large in large_positions]
    if not pair_scores:
        return None
    return sum(pair_scores) / len(pair_scores)
