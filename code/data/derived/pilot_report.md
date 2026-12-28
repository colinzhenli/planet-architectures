# Pilot classification report

Made by `scripts/09_classify_systems.py` from snapshot `data/raw/2026-11-23`. Do not edit by hand.

S/L boundary: radius 2.0 Earth radii, mass 10 Earth masses. A planet is 'near the boundary' when it is closer than 2 error bars.

The 'descriptors' line under each class is an extra note that does not change the class: a hot giant is a giant planet with a period below 10 days, and a system is compact when every period is below 100 days. The full list is in `systems_classified_pilot.csv`.

## TRAPPIST-1

Why it is in the pilot: seven transiting planets, a well-known compact system.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| TRAPPIST-1 b | 1.5108 | 0.0115 (reported) | 1.116 (+0.014 -0.012) | measured | 1.374 (+0.069 -0.069) | true_mass | Agol et al. 2021 |
| TRAPPIST-1 c | 2.4219 | 0.0158 (reported) | 1.097 (+0.014 -0.012) | measured | 1.308 (+0.056 -0.056) | true_mass | Agol et al. 2021 |
| TRAPPIST-1 d | 4.0492 | 0.0223 (reported) | 0.788 (+0.011 -0.01) | measured | 0.388 (+0.012 -0.012) | true_mass | Agol et al. 2021 |
| TRAPPIST-1 e | 6.101 | 0.0293 (reported) | 0.92 (+0.013 -0.012) | measured | 0.692 (+0.022 -0.022) | true_mass | Agol et al. 2021 |
| TRAPPIST-1 f | 9.2075 | 0.0385 (reported) | 1.045 (+0.013 -0.012) | measured | 1.039 (+0.031 -0.031) | true_mass | Agol et al. 2021 |
| TRAPPIST-1 g | 12.352 | 0.0468 (reported) | 1.129 (+0.015 -0.013) | measured | 1.321 (+0.038 -0.038) | true_mass | Agol et al. 2021 |
| TRAPPIST-1 h | 18.773 | 0.0619 (reported) | 0.755 (+0.014 -0.014) | measured | 0.326 (+0.02 -0.02) | true_mass | Agol et al. 2021 |

- **radius branch:** `S S S S S S S` -> class **S** (radius_sample)
  - descriptors: content all-T; hot giant no; compact yes; largest period ratio 1.67 after TRAPPIST-1 c; ordering score -
- **mass branch:** `S S S S S S S` -> class **S** (true_mass_sample)
  - descriptors: content all-S; hot giant no; compact yes; largest period ratio 1.67 after TRAPPIST-1 c; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1

## KOI-351

Why it is in the pilot: Kepler-90, eight planets, the highest multiplicity; the archive files it under another name.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| KOI-351 b | 7.0082 | 0.074 (reported) | 1.31 (+0.17 -0.17) | measured | - | missing | Cabrera et al. 2014 |
| KOI-351 c | 8.7194 | 0.089 (reported) | 1.19 (+0.14 -0.14) | measured | - | missing | Cabrera et al. 2014 |
| Kepler-90 i | 14.449 | 0.123 (derived) | 1.32 (+0.21 -0.21) | measured | - | missing | Shallue & Vanderburg 2018 |
| KOI-351 d | 59.737 | 0.32 (reported) | 2.87 (+0.3 -0.3) | measured | - | missing | Cabrera et al. 2014 |
| KOI-351 e | 91.939 | 0.42 (reported) | 2.66 (+0.29 -0.29) | measured | - | missing | Cabrera et al. 2014 |
| KOI-351 f | 124.91 | 0.48 (reported) | 2.88 (+0.52 -0.52) | measured | - | missing | Cabrera et al. 2014 |
| KOI-351 g | 210.74 | 0.736 (derived) | - | missing | 15 (+1.3 -1.3) | true_mass | Shaw et al. 2025 |
| KOI-351 h | 331.6 | 0.996 (derived) | - | missing | 203 (+16 -16) | true_mass | Shaw et al. 2025 |

