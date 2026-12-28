"""Audit functions: data dictionary, membership audit, provenance audit, pilot report.

Each audit returns a table of findings; markdown_sections() turns such a
table into a readable page.
"""
import re

import numpy as np
import pandas as pd

COMPANION_SEARCH_ARCSEC = 600   # how far to look for the other star of a binary
SAME_POSITION_ARCSEC = 2        # two hosts closer than this look like one place
DUPLICATE_PERIOD_RATIO = 1.02   # two planets of one host this close in period may be one planet


def markdown_sections(table, group_column, columns, headers):
    """Writes a findings table as Markdown, one section per group.

    Args:
        table: The findings.
        group_column: Column that names the section of each row.
        columns: Columns to show, in order.
        headers: Column titles for the Markdown table.

    Returns:
        A list of Markdown lines.
    """
    lines = []
    for group, part in table.groupby(group_column, sort=False):
        lines += ["## " + group, "",
                  "| " + " | ".join(headers) + " |",
                  "|" + "---|" * len(headers)]
        for _, row in part.iterrows():
            lines.append("| " + " | ".join(str(row[c]) for c in columns) + " |")
        lines.append("")
    return lines


# ----------------------------------------------------------------------
# Data dictionary (guideline Appendix B2)
# ----------------------------------------------------------------------
# Which part of guideline Table B1 each archive column belongs to.
COLUMN_GROUPS = {
    "Identity and membership": ["pl_name", "hostname", "sy_pnum", "sy_snum", "cb_flag",
                                "pl_controv_flag", "soltype"],
    "Discovery and detections": ["discoverymethod", "disc_year", "disc_facility",
                                 "tran_flag", "rv_flag", "ttv_flag"],
    "Period and orbit": ["pl_orbper", "pl_orbpererr1", "pl_orbpererr2", "pl_orbperlim",
                         "pl_orbsmax", "pl_orbsmaxerr1", "pl_orbsmaxerr2", "pl_orbsmaxlim",
                         "pl_orbeccen", "pl_orbeccenerr1", "pl_orbeccenerr2", "pl_orbeccenlim",
                         "pl_orbincl"],
    "Planet size and mass": ["pl_rade", "pl_radeerr1", "pl_radeerr2", "pl_radelim",
                             "pl_bmasse", "pl_bmasseerr1", "pl_bmasseerr2", "pl_bmasselim",
                             "pl_bmassprov", "pl_dens"],
    "Host properties": ["st_mass", "st_masserr1", "st_masserr2", "st_rad", "st_teff",
                        "st_logg", "st_met", "st_metratio", "st_age"],
    "Sources and updates": ["pl_refname", "st_refname", "rowupdate"],
}

# Extra notes on archive columns whose meaning is easy to get wrong.
COLUMN_NOTES = {
    "pl_name": "Unique in this table: one row per planet.",
    "hostname": "Star A and star B of a binary have different host names.",
    "sy_pnum": "Counts the planets of the WHOLE stellar system, so it can include "
               "planets of a companion star (see 05_audit_membership.py).",
    "cb_flag": "1 = the planet orbits both stars of a binary (circumbinary).",
    "pl_controv_flag": "1 = the planet's existence is disputed. These planets are kept "
                       "in the table but left out of the primary analysis.",
    "soltype": "Where the default parameter set comes from. 'Published Confirmed' is a "
               "paper; the 'Project Candidate' values come from a mission pipeline. "
               "The planet itself is confirmed either way.",
    "tran_flag": "1 = the planet is seen to transit. Only then can its radius be measured.",
    "ttv_flag": "1 = transit times vary, often because of a neighbouring planet.",
    "pl_orbpererr2": "Lower errors are stored as negative numbers (for example -0.02).",
    "pl_orbperlim": "0 = measurement, 1 = upper limit, -1 = lower limit. The same code "
                    "is used by every *lim column.",
    "pl_orbsmax": "For microlensing planets this is the separation seen on the sky "
                  "(projected), not the orbit size.",
    "pl_orbeccen": "0 with no error bars usually means the fit held the orbit circular.",
    "pl_rade": "For a planet that does not transit, a value here comes from a model.",
    "pl_bmasse": "Either the true mass or the minimum mass M*sin(i); pl_bmassprov says which.",
    "pl_bmassprov": "'Mass' = true mass; 'Msin(i)/sin(i)' = minimum mass corrected with a "
                    "known inclination (a true mass); 'Msini' = minimum mass only.",
    "pl_dens": "Kept for reference; not used in the classification.",
    "st_mass": "Can differ between planet rows of the same host, because rows quote "
               "different papers. Use st_mass_host for calculations.",
    "st_metratio": "Says whether st_met is [Fe/H] or [M/H].",
    "pl_refname": "HTML link removed; only the citation text is kept.",
    "st_refname": "HTML link removed; only the citation text is kept.",
}

