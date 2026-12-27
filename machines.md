# Sending work to merhi-dev

Read this before running work on `merhi-dev`, the user's always-on Linux PC. "Which machine" in [`AGENTS.md`](AGENTS.md#which-machine) decides what goes there.

It has four slow cores, 16 GB of memory and headless Chrome. It has no Docker, so Uplinked's backend tests can't run there. It isn't signed in to GitHub.

## Limits

The model runs elsewhere, so agents are light. Full lints, typechecks and test suites fill the machine. Measured 2026-12-28: an Uplinked lint and typecheck took 27 s, against 6 s on the Studio. Two at once took 52 s, four ran out of memory and six froze.

- Before sending work, call `t3_environment_read` with its `environmentId`. If any `machine.pressure` value is `severe` or it's unreachable, use the Studio and say so.
- Keep it to six running agents, counting other sessions' agents. Check with `t3_thread_list` for that environment, with `allProjects` and `includeSubagents`.
- Run heavy commands one at a time. Agents can't see each other's commands, so put this lock in every brief that needs one: `flock -o /tmp/heavy.lock sh -c 'COMMANDS'`.
- T3 limits its agents to about 10 GB together. Past that, jobs stall without an error or get killed. If a job stops progressing while the CPU is idle, stop one of yours.

## Send code and get it back

Its checkouts don't update themselves and it can't fetch private repos, so an agent there can review old code or follow old instructions without knowing. From your checkout on the Studio, update its instructions and skills, then push your exact commit straight to it:

```sh
SHA=$(git rev-parse HEAD)
ssh merhi-dev repos/skills/scripts/update-installed-skills &&
  git push merhi-dev:repos/REPO "${SHA}:refs/heads/studio/${SHA}"
```

This push doesn't touch GitHub, so it needs no approval. Uncommitted changes don't go with it.

1. Get `environmentId` from `t3_environment_links` and `projectId` from `t3_project_list` for that environment. Pass both in `delegate_task`'s `target`. Without `environmentId`, the work runs on the Studio.
2. In the brief, give the full commit SHA and, for a review, the base SHA. Its `main` may be old. Have the agent create its own worktree from the commit, read that worktree's `AGENTS.md` and install dependencies from the lockfile if it needs them.
3. Collect commits with `git fetch merhi-dev:repos/REPO BRANCH`. Push to GitHub and open PRs from the Studio.
4. Remove the worktrees you created there, then the branch with `git push merhi-dev:repos/REPO ":refs/heads/studio/${SHA}"`.

Codex agents there can't open local network ports, so tests that start a server fail. Give those to a Claude agent.
