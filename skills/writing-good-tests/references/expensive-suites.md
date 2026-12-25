# Expensive suites

Use this when test changes could materially affect execution cost or total workflow time (makespan), or when runtime optimization is requested. First apply the permanent-test value gate in [Writing Good Tests](../SKILL.md). Retire low-value proof, with its unused selectors and duration entries, before optimizing the remaining tests; preserve justified proof and explicitly required checks.

## Compare like with like

Before authorized edits, capture a baseline when practical. Record the exact revision, selected files/flows and expanded cases, command, discovery rules, shard count, retries, setup/cache behavior, runner environment, and timing source. Compare the candidate under the same controls except for the intended change.

Prefer observed representative durations. A maintained duration inventory can support modeling if both sides use the same inventory, unknown-test fallback, and runner model. Label modeled values; never present them as observed wall time.

Report the metrics the evidence supports:
- portfolio size: files/flows and expanded cases;
- total work: the sum of test durations;
- load per shard under the real planner and execution model;
- workflow makespan, including dependencies, non-shard stages, start offsets, runner capacity, queueing, worker concurrency, setup, and teardown;
- observed or billable runner-minutes, including relevant setup overhead.

The longest shard is not automatically the workflow's total time. Counts and deleted lines do not prove a speedup.

## Find repeated work

When a machine is overloaded, measure CPU time across child processes, peak memory and elapsed time separately. A worker limit can save memory while delaying the last result. Moving rendering to a GPU can free CPU without reducing total energy use.

- **Repeated checks.** Compare a cold run, an unchanged repeat and a realistic edit. Verify that projects sharing an output directory cannot overwrite or reuse incompatible results. Introduce a real error, then undo it. Cached and clean checks should agree both times.
- **Concurrent setup.** If several callers rebuild the same inputs, try sharing the result. Start callers together after an edit and verify they all see the new output. A failed build must leave the next caller able to retry.
- **Repeated launches.** If startup dominates, try batching. Compare individual outputs with fresh runs, including after a change of scene, focus or settings. Isolate cases that depend on a fresh process. Close test windows and servers you started.

Keep the behavior under test intact. A faster simulation can hide timing failures, and an offscreen animation can still affect collisions. When changing renderers, check the actual frames and exercise the fallback on a supported machine.

## Balance only when scheduling is in scope

Prefer the repository's runner, selector, timing source, and CI orchestration. An unsharded suite alone does not justify adding shards or runner cost.

If one worker keeps running long after the rest finish, look for a single slow test or a large class. Split independent cases by measured duration and keep shared fixtures together. Compare elapsed time and total CPU time across workers. Stop adding workers when contention erases the gain.

Compare portfolio changes with the same planner and shard count. Compare scheduling changes with the same test set. If both change, show separate comparisons so their effects remain attributable.

## Validate within authority

Audit-only work inspects existing evidence and proportionate safe diagnostics; it does not launch a full suite merely for measurements. Measurement-only work may run the authorized measurements and their normal incidental cache/state writes, but must not edit tests or infrastructure.

After authorized edits, validate discovery/configuration, changed selectors and helpers, and every affected shard or an equivalent full-suite gate. Run typecheck and lint for changed shared contracts or infrastructure. Remeasure with the baseline method where practical.

For portfolio reduction, stop when every remaining scoped test has a justified value decision and no further deletion or consolidation is warranted.

For scheduling changes, reconcile the selected test IDs with all worker results, including skips and retries. Check that an early worker exit or a known failure still fails the run. Require passing planner/configuration checks and a comparable distribution measurement. Do not invent a percentage target. Remaining runtime alone is not evidence of waste.

Return raw before/after values, deltas, timing sources, and observed versus modeled labels. Use percentages only for comparable measures. Include total work and critical-path change when supported; state measurement limits and separate out-of-scope infrastructure or testability costs.
