---
name: sweep
description: 'Set up, run, or review recurring codebase sweeps for performance, UI, copy, architecture, security, CI, or skills. Measure a baseline and verify approved changes against guardrails.'
---

# Scientific Sweep Protocol

Run one registered sweep at a time. For a review-only request, report the evidence and decision and stop.

## 1. Preflight & Gate

Read `.sweeps/sweeps.json` and its baseline, ledger, coverage, decision, handoff and tripwire records. For setup, reuse existing checks, register the collector and fixture, and resolve overlapping `owns` before enabling a schedule. The [manifest and schemas](references/manifest-and-schemas.md) reference defines records, verdicts, and the five-line T3 schedule prompt.

Check post-merge tripwires first. Match waiting records to their merges, then run eligible probes against the merged revision within 24–72 hours of merge. Record the result and tell the owner about breaches or missed windows even if the sweep skips.

Use the latest run for the same scope. If it ended `CLEAN`, find its measurement, following `cleanSourceSha` for a skip. Use it only if the measured inputs match its commit and its stored samples meet the reference's current `CLEAN` rules. Skip only if `watchPaths` and the manifest are unchanged, including staged, unstaged and untracked inputs, and no trigger or explicitly requested taste decision is outstanding. Record the skip as `CLEAN` with the source measurement SHA and reason. Collect if any of those checks fail or cannot be made. For skips and measurements alike, suggest a lower cadence on the second consecutive `CLEAN` run.

## 2. Deterministic Collect

Run the declared collector on the fixed fixture with the watched inputs you gated on. Keep candidate files read-only before approval and use check modes that preserve measured inputs. Isolate commands that write build or fixture outputs. Pin inputs, versions, environment and evaluation date. Record `INCOMPLETE` if the collector cannot measure the watched inputs as they stood at the gate. Run noisy measurements at least three times in sequence. Give a brief progress update during long collections or verification. Capture metrics, guardrails, coverage and ranked offenders in a `Snapshot`.

- **Tier 1 · Runtime & Cost.** Rank each of three views independently. Find the worst individual calls or spans by p95 or max, the most expensive repeated work by `count × meanMs`, and the blockers on the critical boot path or request waterfall. Use matching workload and billing windows for cost.
- **Tier 2 · Structural, Security & Skills.** Use repo checks, advisory inventories and fixed audit inputs. Count violations by stable rule and location. Identify missing evidence for each affected check.
- **Tier 3 · Experience & Copy.** Rotate through the least recently checked screens and journeys using `WalkthroughTrace` records. Reproduce objective defects such as clipping, a broken action, or incorrect copy against a stated criterion. Bring new taste choices to the user when requested and reuse settled choices from `decisions.json` on later passes.

Record findings outside `owns` in `handoffs.jsonl` for the responsible owner, even if there is no owned change to propose. If the snapshot meets the reference's `CLEAN` budget rules with complete coverage and passing guardrails, append `CLEAN` and stop unless a requested taste decision remains. Record required collector evidence that is missing or too uncertain under those rules as `INCOMPLETE`.

## 3. Pareto Decision Card (Read-Only Until Approved)

Give the user a one-screen Decision Card ranked by measured impact. For each owned hypothesis, explain the symptom and who it affects. Separate the measured baseline from the predicted change. Name the guardrails at risk and the CI budget, lint rule or test to tighten if it works. Prioritize the measured top three unless a current deferral covers a higher-impact item. Use inline `html_render` for side-by-side evidence or a scorecard when it helps.

Bring explicitly requested taste choices to the card even when objective checks pass. Get approval for a concrete criterion. If a candidate repairs a guardrail or implements a taste choice, use the failed checks or unmet cases as that candidate's primary target. Measure the baseline before editing and keep the registered guardrails. State that no candidate files have been edited and show the specific choice. If the run pauses for approval, append `AWAITING_APPROVAL` after the card. If there is no owned change or choice to approve, report the evidence and stop. Record a complete report with no candidate as `REPORTED`.

## 4. Implement, Interleave A/B Verification & Ratchet

Implement the approved hypothesis within `owns` and hand off any new findings outside it. Run the repository's review workflow, then verify the final reviewed candidate commit, including the proposed ratchet, against the original base and fixture. For noisy measurements run at least three matched pairs in `base, head` order. Reset shared state or isolate runs so both revisions start in the same conditions. Mark the comparison `INCOMPLETE` if run order can still bias it.

Apply the reference's verdict rules to the matched evidence.

- `CONFIRMED_WIN` · Keep the tighter CI budget, lint rule or test and follow the repository's readiness rules.
- `TRADEOFF` · Show the improvement and guardrail deltas, including any UI transition jumpiness or blank frames introduced by lazy-loading, deferral, or removed warming. Check in before keeping the change.
- `NOISE` or `REGRESSION` · Revert the candidate edits and preserve unrelated work.

Use `INCOMPLETE` for missing or unmatched evidence and hold the candidate from readiness. Follow the repository's publication and merge rules.

## 5. Record & Post-Merge Tripwire

Append the verdict or reason the run stopped to `ledger.jsonl` with the tested revisions, deltas, coverage and evidence. After `code-review`, the coordinator records `reviewRounds` from the round record using the [ledger schema](references/manifest-and-schemas.md#run-records). On `CONFIRMED_WIN`, update `baselines/<id>.json` and `coverage.json` with the verified candidate. Record human-approved taste choices and deferrals once in `decisions.json`, even when no edit follows. Consult them before proposing the same change again.

For a high-impact runtime, CI, or mobile change going to merge, register a post-merge check in `tripwires.jsonl` with its probe and expected bounds. Assign an owner who will see the merge and arrange the check in the next 24–72 hours. Report what changed, the verdict, measured deltas, guardrails and any pending decision or check.
