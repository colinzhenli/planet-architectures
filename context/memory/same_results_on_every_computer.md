# Same results on every computer

*Written by Zhen's assistant on 2026-12-24, about changes made on 2026-12-23.*

The code is written so that a Mac and a Linux computer, with an older or a newer version of pandas (the Python library for tables), produce exactly the same tables. Four things keep it that way:

- the figure font is fixed to DejaVu Sans, which comes with the plotting library, so figures do not depend on the fonts a computer has;
- the settings file and the text reports are opened as UTF-8, the standard way to store text, and the code says so each time;
- the distance of a value from the S/L boundary is rounded to 6 decimal places, so that tiny rounding differences between computers cannot change a result;
- PDF figures are saved without a creation date, so an unchanged figure gives an unchanged file.

Checked on Linux with Python 3.9 and pandas 2.3, and with Python 3.11 and pandas 3.1: identical tables. Not yet checked on a Mac.

**Why:** anyone must be able to rebuild a paper's results from the saved data, and git should show a change only when something really changed.

**How to use it:** keep these four habits in new code. If rerunning a script changes a file that nobody meant to change, find out why before saving it to GitHub.