# Columns added in data_utils.clean_planets(): (meaning, unit, how it is made).
ADDED_COLUMNS = {
    "system_id": ("Which system the planet belongs to", "",
                  "= hostname (one host star = one system)"),
    "orbit_center": ("What the planet orbits: 'star' or 'binary' (both stars)", "",
                     "from cb_flag"),
    "period_status": ("Can the period be used? measured / upper_limit / lower_limit / missing",
                      "", "classify_utils.measurement_status(pl_orbper, pl_orbperlim)"),
    "sma_status": ("Same, for the reported semi-major axis", "",
                   "classify_utils.measurement_status(pl_orbsmax, pl_orbsmaxlim)"),
    "radius_status": ("Same, for the radius, plus 'model_estimate' for a radius of a planet "
                      "that does not transit", "",
                      "classify_utils.radius_status(pl_rade, pl_radelim, tran_flag)"),
    "ecc_status": ("Same, for the eccentricity, plus 'fixed_at_zero' for e = 0 without "
                   "error bars", "",
                   "classify_utils.eccentricity_status(pl_orbeccen, pl_orbeccenlim, errors)"),
    "mass_kind": ("true_mass / minimum_mass / upper_limit / lower_limit / missing", "",
                  "classify_utils.mass_kind(status of pl_bmasse, pl_bmassprov)"),
    "period_error_missing": ("True when a measured period has no error bar on one side", "",
                             "pl_orbpererr1 or pl_orbpererr2 empty"),
    "radius_error_missing": ("True when a measured radius has no error bar on one side", "",
                             "pl_radeerr1 or pl_radeerr2 empty"),
    "mass_error_missing": ("True when a measured mass has no error bar on one side", "",
                           "pl_bmasseerr1 or pl_bmasseerr2 empty"),
    "st_mass_host": ("One stellar mass for the whole host, used for derived distances",
                     "Msun", "classify_utils.host_stellar_mass: most quoted st_mass, ties -> latest row"),
    "a_au": ("Distance from the star used on the plots", "au",
             "pl_orbsmax if reported, else Kepler's law from pl_orbper and st_mass_host"),
    "a_source": ("Where a_au comes from: reported / projected (microlensing) / derived / "
                 "missing", "", "data_utils.semi_major_axis"),
    "radius_sigma_to_boundary": ("How many error bars the radius lies from the S/L boundary "
                                 "(2 Earth radii)", "error bars",
                                 "classify_utils.sigma_to_boundary; empty without errors"),
    "mass_sigma_to_boundary": ("How many error bars the mass lies from the S/L boundary "
                               "(10 Earth masses)", "error bars",
                               "classify_utils.sigma_to_boundary; empty without errors"),
    "in_primary": ("True if the planet is in the primary analysis", "",
                   "False for controversial planets (config: membership)"),
    "exclusion_reason": ("Why a planet is left out; empty if it is in", "",
                         "data_utils.mark_exclusions"),
}


def describe_values(column):
    """Short summary of the values present in one column, for the dictionary."""
    present = column.dropna()
    if len(present) == 0:
        return "all empty"
    is_number = pd.api.types.is_numeric_dtype(column) and column.dtype != bool
    if not is_number or present.nunique() <= 6:
        counts = present.astype(str).value_counts()
        if len(counts) <= 12:
            return "; ".join("%s (%d)" % (value, n) for value, n in counts.items())
        return "%d different values" % len(counts)
    return "%.4g to %.4g" % (present.min(), present.max())


