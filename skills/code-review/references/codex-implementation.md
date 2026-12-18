# Hand off implementation

`AGENTS.md` (`Model turns`) owns delegation exceptions, effort caps, the fast-mode ban and T3 Code provider/option routing. Codex normally edits directly. Claude and Gemini coordinators delegate edits, including tests, documentation and review fixes. Delegate only to GPT-6.3 Astra at `medium` effort. Report the model used or why delegation was unavailable.

Give the implementer the goal, owned files, constraints and acceptance checks. Include relevant shared and sibling packages in scope so the implementer can follow `coding-standards`' `no-redundant-or-duplicated-code` and refactor touched boundaries cleanly. Let it choose the implementation. Inspect the returned diff and independently verify the result. Route further edits through the same implementer while it stays available.

If no implementer can start or the host blocks delegation, do authorized work directly when delegation is optional. If delegation is required, leave the edit pending and explain why. The exception is a small review fix the host explicitly forbids delegating. Apply it directly and disclose it.

## Launch GPT-6.3 Astra

In T3 Code, use a Codex connection verified as signed in with ChatGPT in the provider settings. A display name alone does not verify sign-in. Use `orchestrator_capabilities` for the instance ID, model, effort and parent `runtimeMode`. Call `delegate_task` with `role: "implementation"`, `target.providerInstanceId` set to the verified connection, `target.model: "gpt-6.3-astra"` and `target.options: {reasoningEffort: "medium"}`. Pass `runtimeMode: "auto"` when parent `runtimeMode` is `full-access` (omit otherwise). Follow the launcher's continuation.

Outside T3 Code, use the installed Codex CLI in the assigned worktree. Run `env -u CODEX_API_KEY -u OPENAI_API_KEY codex login status` first and confirm it reports ChatGPT sign-in. Clear both variables for the launch to keep an inherited API key from overriding the saved login. Pass the implementation brief on standard input.

```sh
env -u CODEX_API_KEY -u OPENAI_API_KEY codex exec \
  -m gpt-6.3-astra -c 'model_reasoning_effort="medium"' \
  -c 'model_provider="openai"' -c 'forced_login_method="chatgpt"' \
  -s workspace-write - < task-brief.md
```

If no Codex connection is verified as signed in with ChatGPT, treat delegation as unavailable. Ask the user before using an API-key connection instead.
