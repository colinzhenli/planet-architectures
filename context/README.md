# Shared context

This folder is the project's shared memory. Avery and Zhen both use AI assistants, and an assistant starts every conversation knowing nothing about the project. The files here tell it, and any new person, what the project is, where it stands today, and what we have agreed. Because the folder is part of the repository, everyone who pulls the repository has the same picture.

It holds only this project, and the repository is public, so anyone can read it. Nothing private, and nothing from anyone's other work or accounts, belongs here.

## What is here

| File | What it holds | How often it changes |
|---|---|---|
| [project_brief.md](project_brief.md) | What the project is, who is involved, and what Dr Jiang's guideline asks for | Rarely |
| [current_state.md](current_state.md) | What is finished, what is waiting, and what comes next | After every piece of work |
| [memory/](memory/MEMORY.md) | Short notes on things worth remembering: agreements, habits, lessons learned | Whenever something is learned |

Three things stay where they already are, so that nothing is written twice:

- the choices made and the open questions: [doc/project_notes.md](../doc/project_notes.md);
- problems and their answers: [doc/work_log.md](../doc/work_log.md);
- the research itself: the task documents in [doc/](../doc/).

## Using it with an AI assistant

Claude Code reads the file `CLAUDE.md` in the top folder by itself when it starts in this project, and that file points here. `AGENTS.md` is a link to the same file, for assistants that look for that name (OpenAI Codex, for example). With any other assistant, give it `project_brief.md` and `current_state.md` first, then ask your question.

At the end of a working session, ask the assistant to "update the shared context". It should bring `current_state.md` up to date and add a memory note if something new was learned. Then save the change to GitHub as usual, so the other side sees it after `git pull`.

## Adding more

Anything that helps the other side understand the project can live here: a note on a paper, a list of useful links, a figure, a small web page. Put it in this folder or a subfolder with a clear name, and add a line for it to the table above, so that people and assistants can find it.

Keep it honest and current. If a note is no longer true, fix it or delete it. Write the date and who wrote it, and say what has been checked and what is only a guess.
