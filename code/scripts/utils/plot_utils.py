"""Plotting functions for every figure of the project.

plot_architectures   systems drawn under the Solar System (guideline Appendix D)
plot_figure2         sample selection and measurement coverage (guideline Figure 2)
plot_crosstab        radius class against mass class (pilot)
plot_data_structure  what the planet table looks like for a few example systems
"""
import matplotlib

matplotlib.use("Agg")  # draw to files; no window needed
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.lines import Line2D
from matplotlib.patches import FancyBboxPatch, Rectangle

from utils import classify_utils, data_utils

# A clean, light style for every figure. DejaVu Sans comes with matplotlib,
# so the figures look the same on every computer.
sns.set_theme(style="white", font="DejaVu Sans")

INK = "#191919"          # main text
INK_SOFT = "#666666"     # secondary text
GRID = "#e4e3df"         # guide lines

# Planet bins: blue, green, purple, red, as in guideline Table D1. Marker size
# repeats the bin, so colour is never the only cue.
BIN_COLORS = ["#2a78d6", "#3a9a5b", "#7b2fa8", "#e34948"]
UNTYPED_COLOR = "#8a8985"
CLASS_ORDER = ["S", "L", "O", "I", "X", "U", "D"]

# One blue from light to dark, for shares and counts.
BLUES = ["#f3f8fe", "#cce3fd", "#84b9f3", "#338ced", "#1b64be", "#0e3d7e"]


def save_figure(fig, name):
    """Saves a figure as figures/<name>.png and .pdf and closes it."""
    data_utils.FIGURES_DIR.mkdir(exist_ok=True)
    fig.savefig(data_utils.FIGURES_DIR / (name + ".png"), dpi=200)
    # No creation date in the PDF, so an unchanged figure gives an unchanged file.
    fig.savefig(data_utils.FIGURES_DIR / (name + ".pdf"), metadata={"CreationDate": None})
    plt.close(fig)
    print("Wrote figures/%s.png and .pdf" % name)


# ----------------------------------------------------------------------
# Systems under the Solar System (guideline Appendix D)
# ----------------------------------------------------------------------
def display_name(system_id):
    """Name to show for a system; the archive files Kepler-90 under its other name, KOI-351."""
    return "Kepler-90" if system_id == "KOI-351" else system_id


def bin_index(value, edges):
    """Which of the four display bins a value falls in: 0, 1, 2 or 3."""
    return sum(value >= edge for edge in edges)


def draw_planet(ax, y, distance, value, usable, hollow, edges, areas):
    """Draws one planet in row y.

    Args:
        ax: The plot.
        y: Row position.
        distance: Semi-major axis in AU; NaN cannot be drawn.
        value: Radius or mass, used for the bin.
        usable: False draws a grey cross (no usable value).
        hollow: True draws an open circle (minimum mass).
        edges: The three bin edges.
        areas: The four marker areas.

    Returns:
        False when the planet has no distance and was not drawn.
    """
    if pd.isna(distance):
        return False
    if not usable:
        ax.scatter(distance, y, marker="x", s=28, color=UNTYPED_COLOR, linewidths=1.2, zorder=3)
        return True
    which = bin_index(value, edges)
    color = BIN_COLORS[which]
    ax.scatter(distance, y, s=areas[which], zorder=4 - 0.1 * which,   # small planets on top
               facecolors="white" if hollow else color,
               edgecolors=color if hollow else "white",   # white ring keeps overlapping planets apart
               linewidths=1.3 if hollow else 0.7)
    return True


