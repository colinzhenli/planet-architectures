# Work log

A diary of the project, and the place to ask for help. Each time you work, add an entry and save it to GitHub (`git add .`, `git commit -m "Work log"`, `git push`). Answers are written under your question in this same file, so run `git pull` to see them.

To ask about an error, give three things: the command you ran, the folder you ran it in, and the **whole** error text, copied from Terminal. A photo or a summary is much harder to help with.

Copy this for each new entry and paste it at the top, just under the `---` line:

````
## YYYY-MM-DD

**What I did:**

**What happened:**

**Question:**

```
paste the folder, the command and the whole error text here
```

**Answer:**
````

---

## 2026-12-19 (example)

**What I did:** Ran step 02 for the first time.

**What happened:** It stopped with an error.

**Question:** What is wrong?

```
(in the folder planet-architectures)
python scripts/02_clean_planets.py
python: can't open file 'scripts/02_clean_planets.py': [Errno 2] No such file or directory
```

**Answer:** The command was run in the top folder. Go into `code` first (`cd code`), then run it again.
