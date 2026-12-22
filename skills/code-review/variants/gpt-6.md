---
name: code-review
description: 'Use when asked to review code or a PR, before marking a PR ready, or to polish UI to a target score.'
metadata:
  source: https://github.com/mattpocock/skills
  source-path: skills/engineering/code-review
  source-revision: abeeaf95660ba9e8b7c753eb38f441ca707a8823
  sources: |
    - Council approach inspired by Theo’s [tstack council](https://github.com/t3dotgg/tstack/blob/1085050f3baed1ac724caa4a8166145fb2ac88af/skills/council/SKILL.md). Adapted with this repository's reviewer lineup and round, evidence and authority rules.
    - UI polish mode informed by Theo’s [Agents Sucked At UI (Until Today)](https://www.youtube.com/watch?v=xq0eB8vxeqk), reviewed 2026-11-13.
---

# Code review

Simplify the change, then have one independent reviewer or a three-model council assess it and any affected UI. Never start a second council through another skill.

## 1. Establish the change

Identify the target and its actual or planned PR base, using a commit's parent only for a single-commit review. Review the whole intended change, preserve unrelated work, and record the base. Derive requirements from the task, docs and callers, stating the inferred contract when there is no spec.

Honor narrower requests and report their limits. Findings-only permits inspection and proposals, not edits. A single-review request runs only that assessment. A request for one lens (such as standards only or correctness only) limits work to that lens. Use the harness's native command for native review. Run [ClawSweeper](references/clawsweeper.md) only when separately requested.

## 2. Simplify

Simplify once after implementation. Keep useful refactors and shared code in scope. Drop unrelated rewrites.

Codex simplifies directly by default. Claude and Gemini coordinators delegate edits. When delegating, follow the [implementation handoff](references/codex-implementation.md) and give each implementer the target, requirements, owned files (including affected sibling and shared packages), repair authority and checks. For native Codex delegation, use the configured `implementer` role with `spawn_agent` when available.

- **Challenge overengineering.** Compare the whole change with the simplest way to meet the requirements. What would break if you removed a layer, derived a value instead of syncing two copies, or used an existing API? Trace options, extension points and fallback paths to real callers or documented needs. Cut machinery that serves only hypothetical uses. Keep boundaries that protect a contract or make the flow easier to follow, even with one caller.
- **Remove waste.** Apply [coding-standards](../coding-standards/SKILL.md) and [writing-good-tests](../writing-good-tests/SKILL.md) to the change and directly affected code, tests and fixtures. Remove accidental generated changes and leftovers from earlier rounds. Check callers before deleting guards, cleanup, error handling, public contracts or tests. Distinguish test consolidation from retirement without replacement.
- **Consolidate duplicated code.** Apply `no-redundant-or-duplicated-code` across the change and overlapping sibling or shared packages.
- **Name things from their uses.** Read definitions and callers together. Prefer `sendNotification` to `executeNotificationDispatch`. Keep meaningful units such as `expiresAtMs` and use domain terms when they are clearer. Update definitions and uses together. Change public contracts only when authorized.
- **Make the flow readable on the first pass.** Keep related work together and trace each branch's result, including fields added, moved or omitted. Extract a function if its name clarifies a step. Keep it inline if the jump makes reading harder. Skip changes based only on taste.
- **Check React prop contracts.** Use [typescript-discipline](../typescript-discipline/SKILL.md#react-prop-contracts) to establish supported caller states before removing optionality or fallbacks.

For findings-only work, propose changes without editing. Otherwise, integrate any delegated patch and resolve verification failures before independent review. Record the concrete before and after, checks and unresolved concerns.

## 3. Choose a review mode

**Choose the review mode without asking.** Honor the user's explicit request. Otherwise, apply the rules below and proceed. State which mode ran in the report.

Read `AGENTS.md` (`Model turns`) for the models. Its table names the single reviewer, that reviewer's fallback and the council members. Use **high** effort for all reviewers and re-checks. Give each reviewer a fresh, independent context for findings only.

- **Single reviewer (default).** Use it for ordinary features, bug fixes, tests, docs, clean rebases and small follow-ups. If the first choice cannot run in a fresh context at high, use the fallback at high.
- **Council.** Launch all three council members when the user asks for a council or any trigger below applies.
  - **High-risk boundary.** The change touches authentication, permissions, security or privacy, billing or payments, database migrations, persisted-data formats, or release or CI deployment pipelines.
  - **Broad structural change.** The change refactors multiple packages or subsystems, or changes a public API or contract.
  - **Substantial UI or UI polish.** The change adds or reworks a user-facing screen, or the user asks to polish or score the UI.
  - **Post-round escalation.** A single-reviewer round raises a severe, disputed or hard-to-diagnose blocker and a council can help verify the fix or settle the finding. Run that council before asking the user to resolve an inconclusive finding under Step 4.

For a new review of a small follow-up or clean rebase after a finished council, apply the triggers to what changed since the council. Verify the rebased diff with whitespace preserved, for example with `git range-diff` or by inspecting conflict hunks. Use `git patch-id --stable` only to match corresponding commits. Review the new revision.

For affected UI, set fixed criteria and gather proof before launch using the [affected UI rules](references/affected-ui.md). When the user asks for polish or names a score, follow [UI polish](references/ui-polish.md).

### Launch independent reviewers

Follow [reviewer dispatch](references/reviewer-dispatch.md) to launch fresh reviewers. Use [wait-efficiently](../wait-efficiently/SKILL.md) for pending results.

Count each selected model once per round, only for a fresh assessment of that revision at high. Disclose context contamination and record missing models with reasons. Never fill a missing council seat with another model. Continue with any qualifying assessments, even one from a council. If none qualify, report the review incomplete and stop.

### Apply both lenses

Each reviewer uses both lenses unless the request narrows the lens, and reports every supported finding, including minor ones.

- **Standards.** Independently apply Step 2’s criteria and linked standards. Test the design for overengineering even when the code is correct and each helper reads well. When changed or new code could overlap with sibling or shared packages, inspect them and flag duplicated or misplaced shared code rather than treating sibling parity as reassurance. Cite relevant standard IDs and exceptions. A maintenance finding shows the code, its current reading or change cost, and a simpler alternative that preserves behavior.
- **Requirements and correctness:** trace real entry points through failure and recovery to the consumer-visible result. Look for missing, incorrect or unrequested behavior. Ask what consequential defect could pass existing tests and what runtime or persisted-state evidence would expose it. Exercise every reader, including tools and UIs, with pre-change state when data formats change. On UI, performance, lazy-loading, caching or query-key changes, check intermediate loading, interaction and revisit frames so lower latency does not introduce layout jumps, blank flashes or disappearing options. Apply typescript-discipline and relevant domain lenses.

Give each finding’s location, evidence and proposed Step 4 severity. For behavior findings, include expected behavior, reachable trigger, likelihood in supported use and consequence. Separate source inspection from executed proof. An empty findings list is valid, but proves no coverage. State confidence in the reviewed revision, why, and what remains unverified. Supported findings take precedence over confidence.

## 4. Repeat rounds until only minor findings remain

Keep one round record across resumes with each reviewed revision, actual models and efforts, findings, confidence, decisions and severities with reasons, fixes and resulting revision. Stop retrying repeated dispatch failures and report the gap.

### Confirm findings and assign severity

Trace each suspected bug through real callers and supported inputs. A type or invented state alone cannot establish reachability. Check counterevidence even when reviewers agree. If the author disputes a finding, check the contested assumption before defending or revising it. Resolve duplicates and disagreements on the evidence, including minority findings. Reopen a rejected finding when new evidence warrants it. Otherwise record the repeated objection and keep the decision.

The coordinator considers reviewer proposals and sets severity for every confirmed finding, including its own. In one sentence, explain the affected flows, impact and frequency in supported use or the concrete maintenance cost, and which blocking criterion applies, if any.

- **Blocking.** The change introduces or exposes wrong output in normal use, lost or corrupted data, a security or permission failure, a broken requirement or contract, or a UI failure that stops or misleads users in the affected journey. Also block substantial waste (including overengineering) or substantial unapproved cross-package duplication when a simpler or shared alternative preserves behavior. Judge overengineering by the extra work to trace or change a real flow. Line count alone proves nothing.
- **Minor.** A supported, non-blocking issue is cosmetic, easily recovered, confined to unusual use or adds a small maintenance cost. Defer it by default with a reason and a revisit trigger. Fix it only if the user requests it, or if the fix is trivial and adds no branching or risk. On its own it does not justify another round.
- **Not actionable.** Reject preferences and checks tooling already settles. Reject a non-blocking finding if its fix adds unrequested behavior or options, or if it has a recoverable consequence and requires several independent unlikely conditions.

Weigh fix complexity against severity. A rare trigger still blocks when its consequence is severe and hard to recover from, such as corrupted persisted data, a security breach or lost user work. Settle unclear triggers from callers, deployment and targeted probes. For a race, timing or ordering finding, show which actors overlap in supported deployments, the interleaving and what breaks. Report other serious defects in affected behavior as non-blocking concerns with evidence.

### Decide whether to repeat

Route authorized fixes and selected UI improvements through Step 2's implementation policy. Verify repaired and preserved behavior and recapture changed UI. A contained fix stays within its finding, preserves other behavior, contracts, persisted data, security and permissions, and passes relevant checks.

- **Diagnose repeated blockers** after two consecutive rounds with blockers in the same mechanism or touched area. Mark the pattern in the round record and stop incremental patching. Identify the cause, what must stay true, how recovery should work and what to test. Choose the simplest in-scope repair. Cut unneeded machinery or redesign once locally, preserving unrelated behavior. Reject unsupported states explicitly at the boundary when needed. If unsure which repair to choose, ask the three council models at high for independent arguments for and against each option, including a simpler fix. Check their evidence before deciding. Keep advice separate from fresh review.
- **Simplify again** when a repair is part of a second or later round of fixes, adds helpers, state or other machinery, or substantially grows the diff. Rerun Step 2 before the next review.
- **Run another round** after edits from repeat simplification, a blocking fix, a selected UI improvement, an uncontained fix, a repair that crosses a new high-risk boundary or subsystem, an unresolved repair dispute in a targeted re-check, or when UI polish still requires a qualifying council scoring round. Fresh reviewers assess the full resulting change under the same criteria.
  - Honor explicit mode requests, including a full council every round. Keep UI polish scoring when applicable. Use its lowest-scorer gate only for score-only visual iterations. Apply the reviewer rules below after a blocking or uncontained code fix, a repair that crosses a new high-risk boundary or subsystem, or an unresolved repair dispute.
  - In single-reviewer mode, keep that mode unless repairs newly cross a Step 3 council trigger or Step 3’s post-round escalation applies.
  - In a council review, return to the full three-model council if repairs cross a new high-risk boundary or subsystem, or on the same revision if a targeted re-check leaves a repair disputed (before asking the user under **Stop and ask the user**). After other blocking or uncontained fixes, use a targeted re-check in Round 2 or later. Re-check with the single reviewer and its fallback. Include the third council member if it raised a confirmed blocker in the previous round. For other round triggers, retain the previous round's mode unless UI polish gating applies.
- **Finish** when the reviewed revision has no blocking findings and no other round trigger applies. Report any contained fixes the coordinator verified by checks after the round.
- **Stop and ask the user** if a repair requires a decision about an explicit requirement, scope or product behavior, or if a blocker survives that cut or simplified redesign. Also ask when missing evidence, tools or authority prevent progress after any applicable escalation. Report the pattern, evidence and decision needed.

## 5. Report and finish

Open the chat report with a plain verdict and any decision the user needs to make. Summarize useful simplifications and concerns that affect their next step.

Review is complete when simplification is done, the reviewed revision has no blocking issues, only contained fixes follow, applicable UI criteria have capture and interaction proof, and required checks pass. UI polish also has its own completion criteria. Report an incomplete result if any condition fails. A stop for non-convergence or missing evidence does not approve the change.

After the verdict, give the final review target, unresolved disagreements and remaining concerns with a compact list from the round record. If it runs long, keep that detail in a local file and link it from chat. When updating the PR is authorized, publish only the relevant findings, their evidence and the remaining risks there. For each round in the local record, give the revision, actual models and efforts, each reviewer's confidence with its evidence and limits, which reviewers were missing and why, which fixes received later review and why another round did or did not run.

Name the final review mode in the round record.

- **Single-reviewer review** when single-reviewer mode ran. Explain any fallback.
- **Full council** when all three members assessed that revision in a council round.
- **Restricted council** when one or two members assessed it in a council round.
- **Full or restricted council with a targeted re-check** when a council review closes on a clean targeted round. Name the council round and whether it was full or restricted. Give the reason each re-check reviewer was selected.

Never carry confidence onto later edits or call unreviewed repairs approved. Leave readiness and the check-in to the caller. Include any [show-video](../show-video/SKILL.md) recording. A clean or findings-only review needs no new one by itself.