def data_dictionary(planets, archive_columns):
    """Describes every column of planets_clean.csv.

    Args:
        planets: The planet table.
        archive_columns: ps_columns.csv indexed by column_name (the archive's
            own descriptions and units).

    Returns:
        One row per column (saved as data_dictionary.csv).
    """
    group_of = {name: group for group, names in COLUMN_GROUPS.items() for name in names}
    rows = []
    for name in planets.columns:
        if name in ADDED_COLUMNS:
            meaning, unit, made = ADDED_COLUMNS[name]
            group, source, note = "Added by us", "derived: " + made, ""
        else:
            meaning = archive_columns.loc[name, "description"]
            unit = archive_columns.loc[name, "unit"]
            unit = "" if pd.isna(unit) else unit
            group = group_of.get(name, "Other archive column")
            source, note = "archive (ps)", COLUMN_NOTES.get(name, "")
        rows.append({
            "column": name, "group": group, "meaning": meaning, "unit": unit,
            "source": source, "note": note,
            "empty_rows": int(planets[name].isna().sum()),
            "values_in_snapshot": describe_values(planets[name]),
        })
    return pd.DataFrame(rows)


def data_dictionary_markdown(table, snapshot, n_planets):
    """Writes the data dictionary as Markdown, one section per column group."""
    lines = ["# Data dictionary for planets_clean.csv", "",
             "Generated by `scripts/04_data_dictionary.py` from snapshot `%s`. "
             "Do not edit by hand; change the script and run it again." % snapshot, "",
             "%d planets (rows), %d columns. 'Empty' counts rows with no value." % (n_planets, len(table)), ""]
    table = table.copy()
    table["column"] = "`" + table["column"] + "`"
    table["empty_rows"] = table["empty_rows"].astype(str)
    # A "|" inside a cell would break the Markdown table.
    table = table.astype(str).apply(lambda column: column.str.replace("|", "/", regex=False))
    order = list(COLUMN_GROUPS) + ["Other archive column", "Added by us"]
    table["group_order"] = table["group"].map(order.index)
    table = table.sort_values("group_order", kind="stable")
    lines += markdown_sections(
        table, "group",
        ["column", "meaning", "unit", "source", "empty_rows", "values_in_snapshot", "note"],
        ["Column", "Meaning", "Unit", "Source", "Empty", "Values in this snapshot", "Note"])
    return lines


# ----------------------------------------------------------------------
# Membership audit (guideline section 3.2)
# ----------------------------------------------------------------------
def separation_arcsec(ra1, dec1, ra2, dec2):
    """Angle on the sky between positions in degrees (haversine formula).

    ra2 and dec2 may be numpy arrays; then the answer is an array.
    """
    ra1, dec1, ra2, dec2 = (np.radians(x) for x in (ra1, dec1, ra2, dec2))
    h = (np.sin((dec2 - dec1) / 2) ** 2
         + np.cos(dec1) * np.cos(dec2) * np.sin((ra2 - ra1) / 2) ** 2)
    return np.degrees(2 * np.arcsin(np.sqrt(np.minimum(h, 1.0)))) * 3600


def text_to_degrees(text, hours):
    """Converts '17h47m29.42s' (hours=True) or '-34d43m35.6s' to degrees."""
    numbers = [float(x) for x in re.findall(r"[\d.]+", text)]
    value = numbers[0] + numbers[1] / 60 + numbers[2] / 3600
    if hours:
        value *= 15
    return -value if text.strip().startswith("-") else value


def finding(check, hosts, planets, result, action):
    """One row of the membership audit."""
    return {"check": check, "hosts": hosts, "planets": planets, "result": result, "action": action}


def check_planet_counts(hosts):
    """Hosts whose number of planet rows differs from sy_pnum.

    sy_pnum counts the planets of the whole stellar system. A difference is
    explained when nearby companion hosts together have exactly sy_pnum planets.
    """
    odd = hosts[hosts["n_rows"] != hosts["sy_pnum"]]
    results, done = [], set()
    for name, row in odd.iterrows():
        if name in done:
            continue
        others = odd.drop(index=name)
        distance = separation_arcsec(row["ra"], row["dec"], others["ra"].values, others["dec"].values)
        group = [name] + list(others.index[distance < COMPANION_SEARCH_ARCSEC])
        total = int(hosts.loc[group, "n_rows"].sum())
        done.update(group)
        parts = ", ".join("%s: %d" % (h, hosts.loc[h, "n_rows"]) for h in group)
        if len(group) > 1 and total == row["sy_pnum"]:
            results.append(finding("planet count vs sy_pnum", " + ".join(group), total,
                                   "explained: binary components (%s; sy_pnum = %d)" % (parts, row["sy_pnum"]),
                                   "keep as separate systems (one per star)"))
        else:
            results.append(finding("planet count vs sy_pnum", " + ".join(group), total,
                                   "NOT explained (%s; sy_pnum = %d)" % (parts, row["sy_pnum"]),
                                   "look up the host by hand"))
    return results


