# Current state

*Last updated: 28 December 2026, by Zhen's assistant.*

The newest picture of the project. Whoever finishes a piece of work, a person or an AI assistant, brings this page up to date, so the next reader starts from today. Keep it to one page; details belong in the task documents.

## Where each part stands

| Part of the guideline | State | Details |
|---|---|---|
| Earlier work and the main question (weeks 1–2) | Comparison written. The main question is **not chosen yet**. Two candidates, the hindcast and whether the radius and mass classes match, are written down but confirmed by nobody. Task 1 still shows an older pair and needs rewriting. | [Project notes](../doc/project_notes.md), [Task 1](../doc/task1_literature_and_question.md) |
| Download and check the data (weeks 3–4) | Done for the copy of 23 November 2026: cleaned, counted and checked (steps 02 to 07). | [Task 2](../doc/task2_data.md) |
| Class rules (weeks 5–6) | Rules written and tested (`pytest`: 50 passed). Solar System check done. 24 pilot systems classified and drawn. Descriptors (extra notes such as "hot giant" or the largest period ratio, which do not change the class) are now written for the pilot systems. Still missing: repeating the classification with the measurement errors included, and the full catalogue. | [Task 3](../doc/task3_classification.md) |
| Stability tests (weeks 7–8) | Not started, apart from the limited-telescope check of the Solar System in step 08. | |
| Earlier class systems and the main test (weeks 9–10) | Not started. One first check against Mishra's published systems is quoted in Task 1. | |
| Writing the paper (weeks 11–12) | Not started. | |

The full catalogue stays locked: `full_catalog_approved` is `false` in `code/config/classification_config.yaml`.

The **web page** in `site/` shows all of the above in one place: the report (23 requirements of weeks 1 to 6: 12 done, 9 partly, 1 not done, 1 waiting), the data gallery, a page per system, the literature review, a cheat sheet, background physics and the slides. The README says how to open it; the note [The web page](memory/the_web_page.md) says how to keep it true.

## Meetings with Dr Jiang

An introduction meeting took place in late November 2026. The last word this page has, from 18 December 2026, is that the guideline's first meeting had not yet taken place; correct this line after it does. The guideline asks three things of that meeting: explain how classifying a system differs from classifying a planet, work out the Solar System's sequence by hand, and name the closest earlier work.

Two decks are ready, each with what to say in the notes under every slide:

- `doc/slides/meeting01.pptx`: four slides for the first meeting alone. Its last slide still shows the older pair of candidate questions.
- `doc/slides/meeting01_full.pptx`: ten slides covering weeks 1 to 6.

A suggestion from Zhen's assistant, not yet agreed with anyone: because nothing has been reported since the introduction meeting, present the guideline's first and second meetings together, with weeks 1 to 4 finished and the pilot of weeks 5 and 6, using the ten slides.

## Waiting for

- **Zhen and Avery:** which candidate question to bring to Dr Jiang, and whether to do the error sampling (guideline section 5.2, at least 1,000 repeats per system) before the meeting.
- **Dr Jiang:** the main research question first. The other open questions are listed in [doc/project_notes.md](../doc/project_notes.md).
- **From Dr Jiang, through Avery:** the two example plots and his "Exoplanet Classification Review", both mentioned in the guideline. As of 23 November 2026 we did not have them.
- **Avery:** a first run on his Mac. The package was tested on Linux only (Python 3.9 with pandas 2.3, and Python 3.11 with pandas 3.1, same tables both times). If anything fails, the error goes in [doc/work_log.md](../doc/work_log.md).
- **Avery:** copy the project from GitHub (`git clone`, steps in the README) and send Zhen his GitHub username, so that Zhen can invite him and his `git push` works.

## Next steps

