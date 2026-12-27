# Sending work to merhi-dev

Read this before running work on `merhi-dev`, the user's always-on Linux PC. "Which machine" in [`AGENTS.md`](AGENTS.md#which-machine) decides what goes there.

It has four slow cores (Intel N150), 16 GB of memory and headless Chrome. It has no Docker, so Uplinked's backend tests can't run there. It isn't signed in to GitHub.

## Limits

Measured 2026-12-28. Agents are light because the model runs elsewhere. Full lints, typechecks and builds are what fill the machine.

| Load | Result |
| --- | --- |
| Six Claude agents reading code, running a small test suite or using Chrome | Fine. 1.6 GB in total, tests 20% slower |
| One Uplinked lint and typecheck | 27 s, against 6 s on the Studio |
| Two at once | 52 s |
| Four at once | 107 s, with memory full and the CPU throttling from heat |
| Six at once | Froze. Nothing finished |

- Run up to six agents, with at most two heavy commands at once across all of them. Say so in each brief that needs one.
- T3 limits its agents to about 10 GB together. Past that, jobs stall without an error. If a job stops progressing while the CPU is idle, stop one of yours.
- Before sending work, call `t3_environment_read` with its `environmentId`. If `machine.pressure` is `severe` or it's unreachable, use the Studio and say so.

## Send code and get it back

Its checkouts don't update themselves and it can't fetch private repos, so an agent there can review old code without knowing. From your checkout on the Studio, push the exact commit straight to it:

```sh
git push merhi-dev:repos/REPO HEAD:refs/heads/studio/TOPIC
```

1. Get `environmentId` from `t3_environment_links` and `projectId` from `t3_project_list` for that environment. Pass both in `delegate_task`'s `target`. Without `environmentId`, the work runs on the Studio.
2. In the brief, give the branch and full commit SHA. Have the agent create its own worktree from that branch, confirm the SHA and install dependencies from the lockfile if it needs them.
3. Collect commits with `git fetch merhi-dev:repos/REPO BRANCH`. Push to GitHub and open PRs from the Studio.
4. Remove the worktree and branches you created there.

Codex agents there run in a sandbox that blocks local network ports, so tests that start a server fail. Give those to a Claude agent or run them with `ssh merhi-dev`.