- **radius branch:** `S S S L L L ? ?` -> class **U** - 2 member(s) without a usable radius - 1 planet(s) near the boundary
  - descriptors: content unknown; hot giant no; compact no; largest period ratio 4.13 after Kepler-90 i; ordering score -
- **mass branch:** `? ? ? ? ? ? L L` -> class **U** - 6 member(s) without a usable mass
  - descriptors: content unknown; hot giant unknown; compact no; largest period ratio 4.13 after Kepler-90 i; ordering score -
- The default row has no radius for KOI-351 g, but Weiss et al. 2024 reports 7.718
- The default row has no radius for KOI-351 h, but Weiss et al. 2024 reports 11.25
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/KOI-351

## Kepler-11

Why it is in the pilot: six transiting planets.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| Kepler-11 b | 10.304 | 0.091 (reported) | 1.8 (+0.03 -0.05) | measured | 1.9 (+1.4 -1) | true_mass | Lissauer et al. 2013 |
| Kepler-11 c | 13.024 | 0.107 (reported) | 2.87 (+0.05 -0.06) | measured | 2.9 (+2.9 -1.6) | true_mass | Lissauer et al. 2013 |
| Kepler-11 d | 22.684 | 0.155 (reported) | 3.12 (+0.06 -0.07) | measured | 7.3 (+0.8 -1.5) | true_mass | Lissauer et al. 2013 |
| Kepler-11 e | 32 | 0.195 (reported) | 4.19 (+0.07 -0.09) | measured | 8 (+1.5 -2.1) | true_mass | Lissauer et al. 2013 |
| Kepler-11 f | 46.689 | 0.25 (reported) | 2.49 (+0.04 -0.07) | measured | 2 (+0.8 -0.9) | true_mass | Lissauer et al. 2013 |
| Kepler-11 g | 118.38 | 0.466 (reported) | 3.33 (+0.06 -0.08) | measured | 25 (no error) | upper_limit | Lissauer et al. 2013 |

- **radius branch:** `S L L L L L` -> class **O** (radius_sample)
  - descriptors: content mixed; hot giant no; compact no; largest period ratio 2.54 after Kepler-11 f; ordering score +1.00
- **mass branch:** `S S S S S ?` -> class **U** - 1 member(s) without a usable mass - 1 planet(s) near the boundary
  - descriptors: content unknown; hot giant no; compact no; largest period ratio 2.54 after Kepler-11 f; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-11

## Kepler-20

Why it is in the pilot: transiting planets plus one member found only by radial velocity.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| Kepler-20 b | 3.6961 | 0.0457 (reported) | 1.773 (+0.053 -0.03) | measured | 9.7 (+1.3 -1.3) | true_mass | Bonomo et al. 2023 |
| Kepler-20 e | 6.0985 | 0.0637 (reported) | 0.821 (+0.022 -0.022) | measured | 0.76 (no error) | upper_limit | Bonomo et al. 2023 |
| Kepler-20 c | 10.854 | 0.0936 (reported) | 2.894 (+0.036 -0.033) | measured | 11.1 (+2.1 -2.1) | true_mass | Bonomo et al. 2023 |
| Kepler-20 f | 19.578 | 0.139 (reported) | 0.952 (+0.047 -0.087) | measured | 1.4 (no error) | upper_limit | Bonomo et al. 2023 |
| Kepler-20 g | 34.94 | 0.205 (reported) | - | missing | 19.96 (+3.1 -3.6) | minimum_mass | Buchhave et al. 2016 |
| Kepler-20 d | 77.611 | 0.347 (reported) | 2.606 (+0.053 -0.039) | measured | 13.4 (+3.7 -3.6) | true_mass | Bonomo et al. 2023 |

- **radius branch:** `S S L S ? L` -> class **U** - 1 member(s) without a usable radius
  - descriptors: content unknown; hot giant no; compact yes; largest period ratio 2.22 after Kepler-20 g; ordering score -
