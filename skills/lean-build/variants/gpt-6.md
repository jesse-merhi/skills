---
name: lean-build
description: 'Use when asked for a lean or cheaper build of an agreed code change in a short, fresh Claude session, or to fix its review findings the same way.'
---

# Lean build

Every request rereads the whole conversation, so building a change inside a long one costs more than building it in a new one. Keep this conversation for decisions. `lean-build` hands the change to one short, fresh Claude Opus session, runs your checks without a model and sends only the failures back.

Use it when the user asks for it, for work `AGENTS.md` (`Model turns`) gives to Opus. It replaces the implementation handoff for that change. Make small edits yourself. For UI that needs visual iteration, build here.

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

Start from a clean checkout. Pass every local check the PR must pass, taken from the repository's instructions, as one `--check` for each part that can run by itself. They run at the same time, so send heavy ones through the project's queue, and join a check that needs another's output to it with `&&`. Use the forms that don't edit files, such as a formatter's check mode, because results count only if the checkout stays unchanged. Run the command outside your own sandbox, because its session needs the saved Claude sign-in. That session's commands can write only to the checkout, its own temporary folder and any place the user's Claude settings allow. They can't change git's data. The temporary folder that all Claude Code sessions share is guarded only by a check on each command, which stops mistakes, not scripts that reach it another way. Your checks run without a sandbox, on the code it just wrote. The run stops everything its checks start, so start any server that others share beforehand.

It takes 5 to 60 minutes, or longer when the checks queue. Start it once in the background with a two-hour limit, because Claude Code stops background commands after 30 minutes by default. Wait for it without reading its logs. To cancel it, send SIGTERM and wait for it to end, because after SIGKILL a session can keep running. It leaves the change uncommitted and writes `report.json` and `change.diff` to `DIR`, which must be a new folder outside the checkout and `/tmp`. It stops at $8 unless you pass `--max-usd`.

If the status isn't `checks pass`, read `stopped` and the failed checks before doing anything else. A stopped run keeps its partial change, so finish it with `--findings` and what is left to do, or here.

## Review and finish

Read the report and `change.diff` once, without reopening the files they cover, and check that the original problem is gone. Look at `newIgnoredFiles` too: the checks may need those files, but the change won't carry them. It misses changes inside ignored folders that already existed. Then get the `code-review` the change needs, including its `Simplify` step and a council where its rules call for one. Give reviewers the brief and the diff.

Make small fixes yourself. For bigger ones, save the findings you confirmed to a file and run the same command with `--findings FILE` and a new `DIR`. It fixes them in the current checkout and repeats the checks. Leave minor findings out unless the user wants them, because each extra fix grows the change and the next review.

Report what the commands spent and anything they couldn't verify. If `usdIsComplete` is false, say that a session's cost is missing. Delete `DIR` once the change is delivered.
