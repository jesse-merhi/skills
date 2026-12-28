# GitHub PR and CI waits

- **A pull request on github.com:** listen for events. This saves API quota while nothing changes.
- **One workflow run:** use a watch command. Ignore `gh`'s hint to listen instead.
- **Another GitHub host, or no event access:** use the fallback below.

## Listen for PR events

```sh
gh event listen --resource https://github.com/<owner>/<repo>/pull/<number> --timeout 10m \
  --event com.github.pull_request.check_suite.status.changed.v1,com.github.pull_request.head.changed.v1,com.github.pull_request.state.changed.v1
```

For a review, comment or merge conflict, add its type from `gh event listen --help`. Inline review comments send no comment event and `gh pr view` omits them, so read those with `gh api repos/<owner>/<repo>/pulls/<number>/comments`.

An event says something changed, not that the wait is over. Each check suite sends its own event, commit statuses from outside services send none, and events missed before attaching or while reconnecting are never replayed. Let the PR itself decide:

1. Start the listener and follow its stderr.
2. Each time it reports that it is listening, read the PR's state, head commit and whatever you are waiting for, such as checks or a review. It reconnects by itself and reports this again, so read again then too. If the read settles the wait, stop the listener and finish.
3. When it exits 0 for an event or 8 for the timeout, return to step 1.

Keep the timeout. It is what catches changes that send no event.

**Fallback:** stop listening if the listener exits 1 because event access is missing, the host is unsupported or the subscription limit is reached, or if stderr shows it hasn't attached within a minute or keeps losing the stream. It retries network failures until the timeout and then exits 8 as usual, so the exit code alone won't show them. For CI, use a watch command instead. For a review, comment, conflict or merge, read `gh pr view <pr> --json state,headRefOid,mergeable,reviewDecision,reviews,comments` every few minutes until the caller's deadline.

Other agents on the account share its subscriptions, which expire after 24 hours, so don't delete any to make room.

## Watch commands

```sh
gh run watch <run-id> --exit-status --compact --interval <seconds>
gh pr checks <pr> --watch --required --interval <seconds>
```

Use a 30-second interval unless the caller specifies another. Omit `--required` when all checks matter; use `--fail-fast` with the PR watch only when the first failure answers the task. For several checks, use one PR watch.

`--exit-status` reports run failure.

## Finish any wait

Hold the listener or watch command with the host's tracked-command mechanism. Preserve its exit status and result. `gh pr checks` exit code 8 means pending, not success. With `--json` it exits 0 even while checks are pending, so read each `bucket`.

For PR readiness, resolve the PR's current head and required checks. Before reporting success, reconcile results with the required checks on that head. Empty or partial results are incomplete, and a required check can be missing from the list until late in the run. Required checks must succeed unless the owner explicitly accepts a skipped or neutral result. Recheck the head if it changed during the wait.

Report unavailable tools or credentials without changing authentication. Watching does not authorize reruns, cancellation, or repairs.