def check_circumbinary(planets):
    """Circumbinary planets, and hosts named after one star of the pair."""
    cb = planets[planets["orbit_center"] == "binary"]
    per_host = cb.groupby("system_id").size()
    multi = per_host[per_host >= 2]
    centers_per_host = planets.groupby("system_id")["orbit_center"].nunique()
    mixed = list(centers_per_host.index[centers_per_host > 1])
    if mixed:
        mixed_text = "Hosts with planets around one star AND around the pair: " + ", ".join(mixed) + "."
    else:
        mixed_text = "No host has planets around one star AND around the pair."
    results = [finding("circumbinary planets", len(per_host), len(cb),
                       "%d planets around %d binaries; %d binaries have two or more planets (%s). %s"
                       % (len(cb), len(per_host), len(multi), ", ".join(multi.index), mixed_text),
                       "look up by hand" if mixed else "orbit_center = 'binary'; analyse as a host subset")]
    a_named = sorted(h for h in per_host.index if re.search(r" A[a]?$", h))
    if a_named:
        results.append(finding("circumbinary host named after one star", len(a_named),
                               int(per_host[a_named].sum()),
                               "the archive names the host after star A: " + ", ".join(a_named),
                               "orbit_center (not the host name) says the planets orbit the pair"))
    return results


def check_catalogue_ids(raw):
    """One star should have one catalogue ID, and one ID one host name."""
    results = []
    for column in ["gaia_dr3_id", "gaia_dr2_id", "tic_id", "hip_name", "hd_name"]:
        known = raw.dropna(subset=[column])
        ids_per_host = known.groupby("hostname")[column].nunique()
        hosts_per_id = known.groupby(column)["hostname"].nunique()
        shared = hosts_per_id[hosts_per_id > 1]
        split = ids_per_host[ids_per_host > 1]
        names = list(shared.index) + list(split.index)
        results.append(finding("catalogue IDs", column, "",
                               "%d IDs shared by two host names; %d hosts with two IDs%s"
                               % (len(shared), len(split), (": " + ", ".join(names)) if names else ""),
                               "none needed" if not names else "look up by hand"))
    return results


def check_planet_names(planets):
    """Planets whose name does not start with their host name (an alias)."""
    odd = planets[[not p.startswith(h) for p, h in zip(planets["pl_name"], planets["system_id"])]]
    examples = ", ".join("%s (host %s)" % (p, h) for p, h in zip(odd["pl_name"][:6], odd["system_id"][:6]))
    return [finding("planet named after another name of its host", odd["system_id"].nunique(), len(odd),
                    "for example " + examples,
                    "none needed: we group by host name, not planet name")]


def check_same_position(hosts, raw):
    """Different host names at (almost) the same sky position."""
    results = []
    names = list(hosts.index)
    ra, dec = hosts["ra"].values, hosts["dec"].values
    text = raw.groupby("hostname")[["rastr", "decstr"]].first()
    for i in range(len(names)):
        distance = separation_arcsec(ra[i], dec[i], ra[i + 1:], dec[i + 1:])
        for j in np.nonzero(distance < SAME_POSITION_ARCSEC)[0] + i + 1:
            pair = [names[i], names[j]]
            # Hosts whose decimal position disagrees with their own text position.
            wrong = []
            for h in pair:
                ra_text = text_to_degrees(text.loc[h, "rastr"], hours=True)
                dec_text = text_to_degrees(text.loc[h, "decstr"], hours=False)
                if separation_arcsec(ra_text, dec_text, hosts.loc[h, "ra"], hosts.loc[h, "dec"]) > 1:
                    wrong.append(h)
            if wrong:
                result = ("same decimal position, but the archive's own text position differs for "
                          + ", ".join(wrong) + ": an archive coordinate error, different stars")
                action = "keep separate; coordinates are not used"
            elif all(hosts.loc[h, "sy_snum"] >= 2 for h in pair):
                result = "two stars of one binary (sy_snum >= 2)"
                action = "keep separate (one system per star)"
            else:
                result = "identical positions and no companion star listed"
                action = "look up by hand"
            results.append(finding("hosts at the same sky position", " + ".join(pair),
                                   int(hosts.loc[pair, "n_rows"].sum()), result, action))
    return results


