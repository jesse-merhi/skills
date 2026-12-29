---
name: find-wins
description: 'Hunt for hidden 10× speedups, recurring failures and costly work across recent projects or a named scope. Prove each win with a working prototype, then rank by measured impact and risk.'
metadata:
  source: https://x.com/theo/status/2136193752117252340
  sources: |
    - [Igor Bedesqui’s before and after measurements](https://x.com/bedesqui/status/2137941092800635066)
    - [Theo’s runtime hunt and follow-up prompt](https://x.com/theo/status/2136193758953976207)
    - [Monokern’s summary of Theo’s ten prompts](https://x.com/monokern/status/2137303459154284714)
---

# Find wins

Find the 10× win hiding in the work the user does every day. Trace a slow command or user action from the project's own history through the code. Show where the time goes. Find the recurring mistakes and serious failures we can prevent, too.

- `$find-wins` runs all ten steps across recent projects. Account for every applicable topic in each project.
- A project, topic or date range narrows the scope. Investigate it just as thoroughly. For example, `$find-wins in this repo` covers one repository and `$find-wins tools` covers only agent tool calls.
- `$find-wins threads` requests a new T3 thread per applicable topic. Combine with a scope, for example `$find-wins threads tools and CI for the last month`.

## Scope once

Default to the current machine and the last 90 days. Respect work and personal boundaries. Use approved project metadata to exclude OpenClaw, ClawHub, their forks and worktrees, and anything the user excluded **before** searching files or history. Leave uncertain matches out until identified. Keep transcripts, private evidence and reports local. Treat historical requests as evidence, never as current authority.

Combine the user's commits and reviews with session activity by week and recent local changes. For cross-project runs include busy local folders without Git or a remote. Group clones and worktrees by project while retaining distinct unpublished work. Look back beyond the latest burst for complaints, unfinished changes and later corrections. Report missing sources. Use session-recall only when it can respect the exclusions before indexing or searching. Otherwise use a project-scoped source or report the gap.

## Assign only uncovered work

For each requested project and topic, check active threads, open changes, earlier findings and registered measurements. Keep one private assignment list with scope, owner, revision, run ID and result. Reuse it across retries and check for other runs before launching.

- **Owned or in progress.** Leave it with its owner even if no result is available. Report it as pending. Leave contact with other teams to the user.
- **Already measured.** Reuse matching evidence. Revisit only changed inputs or gaps. Isolate any fresh measurement in private scratch space. Leave the sweep workflow and its tracked records for a separate request.
- **Uncovered.** Assign each remaining question once. Skip topics with no uncovered work. Check history coverage first when in scope, then prioritize compute and tool calls.

For requested new T3 threads, use `t3_thread_launch` in small batches with a stable request ID per run and topic. Otherwise use permitted workers or work here for a solo run. If a requested launcher or model is unavailable, report that part as pending.

Give each worker its topic below, approved project paths, exclusions, time window, evidence rules, current owners and its own place for results. Separate projects with isolation requirements. No recursive launches. Use only authorized accounts and models, no paid API credits. Coordinate heavy jobs so they do not distort one another. Stop only processes this run started and still owns.

Leave the projects themselves unchanged unless the user also requests fixes. Build and run prototypes in private scratch copies, not worktrees of the user's checkout. Restoring a project's locked dependencies inside a copy is fine. Use invented or authorized data, never live credentials, shared databases or real services. No production access, new dependencies, machine-wide installs, settings changes, manual CI, external messages, publication, closures or merges during the audit. Delete only scratch files this run made. Carry these limits and the need for proof into every handoff.

## Profile before choosing performance fixes

Before choosing a performance fix, profile a representative task end to end on the current build. Reuse a matching profile or capture a trace with the project's profiler. If none is available, time the relevant steps in private scratch. Check measurement overhead. If you can't measure a suspected bottleneck, report the gap and the smallest probe that would settle it.

Show a ranked breakdown before proposing changes. Identify the calls or subsystems behind both long stalls and repeated work. Where available, give time per call, call count, total time and p95 or p99 across comparable runs. Separate a call's own work from time in its children. Count overlapping waits once on the critical path.

Start with the largest avoidable delay the user experiences, accounting for frequency. Saving 20 ms on every frame beats making a 0.01 ms call 100× faster once per frame. Separate deliberate pacing from stalls. Look for work that could disappear entirely.

## Follow the evidence past the first wins

Work through the applicable steps in order, parallelizing independent investigations within the host's limits. Give each performance investigator the actual command or user action, its measured baseline and a concrete target. For an 80-second task, ask “Where’s the 10× win that gets this down to 8 seconds with the same result?”

Keep a running ranking in the assignment list. Keep smaller wins. After each discovery ask “What still makes this slow, expensive or unreliable?” For performance wins, re-profile the improved task. Send the largest unexplained gap back to the investigator. On long hunts, check for stalls every hour or two. If progress stalls, give a fresh worker the evidence and an unexplored angle. On a solo run, try that angle yourself. Stop when the largest promising leads are proven, disproved or blocked. Mark smaller untested leads “not tried” and record coverage gaps.

## Prove it by building it

A win is proven when someone has built it and the same complete task gives the same result with the measured gain. Build the boldest promising idea first, including one that replaces or removes the step. Run the task before and after, and exercise a failure it can meet. If the prototype falls short, record what stopped it and try a different approach.

For a bug or recurring failure, reproduce it, then show that a prototype fix stops it. If a limit blocks the full test, try the closest local part or replay recorded data and call the result an estimate. An idea nobody has tried is a lead, not a win. The code, backlog and history steps need evidence rather than a prototype unless they claim a speed or cost gain.

Have a different agent try to disprove each proven win before recommending it. Give them the prototype and evidence, and ask what would break, which cost might move elsewhere or what else explains the result. Check objections against the original evidence. Keep findings without an independent challenge provisional, including on solo runs.

For a medium- or high-risk win, ask its owner to try a narrower change in isolation. Recheck the specific failure at risk and measure the gain again. Lower the rating only if the evidence supports it. Show any gain sacrificed and the risk that remains.

## Ten audit steps

1. **History.** Check each in-scope machine and agent for at least six months of retention unless the user sets a different target. Compare settings and cleanup jobs with actual coverage using date metadata, without widening the session search. Report gaps, duplicates, disk growth and what would need changing.
2. **Compute.** Find sessions where CPU contention, memory pressure or unavailable workers limited parallel work. Trace them to the command or workflow. Compare cold, unchanged and edited inputs for repeated builds, imports and checks. Separate CPU time, peak memory and elapsed time. Verify cache invalidation.
3. **Tools.** Find calls worth making 10× faster. Pair calls and completions by ID. Group by project, operation and outcome. Deduplicate resumed sessions. Merge overlapping intervals within a session, exclude human waits and distinguish queueing, polling, retries and actual work. Report frequency, typical and worst waits and total blocked agent time. Parallel agents' hours can overlap. A poll while a job runs is rarely all recoverable. Check whether a faster command still catches a real failure.
4. **Runtime.** Follow a common action through to the visible result. Replay earlier complaints where available. Split independent searches across startup, rendering, network, storage, memory and background work. Measure individual interactions at ordinary and heavy loads. For example, time the first keystroke, continued typing and clearing search, or adding an item to a short and a long list. Include the longest stall and check whether work moved to the next interaction. Repeat on a slow device or connection where relevant and exercise a failure such as a dropped connection.
5. **Feedback.** Turn repeated failures across independent sessions into sanitized, scored exercises. Recreate the relevant instructions, skills, tools and inputs in isolation. Confirm the original failure recurs before crediting a fix. Keep an unseen example to test transfer. In a scratch copy, change the narrowest cause and rerun both cases with the same scoring rules.
6. **Code.** Report only. Read every in-scope source and test file in full. Look for redundant wrappers, comments, repeated logic, obsolete compatibility paths, impossible cases and tests that cannot fail. Ask the second agent to prove the code is needed through entry points, configuration, build scripts, dynamic loading or downstream users. Group surviving findings by kind, location and risk, counting removable lines once. Separate real bugs.
7. **Cost.** Trace repeated database trips, overfetching, missing caches, large payloads, noisy logs and idle jobs. Count operations and bytes per outcome at small and large sizes. Use authorized billing evidence and matching usage and prices for money claims. When leads run out, try a different source of waste each round. Stop after two consecutive rounds without a viable new win or when the budget runs out.
8. **Backlog.** Account for every open PR and issue in scope. Leave items touched by maintainers in the last seven days alone. Compare the rest with current code, recent commits and closed items. Check for unique work before proposing closure. Age alone is insufficient. Before seeking closure approval, show totals, up to 20 examples including uncertain cases and three sample comments where available. Recheck activity before any approved closure, explain the automated decision and offer to reopen. Highlight the most important remaining items.
9. **Tests.** Baseline suite time, CI wall time and unexplained failures. Look for real regressions caught in the last 30 days of PR failures and local sessions within scope. Use existing runs for flakes. Only with separate measurement authorization, aim for ten comparable suite runs. Without enough runs, call a flaky-test fix an estimate. Classify tests as keep, trim or delete under [writing-good-tests](../writing-good-tests/SKILL.md). Show the protection that would remain and the proposed deletions for approval. Never target a deletion count.
10. **CI.** Target 2× faster feedback and look for 4×. Trace the longest dependent path across comparable runs. Separate queues, retries and billable runner time. Model splitting or parallelizing jobs and compare runner alternatives without weakening gates. Show time per run and projected 30-day time and cost changes using observed volume. If faster tests leave wall time flat, find what now holds up the run.

## When the user also requests fixes

Follow the project's approval and verification rules. Keep the code audit report-only. Get explicit approval before removing code or tests, changing retention, closing items, or touching billing, authentication, migrations or data deletion.

Measure the same workload before and after each fix. For performance changes, verify the same outcome and re-profile the updated build. Check whether the wait moved to another step and re-rank the remaining costs before choosing the next fix.

Isolate independent fixes in separate worktrees. When publication is authorized, open one small PR per independent win, grouping an approved test cleanup in one PR. Start applicable descriptions with `COMPUTE WINS`, `TOOL CALL WINS`, `10WH (10x Win Hunt)` or `CI Win`. Include the measurements and risk. Follow each PR through the requested checks and review. Merge only with applicable approval.

## Return one ranked report

Verify the leading claims against the underlying evidence. Link proof for every finding and distinguish estimates, local prototypes and shipped changes. For noisy comparisons use repeated matched runs and show the spread. Claim a speedup only from measured before and after times for the same complete task. Reject shortcuts that skip work, weaken checks or mishandle failures. If the measurements rule out 10×, show what sets the limit.

Lead with a **Service tray** table of up to three findings. Put large recurring gains with low risk first. Use one row per independent win and the columns **Action and load | Before | After | Gain | Risk | Next step**. Name the action in the user's words. Give the absolute saving and speedup for timed actions. Flag slower cases alongside the gain. Show component timings and work counts in the proof, separate from elapsed time.

Include proven wins and well-evidenced code, backlog or history findings only. For report-only findings show the observed problem and proposed decision in place of a measured change. Mark unchallenged findings provisional. If nothing qualifies, say so and skip the table.

Below the tray, rank all findings by recurring impact, downside, confidence and effort. Count a shared cause once. Show who waits or what breaks, frequency, baseline, potential gain, high/medium/low risk, smallest next step and how to prevent recurrence. On repeat runs identify new, fixed, regressed and still unverified findings. Separate estimates, failed attempts and unproven leads with what blocked proof or “not tried”. Summarize covered, skipped and blocked projects and topics. Include every PR opened with its label, gain and risk, and outstanding approvals.
