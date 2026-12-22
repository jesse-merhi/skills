# Browser guide

Read this before using Dia, or before browser work in Claude Code outside T3 Code. "Browser work in T3 Code" in [`AGENTS.md`](AGENTS.md#browser-work-in-t3-code) decides which browser to use and when to pause for the user.

## Connect to Dia

Prefer the active provider's browser extension when its tools are available in this session. If it isn't available, use the `dia` MCP tools. If a site asks for browser permission, ask the user to click Allow, then retry.

Open a new Dia tab and leave the user's other tabs alone. If no route works, report what failed and why. Keep the task in Dia and that profile.

### Claude

Use `mcp__chrome__*` under T3 and `mcp__claude-in-chrome__*` elsewhere. Read `anthropic-skills:chrome-browser` before the first extension call. See [setup](claude/README.md#claude-extension-under-t3).

### Codex

Try Codex's own browser integration first. If it reports "The browser access host is unavailable" or can't find Dia, try the bundled extension through `mcp__node_repl__js` before `dia` MCP. Read `/Applications/ChatGPT.app/Contents/Resources/plugins/openai-bundled/plugins/chrome/skills/control-chrome/SKILL.md` for setup and operation. Reuse the connection and stay in Dia.

In that bundled client, Dia can appear as `Chrome`. Check `agent.browsers.list()` and the parent app of `ChatGPT for Chrome` on macOS. Use `agent.browsers.get("chrome")` for Dia only when there is one Chrome extension connection and Dia owns the sole helper. If it's ambiguous, use `dia` MCP instead of guessing.

### `dia` MCP

Dia asks the user to approve each new connection. Keep one server for the session. Don't restart it, run a second one or reconnect per task.

## Sign in

Choose Google sign-in when offered. Use the user's signed-in work Google account if offered, otherwise their already signed-in personal Gmail.

## Claude Code outside T3 Code

Use Claude Chrome for websites, signed-in state, screenshots and browser validation. The [sign-in choice](#sign-in) above applies. The UI implementer follows `frontend-ui-validation`, and reviewers and proof-pack authors reuse its evidence.
