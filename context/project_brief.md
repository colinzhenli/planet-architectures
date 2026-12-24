# Project brief

*What the project is. This page changes only when the direction of the project changes. Written 24 December 2026.*

## In one sentence

We give every known planetary system a class from the order of its small and larger planets, counted from the star outwards, and test how far such a class can be trusted and what it adds to earlier work.

## Who is involved

- **Avery**, a high-school student, is the author. He runs the code, explains the work and presents it.
- **Dr Jiang** is the research supervisor. He wrote the research guideline, dated 25 October 2026, that defines the project.
- **Zhen**, Avery's brother, helps with code, documents and slides.

How the help works is in the note [Who does what](memory/who_does_what.md).

## What the guideline asks for

The guideline decides what the project must do: when in doubt, read it again. Avery has the original document; it is not stored in this repository.

The data are one dated copy of the NASA Exoplanet Archive. Each system gets a class in a radius branch and, separately, in a mass branch. The classes (S, L, O, I, X, D, U) are explained in [Task 3](../doc/task3_classification.md). The analysis must answer five questions:

- How many systems fall in each class, and how does that depend on how the planets were found?
- Do radius and mass give the same class where both are measured?
- Which systems share the Solar System's pattern of small planets inside larger ones?
- How often does a class change when a planet is missed, the boundary moves, or measurement errors are included?
- Does the class predict some independently measured property better than published measures do?

Dr Jiang's main warning: the classes overlap with earlier work, and renaming old classes is not a contribution. The new part has to come from the tests of reliability and of missed planets, and from one physical test that is fixed before looking at the results.

## The plan

The guideline suggests twelve weeks and eight figures. How far each part has come is on the [current state](current_state.md) page.

| Weeks | Work |
|---|---|
| 1–2 | Compare with earlier work; choose one main question that the data can answer |
| 3–4 | Download and check the archive |
| 5–6 | Write and check the class rules; first comparison plots |
| 7–8 | Stability tests, and experiments on what a telescope with a limited view would find of the Solar System |
| 9–10 | Comparison with earlier class systems, and the main physical test |
| 11–12 | Write the paper; rerun everything from the saved data |

One rule shapes the order: **the full catalogue is not processed until Dr Jiang has agreed on the main question.** A question chosen after looking at all the data can always find some pattern by chance, so the question, and the result that would count against us, are written down first. Until then only 24 hand-picked pilot systems are classified.

## What counts as finished

- Every planet kept has a clear system and a record of where each value comes from; the counts add up.
- Every system has one class per branch. Single planets and systems with missing data stay visible.
- Every claim says which planets were detected and what the observations could have seen.
- The comparison with earlier work, the stability tests and the main test are all reported, including results that do not support us.
- The code and settings rebuild every table and figure from the saved data.

Some things are optional extras: estimating how common each class really is among all stars, a full comparison with computer simulations of planet formation, and letting a computer find groups by itself. They must not delay a correct first result.