def check_duplicate_planets(planets):
    """Two planets of one host with almost the same period may be one planet."""
    known = planets[planets["period_status"] == "measured"].sort_values(["system_id", "pl_orbper"])
    ratio = known.groupby("system_id")["pl_orbper"].transform(lambda p: p / p.shift(1))
    close = known[ratio < DUPLICATE_PERIOD_RATIO]
    return [finding("possible duplicate planets", close["system_id"].nunique(), len(close),
                    "%d neighbouring planets with periods within %d%% of each other%s"
                    % (len(close), round((DUPLICATE_PERIOD_RATIO - 1) * 100),
                       (": " + ", ".join(close["pl_name"])) if len(close) else ""),
                    "none needed" if len(close) == 0 else "look up by hand")]


def check_controversial(planets):
    """Controversial planets left out, and the systems that lose a member."""
    out = planets[~planets["in_primary"]]
    n_all = planets.groupby("system_id").size()
    empty = [h for h in out["system_id"].unique() if (out["system_id"] == h).sum() == n_all[h]]
    results = [finding("controversial planets", out["system_id"].nunique(), len(out),
                       "%d planets left out; %d hosts lose every planet" % (len(out), len(empty)),
                       "records kept in planets_clean.csv and exclusions.csv")]
    for host, rows in out.groupby("system_id"):
        kept = n_all[host] - len(rows)
        if kept > 0:
            results.append(finding("system loses a controversial member", host, len(rows),
                                   "leaves out %s; %d planet(s) kept" % (", ".join(rows["pl_name"]), kept),
                                   "classify with and without it later; warn if the class changes"))
    return results


def check_multiple_star_hosts(planets):
    """Hosts with a stellar companion: a subset to look at separately."""
    primary = planets[planets["in_primary"]]
    size = primary.groupby("system_id").size()
    stars = primary.groupby("system_id")["sy_snum"].max()
    multi_star = stars[stars >= 2].index
    multi_planet = [h for h in multi_star if size[h] >= 2]
    return [finding("hosts in multiple-star systems", len(multi_star), int(size[multi_star].sum()),
                    "%d hosts have a stellar companion (sy_snum >= 2); %d of them have two or more planets"
                    % (len(multi_star), len(multi_planet)),
                    "keep in the sample; test them as a host subset (guideline Table 2)")]


def membership_audit(planets, raw):
    """Runs every membership check.

    Args:
        planets: The planet table.
        raw: ps_default.csv with positions and catalogue IDs.

    Returns:
        (findings table, number of host names).
    """
    hosts = planets.groupby("system_id").agg(
        n_rows=("pl_name", "size"), sy_pnum=("sy_pnum", "max"), sy_snum=("sy_snum", "max"))
    hosts = hosts.join(raw.groupby("hostname")[["ra", "dec"]].mean())
    findings = (check_planet_counts(hosts) + check_circumbinary(planets) + check_catalogue_ids(raw)
                + check_planet_names(planets) + check_same_position(hosts, raw)
                + check_duplicate_planets(planets) + check_controversial(planets)
                + check_multiple_star_hosts(planets))
    return pd.DataFrame(findings), len(hosts)


