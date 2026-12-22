# Sweep manifest and schemas

Use this reference with the [Scientific Sweep Protocol](../SKILL.md). Files live under `.sweeps/` at the repository root. Timestamps are ISO 8601, SHAs identify Git commits, and paths are relative to the repository. `*.jsonl` files contain one JSON object per line. Start with the manifest, `decisions.json` as `[]`, and empty logs. Missing baseline, coverage and tripwire files are empty state on the first run. Create them on first write.

## `sweeps.json`

Use `{ "sweeps": [...] }` with one record per stable `id`.

| Field | Shape and use |
| --- | --- |
| `id`, `tier` | Unique string and one of `runtime`, `structural`, `experience`. |
| `schedule` | Human-readable cadence with a local time and timezone. Set the first eligible date when activating alternating schedules. |
| `watchPaths`, `owns` | Arrays of repo-relative Git pathspecs. Watch all collector inputs, including fixtures outside code paths. For repository-wide checks, watch the checkout and exclude generated sweep records. Compare the manifest separately. Give each writable path one sweep owner. |
| `externalTriggers` | Conditions to check before the path gate, such as new bills or CVEs, maintenance deadlines, review records, or due screen rotation. |
| `collector` | `fixture` names the fixed workload or audit inputs and what to pin across revisions. `commands` maps names to repo-root commands. Use check modes in the candidate worktree. Run commands that write fixtures or build outputs in isolation. Follow the metrics' `evidence` instructions to emit a `Snapshot` when tools have different output formats. |
| `primaryMetrics`, `guardrails` | Objects keyed by metric ID. Each entry declares `kind` (`count`, `timing`, or `value`), `unit`, `direction` (`lower` or `higher`), `budget`, `mde`, and `evidence`. Guardrails also declare `critical`. Encode exact pass/fail checks as a count of failures. |
| `ratchets` | Object keyed by metric ID with the current or planned CI budget, lint rule or test to enforce. |

Use the manifest from the measured base to keep thresholds fixed during A/B. Pin external inputs and tool versions along with the fixture. Run guardrail checks even if a primary check fails. If a validation command includes the primary check, run its other checks separately so the same finding cannot become a guardrail failure. Serialize writes to each sweep's records and append shared logs without overwriting other sweeps' rows.

## Evidence

A `Snapshot` contains `sweepId`, `sha`, `collectedAt`, `scopeKey`, `fixture` (actual inputs, evaluation date and environment), `primary` and `guardrails` (objects keyed by metric ID with numeric sample arrays), `coverage`, `offenders`, and `evidence` (artifact pointers). For independently repeated runs, store samples in execution order. Keep samples for every comparison metric. Omit unmeasured values and put the reason in `coverage.missing`.

`coverage` has `checked` (stable case, rule or screen IDs) and `missing` (case IDs and reasons). In `offenders`, give each entry a `subject`, `metric`, `value`, and `evidence`. Runtime entries also specify a `lens` (`worstCall`, `cumulative`, or `criticalPath`). Keep each ranking in impact order and retain counts, mean, or trace segments needed to reproduce it.

A `WalkthroughTrace` evidence artifact has `journeyId`, `sha`, `fixture`, `device`, `viewport`, and ordered `steps`. Each step records `screenId`, `action`, `expected`, `observed`, and an evidence pointer such as a screenshot or trace segment. Capture the same states on both revisions. Use `coverage.json` and checked cases in the ledger to pick the least recently exercised cases, including cases last measured on a clean run.

## Run records

| File | Record |
| --- | --- |
| `baselines/<id>.json` | `Snapshot` of the last confirmed head. Keep proof of the tested commit in evidence. Record bookkeeping separately if it would change the SHA being referenced. |
| `coverage.json` | Object keyed by sweep ID. Each entry records `sha`, `scopeKey`, `checkedAt`, and `coverage` from the last confirmed win. |
| `ledger.jsonl` | `runId`, `sweepId`, `at`, `sha`, `scopeKey`, `status`, and `reason`. Include `coverage` and `evidence` when measured, plus `baseSha`, `headSha`, and `deltas` by metric ID for A/B. Record watched worktree changes in evidence. On a gate skip, record `cleanSourceSha` and omit fresh coverage. After review, include `reviewRounds` as an array of `{roundId, repeatedBlocker, evidence}` for completed rounds, or `null` if unavailable. Use unique round IDs. |
| `decisions.json` | Array of `{id, sweepId, kind, subject, choice, approvedBy, approvedAt, revisitWhen}`. `kind` is `taste` or `deferral`. Scope the choice to a screen, rule or offender. For taste, make `choice` a checkable criterion. Update the same ID when the user revisits it. |
| `handoffs.jsonl` | `sweepId`, `at`, `to` (sweep ID or owner), `paths`, `finding`, and `evidence`. Record a handoff for an unowned path and identify who can resolve ownership. |
| `tripwires.jsonl` | Append states with the same `id`, plus `sweepId`, `headSha`, `owner`, `probe`, `expected`, `status`, and `at`. Start at `waitingForMerge` and record how the owner will learn of the merge in `mergeTrigger`. On merge append `pending` with `mergedSha`, `mergedAt`, and `dueAt` between 24 and 72 hours after `mergedAt`. Append `passed`, `breached`, or `missed` with evidence or reason. Use the latest event for each ID. A check without evidence stays pending until the window closes. |

