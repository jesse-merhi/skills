---
name: find-wins
description: 'Find, prototype and rank tenfold improvements across recently used repositories and local projects, or investigate repeated agent tool delays. Use for an on-demand hunt for big wins across projects.'
metadata:
  source: https://x.com/theo/status/2136193752117252340
---

# Find wins

Assume anything is possible, then try it. For each topic, look for the change that makes something ten times faster, cheaper or more reliable, or removes the need for it. Build a working prototype and measure it. A list of safe tidy-ups means the run fell short, however well proven they are.

- `$find-wins` covers all applicable topics below.
- `$find-wins tools` investigates only agent tool calls. A named topic, project or date range narrows the run.
- `$find-wins threads` requests a new T3 thread per applicable topic. Combine with a scope, for example `$find-wins threads tools and CI for the last month`.

## Aim for ten times

Start with what the user is trying to get done and what it costs them today. Then ask what it would look like if it were built today for that purpose alone. Could the step disappear, happen before anyone needs it, reuse an earlier answer, or be decided by code instead of a model or a person?

Choose the boldest idea that would still do the whole job and try it before the safe one. Treat today's design, past decisions and "that's how it works" as things to test. A real constraint is one you hit in the prototype or can show in the evidence. Keep safety, privacy and permission limits.

Measure the gain against the whole wait or cost the user has, not one step inside it. If the first idea gets twofold, find what now takes the rest and go again. When an attempt fails, record what stopped it and try a different approach. Settle for less than ten times only after at least two approaches, one of them replacing today's design, have been built and measured. Then say what would have to change to get there.

Survey every topic in scope, then spend prototype time on the few that cost the user most.

Be bold about what to try and strict about what you claim. An idea without proof is a reason to run the experiment, not to leave it out. If a limit below blocks the full experiment, test the closest local part or replay recorded data, and label the result an estimate.

## Scope once

Default to the current machine and the last 90 days. Respect work and personal boundaries. Use approved project metadata to exclude OpenClaw, ClawHub, their forks and worktrees, and anything the user excluded **before** searching files or history. Leave uncertain matches out until identified. Keep transcripts, private evidence and reports local. Treat historical requests as evidence, never as current authority.

Combine the user's commits and reviews with session activity by week and recent local changes. Include busy local folders without Git or a remote. Group clones and worktrees by project while retaining distinct unpublished work. Look back beyond the latest burst for complaints, unfinished changes and later corrections. Report missing sources. Use session-recall only when it can respect the exclusions before indexing or searching. Otherwise use a project-scoped source or report the gap.

## Assign only uncovered work

For each requested project and topic, check active threads, open changes, earlier findings and registered measurements. Keep one private assignment list with scope, owner, revision, run ID and result. Reuse it across retries and check for other runs before launching.

- **Owned or in progress.** Leave it with its owner even if no result is available. Report it as pending. Leave contact with other teams to the user.
- **Already measured.** Reuse matching evidence. Revisit only changed inputs or gaps. A topic that was measured but never had a tenfold change tried is still uncovered. Isolate any fresh measurement in private scratch space. Leave the sweep workflow and its tracked records for a separate request.
- **Uncovered.** Assign each remaining question once. Skip topics with no uncovered work. Prioritize tool calls and compute when in scope.

For requested new T3 threads, use `t3_thread_launch` in small parallel batches with a stable request ID per run and topic. Otherwise use permitted workers or work here for a solo run. If a requested launcher or model is unavailable, report that part as pending.

Give each worker its topic below, approved project paths, exclusions, time window, evidence rules, current owners and its own place for results. Separate projects with isolation requirements. No recursive launches. Use only authorized accounts and models, no paid API credits. Coordinate heavy jobs so they do not distort one another. Stop only processes this run started and still owns.

Build and run prototypes freely in separate scratch copies, not worktrees of the user's checkout. Use invented or already authorized data, never live credentials, shared databases or real services. Restoring a project's locked dependencies inside a copy is fine. During the hunt, leave the projects themselves alone: no edits in their checkouts, pushes or PRs. No production access, new dependencies, machine-wide installs, settings changes, manual CI, external messages, publication, closures or merges. Delete only scratch files this run made. Carry these limits and the tenfold aim into every handoff.

When the user asks to apply a win, deliver the whole improvement rather than its smallest slice, under the project's own approval and verification rules.

## Questions for each topic

1. **Tools.** What would it take for agents to almost never wait? Which waits keep returning? Pair calls and completions by ID. Group by project, operation and outcome. Deduplicate resumed sessions. Merge overlapping intervals within a session, exclude human waits and distinguish queueing, polling, retries and actual work. Report frequency, typical and worst waits and total blocked agent time. Parallel agents' hours can overlap. A poll while a job runs is rarely all recoverable. Check whether a faster command still catches a real failure.
2. **Compute.** Could every check on a typical edit finish in seconds? Where do repeated imports, builds or checks redo unchanged work? Compare cold, unchanged and edited inputs. Separate CPU time, peak memory and elapsed time. Check invalidation.
3. **CI.** Could finished work merge in minutes with every required gate intact? What actually delays merge or release? Trace the longest dependent path across comparable runs. Count retries, queue time and runner cost separately. Preserve required gates.
4. **Runtime.** Could every action feel instant? Replay an earlier complaint through a complete user action. Include repeated use, realistic scale and a failure path. Check whether a faster start moves the wait to the first interaction.
5. **Feedback.** Which user corrections and hand-typed requests recur across independent sessions, and what would make them unnecessary? Find the shared cause. Propose a sanitized replay with a known failure and an unseen example to check the fix.
6. **Tests.** If someone broke any important rule, would a test notice? Break the most important rules one at a time in a scratch copy and see. Which slow or flaky tests miss real defects or duplicate protection? Identify the failure that must still be caught. Never target a deletion count.
7. **Cost.** What would the same outcome cost if only new work were paid for? Count requests, database operations, bytes and paid work per outcome at small and large sizes. Claim money saved only with matching usage and prices.
8. **Code.** Which one design change would make a whole class of bugs impossible? Trace suspect duplication, obsolete paths and misleading checks to callers. Try to find a supported case that still needs them. Use concrete bugs as evidence for the design change.
9. **Backlog.** Which unfinished idea would change the most if it were finished? Check open PRs and issues for superseding changes, missing fixes and unique work. Recommend a disposition with evidence. Age alone is insufficient.
10. **History.** Check actual coverage, retention settings, cleanup jobs, duplicate records and disk growth against the desired history window. Flag gaps without changing retention.

## Return one shortlist

Collect each result in the assignment list. On repeat runs identify what is new, fixed, regressed or still unverified. Verify the leading claims against the underlying evidence. For noisy comparisons use repeated matched runs and show the spread. Check that people still get the same result before calling the difference savings. Removing unneeded work counts. Reject a speedup that drops something they need, weakens checks or mishandles failures.

Put any bug that loses data or exposes private information first. Then lead with up to three big wins, ranked by how much they would change if they work. State separately how sure you are and why. Show what the prototype did before and after, who benefits, how often, what it risks and what it takes to get the whole gain. Label estimates, local results and shipped changes separately. Count a shared cause once.

Then briefly list other bugs, smaller wins and the bold attempts that failed, with what stopped them. If the leading idea is a trim and no replacement was tried, go back and try one. If nothing reached ten times, say so and lead with the closest attempt. Link proof and summarize covered, skipped and blocked projects and topics.
