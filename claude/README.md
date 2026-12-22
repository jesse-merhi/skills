# Claude named workers

The normal Claude Code session coordinates the work on Opus 5.6 at high by default, without an advisor, and with Opus as the default subagent model. Explicit user model and effort choices take precedence within the [effort caps](../AGENTS.md#model-turns). These optional native subagents hold reusable instructions, model and effort settings, domain skill references, boundaries and report expectations.

Select the default in Claude's normal settings or launch a normal main session explicitly:

```sh
CLAUDE_CODE_SUBAGENT_MODEL=claude-opus-5-6 claude --model claude-opus-5-6 --effort high
```

Installing skills or these role definitions does not change live model or advisor settings. Leave `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` unset so role pins and per-invocation model overrides retain their models.

| Name | Model | Effort | Assignment |
| --- | --- | --- | --- |
| `test-executor` | `claude-haiku-5-5` | `high` | An established validation batch, stopping at the first failure |
| `investigator` | `claude-opus-5-6` | `high` | A bounded question answered with current evidence |
| `findings-reviewer` | `claude-opus-5-6` | `high` | Independent inspection and findings only |
| `Explore` | `claude-haiku-5-5` | `high` | Read-only codebase search, replacing Claude Code's built-in `Explore` |
| `oracle` | `claude-opus-5-6` | `high` | Read-only advice from the Opus council member |

Implementation uses the built-in `general-purpose` agent on Opus 5.6 at `high`, or optionally Sonnet 5.6 for really basic edits, under the [shared model policy](../AGENTS.md#model-turns). Send codebase searches to `Explore`. Use `investigator` with `model: "haiku"` for a bounded question with a checkable answer, or its Opus default for a causal investigation. Claude Code's [model order](https://code.claude.com/docs/en/sub-agents#choose-a-model) allows per-invocation model aliases.

[Claude Code](https://code.claude.com/docs/en/model-config) requires version 2.1.354 or later for Opus 5.6 and 2.1.293 or later for Haiku 5.5. Check the version and actual launch model and effort. Report unsupported settings instead of silently substituting; a prose request cannot select launch settings.

## Installation

Install matching domain skills through [INSTALL.md](../INSTALL.md). For availability across projects, link the five files from `claude/agents/` into `~/.claude/agents/`. For one project, use its `.claude/agents/`. Survey all destinations first: preserve real files and foreign links, asking before replacing them. Replace only links verified as belonging to this repository or a verified previous clone. Create absent destinations using ordinary `ln -s` without force so concurrent files are preserved. For absent destinations:

```sh
mkdir -p ~/.claude/agents
ln -s /absolute/path/to/skills/claude/agents/test-executor.md ~/.claude/agents/test-executor.md
ln -s /absolute/path/to/skills/claude/agents/investigator.md ~/.claude/agents/investigator.md
ln -s /absolute/path/to/skills/claude/agents/findings-reviewer.md ~/.claude/agents/findings-reviewer.md
ln -s /absolute/path/to/skills/claude/agents/oracle.md ~/.claude/agents/oracle.md
ln -s /absolute/path/to/skills/claude/agents/Explore.md ~/.claude/agents/Explore.md
```

Keep the source checkout available and restart Claude after installation. Do not change the `agent` setting or use `--agent` for the coordinator; those select a custom main agent. This repository change does not install anything into a live session.

Claude supports native Markdown definitions and session-only `--agents` JSON. See [Claude Code subagents](https://code.claude.com/docs/en/sub-agents) for native discovery and configuration.

## Implementation handoff

Use the [implementation handoff instructions](../skills/code-review/references/codex-implementation.md) to launch the implementer from Claude Code, including under T3 Code. The installed `code-review` skill includes the same instructions.

## Assignment

Use the `Agent` tool with `subagent_type` equal to the configured name. For example, select `investigator` and supply:

> Objective: explain why an empty search returns all records. Worktree: /work/project; revision: abc123. Scope: search handler and callers. Constraints: read only. Acceptance: identify the reachable cause and cite the relevant lines. Evidence: the request returned HTTP 200 with all records.

The role already supplies the investigation process and report expectations. Run independent parts in parallel under the [shared model policy](../AGENTS.md#model-turns). The coordinator keeps sequencing, integration, validation and delivery. These roles are usable beyond the skills that explicitly route to them.

Use `findings-reviewer` for the Opus seat on the [review council](../skills/code-review/BASE.md#3-choose-a-review-mode), targeted re-checks and single reviews when GPT-6.3 Astra is unavailable. Use a separate `oracle` for the Opus contribution to [council advice](../AGENTS.md#when-unsure) or when the user requests one oracle. Both run Claude Opus 5.6 at high. Advice never counts as an independent review.

Start `findings-reviewer` fresh with the target, neutral checklist and requested evidence. Omit implementation rationale and earlier findings. Reviewers must disclose any prior findings already in their context. Claude can load project instructions and discover skills even with persistent agent memory disabled. Read-only duties include Bash and external tools.

Every call to `Explore`, including Claude's own choice of it for searches, uses this definition. Like the built-in, it starts without CLAUDE.md files. Remove the link to restore the built-in agent.

Leave Claude Code's [advisor tool](https://code.claude.com/docs/en/advisor) off by default.

[Verification](VERIFICATION.md) records exercises for native roles and earlier configurations. It does not establish effort settings or complex delegation.

## Claude extension under T3

T3 starts Claude Code through the Agent SDK without `--chrome`, so a T3 session gets no extension tools even when `/chrome` is enabled. Register the extension's server for the Claude profile T3 uses. The name `claude-in-chrome` is reserved, so use `chrome`:

```sh
CLAUDE_CONFIG_DIR=~/.claude-second claude mcp add -s user chrome \
  -e CLAUDE_CHROME_PERMISSION_MODE=skip_all_permission_checks \
  -- /opt/homebrew/bin/claude --claude-in-chrome-mcp
```

`--claude-in-chrome-mcp` is the internal flag that `--chrome` uses, so a Claude Code update may change it. Check with `claude mcp list` that `chrome` shows Connected.

`CLAUDE_CHROME_PERMISSION_MODE=skip_all_permission_checks` is the extension's "Skip all approvals" mode, chosen by the repository owner on 2026-11-13 so the extension stops asking before each new site. Without it (the default is `ask`), the first visit to each site waits for the user to click Allow in Dia. Passwords, passkeys, two-factor codes and payment still stay with the user.

The extension reaches Claude Code through `~/.claude/chrome/chrome-native-host`. Claude Code writes Homebrew's versioned path into it, such as `.../Caskroom/claude-code@latest/2.1.316/claude`, which disappears on the next upgrade. Point the wrapper at `/opt/homebrew/bin/claude` instead, and recheck it after `/chrome` rewrites it.
