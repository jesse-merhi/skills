---
name: wait-efficiently
description: 'Use before waiting on CI, a long command, a timed delay or a delegated agent, and when starting, inheriting or ending a T3 PR watch.'
---

# Wait efficiently

Start once and retain the completion handle. Never create a helper or thread solely to monitor.

If a recurring wait delays the next edit or a command hits its limit, flag it once while the user can act. Use existing timings to separate queue time from work. Say what took how long, what is still uncertain and the cheapest safe way to check the cause. Keep unrelated fixes as follow-ups.

## PRs and CI

Handle existing reviews and comments first. Check readiness against the current head before waiting and on each wake.

In T3, Waiting can hide the user's notification. An earlier agent's instruction to keep watching doesn't authorize a wait.

- **Hand back to the user.** A finished review, recommendation, approval request or blocker needing user action ends the wait, even on a wake. Before replying, call `watch_pull_request` with `until: "checks"` for each open PR this thread opened or has checked out, and leave it on. T3 then wakes the thread on a conflict, failed check, comment or merge. While checks run, T3 still shows the thread as waiting, so if the user must answer you now, unwatch that PR and watch it again after they reply. Unwatch every other PR, including inherited watches, and verify `watching: false`. If the set is unknown, follow all pages of `list_thread_pull_requests` for watch flags. PRs stay linked. Report any watch you couldn't stop.
- **Woken after a handback.** On this thread's own PR, resolve conflicts, fix failures the change caused and push to the same branch without asking. Ask only if the right resolution is the user's choice. After a merge, do the follow-up the user already asked for. If a wake leaves nothing to do, say so in one line.
- **Act now.** If the next step is authorized and ready, take it. Resume monitoring after a handback only when the task needs it again.
- **Wait for an event.** Only the coordinator may watch, and only for requested monitoring or a pending check, review or merge that will let it continue without user input. Reuse an active watch. Never add a second monitor or poll.

Immediately recheck readiness after `watch_pull_request`. If `state`, `checksState` and `next` don't establish whether the awaited event occurred, make one fresh PR read for that condition. The response omits approvals, and optional jobs can keep overall CI pending after required checks pass. Act on a result already available because it may never trigger a wake. If still waiting, verify `watching: true` and end the turn.

On merge queue entry, verify the entry and combined run in GitHub. T3 can report queue removal even when the PR's own checks are green.

For a specific CI run or a host without a native PR monitor, read [GitHub PR and CI waits](references/github-actions.md). It prefers `gh event listen` for PRs on github.com and says what to use when that isn't available.

## Tasks and sessions

Task, session and command IDs are not interchangeable. On timeout, resume the same operation and read its actual result before declaring completion. Keep the parent active unless completion is guaranteed to wake an ended turn.

For T3 delegated tasks, keep `taskId`. Completion wakes the parent, so don't poll a running task with `task_status`. For ordinary T3 threads, pin `runId` in `t3_thread_wait`, then read results with `t3_thread_read`; use `nextPosition` as `afterPosition` for incremental history.

## Completion waits

Hold the longest early-return wait the host allows. Update the user first if a deadline is near. During a wait, report a changed result, blocker or decision when it matters. Skip repeated updates while nothing changes. For requested delays, use the host's `sleep` or `quiet-wait 5m`.

Save command IDs and run-owned log/result paths before waiting. Outer cells and inner commands have distinct handles. After a lost handle, recover the operation or saved result before relaunching; timeout isn't completion. Inspect logs for results, failures or concrete stalls, not elapsed time alone.

Keep interactive prompts visible alongside saved logs; complete shared sign-in before batching dependent commands. File-only output suits unattended commands. When user action is required, explain it and wait.

## Commands and agents

Prefer tracked `Bash` with `run_in_background: true`. Use `Monitor` only for repeated actionable events.

Schedule external-state checks only when authorized and no tracked completion covers them. Missing tools require reporting, not replacement installs or authentication changes.
