# Task 3: Giving each system a class

*Guideline weeks 5–6. Status: rules finished and tested; the full catalogue waits for Dr Jiang's decision.*

Do the rules work, and what do the classes look like on real systems? We test them twice: on the Solar System, where we know the answer, and on 24 hand-picked "pilot" systems (a small trial run) full of tricky cases.

## The rules

Sort a star's planets from the inside out, call each planet **S** (radius below 2 Earth radii, or mass below 10 Earth masses) or **L** (larger), and read the sequence:

| Class | Meaning | Example |
|---|---|---|
| S / L | only small / only larger planets | S S S |
| O | all small planets inside all larger ones | S S L L |
| I | all larger planets inside all small ones | L L S |
| X | mixed | S L S |
| D | only one planet known | S |
| U | a planet has no usable value, so we cannot decide | S ? L |

Radius and mass are classified separately (the radius and mass "branches"). The rules are in `scripts/utils/classify_utils.py`, and `pytest` checks them on small made-up systems.

## Check 1: the Solar System

```
python scripts/08_solar_system.py
```

Run this in Terminal inside the `code` folder, with `.venv` active (see the README). Both branches give **S S S S L L L L, class O**, as the guideline expects. Then we pretend to be a telescope. One that sees only periods under 400 days finds Mercury, Venus and Earth: class **S**. One that sees only heavy planets with periods under 40 years finds Jupiter and Saturn: class **L**. Same system, three labels: **a class describes what has been detected, not the whole system.**

## Check 2: 24 pilot systems

The first script gives each system its classes and writes a report to check by hand (`code/data/derived/pilot_report.md`). The second draws the figure below and its mass version; the third compares radius and mass classes in a [cross-table](../code/figures/pilot_crosstab.png).

```
python scripts/09_classify_systems.py
python scripts/10_plot_architectures.py
python scripts/11_plot_crosstab.py
```

<img src="../code/figures/pilot_radius.png" width="640">

Each row is one system. Distance from the star grows to the right (each tick is ten times farther), and the Solar System at the top gives the scale. Colours show size: blue and green are S (below 1.6 and 1.6 to 2 Earth radii), purple and red are L (2 to 6, and above 6); a grey cross has no usable radius. Kepler-90 appears as KOI-351 in the tables, its other name in the archive. Two lessons:

- **Missing data dominates.** 10 of the 24 systems are U in the radius branch and 11 in the mass branch.
- **The branches often disagree.** Of the 7 systems with a class other than U in both branches, 3 differ: TOI-178, Kepler-36 and Kepler-223. Each has puffy planets, bigger than 2 Earth radii but lighter than 10 Earth masses, so L by radius and S by mass. This is not a bug: the two boundaries simply do not match.

The pilot systems were chosen to show special cases, so these counts test the method; they say nothing about the Galaxy.

## Descriptors: extra notes on a system

A **descriptor** is an extra note on a system that never changes its class. Step 09 saves the descriptors as extra columns of `systems_classified_pilot.csv`, and step 08 prints them for the Solar System. Four are tags, each yes, no, or "unknown" when a needed value is missing:

| Tag | Yes when |
|---|---|
| hot giant | a giant planet (at least 6 Earth radii or 50 Earth masses) has a period below 10 days |
| compact | every period is below 100 days |
| large gap | one period is more than 5 times the next shorter one |
| high eccentricity | a stretched orbit: eccentricity above 0.2 even at the bottom of its error bar |

The others are numbers, left empty (never 0) when they cannot be worked out. The **span** is the base-10 logarithm of the longest period over the shortest. The **period ratios** divide each period by the next shorter one. The **spacing scatter** tells how unequal those ratios are, and needs three planets. The **size scatter** does the same for radii or masses. The **ordering score** is +1 when every L planet lies outside every S planet and −1 for the reverse. The **Hill spacing** (mass branch) is the gap between two neighbours, in units of the distance within which their gravity beats the star's; a small value means they disturb each other.

In the pilot, WASP-47 has a hot giant (12.9 Earth radii, 4.2 days) and a large gap (ratio 65), yet stays class U. 51 Peg b is a hot giant by mass but "unknown" by radius, because it has no measured radius.

## What comes next

Once Dr Jiang agrees on the main question (Task 1), set `full_catalog_approved: true` in `code/config/classification_config.yaml`, and step 09 classifies every system. Then come the stability tests: does a class survive measurement errors, a moved boundary, or one missed planet?