- **mass branch:** `S ? L ? L L` -> class **U** - 2 member(s) without a usable mass - 3 planet(s) near the boundary
  - descriptors: content unknown; hot giant unknown; compact yes; largest period ratio 2.22 after Kepler-20 g; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-20

## 55 Cnc

Why it is in the pilot: one transiting planet plus radial-velocity giants; star A of a binary.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| 55 Cnc e | 0.73655 | 0.0154 (reported) | 1.875 (+0.029 -0.029) | measured | 7.99 (+0.32 -0.33) | true_mass | Bourrier et al. 2018 |
| 55 Cnc b | 14.652 | 0.118 (reported) | - | missing | 276 (+9 -9) | minimum_mass | Moutou et al. 2026 |
| 55 Cnc c | 44.394 | 0.247 (reported) | - | missing | 56.6 (+2.2 -2.2) | minimum_mass | Moutou et al. 2026 |
| 55 Cnc f | 260.58 | 0.802 (reported) | - | missing | 48.5 (+2.8 -2.8) | minimum_mass | Moutou et al. 2026 |
| 55 Cnc d | 4799 | 5.6 (reported) | - | missing | 1214 (+41 -41) | minimum_mass | Moutou et al. 2026 |

- **radius branch:** `S ? ? ? ?` -> class **U** - 4 member(s) without a usable radius
  - descriptors: content unknown; hot giant no; compact no; largest period ratio 19.89 after 55 Cnc e; ordering score -
- **mass branch:** `S L L L L` -> class **O** (minimum_mass_sample)
  - descriptors: content mixed; hot giant no; compact no; largest period ratio 19.89 after 55 Cnc e; ordering score +1.00
- The archive counts 7 planets in the whole stellar system; this host has 5 rows
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/55%20Cnc

## 55 Cnc B

Why it is in the pilot: the companion star of 55 Cnc, with planets of its own.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| 55 Cnc B b | 6.7994 | 0.044 (reported) | - | missing | 3.5 (+0.8 -0.8) | minimum_mass | Moutou et al. 2026 |
| 55 Cnc B c | 33.747 | 0.13 (reported) | - | missing | 5.3 (+1.4 -1.4) | minimum_mass | Moutou et al. 2026 |

- **radius branch:** `? ?` -> class **U** - 2 member(s) without a usable radius
  - descriptors: content unknown; hot giant unknown; compact yes; largest period ratio 4.96 after 55 Cnc B b; ordering score -
- **mass branch:** `S S` -> class **S** (minimum_mass_sample)
  - descriptors: content all-S; hot giant no; compact yes; largest period ratio 4.96 after 55 Cnc B b; ordering score -
- The archive counts 7 planets in the whole stellar system; this host has 2 rows
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/55%20Cnc%20B

## GJ 876

Why it is in the pilot: named in the guideline (Appendix D4): the small inner planet must not disappear.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| GJ 876 d | 1.9378 | 0.0208 (reported) | - | missing | 6.83 (+0.4 -0.4) | true_mass | Rivera et al. 2010 |
| GJ 876 c | 30.088 | 0.13 (reported) | - | missing | 227 (+1.2 -1.2) | true_mass | Rivera et al. 2010 |
| GJ 876 b | 61.117 | 0.208 (reported) | - | missing | 723.2 (+1.4 -1.4) | true_mass | Rivera et al. 2010 |
| GJ 876 e | 124.26 | 0.334 (reported) | - | missing | 14.6 (+1.7 -1.7) | true_mass | Rivera et al. 2010 |

- **radius branch:** `? ? ? ?` -> class **U** - 4 member(s) without a usable radius
  - descriptors: content unknown; hot giant unknown; compact no; largest period ratio 15.53 after GJ 876 d; ordering score -
- **mass branch:** `S L L L` -> class **O** (true_mass_sample)
  - descriptors: content mixed; hot giant no; compact no; largest period ratio 15.53 after GJ 876 d; ordering score +1.00
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/GJ%20876

