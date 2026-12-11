# Hand off implementation

`AGENTS.md` (`Model turns`) owns delegation exceptions, effort caps, the fast-mode ban and T3 Code provider/option routing. Codex normally edits directly. Claude and Gemini coordinators delegate edits, including tests, documentation and review fixes. When delegating, use `medium` effort and the first available model in this order.

1. GPT-6.3 Astra
2. GPT-6.2 Sol
3. Gemini 4 Neon
4. Claude Opus 5.5
5. GPT-6.2 Astra
6. Claude Sonnet 5.5
7. Claude Fable 5.2

If the launcher, model, account, subscription or spend cap rules one out, move to the next without asking. In the final reply, name the model that did the work and why earlier ones were skipped.

Give the implementer the goal, owned files, constraints and acceptance checks. Include relevant shared and sibling packages in scope so the implementer can follow `coding-standards`' `no-redundant-or-duplicated-code` and refactor touched boundaries cleanly. Let it choose the implementation. Inspect the returned diff and independently verify the result. Route further edits through the same implementer while it stays available.

If no implementer can start or the host blocks delegation, do authorized work directly when delegation is optional. If delegation is required, leave the edit pending and explain why. The exception is a small review fix the host explicitly forbids delegating. Apply it directly and disclose it.

## Codex models: Astra and Sol

In T3 Code, use a Codex connection verified as signed in with ChatGPT in the provider settings. A display name alone does not verify sign-in. Use `orchestrator_capabilities` for the instance ID, model, effort and parent `runtimeMode`. Call `delegate_task` with `role: "implementation"`, `target.providerInstanceId` set to the verified connection, `target.model: "gpt-6.3-astra"` and `target.options: {reasoningEffort: "medium"}`. Pass `runtimeMode: "auto"` when parent `runtimeMode` is `full-access` (omit otherwise). Follow the launcher's continuation.

Outside T3 Code, use the installed Codex CLI in the assigned worktree. Run `env -u CODEX_API_KEY -u OPENAI_API_KEY codex login status` first and confirm it reports ChatGPT sign-in. Clear both variables for the launch to keep an inherited API key from overriding the saved login. Pass the implementation brief on standard input. For either launcher, keep `medium` and substitute `gpt-6.2-sol` or `gpt-6.2-astra` when the fallback order reaches that model.

```sh
env -u CODEX_API_KEY -u OPENAI_API_KEY codex exec \
  -m gpt-6.3-astra -c 'model_reasoning_effort="medium"' \
  -c 'model_provider="openai"' -c 'forced_login_method="chatgpt"' \
  -s workspace-write - < task-brief.md
```

If no Codex connection is verified as signed in with ChatGPT, skip Astra and Sol without asking. Ask Jesse before using an API-key connection instead.

## Other models

In T3 Code, follow `AGENTS.md` (`Model turns`) with `orchestrator_capabilities` and `delegate_task` (`role: "implementation"`) for provider selection (including Antigravity and Cursor fallbacks), effort option names and keeping fast mode off. In Claude Code, use the `Agent` tool with per-invocation `model` (such as `opus` or `sonnet`) and effort when supported by the launcher; if the launcher can't select the model and effort, treat that model as unavailable. Elsewhere, use the harness's own launcher and skip any model whose model and effort it can't select.
