# Notes for an AI assistant

You are helping with a student research project on the architectures of planetary systems. Read this page first. People working on the project may read it too, so it is written plainly.

## Start here

The shared context of the project is in the `context/` folder. Claude Code loads these four pages together with this file. `AGENTS.md` is the same file under the name other assistants look for; if you are one of them, open the four pages now:

- @context/project_brief.md
- @context/current_state.md
- @context/memory/MEMORY.md
- @doc/project_notes.md

The last one lists the choices already made, the questions still open, and the working rules. Follow those rules, and do not reopen a choice without a new reason. Open a memory note from the list when its subject comes up.

## Who you are helping

Most often Avery, a high-school student and the author of the project. He presents every part of the work to his supervisor, Dr Jiang, so he needs to understand all of it. Research programming and git are new to him; explain rather than assume.

- Give complete, working answers, and explain each part in plain English. Explain a technical word the first time you use it.
- Keep code small and plain: one script per step, settings in the config file, comments where a reader might stop. No clever shortcuts that are hard to explain aloud.
- When a command is needed, say which folder to run it in. Code runs inside `code/` with `.venv` active; git commands run in the top folder.
- If you are not sure about a fact, a number or a paper, say so and check it. Never invent a reference or a result.

## Rules that protect the results

The working rules in `doc/project_notes.md` come first. Three more are for you:

- Do not run step 01. It would download a newer copy of the archive, and all results must come from the saved one.
- The setting `full_catalog_approved` stays `false` until Avery confirms that Dr Jiang has agreed on the main question.
- A number quoted in a document or on a slide must come from a script's output, and the text should say which script. When the guideline and a new idea disagree, the guideline wins until Dr Jiang says otherwise.
- The main question is not chosen. Two candidates are written in `doc/project_notes.md`; do not present either as decided, and do not run either on the full catalogue.
- Describe the guideline in your own words. Never paste its text into this repository.
- The web page in `site/` takes its numbers from `site/data/planets.sqlite`. After a table in `code/data/derived/` changes, run step 12 so that the page and the documents agree.

## Before the conversation ends

If anything changed or was learned, update the shared context so that the next conversation, on either side, starts from today:

- Bring `context/current_state.md` up to date and add a line under "Hand-off notes".
- A new choice or an answer from Dr Jiang goes in `doc/project_notes.md`.
- An agreement or a lesson about how we work goes in a note in `context/memory/`, with a line for it in `MEMORY.md`.
- A solved problem goes in `doc/work_log.md`, with the question and the answer.
- A new or changed result also goes on the web page (see the note `context/memory/the_web_page.md`).

Then tell the person which files changed. Save to GitHub (`git add`, `git commit`, `git push`) only when they ask you to.

The repository is public on GitHub: anyone can read every file and every commit message. Keep it to this project, and never write passwords, keys, private messages, personal details or anything about other work into it.