def plot_architectures(branch, planets, results, solar, config):
    """Draws every classified system as a row under a Solar System row.

    Rows are sorted by class, then by host name. The right margin shows the
    sequence and class of each row.

    Args:
        branch: 'radius' or 'mass'.
        planets: The planet table.
        results: systems_classified_pilot.csv.
        solar: data_utils.load_solar_system().
        config: The settings from classification_config.yaml.
    """
    display = config["display"]
    areas = display["marker_areas"]
    if branch == "radius":
        edges, unit = display["radius_bin_edges"], "Earth radii"
    else:
        edges, unit = display["mass_bin_edges"], "Earth masses"

    rows = results[results["branch"] == branch].copy()
    rows["class_rank"] = rows["primary_class"].map(CLASS_ORDER.index)
    rows = rows.sort_values(["class_rank", "system_id"]).reset_index(drop=True)

    n = len(rows)
    solar_y = n + 1.6                       # the Solar System row, set apart at the top
    height = 0.30 * n + 2.4                 # figure height in inches
    top_margin, bottom_margin = 0.85, 1.15  # inches for the title and the legend
    fig, ax = plt.subplots(figsize=(10, height))
    fig.subplots_adjust(left=0.19, right=0.72, top=1 - top_margin / height,
                        bottom=bottom_margin / height)

    # Solar System reference row
    ax.axhspan(solar_y - 0.6, solar_y + 0.6, color="#f3f2ee", zorder=0)
    ax.axhline(solar_y - 0.6, color=INK_SOFT, linewidth=0.8, zorder=1)
    solar_value = solar["radius_rearth"] if branch == "radius" else solar["mass_mearth"]
    for name, distance, value in zip(solar["name"], solar["a_au"], solar_value):
        draw_planet(ax, solar_y, distance, value, True, False, edges, areas)
        ax.text(distance, solar_y + 0.38, name, rotation=55, ha="left", va="bottom",
                fontsize=7.5, color=INK_SOFT)

    # One row per exoplanet system
    lowest, highest = display["axis_limits_au"]
    labels, positions = ["Solar System\nreference"], [solar_y]
    for i, row in rows.iterrows():
        y = n - i
        members = planets[(planets["system_id"] == row["system_id"]) & planets["in_primary"]]
        ax.axhline(y, color=GRID, linewidth=0.8, zorder=1)
        not_drawn = 0
        for _, p in members.iterrows():
            if branch == "radius":
                usable = p["radius_status"] == "measured"
                value, hollow = p["pl_rade"], False
            else:
                usable = p["mass_kind"] in ("true_mass", "minimum_mass")
                value, hollow = p["pl_bmasse"], p["mass_kind"] == "minimum_mass"
            if draw_planet(ax, y, p["a_au"], value, usable, hollow, edges, areas):
                lowest, highest = min(lowest, p["a_au"] * 0.8), max(highest, p["a_au"] * 1.25)
            else:
                not_drawn += 1
        # The stored sequence can end with a note such as "  [+1 not placed]".
        sequence = row["sequence"].split("  [")[0]
        n_unplaced = int((members["period_status"] != "measured").sum())
        if n_unplaced:
            sequence += " +%d without period" % n_unplaced
        note = "%s  →  %s" % (sequence, row["primary_class"])
        if not_drawn:
            note += "   (%d not drawn: no distance)" % not_drawn
        ax.text(1.015, y, note, transform=ax.get_yaxis_transform(), ha="left", va="center",
                fontsize=8, color=INK, family="monospace")
        labels.append(display_name(row["system_id"]))
        positions.append(y)
    ax.text(1.015, solar_y, "S S S S L L L L  →  O", transform=ax.get_yaxis_transform(),
            ha="left", va="center", fontsize=8, color=INK, family="monospace")
    ax.text(1.015, solar_y + 1.4, "sequence (inner to outer)  →  class",
            transform=ax.get_yaxis_transform(), ha="left", va="center", fontsize=8, color=INK_SOFT)

    # Axes
    ax.set_xscale("log")
    ax.set_xlim(lowest, highest)
    ax.set_ylim(0.3, solar_y + 2.6)
    ax.set_yticks(positions)
    ax.set_yticklabels(labels, fontsize=8.5, color=INK)
    ax.tick_params(axis="y", length=0)
    ax.tick_params(axis="x", colors=INK_SOFT, labelsize=9)
    ax.set_xlabel("Distance from the star (AU, 1 AU = Sun to Earth)", fontsize=10, color=INK)
    for side in ["top", "right", "left"]:
        ax.spines[side].set_visible(False)
    ax.spines["bottom"].set_color(INK_SOFT)

    # Legend
    names = ["below %g" % edges[0], "%g to %g" % (edges[0], edges[1]),
             "%g to %g" % (edges[1], edges[2]), "%g or more" % edges[2]]
    handles = [Line2D([], [], linestyle="", marker="o", markersize=area ** 0.5, markerfacecolor=color,
                      markeredgecolor="white", label=name)
               for name, color, area in zip(names, BIN_COLORS, areas)]
    if branch == "mass":
        handles.append(Line2D([], [], linestyle="", marker="o", markersize=7, markerfacecolor="white",
                              markeredgecolor=INK_SOFT, markeredgewidth=1.3, label="hollow: minimum mass"))
    handles.append(Line2D([], [], linestyle="", marker="x", markersize=6, color=UNTYPED_COLOR,
                          markeredgewidth=1.2, label="no usable %s" % branch))
    # Place the legend just below the plot area, in axis units.
    legend_y = -0.5 / (height - top_margin - bottom_margin)
    legend = ax.legend(handles=handles, loc="upper left", bbox_to_anchor=(0.0, legend_y),
                       ncol=len(handles), frameon=False, fontsize=8.5, handletextpad=0.3,
                       columnspacing=1.4, title_fontsize=8.5, alignment="left",
                       title="Planet %s (%s)" % (branch, unit))
    legend.get_title().set_color(INK_SOFT)

    # Title
    snapshot = config["snapshot_dir"].split("/")[-1]
    fig.text(0.02, 1 - 0.30 / height,
             "Pilot systems, %s branch: detected planets compared with the Solar System" % branch,
             fontsize=12, color=INK, weight="bold", ha="left", va="center")
    fig.text(0.02, 1 - 0.58 / height,
             "%d test systems chosen in advance.  NASA Exoplanet Archive, %s.  "
             "Empty space means nothing detected, not nothing there." % (n, snapshot),
             fontsize=8.5, color=INK_SOFT, ha="left", va="center")
    save_figure(fig, "pilot_%s" % branch)


