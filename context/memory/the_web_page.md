# The web page

*Written by Zhen's assistant on 2026-12-28, from what Zhen asked for that day.*

The page in `site/` is the place to read everything except the code: the report, the data, each system, the literature, the rules, the physics and the slides. It is plain HTML and JavaScript with no build step. All its numbers come from one database, `site/data/planets.sqlite`, which step 12 builds from the tables in `code/data/derived/`.

What Zhen asked for, and what follows from it:

- **Built on the data, not typed in.** The gallery's form is made from the database's own list of columns, and the report's numbers are SQL queries. Do not type a number into a page.
- **The report follows the guideline.** One box per requirement of weeks 1 to 6, each with our result. Code appears in two places only, as a preview. Checks are shown as pictures of what was checked, with links to the systems, not as copied program output.
- **Mostly English, with short Chinese notes** on hard terms and sentences, and more Chinese on the Background page. The button at the top right hides them. The documents in `doc/` stay in English only.
- **Its own look.** It is not a copy of another project's page.

- **A check is shown, not only counted.** Zhen could not follow a check that was one sentence and a number. Each check now says how it was done, draws what it looked at, and states the result. The same holds for a binary: if a check says "the two stars of a binary", the system page must draw the two stars.
- **A form must explain itself.** In the gallery, a quantity is shown by its plain name first and its column name second, and the button that runs the query is the largest thing on the form.

- **One long page as well.** `site/reading_report.html` ("Read-through") tells the whole project from top to bottom. Zhen asked for it to be on the page because it is the clearest for a first reading. Unlike the other pages it is one finished file with its pictures inside, built in Zhen's working folder; ask Zhen's side to rebuild it when results change.

**Why:** Dr Jiang and Avery read and present from it, and Zhen could not look through the data while it was only CSV files.

**How to use it:** after any of steps 02 to 11 changes a table, run step 12 and reload the page. A new result gets a place on the page (usually a box in `site/js/report.js`), not a new stand-alone document. While the catalogue is locked, show classes for the pilot systems only. The page needs the internet for two libraries (sql.js and three.js) and must be opened through a small web server, as the README explains. Two files were written by OpenAI Codex from a written brief, `site/js/system3d.js` and `site/js/background_anim.js`; they were checked in a browser but not read line by line, so check again after changing them.
