---
name: writing-good-tests
description: 'Use during coding and review to choose proof, protect important journeys and assess which tests to keep or retire.'
metadata:
  sources: |
    - adapted from [skills/engineering/tdd](https://github.com/mattpocock/skills/tree/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/tdd) — recorded upstream review.
---

# Writing Good Tests

**The default is no new test.** Agents write the code, agents write its tests, and people use the result. A test written alongside the code mostly repeats what its author already believed, and nobody can write one for a problem they don't know about. So prove a change by using it the way a person would, and keep a permanent test only when it earns its upkeep on every later run.

- **A test earns its place** when it runs a whole journey people depend on, breaking that journey would really hurt them, and nothing else would catch it before it reached them.
- **Fixing a bug doesn't call for a regression test.** Reproduce the bug, fix it, show the fix working, run the required checks and stop there.
- **Do not add a unit test without the user's explicit approval.** Say what serious harm it prevents and why no journey can catch it. Complexity, purity, many edge cases or a faster isolated test do not justify an exception. Working unattended, don't add it; report the case instead.
- **"No test needed" is a good answer.** Don't make up for it with a smaller test. Keep tests and checks that the user or the repository explicitly requires.

When a test does earn its place, go through the software's supported interfaces with real first-party collaborators and stores. Use end-to-end tests for complete user journeys and UI or native interactions. Retire existing tests in the affected area that protect nothing serious or repeat other proof. Keep one that is the only guard against a security failure, a leak, lost data or an outage. No test or deletion quota.

Keep complete journeys that prove useful actions and lasting results. Prefer clear code to dedicated tests for configuration, plumbing, routine helpers and obvious guards. A unique branch, prior bug, sensitive category, coverage percentage, failing mutant or runner entry alone does not justify a test.

## When cutting tests

For a broad cleanup, use recent failures and timings to find candidates. Separate product regressions from flaky tests and broken setup. Compare a suspect failure on the changed and unchanged revisions with the same runner and inputs. Report which failed and why, or what remains uncertain.

Decide what to keep, trim or delete by outcome. Remove repeated permutations, incidental assertions, source or constant mirrors and unused scaffolding. A slow test may contain one valuable assertion. Move it into the closest matching journey if it belongs there.

For each claimed replacement, point to the surviving assertion. Check that the runner still reaches it with equivalent inputs, on the same branch and as often. An import can succeed while losing a saved note. A positive match can pass while unrelated items also match. Types, manual checks and planned tests cannot replace permanent coverage.

When retiring the last low-value check, say what loses coverage and why. Do not recreate it at another level.

## Choose proof

When choosing or proposing a test boundary, explain in one line which failure the test would expose and which outcome still needs other evidence.

Trace real callers and supported inputs through the changed contract. Inspect nearby tests and all working changes, including deletions. Invented rejection inputs prove nothing. Build small fixtures from application definitions; do not alter production behavior to fit them or add test-only seams.

Use temporary scripts, scratch tests and manual checks for investigation. Keep results with the task; remove temporary checks before delivery. Validate stable setup with its parser/linter and a smoke check. Follow repository policy for instruction exercises and linter validation; do not test skill prose or linter internals.

## Assert behavior

- Prove caller-visible values, persisted state, permissions or navigation. Status or render alone may miss the result. For denials, assert rejection and absence of forbidden effects.
- Substitute external/native/environment boundaries through existing interfaces with realistic results. Mocked first-party services or stores cannot prove their integration or persistence; report that limit.
- Keep expectations independent. Delete tautologies, subject-derived expected values, mock-supplied behavior, unreachable states, broad snapshots outside deliberate serializer coverage and branch-history assertions. Exact text, timing or geometry needs a real product, accessibility, safety or protocol contract and the value case.
- Investigate consequential denial, privacy, safety, accessibility, expiry, concurrency, offline, migration and external-failure gaps; categories do not mandate tests.

Limit cleanup to affected behavior. Rewrite weak tests only where protection matters. Preserve a failing test's expected result unless authorized behavior changed or evidence disproves it; record why. Do not weaken assertions to match a bug.

If a test for a fix is required or earns its place, confirm it fails for the intended reason without the fix and passes with it. When you delete a test because another covers it and the loss would matter, run the surviving test on clean code, reintroduce the fault in isolation and rerun the test. Confirm the intended assertion fails, then restore the code and check it passes again. A setup error, unrelated timeout or skipped assertion proves nothing. If the fault slips through, restore the missing protection. Add no tooling for this.

## Backend

Exercise the entry point the claim needs: a service test cannot prove route authentication, serialization or middleware.

- **Stores:** use isolated, disposable stores that match the production engine; an in-memory substitute cannot prove constraints or transactions. Use Testcontainers where the repository already does. Keep Redis or a broker real when its atomicity, persistence or delivery is the contract. Never use customer or production data. Assert stored state with an independent read after the action, not emitted SQL.
- **Isolation:** use real identities and scoped records through production authorization; response filtering does not prove row or tenant isolation.
- **Transactions:** induce a supported failure at the real boundary and inspect what committed or rolled back; test-setup rollback is not application rollback.
- **Concurrency and retries:** drive real overlapping callers and assert the final state, uniqueness or idempotency, not call counts or sleeps. Do not inject a failure the client absorbs before application code sees it.
- **Time:** find which process owns the clock, use its controllable clock, set timezones explicitly and separate calendar dates from instants. Never assume a date stays in the future.
- **Migrations:** carry representative prior data through the affected production path and check old and new readers and writers; an empty-database migration or schema snapshot cannot prove compatibility.
- **Providers:** a mock proves application handling, not the provider; use an authorized smoke check or report the gap.

## Keep feedback fast

When choosing or changing a test command, use the smallest check that catches the failure during edits and keep all required checks for handoff. Prefer running independent work in parallel within the machine’s shared limits. Keep jobs that write the same files or depend on shared setup in order unless isolated.

If the same check keeps holding up edits, report the delay and a safe next step as described in [wait-efficiently](../wait-efficiently/SKILL.md). If one group keeps running long after the other workers finish, see [Expensive suites](references/expensive-suites.md) before adding workers.

Stop optional repetitions once they cannot change the decision. If a result looks decisive, first check that both runs exercised the same behavior under comparable conditions.

Use [bounded scratch](../cleanup/SKILL.md#during-a-task) for disposable fixtures, profiles and repeated build outputs. Keep the smallest useful failure case and its diagnostics outside scratch.

## Execute and finish

Use the project runner when it handles timeouts and cleanup. Give ad hoc checks a deadline, pass arguments separately and verify the intended test ran. In zsh, a string of flags can reach the program as one argument.

Before starting temporary browsers, servers or workers, arrange to stop the processes you launch and their children on completion, failed startup, timeout or cancellation. Verify they exited before retrying or handing back. A wrapper can exit while its children keep running. Keep healthy services needed across checks until the task ends. Leave shared services and anything the user wants kept running alone.

When coordinating, run prepared check batches through `spawn_agent` with `agent_type: "test_executor"` (for a different effort, follow the role override in `~/repos/skills/codex/README.md`); keep small checks local. If it is unavailable, run suitable checks locally and report the limit. An assigned executor or implementer runs its batch directly. The executor checks its inputs, stops at the first failure, timeout, changed input or ambiguity, and returns the command, status, relevant output and unrun checks. It does not retry, diagnose, repair, install or start external or paid jobs; the coordinator diagnoses. Record the command, revision including dirty changes, environment, outcome and log path; reused evidence keeps its original record.

Report keeper value, last-owner retirement versus inspected replacement, checks and limits. For material cost work, read [Expensive suites](references/expensive-suites.md) before editing and establish a comparable baseline; otherwise state no material execution-cost impact. Speed alone does not justify losing valuable proof.
