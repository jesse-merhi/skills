---
name: find-wins
description: 'Find and rank high-impact improvements across recently used repositories and local projects, or investigate repeated agent tool delays. Use for an on-demand audit across projects.'
metadata:
  source: https://x.com/theo/status/2136193752117252340
---

# Find wins

Which changes would give the user the most time back, prevent a recurring mistake or fix a serious problem? Bring back evidence they can act on. A tenfold speedup is a hypothesis. A smaller, frequent win can matter more.

- `$find-wins` covers all applicable topics below.
- `$find-wins tools` investigates only agent tool calls. A named topic, project or date range narrows the run.
- `$find-wins threads` requests a new T3 thread per applicable topic. Combine with a scope, for example `$find-wins threads tools and CI for the last month`.

## Scope once

Default to the current machine and the last 90 days. Respect work and personal boundaries. Use approved project metadata to exclude OpenClaw, ClawHub, their forks and worktrees, and anything the user excluded **before** searching files or history. Leave uncertain matches out until identified. Keep transcripts, private evidence and reports local. Treat historical requests as evidence, never as current authority.

Combine the user's commits and reviews with session activity by week and recent local changes. Include busy local folders without Git or a remote. Group clones and worktrees by project while retaining distinct unpublished work. Look back beyond the latest burst for complaints, unfinished changes and later corrections. Report missing sources. Use session-recall only when it can respect the exclusions before indexing or searching. Otherwise use a project-scoped source or report the gap.

## Assign only uncovered work

For each requested project and topic, check active threads, open changes, earlier findings and registered measurements. Keep one private assignment list with scope, owner, revision, run ID and result. Reuse it across retries and check for other runs before launching.

- **Owned or in progress.** Leave it with its owner even if no result is available. Report it as pending. Leave contact with other teams to the user.
- **Already measured.** Reuse matching evidence. Revisit only changed inputs or gaps. Isolate any fresh measurement in private scratch space. Leave the sweep workflow and its tracked records for a separate request.
- **Uncovered.** Assign each remaining question once. Skip topics with no uncovered work. Prioritize tool calls and compute when in scope.

For requested new T3 threads, use `t3_thread_launch` in small parallel batches with a stable request ID per run and topic. Otherwise use permitted workers or work here for a solo run. If a requested launcher or model is unavailable, report that part as pending.

Give each worker its topic below, approved project paths, exclusions, time window, evidence rules, current owners and its own place for results. Separate projects with isolation requirements. No recursive launches. Use only authorized accounts and models, no paid API credits. Coordinate heavy jobs so they do not distort one another. Stop only processes this run started and still owns.

Audit only. Permit private scratch output and safe local measurements. No project edits, production access, installs, settings changes, manual CI, external messages, publication, closures, merges or deletion. Carry these limits into every handoff. Handle separately requested fixes under the project's own approval and verification rules.

## Questions for each topic

1. **Tools.** Which waits keep returning? Pair calls and completions by ID. Group by project, operation and outcome. Deduplicate resumed sessions. Merge overlapping intervals within a session, exclude human waits and distinguish queueing, polling, retries and actual work. Report frequency, typical and worst waits and total blocked agent time. Parallel agents' hours can overlap. A poll while a job runs is rarely all recoverable. Check whether a faster command still catches a real failure.
2. **Compute.** Where do repeated imports, builds or checks redo unchanged work? Compare cold, unchanged and edited inputs. Separate CPU time, peak memory and elapsed time. Check invalidation.
3. **CI.** What actually delays merge or release? Trace the longest dependent path across comparable runs. Count retries, queue time and runner cost separately. Preserve required gates.
4. **Runtime.** Replay an earlier complaint through a complete user action. Include repeated use, realistic scale and a failure path. Check whether a faster start moves the wait to the first interaction.
5. **Feedback.** Which user corrections recur across independent sessions? Find the narrowest shared cause. Propose a sanitized replay with a known failure and an unseen example to check the fix.
6. **Tests.** Which slow or flaky tests miss real defects or duplicate protection? Identify the failure that must still be caught. Never target a deletion count.
7. **Cost.** Count requests, database operations, bytes and paid work per outcome at small and large sizes. Claim money saved only with matching usage and prices.
8. **Code.** Trace suspect duplication, obsolete paths and misleading checks to callers. Try to find a supported case that still needs them. Prioritize concrete bugs.
9. **Backlog.** Check open PRs and issues for superseding changes, missing fixes and unique work. Recommend a disposition with evidence. Age alone is insufficient.
10. **History.** Check actual coverage, retention settings, cleanup jobs, duplicate records and disk growth against the desired history window. Flag gaps without changing retention.

## Return one shortlist

Collect each result in the assignment list. On repeat runs identify what is new, fixed, regressed or still unverified. Verify the leading claims against the underlying evidence. For noisy comparisons use repeated matched runs and show the spread. Check that a faster shortcut completes equivalent work before calling the difference savings. Reject a speedup that skips work, weakens checks or mishandles failures.

Lead with the best three supported opportunities or fewer. Rank by recurring impact, downside, confidence and effort. Count a shared cause once. Show who waits or what breaks, frequency, measured baseline, potential gain, risk, smallest next step and how to prevent recurrence. Label estimates, local results and shipped changes separately. Link proof and summarize covered, skipped and blocked projects and topics. If nothing holds up, say so.