## LP 890-9

Why it is in the pilot: named in the guideline (Appendix D4): its masses are upper limits.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| LP 890-9 b | 2.7299 | 0.0187 (reported) | 1.32 (+0.053 -0.027) | measured | 13.2 (no error) | upper_limit | Delrez et al. 2022 |
| LP 890-9 c | 8.4575 | 0.0398 (reported) | 1.367 (+0.055 -0.039) | measured | 25.3 (no error) | upper_limit | Delrez et al. 2022 |

- **radius branch:** `S S` -> class **S** (radius_sample)
  - descriptors: content all-T; hot giant no; compact yes; largest period ratio 3.10 after LP 890-9 b; ordering score -
- **mass branch:** `? ?` -> class **U** - 2 member(s) without a usable mass
  - descriptors: content unknown; hot giant unknown; compact yes; largest period ratio 3.10 after LP 890-9 b; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/LP%20890-9

## WASP-47

Why it is in the pilot: a hot giant with close small neighbours.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| WASP-47 e | 0.78961 | 0.017 (derived) | 1.83 (+0.02 -0.02) | measured | 9 (+0.6 -0.4) | true_mass | Nascimbeni et al. 2023 |
| WASP-47 b | 4.1592 | 0.0516 (derived) | 12.86 (+0.1 -0.1) | measured | 374 (+17 -16) | true_mass | Nascimbeni et al. 2023 |
| WASP-47 d | 9.0305 | 0.0865 (derived) | 3.65 (+0.03 -0.03) | measured | 15.5 (+0.7 -0.9) | true_mass | Nascimbeni et al. 2023 |
| WASP-47 c | 589.57 | 1.4 (derived) | - | missing | 447 (+18 -22) | lower_limit | Nascimbeni et al. 2023 |

- **radius branch:** `S L L ?` -> class **U** - 1 member(s) without a usable radius
  - descriptors: content unknown; hot giant yes; compact no; largest period ratio 65.29 after WASP-47 d; ordering score -
- **mass branch:** `S L L ?` -> class **U** - 1 member(s) without a usable mass - 1 planet(s) near the boundary
  - descriptors: content unknown; hot giant yes; compact no; largest period ratio 65.29 after WASP-47 d; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/WASP-47

## Kepler-101

Why it is in the pilot: two planets, the larger one reported inside the smaller one.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| Kepler-101 b | 3.4877 | 0.0474 (reported) | 5.77 (+0.85 -0.79) | measured | 51.1 (+5.1 -4.7) | true_mass | Bonomo et al. 2014 |
| Kepler-101 c | 6.0298 | 0.0684 (reported) | 1.25 (+0.19 -0.17) | measured | 3.78 (no error) | upper_limit | Bonomo et al. 2014 |

- **radius branch:** `L S` -> class **I** (radius_sample)
  - descriptors: content mixed; hot giant no; compact yes; largest period ratio 1.73 after Kepler-101 b; ordering score -1.00
- **mass branch:** `L ?` -> class **U** - 1 member(s) without a usable mass
  - descriptors: content unknown; hot giant yes; compact yes; largest period ratio 1.73 after Kepler-101 b; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-101

## GJ 9827

Why it is in the pilot: three planets, one with a radius close to 2 Earth radii.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| GJ 9827 b | 1.209 | 0.0189 (reported) | 1.44 (+0.09 -0.07) | measured | 4.28 (+0.35 -0.33) | true_mass | Passegger et al. 2024 |
| GJ 9827 c | 3.6481 | 0.0395 (reported) | 1.13 (+0.07 -0.05) | measured | 1.86 (+0.37 -0.39) | true_mass | Passegger et al. 2024 |
| GJ 9827 d | 6.2018 | 0.053 (reported) | 1.98 (+0.11 -0.1) | measured | 3.02 (+0.58 -0.57) | true_mass | Piaulet-Ghorayeb et al. 2024 |

