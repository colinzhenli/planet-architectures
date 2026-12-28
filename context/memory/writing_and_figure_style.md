# Writing and figure style

*Written by Zhen's assistant on 2026-12-24, from the rules Zhen set on 2026-12-19. One lesson added on 2026-12-28.*

**Documents.** Organise by research question, not as a numbered to-do list. Each document reads like a notebook page: the question, the code to run, the result, what is still open. About one and a half pages at most. Use plain words a high-school student knows, and explain a technical word the first time it appears. The README stays short: the basics, the GitHub steps, and a few lines on AI assistants.

**Figures.** All figures share one look, set in a single line of `code/scripts/utils/plot_utils.py`. Labels use plain language. Every figure is made by a script from saved data and is saved as both PNG and PDF.

**Say what a percentage counts.** A label must name the group and the thing counted. Figure 2 once showed "29%" beside "Transit", and Zhen read it as "29% were measured by transit". It means that 29% of the planets *found* by transit have a true mass. The rows now say "Found by transit (4793 planets)".

**Why:** Avery has to read, explain and later extend all of it, and the guideline asks for readable labels and for figures that a script can rebuild.

**How to use it:** follow the three task documents in `doc/` as the pattern for a new one. Before finishing a document, check its length and read it once as someone who has never seen the project.