# ----------------------------------------------------------------------
# Provenance audit (guideline section 3.4 and Appendix B2)
# ----------------------------------------------------------------------
def provenance_audit(planets, systems, gaps, composite):
    """Counts where every number comes from and how far it can be trusted.

    Args:
        planets: The planet table.
        systems: systems_coverage.csv indexed by system_id.
        gaps: default_row_gaps.csv.
        composite: pscomppars with the radius and mass columns.

    Returns:
        One row per finding (saved as provenance_audit.csv).
    """
    primary = planets[planets["in_primary"]].copy()
    size = primary.groupby("system_id")["pl_name"].transform("size")
    in_multi = primary[size >= 2]
    multi_ids = set(in_multi["system_id"])
    rows = []

    def add(topic, item, n_planets, n_multi_systems, note):
        rows.append({"topic": topic, "item": item, "planets": n_planets,
                     "multi_planet_systems": n_multi_systems, "note": note})

    def count(mask):
        """Planets matching mask, and multi-planet systems with at least one of them."""
        multi = in_multi[mask.reindex(in_multi.index)]
        return int(mask.sum()), multi["system_id"].nunique()

    # 1. radius
    for status, note in [
        ("measured", "transiting planet: radius from the depth of the transit"),
        ("model_estimate", "planet does not transit: radius from a model, not used"),
        ("upper_limit", "not used"), ("lower_limit", "not used"),
        ("missing", "no radius in the default row"),
    ]:
        add("radius", status, *count(primary["radius_status"] == status), note)
    model = in_multi[in_multi["radius_status"] == "model_estimate"]
    add("radius", "systems with model radii", len(model), model["system_id"].nunique(),
        "; ".join("%s (%s)" % (h, ", ".join(sorted(g["discoverymethod"].unique())))
                  for h, g in model.groupby("system_id")))

    # 2. mass
    for kind in ["true_mass", "minimum_mass", "upper_limit", "lower_limit", "missing"]:
        add("mass", kind, *count(primary["mass_kind"] == kind), "")
    # Imaging and microlensing masses do not come from an orbit.
    true_mass_systems = systems.index[systems["true_mass_sample"]]
    for method, why in [("Imaging", "usually from brightness and age (a model), unless astrometry"),
                        ("Microlensing", "from the lens model, not from an orbit")]:
        chosen = primary[(primary["mass_kind"] == "true_mass") & (primary["discoverymethod"] == method)]
        in_sample = sorted(set(chosen["system_id"]) & set(true_mass_systems))
        add("mass", "true masses found by " + method, len(chosen), len(in_sample),
            why + "; true-mass-sample systems: " + (", ".join(in_sample) or "none"))

    # 3. values missing from the default row but published elsewhere
    for quantity in ["radius", "mass"]:
        part = gaps[gaps["quantity"] == quantity]
        add("default row", quantity + " published elsewhere", len(part),
            len(set(part["system_id"]) & multi_ids),
            "default row is empty, another paper has a value (default_row_gaps.csv); not used yet")

    # 4. values the archive calculated (composite table)
    calc_radius = composite["pl_rade"].notna() & composite["pl_rade_reflink"].fillna("").str.contains("Calculated")
    calc_mass = composite["pl_bmasse"].notna() & (
        composite["pl_bmasse_reflink"].fillna("").str.contains("Calculated")
        | (composite["pl_bmassprov"] == "M-R relationship"))
    add("composite table", "radii calculated by the archive", int(calc_radius.sum()), "",
        "of %d radii in pscomppars; never used" % composite["pl_rade"].notna().sum())
    add("composite table", "masses calculated by the archive", int(calc_mass.sum()), "",
        "of %d masses in pscomppars (mass-radius relation or calculation); never used"
        % composite["pl_bmasse"].notna().sum())

    # 5. eccentricity
    for status, note in [("measured", "fitted, with error bars or a nonzero value"),
                         ("fixed_at_zero", "e = 0 with no error bars: orbit held circular in the fit"),
                         ("upper_limit", ""), ("lower_limit", ""), ("missing", "")]:
        add("eccentricity", status, *count(primary["ecc_status"] == status), note)

    # 6. measurements without error bars
    for column, quantity in [("period_error_missing", "period"), ("radius_error_missing", "radius"),
                             ("mass_error_missing", "mass")]:
        add("error bars", quantity + " measured without an error bar", *count(primary[column]),
            "cannot say how close to a boundary it is (sigma_to_boundary is empty)")

    # 7. rough periods, and neighbours whose order is not certain
    known = primary[primary["period_status"] == "measured"]
    rough = known[known["pl_orbpererr1"].abs() / known["pl_orbper"] > 0.5]
    add("period", "period with error above 50%", len(rough),
        rough[rough["system_id"].isin(multi_ids)]["system_id"].nunique(),
        "period known only roughly (a partial orbit, or a period estimated from the separation): "
        + ", ".join("%s %d" % (m, n) for m, n in rough["discoverymethod"].value_counts().items()))
    ordered = known.sort_values(["system_id", "pl_orbper"])
    upper = ordered["pl_orbper"] + ordered["pl_orbpererr1"].abs()
    # Lower end of the next planet's period range, in the same system.
    lower_next = (ordered["pl_orbper"] - ordered["pl_orbpererr2"].abs()).groupby(ordered["system_id"]).shift(-1)
    overlap = ordered[upper >= lower_next]
    add("period", "neighbours whose period ranges overlap", len(overlap), overlap["system_id"].nunique(),
        "radial order not certain: " + (", ".join(sorted(overlap["system_id"].unique())) or "none"))

    # 8. stellar mass: one value per host
    hosts = primary.groupby("system_id").agg(n=("pl_name", "size"), values=("st_mass", "nunique"),
                                             low=("st_mass", "min"), high=("st_mass", "max"))
    differ = hosts[(hosts["n"] >= 2) & (hosts["values"] > 1)]
    spread = differ["high"] / differ["low"] - 1
    add("stellar mass", "multi-planet hosts whose rows quote different stellar masses", "", len(differ),
        "median difference %.0f%%, largest %.0f%% (%s). Derived distances now use st_mass_host; "
        "a distance scales as the cube root of the stellar mass, so the choice moves it by at most %.0f%%"
        % (100 * spread.median(), 100 * spread.max(), spread.idxmax(),
           100 * ((1 + spread.max()) ** (1 / 3) - 1)))
    with_distance = known.dropna(subset=["a_au"]).sort_values("pl_orbper")
    disorder = [h for h, g in with_distance.groupby("system_id") if not g["a_au"].is_monotonic_increasing]
    add("stellar mass", "systems whose distance order differs from period order", "", len(disorder),
        ", ".join(disorder) or "none: plots show the same order as the classification")

    # 9. distance on the plots
    for source, note in [("reported", "semi-major axis from the paper"),
                         ("derived", "from period and st_mass_host (Kepler's third law)"),
                         ("projected", "microlensing: separation on the sky, not the orbit size"),
                         ("missing", "cannot be plotted")]:
        add("distance", source, *count(primary["a_source"] == source), note)
    imaging = primary[(primary["discoverymethod"] == "Imaging") & (primary["a_source"] == "reported")]
    add("distance", "reported by imaging papers", len(imaging),
        imaging[imaging["system_id"].isin(multi_ids)]["system_id"].nunique(),
        "can be an orbit fit or a projected separation; check by hand before plotting")

    # 10. where the default row comes from
    radius_systems = set(systems.index[systems["radius_sample"]])
    for soltype, part in primary.groupby("soltype"):
        n_radius = len(set(part["system_id"]) & radius_systems)
        add("solution type", soltype, len(part), part[part["system_id"].isin(multi_ids)]["system_id"].nunique(),
            "" if soltype == "Published Confirmed" else
            "parameters from a mission pipeline, not a paper; radius-sample systems: %d" % n_radius)

    return pd.DataFrame(rows)


