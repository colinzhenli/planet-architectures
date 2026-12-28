# Planetary System Architectures

We sort the planets around each star from the inside out, call each one small (S) or larger (L), and give the whole system a class from that order. The Solar System, with four small planets inside four larger ones, is the reference. The project follows Dr Jiang's research guideline and uses one frozen copy of the NASA Exoplanet Archive.

These files read best on GitHub, at [github.com/colinzhenli/planet-architectures](https://github.com/colinzhenli/planet-architectures), or in VS Code with Cmd+Shift+V. Double-clicking them on a Mac shows plain text. To get the whole project onto your computer, follow [Working together on GitHub](#working-together-on-github) first.

## What is in this folder

- **`doc/`**: the research, one document per task (question, code, results). Read them in order:
  - [Task 1: earlier work and the research question](doc/task1_literature_and_question.md)
  - [Task 2: the data, and how much of it we can trust](doc/task2_data.md)
  - [Task 3: giving each system a class](doc/task3_classification.md)
  - `doc/slides/meeting01_full.pptx`: ten slides for the progress meeting (weeks 1 to 6), and `meeting01.pptx`, a short four-slide version. Open them in PowerPoint or Keynote; what to say is in the notes under each slide.
  - [Project notes](doc/project_notes.md): the choices made so far, the open questions, and the working rules.
  - [Work log](doc/work_log.md): your diary of the project, and the place to ask for help.
- **`code/`**: everything that produces the results.
  - `scripts/`: one script per step, numbered in the order to run them. `scripts/utils/` holds the functions they share.
  - `data/raw/`: the downloaded archive (never edit it). `data/derived/`: tables made by the scripts.
  - `figures/`: all figures. `config/`: every setting, such as the 2 Earth-radius boundary. `tests/`: checks of the rules.
- **`site/`**: the project web page: the report, a searchable gallery of every planet and system, each system drawn in 2D and 3D, the literature review, a cheat sheet of the rules, background physics and the slides. See [The web page](#the-web-page).
- **`context/`**: the project's shared memory, written for AI assistants and for anyone new: [what the project is](context/project_brief.md), [where it stands today](context/current_state.md), and [short notes worth remembering](context/memory/MEMORY.md). `CLAUDE.md`, next to this README, tells an assistant to read it first (`AGENTS.md` is the same file, for other assistants).

## Run the code

Open the Terminal app and check that you have Python 3.9 or newer with `python3 --version` (if a window offers to install developer tools, click **Install**, wait, and run it again). Type `cd ` (with a space), drag the `code` folder onto the window, and press Enter. Then run once:

```
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
pytest
```

`pytest` should end with `50 passed`. In every new Terminal window, go to the `code` folder again and type `source .venv/bin/activate`.

Then run the steps in order, for example `python scripts/02_clean_planets.py`. Steps 02 to 07 prepare and check the data (Task 2), steps 08 to 11 classify the systems (Task 3), and step 12 builds the database of the web page. Skip step 01: it downloads a new copy of the archive, and we keep the old one. The scripts print long tables; the task documents quote the numbers that matter.

## The web page

Everything except the code itself can be read as a web page that runs on your own computer. Its data is one small database, `site/data/planets.sqlite`, which the page searches with SQL inside the browser. Nothing else has to be installed: the page uses the same Python as above, and loads two JavaScript libraries (sql.js and three.js) from the internet, so you need to be online.

In Terminal, go to the project folder (the one that contains `code` and `site`) and start a small web server:

```
python3 -m http.server 8000
```

Leave that window open and visit [http://localhost:8000/site/](http://localhost:8000/site/) in Chrome or Safari. Double-clicking `site/index.html` does not work, because a browser will not let a page read a database file straight from the disk. To stop the server, press Ctrl+C in its window.

After you rerun any of steps 02 to 11, rebuild the page's database from the `code` folder with `.venv` active:

```
python scripts/12_build_site_database.py
```

The pages: **Report** (every requirement of weeks 1 to 6 and what we have for it, in English and Chinese), **Read-through** (the whole project as one long page, with code and the output of real runs, English next to Chinese), **Data gallery** (build a question with a form, or write SQL), **Atlas** (any set of systems drawn under the Solar System), one page per system with a 2D and a 3D view, **Literature**, **Cheat sheet**, **Background** (physics you can move with sliders) and **Slides**. Chinese notes can be switched off with the button at the top right.

## Working together on GitHub

Git saves every version of the code, and GitHub keeps a shared copy online, so we can both edit the code and always go back to an earlier version. It is worth learning. Run the commands below in Terminal, one line at a time.

**Once, to set up**

1. Make a free account at [github.com/signup](https://github.com/signup) if you do not have one.
2. Install git: run `git --version`. If git is missing, the Mac offers to install the "command line developer tools". Click **Install** and wait.
3. Tell git who you are (use the email of your GitHub account), and how to combine your changes with mine:
   ```
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   git config --global pull.rebase true
   ```
4. Install GitHub's command-line tool `gh`: on [this page](https://github.com/cli/cli/releases/latest), download the file ending in `_macOS_universal.pkg` and double-click it. If the Mac says it cannot verify the file, click **Done**, open **System Settings > Privacy & Security**, scroll down and click **Open Anyway**.
5. Sign in: run `gh auth login` and press Enter to accept the first answer to every question. It shows a one-time code like `ABCD-1234`: select it and press Cmd+C, press Enter, paste the code into the page that opens in your browser, click **Continue**, then the green **Authorize** button.

**Once, to get the project**

6. The project lives at [github.com/colinzhenli/planet-architectures](https://github.com/colinzhenli/planet-architectures). To copy it to your computer, go to the folder where you keep your work (for example `cd ~/Documents`) and run:
   ```
   git clone https://github.com/colinzhenli/planet-architectures.git
   ```
   This makes a folder called `planet-architectures` with everything in it. If you unzipped an earlier copy of the project, use this new folder from now on, and set up `.venv` again inside its `code` folder (see [Run the code](#run-the-code)).
7. Anyone can read the project, but only people I have invited can change it. Send me your GitHub username. GitHub then emails you an invitation; open it and click **Accept invitation**. After that, `git push` works for you.

The project is public: anyone on the internet can read every file and every commit message. Keep passwords, private messages and anything personal out of it.

**Every time you work on the code**

In the project folder (the one with this README), start with `git pull` to get the newest version. When you have changed something, save it to GitHub with:
```
git add .
git commit -m "Say what you changed"
git push
```
`git status` shows which files you have changed. Avoid `!` in commit messages; the Mac's Terminal treats it as a special character.

Stuck? Write the problem in [doc/work_log.md](doc/work_log.md) and push it. The answer comes back in the same file.

## Working with an AI assistant

An AI assistant starts every conversation knowing nothing about this project. The [`context/`](context/README.md) folder fixes that. Claude Code reads `CLAUDE.md` by itself when you start it in this project folder, and that file sends it to `context/`. With any other assistant, give it `context/project_brief.md` and `context/current_state.md` before your question.

When you finish working, ask the assistant to "update the shared context", then save to GitHub as above. That is how my assistant and yours stay on the same page.