`scopeKey` identifies the comparable fixture and planned coverage. Append status updates with the same `runId` and use the latest record for each run. Use `CLEAN` for an in-budget measurement or eligible skip, `AWAITING_APPROVAL` for a decision pending, `DECLINED` or `DEFERRED` for a user decision with its reason, `REPORTED` for completed reporting with no candidate, `INCOMPLETE` for missing or too uncertain evidence, and the four verdicts below for a measured candidate. An older `CLEAN` cannot supersede a later non-clean run. Keep an unresolved trigger active until a fresh measurement clears it. A first run or a due coverage rotation needs fresh collection.

At registration, confirm a merge notification or a person who will be present at merge. When the merge happens, the owner chooses a recurring slot within the window or arranges an authorized one-off check. Set `dueAt` to that chosen slot. A pending probe can run at any available slot from 24 to 72 hours after merge. Use recurring sweeps to reconcile tripwire state and report missed windows.

## Verdict rules

For `CLEAN`, compare each baseline metric with its budget in its declared direction. A noisy primary's median can miss its budget by at most `mde`, however widely its samples vary. If the median is inside that limit but moving it `2 × IQR` of its samples in the losing direction would cross the limit, the measurement is too uncertain to be `CLEAN`. Record `INCOMPLETE`, then collect more samples or reduce the noise. Exact primary values and every guardrail sample must meet their budgets. In A/B, apply each guardrail budget to every head sample. Base guardrail samples establish the comparison even when they fail the budget. Set `mde`, the minimum detectable effect, before collection in the metric's unit.

Use the same quartile method for collection and verification. Sort the samples and linearly interpolate at zero-based index `(n − 1) × p`, with `p` set to `0.25` or `0.75`. IQR is the upper quartile minus the lower quartile.

For A/B, use the declared direction so a positive delta means improvement. If a hypothesis uses a targeted fixture, measure its base before proposing the edit and use that fixture for both revisions' verdict samples. For an approved taste edit or guardrail repair, name the primary target in the Decision Card evidence before editing. Count unmet cases or failed checks under that metric ID in both A/B snapshots. Use it to judge the candidate and retain all registered metrics and limits.

For noisy samples, including repeated model judgments scored as counts, compute a delta per matched pair and use the median delta. Set the band to `max(mde, 2 × IQR)` using the paired deltas. The band judges change between revisions and never loosens a budget. For deterministic measurements use `mde`, or a zero band for exact counts.

Apply the rules in this order to complete, matched evidence.

1. `REGRESSION` if any primary or critical guardrail worsens beyond its band, or the head fails a critical guardrail limit.
2. `NOISE` if the targeted primary fails to improve beyond its band. For an exact count, a one-count improvement is sufficient.
3. `TRADEOFF` if a noncritical guardrail worsens beyond its band or misses its limit after the target clears its band.
4. `CONFIRMED_WIN` when the target clears its band and every guardrail holds.

## T3 scheduled task

Set staggered fixed-time slots in the scheduler to avoid overlapping runs. For an alternating-week sweep, set a weekly slot and give the prompt the first eligible date. Check eligible tripwires before the cadence and watched-path gates. On off weeks, record any tripwire outcomes and leave the sweep ledger alone. Use a fresh session and substitute the manifest values in this five-line `schedule_task` prompt.

```text
Use $sweep for <sweep-id> in <repository>.
Check pending post-merge tripwires for this sweep first.
Use <weekday and local time>, <timezone>, and <cadence with first eligible date>. Skip off weeks without a sweep ledger entry.
Apply the watched-path gate and collect from the declared fixture when due.
Record the sweep result when due and show any Decision Card for approval before editing candidate files.
```