# ----------------------------------------------------------------------
# Pilot report (a page a person can check by hand)
# ----------------------------------------------------------------------
def value_with_errors(value, error_up, error_down):
    """Formats '1.32 (+0.05 -0.03)'; '-' when the value is missing."""
    if pd.isna(value):
        return "-"
    if pd.isna(error_up) or pd.isna(error_down):
        return "%.4g (no error)" % value
    return "%.4g (+%.2g -%.2g)" % (value, error_up, abs(error_down))


def descriptor_line(row):
    """Writes the main descriptors of one branch as one line of the pilot report.

    Args:
        row: One row of systems_classified_pilot.csv, as a dictionary.

    Returns:
        A line such as '  - descriptors: content mixed; hot giant no; ...';
        '-' stands for a number that cannot be worked out.
    """
    ratio = "-"
    if not pd.isna(row["largest_period_ratio"]):
        ratio = "%.2f after %s" % (row["largest_period_ratio"], row["largest_gap_after"])
    score = "-"
    if not pd.isna(row["ordering_score"]):
        score = "%+.2f" % row["ordering_score"]
    return ("  - descriptors: content %s; hot giant %s; compact %s; largest period ratio %s; "
            "ordering score %s" % (row["content"], row["hot_giant"], row["compact"], ratio, score))


