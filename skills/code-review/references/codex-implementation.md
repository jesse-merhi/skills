# Hand off implementation

Read `AGENTS.md` (`Model turns`) first. Its table picks the model by type of work, and it owns fallbacks, delegation exceptions, effort caps and the fast-mode ban. This page owns the launch settings. Find the row for the work, then use the matching launch section below at `high` effort. Codex normally edits directly, except for parallel parts and work the table gives to Opus. Claude and Gemini coordinators delegate every edit, even a one-word typo, including tests, documentation and review fixes. Report the model used, any fallback, or why delegation was unavailable.

Give the implementer the goal, owned files, constraints and acceptance checks. Name the worktree and say that the agent is the implementer and must edit directly without delegating, because it can load the same project instructions as the coordinator. Include relevant shared and sibling packages in scope so the implementer can follow `coding-standards`' `no-redundant-or-duplicated-code` and refactor touched boundaries cleanly. Let it choose the implementation. Inspect the returned diff and independently verify the result. Use several implementers for independent parts, each with its own files or worktree. Route further edits to a part through its implementer while it stays available, unless the new work belongs to another row. Give a Sonnet or Sol implementer only really basic edits.

If the first choice can't start, use the table's fallback. If no implementer can start or the host blocks delegation, do authorized work directly when delegation is optional. If delegation is required, leave the edit pending and explain why. The exception is a small review fix the host explicitly forbids delegating. Apply it directly and disclose it.

## Launch Claude Opus 5.6 from Claude

Call the native `Agent` tool, in T3 Code too, with `subagent_type: "general-purpose"`, `model: "opus"`, `effort: "high"` and `run_in_background: false`. To run several implementers in parallel, put their `Agent` calls in one message. They run concurrently and all return before you continue. For a really basic edit, you may use `model: "sonnet"`. Confirm that `opus` resolves to `claude-opus-5-6` or `sonnet` to `claude-sonnet-5-6`. This route needs no Codex sign-in.

## Launch Claude Opus 5.6 from Codex or Gemini

In T3 Code, get the Claude provider instance and its Opus 5.6 model ID from `orchestrator_capabilities`. Call `delegate_task` with `role: "implementation"`, `target.providerInstanceId` and `target.model` set to those values, and `target.options: {effort: "high"}`. If only Cursor offers Opus, use its provider instance with the same `effort` option. Omit `runtimeMode`. Follow the launcher's continuation.

Outside T3 Code, use the Astra fallback and say so in the report. Codex then edits directly, and Gemini uses the next section.

## Launch GPT-6.3 Astra from Claude, Codex or Gemini

For a really basic edit from Codex or Gemini, you may replace `gpt-6.3-astra` with `gpt-6.2-sol` in `target.model` or the CLI `-m` option below. Keep the other settings.

In T3 Code, use a Codex connection verified as signed in with ChatGPT in the provider settings. A display name alone does not verify sign-in. Use `orchestrator_capabilities` for the instance ID, model, effort and parent `runtimeMode`. Call `delegate_task` with `role: "implementation"`, `target.providerInstanceId` set to the verified connection, `target.model: "gpt-6.3-astra"` and `target.options: {reasoningEffort: "high"}`. Pass `runtimeMode: "auto"` when parent `runtimeMode` is `full-access` (omit otherwise). Follow the launcher's continuation.

Outside T3 Code, use the installed Codex CLI in the assigned worktree. Run `env -u CODEX_API_KEY -u OPENAI_API_KEY codex login status` first and confirm it reports ChatGPT sign-in. Clear both variables for the launch to keep an inherited API key from overriding the saved login. Pass the implementation brief on standard input.

```sh
env -u CODEX_API_KEY -u OPENAI_API_KEY codex exec \
  -m gpt-6.3-astra -c 'model_reasoning_effort="high"' \
  -c 'model_provider="openai"' -c 'forced_login_method="chatgpt"' \
  -s workspace-write - < task-brief.md
```

If no Codex connection is verified as signed in with ChatGPT, treat this route as unavailable. Ask the user before using an API-key connection instead.
