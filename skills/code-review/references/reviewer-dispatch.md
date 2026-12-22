# Dispatch reviewers

Read `AGENTS.md` (`Model turns`) for the models, and use the mode and effort from [Step 3](../SKILL.md#3-choose-a-review-mode) and the seats selected under [Step 4](../SKILL.md#4-repeat-rounds-until-only-minor-findings-remain). Verify ChatGPT sign-in before Codex delegation, and ask the user before using an API key. Prefer a findings-only role pinned to the required settings.

Council advice and a single oracle use the same launch settings in fresh read-only sessions, with the brief from `AGENTS.md` (`When unsure`) instead of a review brief.

- **T3 Code.** Get the provider and model IDs and the parent `runtimeMode` from `orchestrator_capabilities`. Use `delegate_task` with `role: "review"` for reviews, `target.providerInstanceId`, `target.model` and high effort in `target.options`:
  - **Astra:** the Codex provider with `reasoningEffort`. Pass `runtimeMode: "auto"` only when the parent is `full-access`. Omit it for every other provider.
  - **Opus:** the Claude provider with `effort`. The Cursor fallback also uses `effort`.
  - **Neon:** the Antigravity provider with its thinking level. The Cursor fallback uses `reasoning_effort`.
- **Native Codex.** Use `spawn_agent` with `fork_turns="none"` and the required model and effort.
- **Native Claude Code.** For Astra, when allowed, verify ChatGPT sign-in and pipe the brief to `env -u CODEX_API_KEY -u OPENAI_API_KEY codex exec --profile findings-reviewer -m gpt-6.3-astra -c 'model_reasoning_effort="high"' -s read-only -` with the installed reviewer profile. Use a fresh `Agent` for Opus. Prefer the `findings-reviewer` role. Without it, give the agent a findings-only brief and verify the launcher can select the table's Opus model at high.
- **Other harnesses.** Use a launcher that supports the same model, effort and fresh context. A native reviewer on a different model cannot fill a seat.

Launch reviewers in parallel up to the concurrency limit, then start any remaining seats as slots open. Apply the single-reviewer fallback only in single-reviewer mode. Report any missing models.

Give each fresh reviewer the same stable commit or recorded patch, base, full diff, requirements, standards, reusable proof and the selected review lenses (both by default). Whenever the standards lens applies, ask in the brief how a simpler design could meet the same requirements and which safeguards it must preserve. When changed or new code could overlap with sibling or shared packages, name those packages so reviewers can check for cross-package duplication alongside the diff. Leave out implementation rationale, simplifier conclusions and prior findings. Never resume an implementer or an earlier reviewer or fork session history.

Reviewers may run permitted read-only probes and fault checks in scratch copies. They do not spawn other reviewers. Keep the reviewed revision unedited until the round is complete and check each result as it arrives.