- **radius branch:** `S S S` -> class **S** (radius_sample) - 1 planet(s) near the boundary
  - descriptors: content mixed; hot giant no; compact yes; largest period ratio 3.02 after GJ 9827 b; ordering score -
- **mass branch:** `S S S` -> class **S** (true_mass_sample)
  - descriptors: content all-S; hot giant no; compact yes; largest period ratio 3.02 after GJ 9827 b; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/GJ%209827

## K2-3

Why it is in the pilot: three planets with radii on both sides of the boundary.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| K2-3 b | 10.055 | 0.0747 (reported) | 2.078 (+0.076 -0.067) | measured | 5.11 (+0.65 -0.64) | true_mass | Diamond-Lowe et al. 2022 |
| K2-3 c | 24.647 | 0.136 (reported) | 1.582 (+0.057 -0.051) | measured | 2.68 (+0.85 -0.85) | true_mass | Diamond-Lowe et al. 2022 |
| K2-3 d | 44.556 | 0.201 (reported) | 1.458 (+0.056 -0.051) | measured | 2.2 (no error) | upper_limit | Diamond-Lowe et al. 2022 |

- **radius branch:** `L S S` -> class **I** (radius_sample) - 1 planet(s) near the boundary
  - descriptors: content mixed; hot giant no; compact yes; largest period ratio 2.45 after K2-3 b; ordering score -1.00
- **mass branch:** `S S ?` -> class **U** - 1 member(s) without a usable mass
  - descriptors: content unknown; hot giant no; compact yes; largest period ratio 2.45 after K2-3 b; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/K2-3

## HD 219134

Why it is in the pilot: six planets, some with radius lower limits and some marked controversial.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| HD 219134 b | 3.0929 | 0.0375 (reported) | 1.554 (+0.056 -0.056) | measured | 4.608 (+0.2 -0.2) | true_mass | Bétrisey et al. 2026 |
| HD 219134 c | 6.7646 | 0.0632 (reported) | 1.465 (+0.048 -0.048) | measured | 4.244 (+0.23 -0.23) | true_mass | Bétrisey et al. 2026 |
| HD 219134 d | 46.859 | 0.229 (reported) | 1.554 (+0.027 -0.027) | lower_limit | 15.78 (+0.7 -0.7) | minimum_mass | Bétrisey et al. 2026 |
| HD 219134 h | 2247 | 3.11 (reported) | - | missing | 108.1 (+6.4 -6.4) | minimum_mass | Vogt et al. 2015 |

- **radius branch:** `S S ? ?` -> class **U** - 2 member(s) without a usable radius
  - descriptors: content unknown; hot giant no; compact no; largest period ratio 47.95 after HD 219134 d; ordering score -
- **mass branch:** `S S L L` -> class **O** (minimum_mass_sample)
  - descriptors: content mixed; hot giant no; compact no; largest period ratio 47.95 after HD 219134 d; ordering score +1.00
- Left out as controversial: HD 219134 f, HD 219134 g
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/HD%20219134

## HR 8799

Why it is in the pilot: four directly imaged giants on very wide orbits.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| HR 8799 d | 37000 | 24 (reported) | 13 (+1 -0) | model_estimate | 3000 (+1e+03 -1e+03) | true_mass | Marois et al. 2008 |
| HR 8799 c | 69000 | 38 (reported) | 13 (+1 -0) | model_estimate | 3000 (+1e+03 -1e+03) | true_mass | Marois et al. 2008 |
| HR 8799 b | 1.7e+05 | 68 (reported) | 13 (+1 -1) | model_estimate | 2000 (+1e+03 -6e+02) | true_mass | Marois et al. 2008 |
| HR 8799 e | - | 16.4 (reported) | 13.11 (+1.5 -1.2) | model_estimate | 3178 (+2.2e+03 -1.3e+03) | true_mass | Gravity Collaboration et al. 2019 |

