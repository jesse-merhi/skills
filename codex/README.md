# Codex orchestration

Install from a durable clone after `bun ci`, then select the profile for a new session:

```sh
./install-codex-profiles --dry-run
./install-codex-profiles
codex --profile orchestration
```

The profile implements the [shared model policy](../AGENTS.md#model-turns):

| Role | Model | Reasoning |
| --- | --- | --- |
| Coordinator | GPT-6.3 Astra | high |
| `implementer` — implementation, test design and repairs | GPT-6.3 Astra | medium |
| `test_executor` — established validation execution | GPT-6 Luna | high |
| `investigator` — bounded investigation and research | GPT-6 Luna | high |
| `findings_reviewer` — independent findings only | GPT-6.2 Sol | high |
| `oracle` — optional read-only decision advice | GPT-6.2 Astra | high |
| Unnamed child | GPT-6.3 Astra | medium |

At most four child threads run concurrently. Implement directly by default. Delegate only useful independent work; the profile does not launch a fixed agent tree. The coordinator owns integration and verification under `AGENTS.md`. Explicit spawn arguments override unnamed-child defaults, but named roles retain their pinned model and effort. For an approved exception, use an unnamed child with explicit settings or a separately configured role.

Model availability depends on the account and client rollout. These settings select the requested models; they do not grant access. If the launcher cannot use a pinned profile role's model, report that limitation without silently substituting another model. For delegated implementation when GPT-6.3 Astra is unavailable, follow the shared implementer order in [`AGENTS.md` (`Model turns`)](../AGENTS.md#model-turns) (for example, using an unnamed child with explicit settings or implementing directly). See the official [Codex model guidance](https://learn.chatgpt.com/docs/models).

Astra, Sol and Luna share one GPT-6 skill profile. Install it once with `./install-skills --harness codex --model gpt-6`; switching among those models needs no separate skill view. Changing model settings does not refresh copied skills after repository updates. See [INSTALL.md](../INSTALL.md#codex-claude-code-antigravity-gemini-cli-and-cursor) for refresh and root ownership.

The full council needs Codex plus either Cursor or both Claude and Antigravity. Skill availability does not select an execution role or expand its permissions. See the [shared execution policy](../AGENTS.md#model-turns) and [code-review's review modes](../skills/code-review/BASE.md#3-choose-a-review-mode).

For established validation, `writing-good-tests` selects `test_executor` and defines the batch, result record and failure handoff.

`grilling` delegates factual questions. In `code-review`, Codex simplifies directly by default, then selects a single independent reviewer or council to assess standards and correctness. The coordinator keeps sequencing, integration, shared verification and delivery.

On a launcher exposing these roles, set `agent_type="investigator"` or `agent_type="implementer"` on `spawn_agent`. Supply task-specific context, for example:

```text
Objective: establish why empty exports fail.
Worktree/revision: /work/export-fix at <commit>.
Scope: export entry point and its caller; read-only investigation.
Constraints: use local fixtures; no production access.
Acceptance: identify the reachable trigger and expected versus observed result.
Evidence: <local reproduction output and relevant source paths>.
```

The role definition supplies reusable behavior, skill references, boundaries and expected outputs. A task name alone does not select a role. Report missing roles instead of rebuilding their prompts or changing live settings; continue suitable work locally. For a user-selected model exception, use the explicit settings route above rather than pretending a pinned role changed.

Use `findings_reviewer` only for an authorized findings-only review in fresh context, never for a delegated until-clean workflow. Its regular file is `orchestration/findings-reviewer.toml`; the standalone `findings-reviewer.config.toml` profile links to that same definition, including its skill exclusions and memory settings. The named-role loader rejects a file symlink as its final path component, so role paths go through the linked directory. In `code-review`, this role supplies GPT-6.2 Sol at high as the default single reviewer or the Sol seat on the council. When Sol is unavailable, single-reviewer mode falls back to Claude Opus 5.5 at high. For a council, use a launcher that supports each available member at high effort. The coordinator owns the shared round record, integration, repairs and the stop decision.

Use `oracle` when an unresolved decision merits optional Astra advice. Supply one bounded question, the revision, relevant evidence, constraints and the decision the coordinator needs to make. For example: “Does the proposed cache invalidation preserve the caller contract? Compare the supplied alternatives and identify evidence that could change the recommendation.” The oracle reads evidence and returns advice, trade-offs and uncertainty. It cannot edit, run mutating checks, manage repairs, spawn workers, approve or deliver the change. The coordinator evaluates the advice and retains ownership. Consultation adds no mandatory gate and does not replace a required code-review assessment.

`orchestration/oracle.toml` disables memory injection and generation and hides coordination and delivery skills. Its read-only duties also cover shell and external tools; the role inherits session permissions rather than providing a filesystem sandbox.

## What installation changes

The installer creates three links under `CODEX_HOME` (default `~/.codex`): the orchestration profile, the role directory and the existing findings-reviewer profile. It leaves `config.toml`, `agents/`, skills, credentials and permissions alone. The work roles are registered by the selected profile, not globally discovered from `agents/`.

Use `--root <directory>` to install into a different configuration root. Launch Codex with that same `CODEX_HOME`. Repeating installation is a no-op. To move from a verified earlier clone, pass `--previous-source <old-repository-root>`. For an existing previous clone, aliases resolve to its canonical path. If it has been removed, pass the canonical repository path recorded in the installed link target. Other collisions stop installation before links change. See `./install-codex-profiles --help` for options.

The role prompts describe assignments, not filesystem isolation. They inherit the session's permissions. The coordinator's existing developer instructions and global `AGENTS.md` remain in place; install the shared instructions through [INSTALL.md](../INSTALL.md) if they are not already present.

## Harness support

These are native Codex CLI profile and role files. See the official [profile documentation](https://learn.chatgpt.com/docs/config-file/config-advanced#profiles) and [subagent documentation](https://learn.chatgpt.com/docs/agent-configuration/subagents). Project and command-line overrides can supersede a profile.

Follow [wait-efficiently](../skills/wait-efficiently/variants/gpt-6.md#commands-and-agents) for worker reporting and coordinator waits. These profiles configure prompts and models; they do not suspend the coordinator or change active model settings.

The inspected CLI 0.154.0 exposes `turn/completed` and `thread/status/changed`. Desktop `wait_agent` wakes for mailbox messages and completion; `wait_threads` filters commentary and retains result cursors. Neither tool contract guarantees that child completion wakes an ended parent turn.

Full suspension needs host support to retain worker handles and evidence, show routine progress without model generation, and wake the coordinator for completion, failure, decisions or user input. It also needs an exemption from periodic commentary and wait timeouts. These prompts cannot provide that behavior.

OpenClaw's in-chat spawn API does not expose a profile or named-role selector in this environment. Installing these files does not configure those children or give them the reviewer filter. Their launcher must select the model and effort explicitly under the shared policy. No live OpenClaw settings are changed by this installer.

The profile structure was inspired by [donvito/codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator). The settings and prompts here implement this repository's policy; no upstream installer or skill is copied.