# ----------------------------------------------------------------------
# Figure 2: sample selection and measurement coverage
# ----------------------------------------------------------------------
BOX_FILL, BOX_EDGE = "#f4f4f2", "#b9b9b5"          # an ordinary step
SAMPLE_FILL, SAMPLE_EDGE = "#e6f0fc", "#6aabf1"    # an analysis sample
ARROW_COLOR = "#8a8985"
MEASURES = [("period", "Period"), ("radius", "Radius"), ("true_mass", "True\nmass"),
            ("minimum_mass", "Minimum\nmass"), ("eccentricity", "Fitted\neccentricity")]


def draw_box(ax, x, y, width, height, title, lines, sample=False, dashed=False):
    """Draws a rounded box centred on (x, y) with a bold title and lines of text.

    Args:
        lines: List of (text, soft); soft text is smaller and grey.
        sample: True colours the box as an analysis sample.
        dashed: True draws a dashed outline (a side branch).
    """
    ax.add_patch(FancyBboxPatch(
        (x - width / 2, y - height / 2), width, height, boxstyle="round,pad=0.02,rounding_size=0.15",
        facecolor=SAMPLE_FILL if sample else BOX_FILL, edgecolor=SAMPLE_EDGE if sample else BOX_EDGE,
        linewidth=1.0, linestyle="--" if dashed else "-"))
    top = y + height / 2 - 0.32
    ax.text(x, top, title, ha="center", va="center", fontsize=9, weight="bold", color=INK)
    for i, (text, soft) in enumerate(lines):
        ax.text(x, top - 0.42 * (i + 1), text, ha="center", va="center",
                fontsize=7.5 if soft else 8.5, color=INK_SOFT if soft else INK)


