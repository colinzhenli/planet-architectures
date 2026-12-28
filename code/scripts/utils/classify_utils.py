"""The classification rules (research guideline Tables 3 and 4, sections 4.3 and 5.1).

Reading order:
    1. measurement_status, radius_status, eccentricity_status, mass_kind
       -> can we use this number?
    2. planet_group, radius_tag, mass_tag   -> one planet gets a label
    3. primary_class                        -> one system gets a class
    4. place_and_tag, classify_system       -> the same, for a table of planets
    5. period_ratios, has_hot_giant, ordering_score, hill_spacings and others
       -> descriptors: extra notes on a system that never change its class
       describe_system                      -> the same, for a table of planets
"""
import math
import statistics

import pandas as pd

UNKNOWN = "?"
SOLAR_MASS_IN_EARTH_MASSES = 332946   # one solar mass, for hill_spacings()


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
def place_and_tag(members, branch, config):
    """Labels every planet of a system and puts the planets in order.

    A radius is usable when it is measured, a mass when it is a true or a
    minimum mass. A planet with a measured period is 'placed'; the others
    cannot be put in order.

    Args:
        members: Rows of planets_clean.csv for one system (primary members).
        branch: 'radius' or 'mass'.
        config: The settings from classification_config.yaml.

    Returns:
        (placed, unplaced): the planets with a measured period, sorted from
        the inside out, and the planets without one. Both tables have three
        added columns: value (the usable radius or mass, NaN otherwise),
        tag (like 'T' or 'G') and group ('S', 'L' or '?').
    """
    labelled = members.copy()
    if branch == "radius":
        settings = config["radius_branch"]
        usable = labelled["radius_status"] == "measured"
        values = labelled["pl_rade"].where(usable)
        tags = [radius_tag(v, settings["terrestrial_below"], settings["small_below"],
                           settings["intermediate_below"]) for v in values]
    else:
        settings = config["mass_branch"]
        usable = labelled["mass_kind"].isin(["true_mass", "minimum_mass"])
        values = labelled["pl_bmasse"].where(usable)
        tags = [mass_tag(v, settings["small_below"], settings["intermediate_below"]) for v in values]
    labelled["value"] = values
    labelled["tag"] = tags
    labelled["group"] = [planet_group(v, settings["small_below"]) for v in values]

    placed = labelled[labelled["period_status"] == "measured"].sort_values("pl_orbper")
    unplaced = labelled[labelled["period_status"] != "measured"]
    return placed, unplaced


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
    placed, unplaced = place_and_tag(members, branch, config)
    groups = list(placed["group"])
    tags = list(placed["tag"])
    if branch == "radius":
        sigma = placed["radius_sigma_to_boundary"]
        kinds = list(placed["radius_status"])
    else:
        sigma = placed["mass_sigma_to_boundary"]
        kinds = list(placed["mass_kind"])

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
# 5. Descriptors (guideline sections 4.3 and 5.1)
#
# A descriptor is an extra note on a system, such as "has a hot giant" or
# "largest period ratio 6.3". It is stored next to the class and never
# changes it.
# ----------------------------------------------------------------------
def period_ratios(periods):
    """Ratios between neighbouring orbital periods, innermost pair first.

    Example: [10, 3, 40] -> sorted [3, 10, 40] -> ratios [3.33, 4.0].

    Args:
        periods: Orbital periods in days, in any order.

    Returns:
        A list with one ratio (outer / inner) per neighbouring pair; an empty
        list with fewer than two periods.
    """
    ordered = sorted(periods)
    return [outer / inner for inner, outer in zip(ordered[:-1], ordered[1:])]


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
    return max(period_ratios(periods))


def median_period_ratio(periods):
    """Middle value of the neighbouring period ratios (the "median spacing").

    Example: [3, 10, 40, 400] -> ratios 3.33, 4.0 and 10.0 -> 4.0.

    Args:
        periods: Orbital periods in days, in any order.

    Returns:
        The median ratio, or None with fewer than two periods.
    """
    if len(periods) < 2:
        return None
    return statistics.median(period_ratios(periods))