- **radius branch:** `? ? ?  [+1 not placed]` -> class **U** - 1 member(s) without a usable orbital period
  - descriptors: content unknown; hot giant unknown; compact no; largest period ratio 2.46 after HR 8799 c; ordering score -
- **mass branch:** `L L L  [+1 not placed]` -> class **U** - 1 member(s) without a usable orbital period
  - descriptors: content all-G; hot giant unknown; compact no; largest period ratio 2.46 after HR 8799 c; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/HR%208799

## OGLE-2006-BLG-109L

Why it is in the pilot: two planets found by microlensing.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| OGLE-2006-BLG-109L b | 1788.5 | 2.3 (projected) | - | missing | 231 (+19 -19) | true_mass | Bennett et al. 2010 |
| OGLE-2006-BLG-109L c | 4927.5 | 4.5 (projected) | - | missing | 86 (+7 -7) | true_mass | Bennett et al. 2010 |

- **radius branch:** `? ?` -> class **U** - 2 member(s) without a usable radius
  - descriptors: content unknown; hot giant no; compact no; largest period ratio 2.76 after OGLE-2006-BLG-109L b; ordering score -
- **mass branch:** `L L` -> class **L** (true_mass_sample)
  - descriptors: content all-G; hot giant no; compact no; largest period ratio 2.76 after OGLE-2006-BLG-109L b; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/OGLE-2006-BLG-109L

## Kepler-16

Why it is in the pilot: a single planet orbiting two stars (circumbinary).

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| Kepler-16 b | 228.78 | 0.705 (reported) | 8.449 (+0.029 -0.029) | measured | 105.8 (+5.1 -5.1) | true_mass | Doyle et al. 2011 |

- **radius branch:** `L` -> class **D**
  - descriptors: content all-G; hot giant no; compact no; largest period ratio -; ordering score -
- **mass branch:** `L` -> class **D**
  - descriptors: content all-G; hot giant no; compact no; largest period ratio -; ordering score -
- Circumbinary: the planets orbit two stars
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-16

## 51 Peg

Why it is in the pilot: a single planet found by radial velocity.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| 51 Peg b | 4.2308 | 0.052 (reported) | - | missing | 193.9 (+19 -16) | true_mass | Cont et al. 2026 |

- **radius branch:** `?` -> class **D**
  - descriptors: content unknown; hot giant unknown; compact yes; largest period ratio -; ordering score -
- **mass branch:** `L` -> class **D**
  - descriptors: content all-G; hot giant yes; compact yes; largest period ratio -; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/51%20Peg

## Kepler-223

Why it is in the pilot: four planets of similar size.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| Kepler-223 b | 7.3845 | 0.0772 (derived) | 2.99 (+0.18 -0.27) | measured | 7.4 (+1.3 -1.1) | true_mass | Mills et al. 2016 |
| Kepler-223 c | 9.8456 | 0.0935 (derived) | 3.44 (+0.2 -0.3) | measured | 5.1 (+1.7 -1.1) | true_mass | Mills et al. 2016 |
| Kepler-223 d | 14.789 | 0.123 (derived) | 5.24 (+0.26 -0.45) | measured | 8 (+1.5 -1.3) | true_mass | Mills et al. 2016 |
| Kepler-223 e | 19.726 | 0.149 (derived) | 4.6 (+0.27 -0.41) | measured | 4.8 (+1.4 -1.2) | true_mass | Mills et al. 2016 |

- **radius branch:** `L L L L` -> class **L** (radius_sample)
  - descriptors: content all-N; hot giant no; compact yes; largest period ratio 1.50 after Kepler-223 c; ordering score -
- **mass branch:** `S S S S` -> class **S** (true_mass_sample) - 1 planet(s) near the boundary
  - descriptors: content all-S; hot giant no; compact yes; largest period ratio 1.50 after Kepler-223 c; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-223

## Kepler-444

