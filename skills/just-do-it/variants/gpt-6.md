---
name: just-do-it
description: 'Finish a proposed change and deliver a reviewed PR ready for the user.'
---

# Just Do It

On explicit invocation, deliver one reviewed PR ready for the user. Inspect the code, PR and evidence. Resume at the first unfinished or invalidated step. Reuse results while their inputs still apply.

## Before publishing

Map draft, synchronize and readiness events to automatic CI and review jobs. Identify local commands, versions, flags and scope selectors, and which checks require the provider or platform. Explicit invocation authorizes these configured automatic jobs, including paid Blacksmith runners even when billing is unclear. Preserve other spending limits.

Before every push or event that starts CI, pass the reproducible checks on the revision being published with CI's configuration and full scope. Stop and diagnose failures. Resolve missing prerequisites or check in with the user about the specific gap before triggering CI. Never suppress checks. Do not dispatch, rerun, re-push or change readiness just to turn unchanged code green.

## Deliver the PR

1. Finish implementation, commit locally and resolve the PR base. Claude and Gemini coordinators follow the [implementation handoff](../code-review/SKILL.md#2-simplify) for every edit and verify the result. Use [frontend-ui-validation](../frontend-ui-validation/SKILL.md) and keep its proof for web or native changes.
2. Use `code-review` to simplify and review the full branch against its base. Reuse a complete review of the current change. Route rechecks through the same round record.
3. Once review and local checks pass, push and create or update the user's draft PR with `pr-proof-pack` for the final diff. For an approved dependent chain, discover `gh stack` commands and preserve each PR's gates.
4. Resolve feedback and conflicts. Recheck affected evidence before each publication. Complete available required checks. For `openclaw/*` targets, follow `code-review`'s explicit ClawSweeper workflow before final CI where possible. Disclose ordering conflicts.
5. Check in under `AGENTS.md` before marking ready. Include the result, PR link, observed problems and CI status. Put key decisions, commands, results, platform gaps and review focus in the PR proof or, if absent or stale, after the decision in chat. Distinguish local coverage from provider-only checks.
6. Mark a draft ready once review, proof, conflict checks and all checks available before readiness pass. If readiness starts CI, proceed and report those checks pending until verified. Diagnose failures and repair confirmed defects. Report final CI status and [release runtimes](#release-runtimes-at-task-completion) at completion.

If blocked, including when review requires a decision, keep the PR in draft. Continue independent work and try other authorized methods. Check in as soon as the user needs to decide. Explain the problem, consequence, remaining work and alternative plainly. Ask before changing the deliverable.

## Release runtimes at task completion

Record the runtimes this task starts and their stop commands. Release them per [cleanup](../cleanup/SKILL.md) only when the whole task is done: implementation, review, required checks and proof. Waiting on CI or review and handing off unfinished work are not completion points. Keep resources the user still needs for manual testing, report what you stopped or retained, and carry ownership and stop instructions into any handoff.

## Permissions

Before writing to GitHub, verify that the active login matches the account the user named for this task. If they named none, use the account they configured for this checkout. Any existing PR for the branch must have the same author. If the intended account is unclear or either check fails, stop and ask the user.

No force-push, merge/automerge or deployment. The only allowed public comment is exactly `/clawsweeper re-review`, when step 4 requires it. List unrelated scope as follow-ups.