def draw_arrow(ax, start, end):
    """Draws an arrow from start to end, both (x, y)."""
    ax.annotate("", xy=end, xytext=start,
                arrowprops=dict(arrowstyle="-|>", color=ARROW_COLOR, lw=1.0, shrinkA=0, shrinkB=0,
                                mutation_scale=9))


def draw_flow(ax, audit, snapshot_date):
    """Panel (a): the sample-selection flow diagram.

    Args:
        ax: The plot.
        audit: sample_audit.csv indexed by step.
        snapshot_date: Download date, 'YYYY-MM-DD'.
    """
    def counts(step):
        return int(audit.loc[step, "planets"]), int(audit.loc[step, "systems"])

    def count_lines(step, systems_word="systems"):
        n_planets, n_systems = counts(step)
        return [("%d planets" % n_planets, False), ("%d %s" % (n_systems, systems_word), False)]

    ax.set_xlim(0, 13.6)
    ax.set_ylim(0, 12)
    ax.axis("off")
    main_y, low_y = 7.6, 3.4

    # Main line: download -> primary membership -> two or more planets
    draw_box(ax, 1.55, main_y, 2.9, 2.1, "Downloaded",
             count_lines("Downloaded (ps, default_flag = 1)", "host stars")
             + [("on " + snapshot_date, True)])
    draw_box(ax, 5.05, main_y, 2.9, 1.7, "Kept for analysis", count_lines("Primary membership"))
    draw_box(ax, 8.4, main_y, 2.6, 1.7, "2 or more planets", count_lines("Two or more planets detected"))
    draw_arrow(ax, (3.0, main_y), (3.6, main_y))
    draw_arrow(ax, (6.5, main_y), (7.1, main_y))

    # Side branches: set aside, and single-planet systems
    removed_planets, empty_hosts = counts("Controversial planets set aside")
    draw_box(ax, 3.3, low_y, 2.9, 1.7, "Set aside",
             [("%d disputed planets" % removed_planets, False),
              ("%d hosts left with no planet" % empty_hosts, True)], dashed=True)
    draw_arrow(ax, (3.3, main_y), (3.3, low_y + 0.85))
    single_planets, single_systems = counts("One planet detected")
    draw_box(ax, 6.75, low_y, 2.9, 1.7, "1 planet detected",
             [("%d planets" % single_planets, False), ("%d systems  (class D)" % single_systems, False)])
    draw_arrow(ax, (6.75, main_y), (6.75, low_y + 0.85))

    # The analysis samples, stacked on the right. They overlap.
    samples = [("radius_sample", "Radius sample", True),
               ("true_mass_sample", "True-mass sample", True),
               ("minimum_mass_sample", "Minimum-mass sample", True),
               ("common_sample", "Common sample", True),
               ("Multi-planet systems in no sample", "In no sample", False)]
    x, width, height = 11.85, 3.4, 1.95
    for i, (step, title, is_sample) in enumerate(samples):
        y = 10.9 - i * 2.2
        n_planets, n_systems = counts(step)
        lines = [("%d systems  |  %d planets" % (n_systems, n_planets), False)]
        if not is_sample:
            lines.append(("class U in every branch", True))
        if is_sample:
            two = counts(step + " - exactly two planets")[1]
            more = counts(step + " - three or more planets")[1]
            lines.append(("with 2 planets: %d   with 3 or more: %d" % (two, more), True))
            if step == "common_sample":
                lines.append(("in both the radius and true-mass samples", True))
        draw_box(ax, x, y, width, height - 0.15, title, lines, sample=is_sample, dashed=not is_sample)
        draw_arrow(ax, (9.7, main_y), (x - width / 2, y))
    ax.text(x, 0.15, "Samples overlap; each is counted on its own.", ha="center", va="center",
            fontsize=7.5, color=INK_SOFT, style="italic")
    ax.text(0.0, 11.9, "(a) Sample selection", ha="left", va="top", fontsize=10.5, weight="bold", color=INK)