- **Before the first meeting:** Avery runs the code, reads the three task documents, opens the web page and rehearses the slides. For weeks 1 to 6 he needs the guideline up to chapter 5 and Appendices A, B and D; chapters 6 to 10 can wait.
- **Before showing Task 1 to Dr Jiang:** rewrite its sections "What could be new here" and "The open decision" (see the project notes).
- **After it:** Dr Jiang's answers go into `doc/project_notes.md`, as new choices or as questions crossed off.
- **Once the main question is agreed:** unlock the full catalogue, then start the stability tests of weeks 7–8.

## Hand-off notes

Newest first. One or two lines each, written by whoever finishes a piece of work: the date, who, what changed, and what is unfinished. Avery's own diary and his questions stay in [doc/work_log.md](../doc/work_log.md).

- **2026-12-28, Zhen's assistant.** Three changes to the web page, after Zhen read it. (1) The gallery's search form is now three numbered steps with one-click conditions ("Heavier than Earth"), a large Run button, and a list of what the main quantities mean. (2) Each of the ten membership checks has its own picture in the report (`site/js/checks.js`), among them a sky map for the hosts at the same position. (3) Binaries are drawn: a star mark at the start of every row of the 2D plot, a diagram of the two stars on the system page (55 Cnc with 55 Cnc B), and two stars in the 3D view when the planets orbit both. For this, step 12 now adds `ra_deg` and `dec_deg` to the `systems` table and a small table `catalogue_ids`. No class and no count changed; `pytest` still ends with 50 passed.
- **2026-12-28, Zhen's assistant.** Added `site/reading_report.html`, the "Read-through" page: the whole project as one long two-language page (what was built, code, output of real runs, figures, the four slides). Zhen finds it the clearest way in. It is built in Zhen's working folder, where the copy also holds the guideline's text; the copy here leaves that text out, so it cannot be rebuilt from this repository alone. Its slides part shows the four-slide deck; the ten slides are on the Slides page.
- **2026-12-28, Zhen's assistant.** Wrote down what Zhen and his assistant discussed and decided this month: the two candidate questions and why radius versus mass alone is too easy (project notes), four new choices (project notes), how to keep the web page true and two lessons (memory notes). `AGENTS.md` now points to `CLAUDE.md`, so assistants other than Claude read the same page. The page now loads sql.js straight from the internet; the old try of a local copy gave an error line on every page. Unfinished: Task 1 and the last slide of the four-slide deck still show the older candidates.
- **2026-12-28, Zhen's assistant.** Added the project web page in `site/` (report, SQL data gallery, atlas, a page per system with 2D and 3D views, literature, cheat sheet, background physics, slides), step 12 that builds its database, and a ten-slide deck `doc/slides/meeting01_full.pptx`. How to open the page is in the README. The 3D viewer (`site/js/system3d.js`) and the physics animations (`site/js/background_anim.js`) were written by OpenAI Codex from a written brief and checked in a browser. Not done: the page shows classes for the pilot systems only, because the full catalogue is still locked.
- **2026-12-28, Zhen's assistant.** Added the descriptors of guideline sections 4.3 and 5.1 (hot giant, compact, large gap, period ratios, ordering score, Hill spacing and others): step 09 writes them for the pilot systems, step 08 checks them on the Solar System, and Task 3 explains them. `pytest` now ends with 50 passed. Classes and figures did not change. Unfinished: error sampling and the full catalogue.
- **2026-12-24, Zhen's assistant.** The project is now on GitHub at `colinzhenli/planet-architectures`, a public repository, and the README explains how to clone it. Avery is not invited yet, so he can read but not push.
- **2026-12-24, Zhen's assistant.** Added this `context/` folder and `CLAUDE.md`. No code, data or results changed.
- **2026-12-23, Zhen's assistant.** Made the code give the same tables on a Mac and on Linux (see [memory/same_results_on_every_computer.md](memory/same_results_on_every_computer.md)). Added `doc/project_notes.md` and `doc/work_log.md`.
- **2026-12-19, Zhen's assistant.** First version of the package: code steps 01 to 11, three task documents, slides for the first meeting.
