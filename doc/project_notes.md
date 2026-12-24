# Project notes

The choices made so far, the questions still open, and the working rules. When a choice changes, change it here too.

## Choices made so far

| Choice | Why |
|---|---|
| All results come from one copy of the archive, downloaded on 23 November 2026. | The archive changes every week; a paper must say exactly which data it used. |
| One system is one star. The two stars of a double star are two systems, unless a planet circles both stars (as in Kepler-16); then the pair is the system. | Each star, or close pair, has its own planets in their own order. |
| Only a measured value decides whether a planet is S or L. A missing value or a limit gives "?", and the system becomes U. | We never guess. Leaving the planet out would change the class without saying so. |
| A radius counts only if the planet transits its star. | The archive's other radii (32 planets) come from models. |
| Minimum masses are kept apart from true masses. | The true mass may be larger, so a minimum mass below 10 Earth masses does not prove the planet is S. |
| Planets are ordered by orbital period. A planet without a period makes its system U. | The guideline asks for this order, and most planets have a measured period. |
| 58 disputed planets are set aside but kept on file. | The archive itself marks their existence as uncertain. |
| Only the 24 pilot systems are classified for now. | Dr Jiang wants the main question agreed first. |

## Open questions

The three questions on the last slide come first: the main research question, filling gaps from other papers, and limits clearly on one side of the boundary. If there is time, also ask:

- **No period.** 372 planets have no period, but 351 have a distance from their star (as in HR 8799). May we order them by distance?
- **Masses from models.** Some masses come from a model, for example of the planet's brightness and age, not from an orbit. Should they count as true masses?
- **Few systems.** Are the 112 systems with all radii and true masses enough to compare radius and mass classes? Only 30 have three or more planets.
- **Rough periods.** In Kepler-160, the outer planet's period (about 30 days, uncertain by more than 20) overlaps its neighbour's, so the order is uncertain. Classify such systems, or call them U?

## Working rules

- Never edit anything in `code/data/raw/`.
- Every number that can change a result lives in `code/config/classification_config.yaml`. Change it there, and add a line to the table above.
- After changing a rule in `code/scripts/utils/classify_utils.py`, run `pytest`.
- Do not classify the full catalogue or look for trends until Dr Jiang agrees on the main question.
- Claim only what the data show: a class describes the planets detected so far, not the whole system.
- Stuck, or have a question? Write it in [work_log.md](work_log.md) and push.