def log_period_span(periods):
    """How far the orbits stretch: log10(longest period / shortest period).

    Example: [1, 10, 1000] -> 3.0, because the longest period is 10^3 times
    the shortest.

    Args:
        periods: Orbital periods in days, in any order.

    Returns:
        The span, or None with fewer than two periods.
    """
    if len(periods) < 2:
        return None
    return math.log10(max(periods) / min(periods))


def spacing_scatter(periods):
    """How regular the spacing is: scatter of log10 of the period ratios.

    The scatter is the sample standard deviation. It is 0 when every ratio is
    the same, as in [1, 2, 4, 8], and grows when the ratios differ. One ratio
    alone says nothing about regularity (section 5.1).

    Args:
        periods: Orbital periods in days, in any order.

    Returns:
        The scatter, or None with fewer than three periods.
    """
    if len(periods) < 3:
        return None
    return statistics.stdev([math.log10(ratio) for ratio in period_ratios(periods)])


def log_scatter(values):
    """How alike the planets are in size: scatter of log10 of radius or mass.

    The scatter is the sample standard deviation. Example: [1, 10, 100] ->
    logs 0, 1 and 2 -> 1.0. Planets of the same size give 0.

    Args:
        values: Radii in Earth radii, or masses in Earth masses.

    Returns:
        The scatter, or None with fewer than two values.
    """
    if len(values) < 2:
        return None
    return statistics.stdev([math.log10(value) for value in values])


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


def has_hot_giant(tags, periods, max_period_days):
    """Says whether a giant planet orbits very close to its star (section 4.3).

    Example: tags ['V', 'G', 'N'] with periods [0.8, 4.2, 9.0] -> True.

    Args:
        tags: Size tags of the planets; 'G' is a giant, '?' is unknown.
        periods: Their orbital periods in days; None for a missing period.
        max_period_days: The limit, 10 days in the guideline.

    Returns:
        True if a 'G' planet has a period below the limit. None ("unknown") if
        that could still be true: a 'G' planet without a period, or a '?'
        planet whose period is missing or below the limit. Otherwise False.
    """
    could_be_one = False
    for tag, period in zip(tags, periods):
        if tag == "G" and period is not None and period < max_period_days:
            return True
        if tag == "G" and period is None:
            could_be_one = True
        if tag == UNKNOWN and (period is None or period < max_period_days):
            could_be_one = True
    if could_be_one:
        return None
    return False


def content_descriptor(tags):
    """Says in one word what kinds of planet a system holds (section 4.3).

    Example: ['G', 'G'] -> 'all-G'; ['T', 'T', 'N'] -> 'mixed'.

    Args:
        tags: Size tags of the planets, in any order.

    Returns:
        'all-T', 'all-V', 'all-N' or 'all-G' ('all-S' in the mass branch) when
        every planet has the same tag, 'mixed' when the tags differ, and
        'unknown' when a planet is '?'.
    """
    if UNKNOWN in tags:
        return "unknown"
    if len(set(tags)) == 1:
        return "all-" + tags[0]
    return "mixed"


def giant_positions(tags):
    """Says where the giant planets sit, counted from the innermost planet = 1.

    Example: ['T', 'T', 'G', 'G', 'N'] -> [3, 4].

    Args:
        tags: Size tags from the innermost planet outwards.

    Returns:
        A list with the position of every 'G' planet; empty without a giant.
    """
    return [position + 1 for position, tag in enumerate(tags) if tag == "G"]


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


