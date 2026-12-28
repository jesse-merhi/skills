# Dispatch reviewers and advisers

Read `AGENTS.md` (`Model turns`) for the models, and use the mode and effort from [Step 3](../SKILL.md#3-choose-a-review-mode) and the seats selected under [Step 4](../SKILL.md#4-repeat-rounds-until-only-minor-findings-remain). Verify ChatGPT sign-in before Codex delegation, and ask the user before using an API key.

Choose the role by the job. Both need a fresh, read-only session:

- **Reviews** use the `findings-reviewer` role or profile with a findings-only brief.
- **Advice**, from the council or a single oracle, uses the `oracle` role. Give each adviser the same neutral question, evidence and constraints. Ask for the strongest case for and against, simpler alternatives including doing nothing, a recommendation and what would change it. Never give an adviser the `findings-reviewer` role or a findings-only brief.

Then launch it:

- **T3 Code.** Get the provider and model IDs and the parent `runtimeMode` from `orchestrator_capabilities`. Use `delegate_task` with `role: "review"` for reviews, `"research"` for advice or investigation, or `"test"` for validation. Set `target.providerInstanceId`, `target.model` and the effort from `AGENTS.md` (Model turns) in `target.options`. Reviews and advice use `high`. Routine Astra and Opus investigation and validation use `medium`:
  - **Astra:** the Codex provider with `reasoningEffort`. Pass `runtimeMode: "auto"` only when the parent is `full-access`. Omit it for every other provider.
  - **Opus:** the Claude provider with `effort`. The Cursor fallback also uses `effort`.
  - **Neon:** the Antigravity provider with its thinking level. The Cursor fallback uses `reasoning_effort`.
- **Native Codex.** For Astra, use `spawn_agent` with `fork_turns="none"` and `agent_type="findings_reviewer"` for reviews or `agent_type="oracle"` for advice. The orchestration profile registers both. Without it, set the required model and effort and put the role's duties in the brief.
- **Native Claude Code, Opus.** Use a fresh `Agent` with `subagent_type: "findings-reviewer"` for reviews or `subagent_type: "oracle"` for advice. If the role isn't installed, put its duties in the brief and verify the launcher can select the table's Opus model at high.
- **Native Claude Code or Gemini CLI, Astra.** When allowed, verify ChatGPT sign-in and pipe the brief to one of these commands. Reviews need the installed reviewer profile. The `oracle` role has no standalone profile, so start an advice brief with the `developer_instructions` from `~/repos/skills/codex/orchestration/oracle.toml`.

  ```sh
  # Review
  env -u CODEX_API_KEY -u OPENAI_API_KEY codex exec --profile findings-reviewer \
    -m gpt-6.3-astra -c 'model_reasoning_effort="high"' -s read-only -
  # Advice
  env -u CODEX_API_KEY -u OPENAI_API_KEY codex exec \
    -m gpt-6.3-astra -c 'model_reasoning_effort="high"' \
    -c memories.use_memories=false -c memories.generate_memories=false \
    -c memories.dedicated_tools=false -s read-only -
  ```
- **Other harnesses.** Use a launcher that supports the same model, effort and fresh context. A native reviewer on a different model cannot fill a seat.

Launch reviewers in parallel. Apply the single-reviewer fallback only in single-reviewer mode. Report any missing models.

Give each fresh reviewer the same stable commit or recorded patch, base, full diff, requirements, standards, reusable proof and the selected review lenses (both by default). Whenever the standards lens applies, ask in the brief how a simpler design could meet the same requirements and which safeguards it must preserve. When changed or new code could overlap with sibling or shared packages, name those packages so reviewers can check for cross-package duplication alongside the diff. Leave out implementation rationale, simplifier conclusions and prior findings. Never resume an implementer or an earlier reviewer or fork session history.

Reviewers may run permitted read-only probes and fault checks in scratch copies. They do not spawn other reviewers. Keep the reviewed revision unedited until the round is complete.
