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
| Descriptors (hot giant, compact, large gap, high eccentricity and the spacing numbers) are extra notes; they never change a class. Their four limits are in the settings file: 10 days, 100 days, a period ratio of 5, an eccentricity of 0.2. | The guideline (sections 4.3 and 5.1) asks for them next to the class, not as new classes. |
| The Hill spacing of two neighbours is left empty when a distance is only the separation seen on the sky (planets found by microlensing). | That separation is not the size of the orbit, so the spacing would not mean what it says. |
| The web page shows a class only for the 24 pilot systems. Every system still gets its data, its drawing and the planet tags (T, V, N, G). | The full catalogue is locked. A tag describes one planet; it is not a system class. |
| The guideline's requirements are written in our own words, on the page and in the documents. | The guideline is Dr Jiang's unpublished document, and this repository is public. |

## The main question: where the discussion stands

*Written on 28 December 2026 by Zhen's assistant. Nothing here is decided: Zhen has not confirmed a candidate, and Dr Jiang has not seen them.*

The guideline does not state the main question. It asks the student to propose one (section 2), with its outcome measure, what it is compared with, the control variables, and the result that would weaken the idea. The guideline's own example, whether the inner planets predict an outer giant, lacks data (see [Task 1](task1_literature_and_question.md)).

Two candidates are on the table. Both are set out in full on the Report page of the web page (`site/report.html`, box "The main question").

- **A. The hindcast.** Classify each system from the planets known when it first had two. After the planets found later are added, is the class still the same? Compared with a random baseline (the later planets shuffled between systems found by the same method) and with Mishra-style and Howe-style labels on the same systems. Counted so far: 93 of the 700 radius-sample systems gained 124 planets after their second one; the mass samples have only 27 and 28 such systems, so this is a radius-branch test. The closest earlier work we know is Turtelboom et al. (arXiv:2409.03852).
- **B. Do the two classifications match?** On systems where every planet has a radius and a true mass (112 systems, 30 with three or more planets), does the radius class equal the mass class? Compared with the agreement expected if every mass simply followed from its radius through the average mass-radius relation.

What was said about them:

- **Radius versus mass by itself is too easy a question.** Larger planets are usually heavier, so the two classes must agree often. Candidate B only says something if it carries the baseline above.
- **Part of it is already published.** Mishra et al. (2023a, section 5.1) computed their measures with radii as well as masses, for simulated systems, and found the two closely related (r = 0.89). Related: Otegi et al. (2022); Heron, Wang & Petrovich (2026, arXiv:2611.23217). What is left for us is narrower: fixed boundaries, observed systems, class against class.
- **Task 1 is out of date on this.** It still lists an older pair (simulations, radius versus mass) and says no paper compares radius and mass classes. Rewrite that part before it is shown to Dr Jiang.
- **Also mentioned.** Do giant planets have more stretched orbits in O systems than in systems with only L planets? 276 systems in the mass samples have every eccentricity fitted, but the two groups were not counted, because the catalogue is locked. Comparing with simulations stays the guideline's fallback; whether the data can be had is not checked.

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