def pilot_report(results, planets, pilot_reasons, gaps, mismatch, config):
    """Writes the pilot classification as Markdown, one section per system.

    Args:
        results: systems_classified_pilot.csv.
        planets: The planet table.
        pilot_reasons: {system name: why it was picked}.
        gaps: default_row_gaps.csv.
        mismatch: membership_check.csv.
        config: The settings from classification_config.yaml.

    Returns:
        The page as text.
    """
    lines = [
        "# Pilot classification report",
        "",
        "Made by `scripts/09_classify_systems.py` from snapshot `%s`. Do not edit by hand." % config["snapshot_dir"],
        "",
        "S/L boundary: radius %.1f Earth radii, mass %.0f Earth masses. "
        "A planet is 'near the boundary' when it is closer than %.0f error bars."
        % (config["radius_branch"]["small_below"], config["mass_branch"]["small_below"],
           config["near_boundary_sigma"]),
        "",
        "The 'descriptors' line under each class is an extra note that does not change the class: "
        "a hot giant is a giant planet with a period below %g days, and a system is compact when "
        "every period is below %g days. The full list is in `systems_classified_pilot.csv`."
        % (config["descriptors"]["hot_giant_period_days"], config["descriptors"]["compact_period_days"]),
        "",
    ]
    for system_id, why in pilot_reasons.items():
        all_rows = planets[planets["system_id"] == system_id]
        members = all_rows[all_rows["in_primary"]].sort_values("pl_orbper")
        excluded = all_rows[~all_rows["in_primary"]]
        lines += ["## %s" % system_id, "", "Why it is in the pilot: %s." % why, "",
                  "| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |",
                  "|---|---|---|---|---|---|---|---|"]
        for _, p in members.iterrows():
            period = "-" if pd.isna(p["pl_orbper"]) else "%.5g" % p["pl_orbper"]
            distance = "-" if pd.isna(p["a_au"]) else "%.3g (%s)" % (p["a_au"], p["a_source"])
            lines.append("| %s | %s | %s | %s | %s | %s | %s | %s |" % (
                p["pl_name"], period, distance,
                value_with_errors(p["pl_rade"], p["pl_radeerr1"], p["pl_radeerr2"]), p["radius_status"],
                value_with_errors(p["pl_bmasse"], p["pl_bmasseerr1"], p["pl_bmasseerr2"]), p["mass_kind"],
                p["pl_refname"]))
        lines.append("")
        for row in results[results["system_id"] == system_id].to_dict("records"):
            text = "- **%s branch:** `%s` -> class **%s**" % (row["branch"], row["sequence"], row["primary_class"])
            if row["sample"]:
                text += " (%s)" % row["sample"]
            if row["reason_if_unresolved"]:
                text += " - %s" % row["reason_if_unresolved"]
            if row["n_near_boundary"]:
                text += " - %d planet(s) near the boundary" % row["n_near_boundary"]
            lines.append(text)
            lines.append(descriptor_line(row))
        # Warnings a person should look at.
        if len(excluded):
            lines.append("- Left out as controversial: %s" % ", ".join(excluded["pl_name"]))
        for _, g in gaps[gaps["system_id"] == system_id].iterrows():
            lines.append("- The default row has no %s for %s, but %s reports %.4g"
                         % (g["quantity"], g["pl_name"], g["reference"], g["published_value"]))
        if system_id in set(mismatch["hostname"]):
            m = mismatch[mismatch["hostname"] == system_id].iloc[0]
            lines.append("- The archive counts %d planets in the whole stellar system; this host has %d rows"
                         % (m["sy_pnum"], m["n_rows"]))
        if (members["cb_flag"] == 1).any():
            lines.append("- Circumbinary: the planets orbit two stars")
        lines += ["- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/%s"
                  % system_id.replace(" ", "%20"), ""]
    return "\n".join(lines)
