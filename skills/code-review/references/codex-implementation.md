# Hand off implementation

Read `AGENTS.md` (`Model turns`) first. It decides which edits to delegate and to which model, and it owns fallbacks, effort caps and the fast-mode ban. This page owns the launch settings. When `AGENTS.md` calls for `high`, replace `medium` with `high` in the launch settings below. Report the model used, any fallback, or why delegation was unavailable.

Give the implementer the goal, owned files, constraints and acceptance checks. Name the worktree and say that the agent is the implementer and must edit directly without delegating, because it can load the same project instructions as the coordinator. Include relevant shared and sibling packages in scope so the implementer can follow `coding-standards`' `no-redundant-or-duplicated-code` and refactor touched boundaries cleanly. Let it choose the implementation. Inspect the returned diff and independently verify the result. Keep follow-up edits with the same implementer while it stays available, unless they belong to another row or `AGENTS.md` calls for a fresh attempt at `high`. Give a Sonnet or Sol implementer only really basic edits.

For native Codex, use the named `implementer` at `medium` when available. For `high`, follow the unnamed child instructions in `~/repos/skills/codex/README.md` to preserve the implementer’s duties and limits.

If no implementer can start or the host blocks delegation, do authorized work directly when `AGENTS.md` doesn't require delegating it. Otherwise leave it pending and explain why.

## Launch Claude Opus 5.6 from Claude

Call the native `Agent` tool, in T3 Code too, with `subagent_type: "general-purpose"`, `model: "opus"`, `effort: "medium"` and `run_in_background: false`. For a really basic edit, you may use `model: "sonnet"`. Confirm that `opus` resolves to `claude-opus-5-6` or `sonnet` to `claude-sonnet-5-6`. This route needs no Codex sign-in.

## Launch Claude Opus 5.6 from Codex or Gemini

In T3 Code, get the Claude provider instance and its Opus 5.6 model ID from `orchestrator_capabilities`. Call `delegate_task` with `role: "implementation"`, `target.providerInstanceId` and `target.model` set to those values, and `target.options: {effort: "medium"}`. If only Cursor offers Opus, use its provider instance with the same `effort` option. Omit `runtimeMode`.

Outside T3 Code, use the Astra fallback and say so in the report. Codex then follows `AGENTS.md` on whether to delegate, and Gemini uses the next section.

## Launch GPT-6.3 Astra from Claude, Codex or Gemini

For a really basic edit from Codex or Gemini, you may replace `gpt-6.3-astra` with `gpt-6.2-sol` in `target.model` or the CLI `-m` option below. Keep the other settings.

In T3 Code, use a Codex connection verified as signed in with ChatGPT in the provider settings. A display name alone does not verify sign-in. Use `orchestrator_capabilities` for the instance ID, model, effort and parent `runtimeMode`. Call `delegate_task` with `role: "implementation"`, `target.providerInstanceId` set to the verified connection, `target.model: "gpt-6.3-astra"` and `target.options: {reasoningEffort: "medium"}`. Pass `runtimeMode: "auto"` when parent `runtimeMode` is `full-access` (omit otherwise).

Outside T3 Code, use the installed Codex CLI in the assigned worktree. Run `env -u CODEX_API_KEY -u OPENAI_API_KEY codex login status` first and confirm it reports ChatGPT sign-in. Clear both variables for the launch to keep an inherited API key from overriding the saved login. Pass the implementation brief on standard input.

```sh
env -u CODEX_API_KEY -u OPENAI_API_KEY codex exec \
  -m gpt-6.3-astra -c 'model_reasoning_effort="medium"' \
  -c 'model_provider="openai"' -c 'forced_login_method="chatgpt"' \
  -s workspace-write - < task-brief.md
```

If no Codex connection is verified as signed in with ChatGPT, treat this route as unavailable. Ask the user before using an API-key connection instead.
