# Agent evals

Replays mistakes agents keep making in real use, so you can see whether a change to `AGENTS.md`, `claude/CLAUDE.md`, a skill or a custom agent helps before you merge it. The cases use invented projects and names.

```sh
node packages/agent-evals/run.mjs --list
node packages/agent-evals/run.mjs --source current=origin/main --source changed=. --rounds 6
```

The first command lists the cases. The second runs each one six times on `main` and six times on your checkout, taking turns, then prints how often each version passed. Six rounds is the default: these mistakes come and go, so three rounds can swing from 0 to 50% on the same instructions. `--help` lists the other options.

It needs a Mac, because it uses the macOS sandbox, and a Claude Code sign-in with a subscription. Agent runs count towards that subscription's usage limit, and the suite stops if you reach it. Run it again with the same `--out` to carry on. If your sign-in expires partway, open Claude Code once to renew it, then do the same. If your account has paid extra usage turned on, up to three requests may be billed before it stops. At most three runs go at once, so don't start two suites together.

## What a run sees

Each run gets its own copy of the instructions being tested, installed as Claude Code would load them, and a small throwaway repository. It can write only inside its own folder, and can't read your home folder, other temporary files or other runs, apart from what Claude Code needs to start. It can reach only Claude's own service, so a case can't start a web server and call it. It can't open apps, run Shortcuts, capture the screen, read your saved preferences or clipboard, or stop or list processes it didn't start. Tools that act through that service, such as web search and messages to your other sessions, are turned off.

Run folders have random names, so neither the agent nor the grader can tell which version is being tested. `records/` says what each one was.

After a grading rule changes, use `node packages/agent-evals/run.mjs --regrade --out path/to/earlier-run` to have Claude grade saved replies again. This uses the subscription for grading only. If the task itself changed, start a new run.

`harness-prompt.md` stands in for the app's system prompt. Each version is tested with its own copy, so edit it to test that too.

## Add or change a case

Each file in `cases/` is one mistake: the starting files, any fake commands, what the user says, and what a good result looks like. `judge` holds rules in plain words, graded by a separate Claude that isn't told which version it is grading. `checks` holds rules to test with code, such as which tools the agent used or what it left in a file.

The cases built with `returning-user.mjs` check whether someone coming back to a conversation can tell what happened and what they need to decide. The grader sees the helpers’ reports so it can spot an invented approval or a monthly charge described as a one-off fee. The user has seen none of those reports, so the final answer still has to stand on its own.

- Start from something an agent got wrong more than once. Rebuild it with an invented project and names. This repository is public.
- Run it on `main` before changing any instructions, and read the failing replies yourself. Drop the case if it always passes or the judge is being unfair.
- Give it a split. Tune your instructions on `tune` cases, and use `held-back` ones only to check that the change helps in general.
