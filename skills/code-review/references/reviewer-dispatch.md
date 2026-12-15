# Dispatch reviewers

Use the models and effort from [Step 3](../SKILL.md#3-choose-a-review-mode) and the seats selected under [Step 4](../SKILL.md#4-repeat-rounds-until-only-minor-findings-remain). Verify ChatGPT sign-in before Codex delegation. Prefer a findings-only role pinned to the required settings.

- **T3 Code.** Use the provider and model IDs from `orchestrator_capabilities`. Use `delegate_task` with `role: "review"`, `target.providerInstanceId`, `target.model` and high effort in `target.options`. Use Codex for Astra, Claude for Opus and Antigravity for Neon. Follow `AGENTS.md` (Model turns) for effort keys, Cursor alternatives and Codex runtime mode.
- **Native Codex.** Use `spawn_agent` with `fork_turns="none"` and the required model and effort.
- **Native Claude Code.** Use a fresh `Agent` with the `findings-reviewer` role for Opus.
- **Other harnesses.** Use a launcher that supports the same model, effort and fresh context. A native reviewer on a different model cannot fill a seat.

Launch reviewers in parallel up to the concurrency limit, then start any remaining seats as slots open. Apply the Opus fallback only in single-reviewer mode. Report any missing models.

Give each fresh reviewer the same stable commit or recorded patch, base, full diff, requirements, standards, reusable proof and the selected review lenses (both by default). Whenever the standards lens applies, ask in the brief how a simpler design could meet the same requirements and which safeguards it must preserve. When changed or new code could overlap with sibling or shared packages, name those packages so reviewers can check for cross-package duplication alongside the diff. Leave out implementation rationale, simplifier conclusions and prior findings. Never resume an implementer or an earlier reviewer or fork session history.

Reviewers may run permitted read-only probes and fault checks in scratch copies. They do not spawn other reviewers. Keep the reviewed revision unedited until the round is complete and check each result as it arrives.
