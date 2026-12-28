# Task 2: The data, and how much of it we can trust

*Guideline weeks 3–4. Status: done.*

To classify a system, we need every planet's orbital period, plus its radius or its mass. Here we get the data, check what each number really is, and count the systems that have everything.

## One frozen copy of the archive

On 23 November 2026 we downloaded the NASA Exoplanet Archive: **6,473 confirmed planets around 4,865 stars**. The archive changes every week, so all our results come from this one copy in `code/data/raw/2026-11-23/`, which we never edit.

## What one row of data tells us

<img src="../code/figures/data_structure.png" width="720">

Not every number is a real measurement. Among the 6,415 planets we keep (58 disputed ones are set aside, see below):

- A **radius** is measured only when the planet passes in front of its star (a *transit*). For 32 planets that do not transit, the archive's radius comes from a model, so we do not use it.
- The star's wobble (*radial velocity*) gives only a **minimum mass**: the true mass may be larger. These 949 planets get their own "minimum-mass" sample.
- **"< 13.2"** is an upper limit. We cannot tell whether the planet is below the 10 Earth-mass boundary, so it gets "?".

We also checked that every planet sits in the right system. Sixteen stars have fewer planets than the archive's own count, because each is one star of a double star whose partner also has planets (such as 55 Cnc and 55 Cnc B); we keep them as separate systems. 58 disputed planets are set aside.

These scripts, run in this order, make one tidy row per planet, count the values each system has, and run the checks. Run them in Terminal inside the `code` folder, with `.venv` active (see the README). Their reports are in `code/data/derived/`.

```
python scripts/02_clean_planets.py
python scripts/03_count_samples.py
python scripts/04_data_dictionary.py
python scripts/05_audit_membership.py
python scripts/06_audit_provenance.py
```

## How many systems can we use?

<img src="../code/figures/fig2_sample_selection.png" width="720">

1,056 stars have two or more known planets. A system enters a sample only if **every** planet has the needed value: 700 systems have all radii, 160 have all true masses, and 256 more have masses where some are minimum masses. Only **112 systems have both radii and true masses, and just 30 of them have three or more planets.** In panel (b), a row is the method that *found* the planet, not the method that measured the value: 29% of the planets found by transit have a true mass, and that mass was measured afterwards, mostly by radial velocity. To draw both figures on this page:

```
python scripts/07_plot_data_figures.py
```

## What this means

Radius classes have enough systems; mass classes have few. The main problem is not wrong data but **missing data**: one planet without a usable value makes the whole system U.

**To ask Dr Jiang:** should we fill gaps with values from other papers (196 masses and 36 radii exist elsewhere)? And should a limit count when it is clearly on one side of the boundary? (WASP-47 c has a mass above 447 Earth masses, so it is surely L.)