def has_high_eccentricity(values, lower_errors, threshold):
    """Says whether an orbit is clearly stretched (section 4.3, exploratory).

    The eccentricity must be above the threshold even at the bottom of its
    error bar. Example: 0.26 with lower error -0.01 gives 0.25, above 0.2 ->
    True; 0.31 with lower error -0.15 gives 0.16 -> False.

    Args:
        values: The measured eccentricities of one system.
        lower_errors: Their lower error bars (stored as negative numbers);
            None for a value without an error bar, which can never give True.
        threshold: The limit, 0.2 in the guideline.

    Returns:
        True if any planet passes, False if none does, None when no
        eccentricity is measured.
    """
    if not values:
        return None
    for value, error in zip(values, lower_errors):
        # Rounded like sigma_to_boundary(), so that 0.9 - 0.7 is exactly 0.2.
        if error is not None and round(value - abs(error), 6) > threshold:
            return True
    return False


def hill_spacings(masses, distances, stellar_mass):
    """Mutual Hill spacing of each neighbouring pair of planets (section 5.1).

    Inside its Hill radius the gravity of two planets beats the pull of the
    star. The spacing counts how many Hill radii lie between two neighbours;
    a small number means they disturb each other strongly.

        R_H = ((m1 + m2) / (3 * M_star)) ** (1/3) * (a1 + a2) / 2
        spacing = (a2 - a1) / R_H

    Check: Jupiter and Saturn (317.8 and 95.2 Earth masses, 5.203 and
    9.537 AU, 1 solar mass) give about 7.9. A minimum mass may be smaller
    than the true mass, so with minimum masses the spacing is an upper limit.

    Args:
        masses: Planet masses in Earth masses, innermost planet first; None
            for a missing mass.
        distances: Their distances from the star in AU; None if missing.
        stellar_mass: Mass of the star in solar masses; None if missing.

    Returns:
        A list with one spacing per neighbouring pair, innermost pair first.
        A pair with a missing mass or distance gives None; without a stellar
        mass every pair gives None.
    """
    spacings = []
    for i in range(len(masses) - 1):
        m1, m2 = masses[i], masses[i + 1]
        a1, a2 = distances[i], distances[i + 1]
        if stellar_mass is None or m1 is None or m2 is None or a1 is None or a2 is None:
            spacings.append(None)
        else:
            star_in_earth_masses = stellar_mass * SOLAR_MASS_IN_EARTH_MASSES
            hill_radius = ((m1 + m2) / (3 * star_in_earth_masses)) ** (1 / 3) * (a1 + a2) / 2
            spacings.append((a2 - a1) / hill_radius)
    return spacings


def none_for_missing(values):
    """Turns a table column into a list, with None for every empty cell.

    Args:
        values: A column of numbers; pandas stores an empty cell as NaN.

    Returns:
        The same numbers as a list, with None in place of NaN.
    """
    return [None if pd.isna(value) else value for value in values]


def yes_no_unknown(answer):
    """Writes True, False or None as a word for the output table.

    Args:
        answer: True, False, or None when we cannot tell.

    Returns:
        'yes', 'no' or 'unknown'.
    """
    if answer is None:
        return "unknown"
    if answer:
        return "yes"
    return "no"


def rounded(value):
    """Rounds a number to 4 decimals for the output table.

    The last digits of a logarithm or a root can differ from one computer to
    the next; rounding keeps the table the same everywhere.

    Args:
        value: A number, or None for a quantity that could not be worked out.

    Returns:
        The rounded number; None stays None (an empty cell, not 0).
    """
    if value is None:
        return None
    return round(value, 4)