def measurement_shares(planets):
    """Share of planets with each usable value, one row per discovery method.

    The method is how the planet was found. The value itself may come from a
    different kind of observation: a planet found by transit gets its mass
    from radial velocity or transit timing.

    Returns:
        (shares table, number of planets per method).
    """
    order = data_utils.MAIN_METHODS + ["Other"]
    methods = data_utils.method_names(planets)
    shares = data_utils.usable_flags(planets).groupby(methods).mean().reindex(order)
    sizes = methods.value_counts().reindex(order).fillna(0).astype(int)
    return shares[[key for key, _ in MEASURES]], sizes


def draw_coverage(ax, shares, sizes, title):
    """Panel (b): a heat map of shares, one row per method, one column per measurement."""
    colormap = LinearSegmentedColormap.from_list("share", BLUES)
    values = shares.values
    ax.pcolormesh(values, cmap=colormap, vmin=0, vmax=1, edgecolors="white", linewidth=2)
    for i in range(values.shape[0]):
        for j in range(values.shape[1]):
            share = values[i, j]
            if np.isnan(share):
                continue
            ax.text(j + 0.5, i + 0.5, "%d%%" % round(100 * share), ha="center", va="center",
                    fontsize=8, color="white" if share > 0.55 else INK)
    ax.set_yticks(np.arange(len(shares)) + 0.5)
    # A row is the method that FOUND the planet, so the label says "Found by".
    labels = []
    for name in shares.index:
        found_by = "other methods" if name == "Other" else name.lower()
        labels.append("Found by %s\n(%d planets)" % (found_by, sizes[name]))
    ax.set_yticklabels(labels, fontsize=8, color=INK)
    ax.set_xticks(np.arange(len(MEASURES)) + 0.5)
    ax.set_xticklabels([label for _, label in MEASURES], fontsize=8, color=INK)
    ax.xaxis.tick_top()
    ax.invert_yaxis()
    ax.tick_params(length=0)
    for side in ax.spines.values():
        side.set_visible(False)
    ax.set_title(title, fontsize=8.5, color=INK_SOFT, loc="left", pad=26)


def plot_figure2(audit, primary, downloaded_utc):
    """Draws guideline Figure 2: flow diagram (top) and measurement coverage (bottom).

    Args:
        audit: sample_audit.csv indexed by step.
        primary: Planets in the primary analysis.
        downloaded_utc: Download time from the manifest.
    """
    in_multi = primary[primary.groupby("system_id")["pl_name"].transform("size") >= 2]
    fig = plt.figure(figsize=(10, 10.5))
    # Axes positions are [left, bottom, width, height] in fractions of the figure.
    draw_flow(fig.add_axes([0.01, 0.43, 0.98, 0.47]), audit, downloaded_utc[:10])
    fig.text(0.01, 0.40, "(b) Share of planets that have each value, by how the planet was found",
             ha="left", va="top", fontsize=10.5, weight="bold", color=INK)
    shares, sizes = measurement_shares(primary)
    fig.text(0.01, 0.378,
             "A row is the method that discovered the planet, not the method that measured the value. "
             "Example: %d%% of the planets found by transit have\na true mass, and that mass comes from "
             "other observations (mostly radial velocity or transit timing), not from the transit itself."
             % round(100 * shares.loc["Transit", "true_mass"]),
             ha="left", va="top", fontsize=8.5, color=INK_SOFT, linespacing=1.4)
    draw_coverage(fig.add_axes([0.18, 0.04, 0.30, 0.25]), shares, sizes,
                  "All planets (%d)" % len(primary))
    shares, sizes = measurement_shares(in_multi)
    draw_coverage(fig.add_axes([0.68, 0.04, 0.30, 0.25]), shares, sizes,
                  "Planets in systems with 2 or more planets (%d)" % len(in_multi))

    fig.text(0.01, 0.975, "Which planets and systems can we use?",
             fontsize=13, weight="bold", color=INK, ha="left", va="center")
    fig.text(0.01, 0.95,
             "NASA Exoplanet Archive, downloaded %s. Shares are of known planets only; "
             "eccentricities assumed to be 0 do not count." % downloaded_utc[:10],
             fontsize=9, color=INK_SOFT, ha="left", va="center")
    save_figure(fig, "fig2_sample_selection")


