# GitHub PR and CI waits

- **A pull request on github.com:** listen for events. This saves API quota while nothing changes.
- **One workflow run, another GitHub host, or no event access:** use a watch command. For one run, ignore `gh`'s hint to listen instead.

## Listen for PR events

```sh
gh event listen --resource https://github.com/<owner>/<repo>/pull/<number> --timeout 10m \
  --event com.github.pull_request.check_suite.status.changed.v1,com.github.pull_request.head.changed.v1,com.github.pull_request.state.changed.v1
```

For a review, comment or merge conflict, add its type from `gh event listen --help`.

An event says something changed, not that the wait is over. Each check suite sends its own event, commit statuses from outside services send none, and events missed before attaching or during a reconnect are never replayed. So repeat this until the PR itself shows the result:

1. Start the listener and wait for `Listening for events.` on stderr.
2. Then read the PR's state, head commit and checks. Finish here if they settle the wait, and stop the listener.
3. Otherwise wait for the listener to exit. Exit 0 is an event and 8 is the timeout. Both return to step 1.

Keep the timeout. It is what catches changes that send no event.

If the listener exits 1, read the error. Switch to a watch command when event access is missing, the host is unsupported, the subscription limit is reached or the stream keeps failing. Other agents on the account share its subscriptions, which expire after 24 hours, so don't delete any to make room.

## Watch commands

```sh
gh run watch <run-id> --exit-status --compact --interval <seconds>
gh pr checks <pr> --watch --required --interval <seconds>
```

Use a 30-second interval unless the caller specifies another. Omit `--required` when all checks matter; use `--fail-fast` with the PR watch only when the first failure answers the task. For several checks, use one PR watch.

`--exit-status` reports run failure.

## Finish any wait

Hold the listener or watch command with the host's tracked-command mechanism. Preserve its exit status and result. `gh pr checks` exit code 8 means pending, not success. With `--json` it exits 0 even while checks are pending, so read each `bucket`.

Resolve the PR's current head and required checks. Before reporting success, reconcile results with the required checks on that head. Empty or partial results are incomplete, and a required check can be missing from the list until late in the run. Required checks must succeed unless the owner explicitly accepts a skipped or neutral result. Recheck the head if it changed during the wait.

Report unavailable tools or credentials without changing authentication. Watching does not authorize reruns, cancellation, or repairs.