Why it is in the pilot: five planets smaller than Earth.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| Kepler-444 b | 3.6001 | 0.0418 (reported) | 0.403 (+0.016 -0.014) | measured | - | missing | Campante et al. 2015 |
| Kepler-444 c | 4.5459 | 0.0488 (reported) | 0.497 (+0.021 -0.017) | measured | - | missing | Campante et al. 2015 |
| Kepler-444 d | 6.1894 | 0.06 (reported) | 0.53 (+0.022 -0.019) | measured | - | missing | Campante et al. 2015 |
| Kepler-444 e | 7.7435 | 0.0696 (reported) | 0.546 (+0.017 -0.015) | measured | - | missing | Campante et al. 2015 |
| Kepler-444 f | 9.7405 | 0.0811 (reported) | 0.741 (+0.041 -0.04) | measured | - | missing | Campante et al. 2015 |

- **radius branch:** `S S S S S` -> class **S** (radius_sample)
  - descriptors: content all-T; hot giant no; compact yes; largest period ratio 1.36 after Kepler-444 c; ordering score -
- **mass branch:** `? ? ? ? ?` -> class **U** - 5 member(s) without a usable mass
  - descriptors: content unknown; hot giant unknown; compact yes; largest period ratio 1.36 after Kepler-444 c; ordering score -
- The default row has no mass for Kepler-444 d, but Hadden & Lithwick 2017 reports 0.2
- The default row has no mass for Kepler-444 e, but Hadden & Lithwick 2017 reports 0.1
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-444

## TOI-178

Why it is in the pilot: six transiting planets with measured masses.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| TOI-178 b | 1.9146 | 0.0261 (derived) | 1.2 (+0.041 -0.037) | measured | 0.96 (+0.7 -0.65) | true_mass | Leleu et al. 2024 |
| TOI-178 c | 3.2385 | 0.0371 (derived) | 1.754 (+0.032 -0.04) | measured | 4.64 (+0.52 -0.53) | true_mass | Leleu et al. 2024 |
| TOI-178 d | 6.5576 | 0.0593 (derived) | 2.695 (+0.041 -0.046) | measured | 5.2 (+0.39 -0.43) | true_mass | Leleu et al. 2024 |
| TOI-178 e | 9.9632 | 0.0784 (derived) | 2.301 (+0.038 -0.039) | measured | 3.48 (+0.29 -0.29) | true_mass | Leleu et al. 2024 |
| TOI-178 f | 15.233 | 0.104 (derived) | 2.417 (+0.041 -0.048) | measured | 5.63 (+0.45 -0.41) | true_mass | Leleu et al. 2024 |
| TOI-178 g | 20.717 | 0.128 (derived) | 2.939 (+0.057 -0.055) | measured | 4.4 (+0.39 -0.37) | true_mass | Leleu et al. 2024 |

- **radius branch:** `S S L L L L` -> class **O** (radius_sample)
  - descriptors: content mixed; hot giant no; compact yes; largest period ratio 2.02 after TOI-178 c; ordering score +1.00
- **mass branch:** `S S S S S S` -> class **S** (true_mass_sample)
  - descriptors: content all-S; hot giant no; compact yes; largest period ratio 2.02 after TOI-178 c; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/TOI-178

## HD 20781

Why it is in the pilot: four radial-velocity planets; the companion star HD 20782 hosts another.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| HD 20781 b | 5.3135 | 0.0529 (reported) | - | missing | 1.93 (+0.39 -0.36) | minimum_mass | Udry et al. 2019 |
| HD 20781 c | 13.89 | 0.1 (reported) | - | missing | 5.33 (+0.7 -0.67) | minimum_mass | Udry et al. 2019 |
| HD 20781 d | 29.158 | 0.165 (reported) | - | missing | 10.61 (+1.2 -1.2) | minimum_mass | Udry et al. 2019 |
| HD 20781 e | 85.507 | 0.337 (reported) | - | missing | 14.03 (+1.6 -1.6) | minimum_mass | Udry et al. 2019 |