# ----------------------------------------------------------------------
# Radius class against mass class (pilot)
# ----------------------------------------------------------------------
CLASSES = ["S", "L", "O", "I", "X", "D", "U"]
CLASS_NAMES = {"S": "small only", "L": "larger only", "O": "small inside\nlarger",
               "I": "larger inside\nsmall", "X": "mixed", "D": "one planet", "U": "cannot\ndecide"}


def plot_crosstab(radius, mass, snapshot):
    """Draws a 7 x 7 grid: radius-branch class (rows) against mass-branch class (columns).

    Each square names the systems with that pair of classes; diagonal squares
    (same class in both branches) are outlined.

    Args:
        radius: Class of each system in the radius branch (Series by system_id).
        mass: Class of each system in the mass branch.
        snapshot: Snapshot name for the subtitle.
    """
    names = {}
    for system in radius.index:
        label = display_name(system)
        label = label.replace("OGLE-2006-", "OGLE-2006-\n")          # too long for one line
        names.setdefault((radius[system], mass[system]), []).append(label)

    fig, ax = plt.subplots(figsize=(10.5, 8.2))
    size = len(CLASSES)
    fills = BLUES[:5]          # fill by the number of systems: 0, 1, 2, 3, 4 or more
    for row, radius_class in enumerate(CLASSES):
        for col, mass_class in enumerate(CLASSES):
            systems = names.get((radius_class, mass_class), [])
            fill = fills[min(len(systems), len(fills) - 1)]
            ax.add_patch(Rectangle((col, row), 1, 1, facecolor=fill, edgecolor="white", linewidth=2))
            if radius_class == mass_class:
                ax.add_patch(Rectangle((col + 0.04, row + 0.04), 0.92, 0.92, fill=False,
                                       edgecolor=INK_SOFT, linewidth=0.9))
            if systems:
                text_color = "white" if len(systems) >= 4 else INK    # white only on the darkest blue
                ax.text(col + 0.5, row + 0.2, str(len(systems)), ha="center", va="center",
                        fontsize=12, weight="bold", color=text_color)
                ax.text(col + 0.5, row + 0.58, "\n".join(sorted(systems)), ha="center", va="center",
                        fontsize=7.2, linespacing=1.25, color=text_color)

    # Row and column totals
    for i, c in enumerate(CLASSES):
        ax.text(size + 0.15, i + 0.5, str((radius == c).sum()), ha="left", va="center", fontsize=9, color=INK_SOFT)
        ax.text(i + 0.5, size + 0.22, str((mass == c).sum()), ha="center", va="center", fontsize=9, color=INK_SOFT)
    ax.text(size + 0.15, size + 0.22, "total", ha="left", va="center", fontsize=9, color=INK_SOFT)

    ax.set_xlim(0, size + 0.6)
    ax.set_ylim(size + 0.45, -0.05)
    ax.set_xticks([i + 0.5 for i in range(size)])
    ax.set_xticklabels(["%s\n%s" % (c, CLASS_NAMES[c]) for c in CLASSES], fontsize=8.5, color=INK)
    ax.xaxis.tick_top()
    ax.set_yticks([i + 0.5 for i in range(size)])
    ax.set_yticklabels(["%s  %s" % (c, CLASS_NAMES[c].replace("\n", " ")) for c in CLASSES],
                       fontsize=8.5, color=INK)
    ax.tick_params(length=0)
    for spine in ax.spines.values():
        spine.set_visible(False)
    ax.set_ylabel("class in the radius branch (S/L boundary 2 Earth radii)", fontsize=10, color=INK, labelpad=10)
    ax.set_title("class in the mass branch (S/L boundary 10 Earth masses)", fontsize=10, color=INK, pad=12)

    fig.suptitle("Pilot: does the radius branch give the same class as the mass branch?",
                 x=0.06, ha="left", fontsize=13, weight="bold", color=INK, y=0.985)
    fig.text(0.06, 0.935,
             "%d systems picked by hand to show special cases, not a sample of the archive.  "
             "Outlined squares: same class in both branches.  Snapshot %s." % (len(radius), snapshot),
             ha="left", fontsize=9, color=INK_SOFT)
    fig.subplots_adjust(left=0.22, right=0.97, top=0.83, bottom=0.03)
    save_figure(fig, "pilot_crosstab")


