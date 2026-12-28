---
name: lean-build
description: 'Use to build an agreed code change that is bigger than a small edit, or to fix its review findings.'
---

# Lean build

Every request rereads the whole conversation, so building inside a long one costs many times more than the change itself. Keep this conversation for decisions. `lean-build` hands the change to one short, fresh Claude Opus session, runs your checks without a model and sends only the failures back.

Use it for work `AGENTS.md` (`Model turns`) gives to Opus. Make small edits yourself. For UI that needs visual iteration, build here.

## Write the brief

Settle product decisions first. Then write the brief from what this conversation already knows and save it outside the repository:

- the problem and the evidence for it
- the agreed behaviour, including failures, ordering between related records and what must stay the same
- limits, such as no new dependency, and decisions the user has made
- files and names you already know, in backticks, because the command looks those up for the builder

Don't open code, reproduce the problem or design the change for the brief. The builder does that first, so you would pay for it twice. If the cause is unknown, say so. Don't ask the builder for before and after measurements or demonstrations either. Name the tests that matter, and measure the result yourself once if the user needs a number.

## Run it

```sh
lean-build --brief BRIEF.md --out DIR --check 'COMMAND' --check 'COMMAND'
```

Start from a clean checkout. Pass every local check the PR must pass, taken from the repository's instructions, as one `--check` for each part that can run by itself. They run at the same time, so send heavy ones through the project's queue. Run the command outside your own sandbox, because its session needs the saved Claude sign-in. That session gets a sandbox of its own.

It takes 5 to 60 minutes. Start it once in the background and wait for it to finish without reading its logs. It leaves the change uncommitted and writes `report.json` and `change.diff` to `DIR`. If the status isn't `checks pass`, find out why before running it again.

## Review and finish

Read the report once and check that the original problem is gone. Then get the `code-review` the change needs, including a council where its rules call for one. The builder has already done that skill's `Simplify` step. Give reviewers the brief and the report's `diffFile`. They read the whole change and check it against every line of the brief, so don't read it all here too. Look up only the parts that a finding or the report puts in doubt.

Make small fixes yourself. For bigger ones, save the findings you confirmed to a file and run the same command with `--findings FILE` and a new `DIR`. It fixes them in the current checkout and repeats the checks. Leave minor findings out unless the user wants them, because each extra fix grows the change and the next review.

Report what the commands spent and anything they couldn't verify.