- **radius branch:** `? ? ? ?` -> class **U** - 4 member(s) without a usable radius
  - descriptors: content unknown; hot giant unknown; compact yes; largest period ratio 2.93 after HD 20781 d; ordering score -
- **mass branch:** `S S L L` -> class **O** (minimum_mass_sample) - 1 planet(s) near the boundary
  - descriptors: content mixed; hot giant no; compact yes; largest period ratio 2.93 after HD 20781 d; ordering score +1.00
- The archive counts 5 planets in the whole stellar system; this host has 4 rows
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/HD%2020781

## Kepler-36

Why it is in the pilot: two neighbouring planets of very different size.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| Kepler-36 b | 13.868 | 0.114 (derived) | 1.498 (+0.061 -0.049) | measured | 3.83 (+0.11 -0.1) | true_mass | Vissapragada et al. 2020 |
| Kepler-36 c | 16.219 | 0.127 (derived) | 3.679 (+0.096 -0.091) | measured | 7.13 (+0.18 -0.18) | true_mass | Vissapragada et al. 2020 |

- **radius branch:** `S L` -> class **O** (radius_sample)
  - descriptors: content mixed; hot giant no; compact yes; largest period ratio 1.17 after Kepler-36 b; ordering score +1.00
- **mass branch:** `S S` -> class **S** (true_mass_sample)
  - descriptors: content all-S; hot giant no; compact yes; largest period ratio 1.17 after Kepler-36 b; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-36

## TOI-1749

Why it is in the pilot: three planets whose masses are upper limits.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| TOI-1749 b | 2.3884 | 0.0291 (reported) | 1.39 (+0.21 -0.19) | measured | 57 (no error) | upper_limit | Fukui et al. 2021 |
| TOI-1749 c | 4.4929 | 0.0443 (reported) | 2.12 (+0.12 -0.12) | measured | 14 (no error) | upper_limit | Fukui et al. 2021 |
| TOI-1749 d | 9.0497 | 0.0707 (reported) | 2.52 (+0.15 -0.15) | measured | 15 (no error) | upper_limit | Fukui et al. 2021 |

- **radius branch:** `S L L` -> class **O** (radius_sample) - 1 planet(s) near the boundary
  - descriptors: content mixed; hot giant no; compact yes; largest period ratio 2.01 after TOI-1749 c; ordering score +1.00
- **mass branch:** `? ? ?` -> class **U** - 3 member(s) without a usable mass
  - descriptors: content unknown; hot giant unknown; compact yes; largest period ratio 2.01 after TOI-1749 c; ordering score -
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/TOI-1749

## Kepler-186

Why it is in the pilot: five planets, the outermost one marked controversial by the archive.

| planet | period (days) | distance (AU) | radius (Earth) | radius is | mass (Earth) | mass is | source |
|---|---|---|---|---|---|---|---|
| Kepler-186 b | 3.8868 | 0.0343 (reported) | 1.07 (+0.12 -0.12) | measured | - | missing | Quintana et al. 2014 |
| Kepler-186 c | 7.2673 | 0.0451 (reported) | 1.25 (+0.14 -0.14) | measured | - | missing | Quintana et al. 2014 |
| Kepler-186 d | 13.343 | 0.0781 (reported) | 1.4 (+0.16 -0.16) | measured | - | missing | Quintana et al. 2014 |
| Kepler-186 e | 22.408 | 0.11 (reported) | 1.27 (+0.15 -0.14) | measured | - | missing | Quintana et al. 2014 |

- **radius branch:** `S S S S` -> class **S** (radius_sample)
  - descriptors: content all-T; hot giant no; compact yes; largest period ratio 1.87 after Kepler-186 b; ordering score -
- **mass branch:** `? ? ? ?` -> class **U** - 4 member(s) without a usable mass
  - descriptors: content unknown; hot giant unknown; compact yes; largest period ratio 1.87 after Kepler-186 b; ordering score -
- Left out as controversial: Kepler-186 f
- Archive page: https://exoplanetarchive.ipac.caltech.edu/overview/Kepler-186