# ----------------------------------------------------------------------
# What the planet table looks like (for the Task 2 document)
# ----------------------------------------------------------------------
STATUS_COLORS = {
    "measured": "#cfe3fb",       # light blue
    "minimum mass": "#d6efd0",   # light green
    "limit": "#fde3bd",          # light orange
    "not measured": "#e4e4e1",   # grey: model value or orbit held circular
    "missing": "#ffffff",
}


def format_number(value):
    """Short text for a number: 4799, 14.7, 1.88."""
    if value >= 100:
        return "%.0f" % value
    return "%.3g" % value


def cell(value, status):
    """Text and colour category of one table cell.

    Args:
        value: The number from the archive.
        status: The status from planets_clean.csv (radius_status, mass_kind, ...).

    Returns:
        (text, colour category).
    """
    if status in ("measured", "true_mass"):
        return format_number(value), "measured"
    if status == "minimum_mass":
        return format_number(value), "minimum mass"
    if status == "upper_limit":
        return "< " + format_number(value), "limit"
    if status == "lower_limit":
        return "> " + format_number(value), "limit"
    if status == "model_estimate":
        return "model", "not measured"
    if status == "fixed_at_zero":
        return "0 (fixed)", "not measured"
    return "-", "missing"


def plot_data_structure(planets, config, system_ids, name="data_structure", width=9):
    """Draws the planet table for a few systems, coloured by what each value is.

    Each row is one planet, sorted by period inside its system. The last two
    columns show the S/L group each planet gets, and each system's class.

    Args:
        planets: The planet table.
        config: The settings from classification_config.yaml.
        system_ids: The example systems, top to bottom.
        name: File name of the figure, without extension.
        width: Figure width in inches (smaller makes the text relatively larger).
    """
    columns = [("Period\n(days)", "pl_orbper", "period_status"),
               ("Radius\n(Earth = 1)", "pl_rade", "radius_status"),
               ("Mass\n(Earth = 1)", "pl_bmasse", "mass_kind")]
    blocks = []
    for system_id in system_ids:
        members = planets[(planets["system_id"] == system_id) & planets["in_primary"]].sort_values("pl_orbper")
        radius_row = classify_utils.classify_system(members, "radius", config)
        mass_row = classify_utils.classify_system(members, "mass", config)
        blocks.append((system_id, members, radius_row, mass_row))
    n_rows = sum(len(members) for _, members, _, _ in blocks) + len(blocks) - 1   # one blank row between systems

    fig, ax = plt.subplots(figsize=(width, 0.36 * n_rows + 2.3))
    fig.subplots_adjust(left=0.02, right=0.98, top=1 - 1.15 / (0.36 * n_rows + 2.3), bottom=0.55 / (0.36 * n_rows + 2.3))
    x_name, x_cols, x_groups, x_class = 0.0, [2.5, 3.8, 5.1], [6.5, 7.4], 8.4
    cell_width = 1.2
    used = set()
    y = 0
    for system_id, members, radius_row, mass_row in blocks:
        top = y
        for _, planet in members.iterrows():
            ax.text(x_name + 0.15, y, planet["pl_name"], va="center", fontsize=9, color=INK)
            for x, (_, value_column, status_column) in zip(x_cols, columns):
                text, category = cell(planet[value_column], planet[status_column])
                used.add(category)
                ax.add_patch(Rectangle((x - cell_width / 2, y - 0.45), cell_width, 0.9, facecolor=STATUS_COLORS[category],
                                       edgecolor="#d0d0cc" if category == "missing" else "white", linewidth=1.5))
                ax.text(x, y, text, ha="center", va="center", fontsize=9, color=INK)
            y += 1
        # The S/L group of each planet in both branches, and the class of the system.
        radius_groups = radius_row["sequence"].split()
        mass_groups = mass_row["sequence"].split()
        for i in range(len(members)):
            ax.text(x_groups[0], top + i, radius_groups[i], ha="center", va="center", fontsize=10, weight="bold", color=INK)
            ax.text(x_groups[1], top + i, mass_groups[i], ha="center", va="center", fontsize=10, weight="bold", color=INK)
        middle = (top + y - 1) / 2
        ax.text(x_class, middle, "radius: %s\nmass: %s" % (radius_row["primary_class"], mass_row["primary_class"]),
                ha="left", va="center", fontsize=9.5, color=INK, linespacing=1.5)
        if y < n_rows:
            ax.plot([x_name, 9.6], [y, y], color=GRID, linewidth=1)   # line through the blank row
        y += 1

    # Column titles
    for x, (title, _, _) in zip(x_cols, columns):
        ax.text(x, -1.1, title, ha="center", va="center", fontsize=9, weight="bold", color=INK)
    ax.text(x_groups[0], -1.1, "Group\n(radius)", ha="center", va="center", fontsize=9, weight="bold", color=INK)
    ax.text(x_groups[1], -1.1, "Group\n(mass)", ha="center", va="center", fontsize=9, weight="bold", color=INK)
    ax.text(x_class, -1.1, "System\nclass", ha="left", va="center", fontsize=9, weight="bold", color=INK)
    ax.text(x_name + 0.15, -1.1, "Planet\n(inner to outer)", ha="left", va="center", fontsize=9, weight="bold", color=INK)

    # Legend
    legend_names = {"measured": "measured", "minimum mass": "minimum mass", "limit": "upper or lower limit",
                    "not measured": "model value or fixed", "missing": "missing"}
    shown = [category for category in STATUS_COLORS if category in used]
    handles = [Rectangle((0, 0), 1, 1, facecolor=STATUS_COLORS[c], edgecolor="#d0d0cc") for c in shown]
    ax.legend(handles, [legend_names[c] for c in shown], loc="upper left", bbox_to_anchor=(0.0, 0.0), ncol=5, frameon=False, fontsize=8.5,
              handlelength=1.2, columnspacing=1.5)

    ax.set_xlim(-0.1, 9.7)
    ax.set_ylim(n_rows - 0.4, -1.8)
    ax.axis("off")
    fig.text(0.02, 1 - 0.35 / (0.36 * n_rows + 2.3), "One row per planet, grouped by star",
             fontsize=12, weight="bold", color=INK, ha="left", va="center")
    fig.text(0.02, 1 - 0.75 / (0.36 * n_rows + 2.3),
             "Only measured values decide whether a planet is S or L (minimum masses count in their own sample).\n"
             "A limit or a missing value gives ?, and the system becomes U.",
             fontsize=9, color=INK_SOFT, ha="left", va="center")
    save_figure(fig, name)