def describe_system(members, branch, config):
    """Describes one system in one branch (guideline sections 4.3 and 5.1).

    The descriptors are notes attached to the system; they never change its
    class. The content columns (counts, content, size scatter, eccentricity)
    use every member with a usable value. The orbit columns (periods, ratios,
    giant positions, ordering score, Hill spacing) use the planets with a
    measured period, from the inside out. A number that cannot be worked out
    is None, an empty cell in the table, never 0.

    Args:
        members: Rows of planets_clean.csv for one system (primary members).
        branch: 'radius' or 'mass'.
        config: The settings from classification_config.yaml.

    Returns:
        A dictionary: the descriptor columns of systems_classified_pilot.csv.
    """
    settings = config["descriptors"]
    placed, unplaced = place_and_tag(members, branch, config)

    # Content: every member, with or without a period.
    all_tags = list(placed["tag"]) + list(unplaced["tag"])
    sizes = [v for v in list(placed["value"]) + list(unplaced["value"]) if not pd.isna(v)]

    # Orbits: the planets with a measured period, innermost first.
    names = list(placed["pl_name"])
    tags = list(placed["tag"])
    periods = list(placed["pl_orbper"])
    ratios = period_ratios(periods)
    largest = largest_period_ratio(periods)
    shortest, longest, gap_after, large_gap = None, None, None, None
    if periods:
        shortest, longest = periods[0], periods[-1]
    if ratios:
        gap_after = names[ratios.index(largest)]
        large_gap = largest > settings["large_gap_period_ratio"]

    # A planet without a period has an unknown period and no place in the order.
    all_periods = periods + [None] * len(unplaced)
    groups = list(placed["group"]) + [UNKNOWN] * len(unplaced)

    # Eccentricities: fitted values only, not limits or orbits held circular.
    fitted = members[members["ecc_status"] == "measured"]
    eccentricities = list(fitted["pl_orbeccen"])
    max_eccentricity = None
    if eccentricities:
        max_eccentricity = max(eccentricities)
    high_eccentricity = has_high_eccentricity(
        eccentricities, none_for_missing(fitted["pl_orbeccenerr2"]), settings["high_eccentricity_above"])

    # Hill spacing needs masses, so it is filled in the mass branch only.
    n_hill_pairs, min_hill_spacing = None, None
    if branch == "mass":
        stellar_mass = none_for_missing(members["st_mass_host"])[0]   # the same in every row
        # A separation projected on the sky (microlensing, some imaged planets)
        # is not a true distance from the star, so it is not used here.
        distances = placed["a_au"].where(placed["a_source"] != "projected")
        spacings = hill_spacings(none_for_missing(placed["value"]), none_for_missing(distances),
                                 stellar_mass)
        known = [spacing for spacing in spacings if spacing is not None]
        n_hill_pairs = len(known)
        if known:
            min_hill_spacing = min(known)

    return {
        # T and V are the small tags of the radius branch, S of the mass branch.
        "n_small": all_tags.count("T") + all_tags.count("V") + all_tags.count("S"),
        "n_intermediate": all_tags.count("N"),
        "n_giant": all_tags.count("G"),
        "content": content_descriptor(all_tags),
        "giant_positions": "; ".join(str(position) for position in giant_positions(tags)),
        "hot_giant": yes_no_unknown(has_hot_giant(all_tags, all_periods, settings["hot_giant_period_days"])),
        "compact": yes_no_unknown(is_compact(all_periods, settings["compact_period_days"])),
        "large_gap": yes_no_unknown(large_gap),
        "n_periods_used": len(periods),
        "shortest_period_days": rounded(shortest),
        "longest_period_days": rounded(longest),
        "log_period_span": rounded(log_period_span(periods)),
        "period_ratios": "; ".join(str(round(ratio, 3)) for ratio in ratios),
        "largest_period_ratio": rounded(largest),
        "largest_gap_after": gap_after,
        "median_period_ratio": rounded(median_period_ratio(periods)),
        "spacing_scatter": rounded(spacing_scatter(periods)),
        "n_sizes_used": len(sizes),
        "size_scatter": rounded(log_scatter(sizes)),
        "ordering_score": rounded(ordering_score(groups)),
        "n_eccentricities_measured": len(eccentricities),
        "max_eccentricity": rounded(max_eccentricity),
        "high_eccentricity": yes_no_unknown(high_eccentricity),
        "n_hill_pairs": n_hill_pairs,
        "min_hill_spacing": rounded(min_hill_spacing),
    }
