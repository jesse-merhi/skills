---
name: just-do-it
description: 'Finish a proposed change and deliver one reviewed PR with passing checks, ready for the user.'
---

# Just Do It

On explicit request, take one change through review and verify CI on the ready PR. Never force-push, merge, enable auto-merge or deploy. List unrelated work as follow-ups.

## 1. Resume from the current change

Inspect the working tree, PR base and head, feedback, review record, proof and checks. Start at the first missing or stale step. After a wait, edit or base change, recheck the diff and inputs. Reuse each result only while it still applies.

Track runtimes you start and how to stop them. Keep them through waits and unfinished handoffs. Pass on ownership and stop commands.

## 2. Finish and review locally

Finish the change and commit locally. Claude and Gemini coordinators use the [implementation handoff](../code-review/SKILL.md#2-simplify) for every edit and verify the result. For web or native UI, use [frontend-ui-validation](../frontend-ui-validation/SKILL.md) and keep its proof.

Use [code-review](../code-review/SKILL.md) to simplify and review the full branch against its base. Keep rechecks in the same round record.

## 3. Publish the draft

Identify which CI and automatic reviews run on draft creation, pushes and readiness. Explicit invocation authorizes those configured jobs, including paid Blacksmith runners even if billing is unclear. Other spending and manual CI still follow `AGENTS.md`.

Before every push or CI trigger, pass all locally reproducible checks on the revision being published. Match CI commands, versions, flags and full scope. Distinguish provider-only and platform-only checks from missing prerequisites. Diagnose failures and resolve gaps or check in before triggering CI. Never suppress checks or dispatch, rerun, push or toggle readiness just to get green results on unchanged code.

Before GitHub writes, verify the active login against the GitHub username the user confirmed for this work. Sign-in alone isn't confirmation. Before pushing to an existing PR or changing its details or readiness, also verify the user authored it. If unclear or mismatched, pause the affected action and ask.

Once review and local checks pass, push the branch, open a draft or update the user's existing PR, then publish [PR proof](../pr-proof-pack/SKILL.md) for the final diff. For an approved dependent stack, inspect `gh stack` help and apply these steps to each PR.

## 4. Verify readiness

Resolve feedback and conflicts. Diagnose CI failures and fix confirmed defects. Repeat affected review and local checks before pushing fixes, then refresh affected proof.

Follow `AGENTS.md` for PR and issue comments. For `openclaw/*` targets, follow the ClawSweeper workflow in `code-review` before final CI where possible. Disclose ordering conflicts.

Confirm review and proof cover the current PR diff, conflicts are resolved and all checks available in draft have passed. Check in under `AGENTS.md` with the result, PR link, findings, fixes and CI status. Separate local results from provider-only checks. Include decisions, commands, results, platform gaps and review focus in the PR proof or in chat if missing or stale.

Recheck the base and head. If either changed, reassess the diff, conflicts and checks. Repeat only the steps whose results no longer apply. Mark the draft ready once all conditions hold. Report checks triggered by readiness as pending until verified. Follow [wait-efficiently](../wait-efficiently/SKILL.md) while checks or reviews are pending and before handing back.

If blocked, leave the PR in draft and continue independent work. When the user needs to decide, explain the impact, remaining work and recommended alternative. Ask before changing the deliverable.

Once implementation, review, proof and required checks are complete, use [cleanup](../cleanup/SKILL.md) only to stop task-owned runtimes. Keep any needed for manual testing. Report the PR link, verified readiness, final CI status and what you stopped or retained.
