# Installation

You are an AI coding agent. The user has cloned this skills repository and
asked you to install it into your harness. Follow these steps in order.

Throughout this file, `REPO` refers to the absolute path of this cloned
repository.

## 1. Identify your harness

Figure out which harness you're running in:

- **Claude Code**: `~/.claude/`, a `skills/` directory,
  `plugins/`
- **Codex CLI**: `~/.codex/`, `config.toml`, a `skills/` directory
- **Antigravity**: the `agy` CLI, Antigravity app, or T3 Code's Antigravity provider
- **Gemini CLI**: the separate `gemini` command and its `~/.gemini/GEMINI.md`
- **Cursor**: the Cursor app, `cursor-agent`, or T3 Code's Cursor provider, with `~/.cursor/`
- **opencode**: `~/.config/opencode/`, `AGENTS.md`, a `skills/` directory
- **Pi**: `~/.pi/agent/`, a `skills/` directory, `settings.json`
- **OpenClaw**: a running Gateway, the matching `openclaw` CLI, and
  `~/.openclaw/openclaw.json`

If you cannot determine the harness with confidence, ask the user before
proceeding.

Resolve the intended model from the user's request or the harness's actual
configuration, not from writing style. GPT-6 Astra, Sol and Luna share the `gpt-6`
skill profile. Claude Opus 5.5 and 5.6 share `claude-opus-5.5` and match exactly without a fallback notice. An unsupported newer model in a known family uses its nearest preceding variant and produces an informational update notice.
Antigravity and Gemini CLI use the shared `gemini` profile, which installs the model-neutral prompts from `BASE.md`.
Cursor runs models from every family and accepts any profile; `--model auto` selects the same model-neutral prompts.
Installation stops on an unknown family or a missing profile prompt.
`--require-exact` also rejects model-version fallback.

GPT-5.6 support is retired. To replace an old GPT-5.6 or per-model GPT-6 view,
run the full installer with `--model gpt-6`, omitting `--skill`. Existing managed
links stay stable while their copied prompts and profile marker are refreshed.
The installer preserves model configuration and saved review history. Subsequent
Astra, Sol and Luna selections use the same profile.

Opus 5 and Claude Fable 5.1/5.2 are also retired. To upgrade a managed view from either, run the full installer with
`--model claude-opus-5-6`, omitting `--skill`. The `opus` alias selects the same
`claude-opus-5.5` profile. Managed links stay stable; model settings remain user-owned.

## 2. Link global instructions

This repo owns the user's global agent instructions:

- `REPO/AGENTS.md` owns all instructions, including explicitly scoped
  harness-specific sections. Edit rules there.
- `REPO/browser-work.md` holds the browser setup and recovery steps that
  `AGENTS.md` points to.
- `REPO/machines.md` covers sending work from the Mac Studio to the Linux PC.
- `REPO/claude/CLAUDE.md` is a short summary of `AGENTS.md` for Claude Code.
- `~/.config/agents/local.md` is optional and never part of this repo. Users can put
  private rules for one computer there. Agents that load `AGENTS.md` or the Claude
  summary read it if it exists. Others, such as Gemini CLI, don't.

Link per harness (replace existing dead symlinks; ask before replacing real
files with local edits):

| Harness | Command |
| --- | --- |
| Codex | `ln -sf REPO/AGENTS.md ~/.codex/AGENTS.md` |
| opencode | `ln -sf REPO/AGENTS.md ~/.config/opencode/AGENTS.md` |

These files point to `~/repos/skills`, the clone location in the README. If `REPO`
is elsewhere, ask the user before linking `~/repos/skills` to it.

### Claude Code global instructions

Claude Code loads `AGENTS.md` only from the project it is working in. Link the
summary so it gets the shared rules everywhere else. Use `CLAUDE_CONFIG_DIR` in
place of `~/.claude` for each separate Claude profile the user wants to include.
Check what is at `~/.claude/CLAUDE.md` first:

- **Nothing, or a symlink to this repo or a verified earlier clone, including a
  broken one:** link it.
- **A real file:** never change, replace or remove it without the user's explicit
  yes. Show them the current file and the proposed result, then wait for the answer.
  - If it holds only this repo's earlier pointers (browser work and `Model turns`),
    propose replacing it with the link.
  - Otherwise, propose keeping all unrelated content and adding one line: "Read
    `~/repos/skills/claude/CLAUDE.md` before starting work." That line replaces this
    repo's earlier pointers if there are any. Add it even if there are none.
  - If the user says no, leave the file as it is and report that Claude won't get the
    shared rules in other projects.
- **Someone else's symlink:** leave it and its target alone. Ask the user where that
  line should go.

```sh
ln -s REPO/claude/CLAUDE.md ~/.claude/CLAUDE.md
```

Remove an old repo-owned symlink with plain `rm` before linking. Also remove
`~/.claude/AGENTS.md` if it is a symlink to this repo or a verified earlier clone.
Preserve real files and foreign links there. Start a new Claude session in an
unrelated project and run `/memory` to confirm the file is loaded.

### Claude Code project instructions

[Claude Code 2.1.277](https://github.com/anthropics/claude-code/releases/tag/v2.1.277)
added project `AGENTS.md` support (not yet on Bedrock, Vertex or Foundry at
release). Check `claude --version` and confirm **Project instructions** appears
in `/config` before relying on it. Some sessions cannot fetch the feature,
including those with telemetry disabled; see [availability](https://code.claude.com/docs/en/memory#when-agentsmd-support-is-unavailable).
When unavailable, report that project instructions cannot load natively.
Preserve the user's telemetry and other settings.

The default loads project `AGENTS.md` files when no `CLAUDE.md`,
`.claude/CLAUDE.md` or `CLAUDE.local.md` exists along the ancestor path to the
working directory. A user-global `~/.claude/CLAUDE.md` does not block that
fallback. Projects with only shared instructions can use `AGENTS.md` alone.

In other projects, Claude gets the [global summary](#claude-code-global-instructions)
instead, which points to `AGENTS.md`. Running `./install-skills` alone does not link it.
See Anthropic's [instruction-loading modes and limitations](https://github.com/anthropics/claude-code/tree/main/mods/agents-md).
Do not change the user's existing mode as part of a skills installation.

### Antigravity and Gemini CLI instructions

For Antigravity, link `~/.gemini/AGENTS.md` to `REPO/AGENTS.md` if the destination
is absent or already points to this repo.

For the separate Gemini CLI, add the following rule directly to its [global context file](https://geminicli.com/docs/cli/gemini-md/), normally `${GEMINI_CLI_HOME:-$HOME}/.gemini/GEMINI.md`. On upgrade, replace this repo's previous handoff, command and council instructions in place. Preserve unrelated context and any custom filename.

> Make small edits yourself. Delegate anything bigger to GPT-6.3 Astra at `medium` through Codex signed in with ChatGPT. Use `high` for reviews, re-checks, the oracle, the council and really difficult problems. If two fixes for the same problem fail at `medium`, give one fresh subagent the evidence and what failed. Set `model_reasoning_effort="high"` for its single attempt. If that fails, stop and tell the user. Claude Opus 5.6 is the first choice for long or hard implementation, performance work, and new screens or visual direction, but this CLI has no supported way to launch it. Give that work to Astra too and report the fallback. Use Astra for UI polish, user-facing copy, reviews and work that needs audio understood. A really basic edit, meaning a text or value swap such as a typo, fixed string or version number, may go to GPT-6.2 Sol (`gpt-6.2-sol`) the same way. Never give Sol a bug fix or logic change, however small. If in doubt, use Astra. Start separate implementers together for independent parts, each with its own files or worktree. Give tightly coupled work to one implementer. Report the model used or the launch failure. If Astra can't launch, leave the delegated work pending and report why. Never substitute another model. Inspect the diff and verify the result yourself. The council is GPT-6.3 Astra, Claude Opus 5.6 and Gemini 4 Neon. A single oracle is Claude Opus 5.6. Report any that can't launch here. When the installed `code-review` skill refers to `AGENTS.md`, read "Model turns" in `~/repos/skills/AGENTS.md` for the model table. To launch reviewers and advisers, follow `~/repos/skills/skills/code-review/references/reviewer-dispatch.md`.

Copy [When unsure](AGENTS.md#when-unsure) and the standalone CLI instructions from the [implementation handoff guide](skills/code-review/references/codex-implementation.md) into the same file. Omit T3 Code launch steps for standalone use. From an unrelated project, run `/memory show` to confirm the handoff, command and council instructions are loaded.

OpenClaw does not receive a global-instructions link from this repo. Skip this
step when installing only into OpenClaw.

## 3. Preserve Claude's normal session

Claude Code uses its normal main session and the instructions described
above, with no advisor. Read [Model turns](AGENTS.md#model-turns) for which model
does which work, the handoff policy and the effort caps. Preserve explicit user
model and effort choices within those caps.
Use the [Claude launch command](claude/README.md)
only when model selection is authorized; skill installation preserves
the currently selected model and advisor.

Install the matching skills without changing unrelated Claude settings or the
selected model. When the user requests named workers, follow [Claude named
workers](claude/README.md) to install the optional native subagent definitions.
These definitions pin their model and effort; a prompt cannot override them.
Do not set a custom main agent.

For upgrades, remove `agent` from `~/.claude/settings.json` only when its value
is exactly `fable-orchestrator`. Within `~/.claude/agents/`, remove
`fable-orchestrator.md`, `codex-reviewer.md`, `opus-worker.md`, and the retired
`implementer.md` only when the stored symlink target is in this repo's
`claude/agents/` or a verified earlier clone. Check targets even when links are broken.
Preserve real files, foreign links, other agent selections, and every other
setting. Skip this step for other harnesses.

### One-hour prompt cache

Every Claude Code install from this repo requires `"promptCacheTtl": "1h"` at the top
level of `settings.json` in `~/.claude`, or in `CLAUDE_CONFIG_DIR` for each separate
profile. Conversations here often pause for more than five minutes while agents and
checks run. With API-key, cloud-provider or usage-credit billing, the default
five-minute cache expires in those gaps and the whole conversation is processed
again at a higher price. One-hour cache writes cost more than five-minute ones, so
short sessions without long pauses can cost more. Subagents keep their own default.
See Anthropic's [cache lifetime guide](https://code.claude.com/docs/en/prompt-caching#choose-the-ttl-yourself).

- **Missing:** add it and keep every other setting.
- **Set to anything else:** ask the user before changing it. Do the same if
  `CLAUDE_CODE_PROMPT_CACHE_TTL=5m` or `FORCE_PROMPT_CACHING_5M=1` is set in the
  environment or the `env` settings, because both override it.
- **Claude Code older than 2.1.242:** it ignores the setting. Tell the user to update.

### No automatic memory

Every Claude Code install from this repo requires `"autoMemoryEnabled": false` in the
same `settings.json` files. Automatic memory saves notes that go stale and loads them
into later sessions. Lasting rules belong in `AGENTS.md` or
`~/.config/agents/local.md`, where the user can review them.

- **Missing:** add it and keep every other setting.
- **Set to `true`:** ask the user before changing it. Do the same if
  `CLAUDE_CODE_DISABLE_AUTO_MEMORY=0` is set in the environment or the `env` settings,
  because it overrides the setting.
- **Notes already saved** in `projects/*/memory/`: leave them. Tell the user they exist
  and delete them only if asked.

### Settings check

Claude installs with `./install-skills`, including `--dry-run`, report a missing or
different `promptCacheTtl` or `autoMemoryEnabled`. They don't check the environment
overrides and never edit `settings.json`.

## 4. Configure Codex interaction

For Codex, enable these features when the installed build lists them:

- `default_mode_request_user_input`: the native structured question UI in
  Default mode.
- `multi_agent_v2`: the current subagent system. Codex marks the older
  `multi_agent` as deprecated. Leave `multi_agent` as it is.
- `secret_auth_storage`: keeps the Codex sign-in in the system keychain
  instead of a plain file.

```sh
codex features list
codex features enable default_mode_request_user_input
codex features enable multi_agent_v2
codex features enable secret_auth_storage
```

If a feature is absent from the list, report that the installed Codex version
does not support it and continue installing the skills. A new Codex task or app
restart may be required before an existing session picks up the change.

Turn off Codex memory for the same reason as [Claude's](#no-automatic-memory). Set
`memories = false` under `[features]` in `${CODEX_HOME:-$HOME/.codex}/config.toml`, and
ask first if it is `true`. Edit the file directly: `codex features disable memories`
writes nothing while memory is off by default and removes an existing `false`, so a
later default could turn it on. Check that the line is in the file; `codex features list`
shows `false` either way.

Link `REPO/codex/findings-reviewer.config.toml` to
`${CODEX_HOME:-$HOME/.codex}/findings-reviewer.config.toml`. Survey the
destination first: replace only a matching repo-owned or dead symlink, ask
before replacing a real file or another owner's link, and preserve unrelated
profiles. Linking this profile must not change the default profile or the user's `config.toml`.

The findings-only preset pins GPT-6.3 Astra at high. Read [Model turns](AGENTS.md#model-turns) for the reviews that use it. Use separate read-only advisers for [unresolved consequential decisions](AGENTS.md#when-unsure). Installing profiles does not select the active model or change live configuration.

The preset uses native profile files and name-based `skills.config` exclusions,
verified with Codex 0.153.1. If the installed build lacks either capability,
report that the preset is unavailable instead of installing a partial filter
or upgrading Codex automatically. Select it only for findings-only sessions:

```sh
codex --profile findings-reviewer review --base main
codex exec --profile findings-reviewer "Inspect this diff and return findings only."
```

The preset also sets `memories.use_memories`, `memories.generate_memories`, and
`memories.dedicated_tools` to false. This prevents
automatic memory injection/generation for these reviewer sessions; it does not
restrict filesystem reads. Always launch a fresh reviewer rather than resume
the implementer's context. App subagent tools that cannot select a profile do
not inherit these controls merely because the file is installed.

The memory controls were exercised with Codex 0.153.1 against a loopback-only
fixture provider: the normal configuration injected a temporary memory marker,
while the reviewer profile omitted it and retained the reviewer instructions.
No real model or user memory was used. `debug prompt-input` alone does not
exercise the memory extension and is not proof of isolation.

Keep coordinators and delegated until-clean workflows on their normal profile.
In-chat spawn tools without a profile-selection parameter retain their normal
skill catalog; do not claim this preset filters those children. The preset
hides named orchestration and delivery skills, while other domain skills
remain discoverable. It does not change tools, approvals, or sandbox permissions,
and is not a security boundary.

For other harnesses, skip this step except [ChatGPT memory and suggestions](#chatgpt-memory-and-suggestions).

### ChatGPT memory and suggestions

Do this for every harness if the user has a ChatGPT account, for the same reason as
[Claude's](#no-automatic-memory).

If the ChatGPT desktop app is installed, set `ambient-suggestions-enabled = false` under
`[desktop]` in `${CODEX_HOME:-$HOME/.codex}/config.toml`. It turns off the suggestions on
the app's home page, which are on by default.

The other switches belong to the account. Turn them off yourself at
`https://chatgpt.com/settings/personalization`, in a browser where the user is signed in
or in the ChatGPT app with computer use: **Enable memory**, **Reference my writing
style**, **Personalized suggestions** and **Reference record history**. A greyed out
switch may be set by the workspace. Leave **Fast answers** alone because it doesn't use
memory. Never use the delete buttons unless asked. If you can't control a signed-in page,
ask the user to do it.

### Optional orchestration profile

When the user requests Codex orchestration, install the repo-owned profiles after the runtime prerequisites in step 5:

```sh
./install-codex-profiles --dry-run
./install-codex-profiles
codex --profile orchestration
```

The command links `orchestration.config.toml`, its `orchestration/` role directory and the existing `findings-reviewer.config.toml`. It preserves `config.toml`, global agents, skills and permissions. Normal sessions do not select these roles; the orchestration profile registers them only when selected. Do not run the command merely to install skills.

Use `--root` for a separate Codex configuration directory. If a destination belongs to a verified earlier clone, use `--previous-source <old-repository-root>` to transfer just those links, including broken links. Local files, directories and foreign links block installation before any profile links change. Use a real directory for the root. Keep the source checkout available; these are links, not copied profiles.

See [Codex orchestration](codex/README.md) for model roles, invocation and harness limits. Installation does not select a profile for an active session or configure OpenClaw's in-chat child launcher.

## 5. Install repo runtime dependencies

Repo-owned TypeScript helpers require Node 24 or newer and the exact Bun
version declared in `package.json`. From `REPO`, run:

```sh
node -e 'if (Number(process.versions.node.split(".")[0]) < 24) process.exit(1)'
bun ci
```

Stop and report the missing prerequisite if either command is unavailable or
fails. Do not substitute a global TypeScript, Effect, or package installation.

## 6. Survey existing skills

Inventory the target skills directory before touching anything:

| Harness | Skills target |
| --- | --- |
| Claude Code | `~/.claude/skills` |
| Codex | `~/.codex/skills` |
| Antigravity, including T3 Code | `~/.gemini/config/skills` |
| Gemini CLI | `${GEMINI_CLI_HOME:-$HOME}/.gemini/skills` |
| Cursor, including T3 Code | `~/.cursor/skills` |
| opencode | `~/.config/opencode/skills` |
| Pi | `~/.pi/agent/skills` |

Classify existing entries:

1. A matching skill from this repo, including a link into this repo's generated
   skill view: safe to replace with a symlink.
2. A third-party skill not in this repo: leave it alone unless `external.md`
   explicitly says to install, update, replace, or remove it.
3. A hand-written local skill not in this repo: ask before touching it.
4. A dead symlink: safe to remove.
5. Obvious junk: ask before deleting.

Skip this step for OpenClaw; its existing skills are inspected after connecting
the repo in step 8.

## 7. Materialize and link model-aware skills

Authoring starts from each skill's `BASE.md`, then adapts it into complete
`variants/<profile>.md` prompts. Identical variants may share a relative symlink;
installation copies the selected text into a regular `SKILL.md`. The Gemini
profile copies `BASE.md` directly.

### Codex, Claude Code, Antigravity, Gemini CLI and Cursor

From `REPO`, use the repository's installer after the prerequisites above:

```sh
./install-skills --harness codex --model gpt-6
./install-skills --harness claude --model opus
./install-skills --harness antigravity --model gemini
./install-skills --harness gemini --model gemini
./install-skills --harness cursor --model auto
```

For Gemini in T3 Code, use the Antigravity command and start a fresh Antigravity
thread after installation. The standalone Gemini CLI uses the Gemini command.
Check skills in the harness's skills list or slash menu.
When using both installs, refresh both from the same checkout. The standalone
Antigravity CLI prioritizes `~/.gemini/antigravity-cli/skills` and
`~/.gemini/skills` over `~/.gemini/config/skills`. Gemini CLI prioritizes
`${GEMINI_CLI_HOME:-$HOME}/.agents/skills` over user skills in `.gemini/skills`.
Use `/skills` in `agy` or `gemini skills list` to check the loaded path.

For Cursor, including council reviewers launched through T3 Code, use `--model auto` unless every Cursor session uses one model family.
Cursor has no global `AGENTS.md` file, so the Cursor install also copies
`REPO/AGENTS.md` into an always-applied rule at
`~/.cursor/plugins/local/jesse-merhi-skills/rules/global-agents.mdc`, which loads in
every project. Rerun the install after changing `AGENTS.md`. Cursor also
loads `~/.claude/skills` and `~/.codex/skills` and doesn't document which copy of
a repeated skill name wins. Check the loaded copies in Cursor's skills settings.
If the Cursor app is installed and its settings offer **Memories**, turn it off with
computer use, or ask the user if you can't, for the same reason as
[Claude's](#no-automatic-memory). If there is no switch, report that Cursor memory
couldn't be confirmed off.

Run the command matching the requested profile. `astra`, `sol`, `luna` and their
full model IDs also select `gpt-6`. For Gemini CLI, `auto`, `pro`, `flash`, and
`flash-lite` also select the shared `gemini` profile.
`--dry-run --json` previews coverage and link changes without writing;
`--require-exact` requires an exact variant for every skill. The command
materializes the view, installs stable per-skill links, and retires only obsolete
links owned by that view. It refuses local-file or foreign-link collisions
before changing installed prompts. Apart from Cursor's rule above, it does not edit
model settings, global instructions, personal agents, authentication, or
third-party skills.

Defaults are `CODEX_HOME` or `~/.codex` for Codex, `CLAUDE_CONFIG_DIR` or
`~/.claude` for Claude, `~/.gemini/config` for Antigravity, `~/.cursor` for
Cursor, and `~/.gemini` for Gemini CLI. If `GEMINI_CLI_HOME` is set, Gemini CLI uses the `.gemini` directory
inside it. Use `--root ABSOLUTE_CONFIG_DIRECTORY` to override the install root
that contains `skills/`. For separate Codex or Claude sessions, launch each with its matching
`CODEX_HOME` or `CLAUDE_CONFIG_DIR`. The installer does not copy credentials or
create an authenticated harness configuration.

Re-run with another model to switch that installation. Sessions using one root
share its files, and prompts already loaded remain in conversation history.
Start a fresh session for a clean switch. There is no automatic model-switch
hook. Re-run after every repository update, even if the model is unchanged.

Fallback notices are deduplicated when `--session ID`, `CODEX_THREAD_ID`, or
`CLAUDE_SESSION_ID` identifies the session. Without a session identifier, each
invocation reports its own fallback; show the user at most once in the current
conversation. To transfer a generated view from another clone, inspect its
`.skill-variant-view.json`, verify the old `sourceRoot`, then pass
`--previous-source OLD_REPO/skills`. Never use that flag to claim an unrelated
directory.

For Claude Code, remove older `SessionStart`, `PostModelSwitch`, or
`PreToolUse` handlers whose command invokes
`materialize-skill-variants.mjs` for this skill collection. They belong to the
retired automatic loader. Preserve unrelated handlers. Continue at step 8;
the manual procedure below is for other link-based harnesses.

### opencode and Pi

For opencode or Pi, keep the target skills directory real
and retain one per-skill symlink. Point those links at a generated view, not at
`REPO/skills` directly. Copy shared references beside the selected prompt so
their backlinks stay inside that model's view. Executable resources remain
linked to the repo so their dependencies resolve.

Choose a view outside the target skills directory:

| Harness | View root |
| --- | --- |
| opencode | `~/.config/opencode/.skill-variants/jesse-merhi-skills` |
| Pi | `~/.pi/agent/.skill-variants/jesse-merhi-skills` |

Build a static view containing the active model's copied `SKILL.md`. Shared
executable resources remain linked to their repository dependency root:

```sh
node REPO/skills/writing-for-agents/scripts/materialize-skill-variants.mjs \
  --source REPO/skills \
  --output VIEW_ROOT \
  --model 'INSTALL_MODEL_ID' \
  --format json
```

`INSTALL_MODEL_ID` is the model identifier resolved in step 1.

Read the JSON result. If `notice` is present and no earlier model-profile
notice appeared in this installation task, show it once and continue. The
materializer refuses to replace an unmarked directory or a view owned by
another repository clone. If this repository moved, read the view's
`.skill-variant-view.json`, verify that `sourceRoot` is the previous clone, and
authorize that exact ownership transfer with `--previous-source OLD_REPO/skills`.

A static view serves one skill profile. Astra, Sol and Luna share the GPT-6 view
and can switch models without reinstalling it. Switching to a different profile
requires rematerialization; concurrent sessions using different profiles need
separate harness roots and views. A static view does not detect model changes.
Rerun the materializer after every pull or other repository update before starting the next session,
even when the selected model is unchanged; copied `SKILL.md` files and linked
resources must come from the same repository revision.

Then:

1. Create the target skills directory if it does not exist.
2. If the target skills directory is a symlink, stop and ask unless it points at
   an old whole-directory install of this repo.
3. Re-scan the target directory after publishing the view. Remove a dead
   symlink only when its stored target is under this exact `VIEW_ROOT`, the
   current `REPO/skills`, or an `OLD_REPO/skills` root explicitly verified
   during ownership transfer. This retires repo-owned skills removed or renamed
   during publication, such as `writing-great-skills` becoming
   `writing-for-agents`, without touching real directories or unrelated links.
4. Discover each immediate skill directory under `VIEW_ROOT`. Read its
   `SKILL.md` frontmatter and stop if two entries have the same `name`.
5. Link `<target>/<name>` to `VIEW_ROOT/<name>`.
   - Replace a link to this repo or this repo's previous generated view.
   - Leave an identical link unchanged.
   - Ask before replacing a real directory with user-authored changes or a
     symlink owned elsewhere.

## 8. Connect a running OpenClaw Gateway

Only run this step when the user asked to install these skills into OpenClaw.
OpenClaw discovers nested `SKILL.md` files from an extra skills directory. Build
the same generated view for OpenClaw's configured model and point OpenClaw at
that view instead of `REPO/skills` so it receives the selected model prompt.

Use the `openclaw` CLI that belongs to the running Gateway. Before changing its
configuration, run:

```sh
openclaw --version
openclaw config validate
openclaw config get skills.load.extraDirs --json
```

If validation fails, stop. The CLI may be older than the Gateway or its config;
do not let a mismatched CLI rewrite that file. A missing
`skills.load.extraDirs` value means an empty array.

Resolve the configured model, then materialize into
`~/.openclaw/.skill-variants/jesse-merhi-skills` with the command from step 7.
Remove the exact current `REPO/skills` entry and an explicitly verified previous
repo skills root from `skills.load.extraDirs`; those are legacy installs of this
collection and would duplicate every skill. Preserve every unrelated entry,
append the absolute view path once, remove exact duplicates, and write the
complete JSON array back with `--strict-json`. For example, when the remaining
array is empty:

```sh
openclaw config set skills.load.extraDirs '["/absolute/path/to/generated/view"]' --strict-json
openclaw config validate
```

Do not use that example unchanged when entries already exist: include them in
the array you write back. Extra directories have the lowest precedence, so a
higher-priority skill with the same name wins. Check and report collisions and
ineligible skills with:

```sh
openclaw skills list --json
openclaw skills check --json
```

Current OpenClaw builds apply `skills.*` configuration without restarting the
Gateway. Start a new OpenClaw session so it receives the updated skill set. If
the CLI explicitly says a restart is required, follow that instruction; for a
managed Gateway, use `openclaw gateway restart`. Re-materialize the view before
starting a session with a different model; OpenClaw has no Claude Code model
switch hook.

## 9. Reconcile third-party skills

Read `external.md`. For each active or retired entry, run only the install or
removal command for the current harness. Skip entries that do not list your
harness and report the skip. Retired entries are intentional cleanup
tombstones: keep processing them on every reinstall so old external copies do
not survive after this repository stops using them.

Do not symlink third-party skills from this repo. Their own installer owns
those files.

## 10. Verify repo-owned CLIs

### Command installation

The installer in step 7 also publishes the explicit public-command
catalog from `skills/writing-for-agents/scripts/install-commands.mjs` to
`~/.local/bin`. It does not scan executable files or publish tests and internal
libraries. No shell configuration is changed. If that directory is not on
`PATH`, the installer reports it; choose an existing PATH directory with
`--bin-dir` or update your environment yourself.

`--root` changes only the harness configuration root. For a completely isolated
installation, supply both directories:

```sh
./install-skills --harness codex --model astra \
  --root /temporary/codex --bin-dir /temporary/bin --dry-run --json
```

JSON output includes `binDir`, the complete resulting `commands` catalog
(`name`, owning `skill`, absolute `target`, and `runtime`), `commandsChanged`,
and `commandsRetired`. A dry run checks collisions and entrypoints without
writing files. Install from a durable repository clone with its dependencies
installed, not a disposable worktree: launchers execute that clone's absolute
entrypoints, preserving arguments, working directory, environment and exit
status. They do not run from a generated model view.

All harness choices share one owner at
`BIN_DIR/.jesse-merhi-skills-commands/manifest.json`. Matching installs are
idempotent and use a shared publication lock. A different clone cannot take
ownership unless a full install explicitly supplies the verified
`--previous-source OLD_REPO/skills`. After a transfer, old-clone installs are
refused rather than silently switching commands back.

Existing unmanaged binaries, directories and foreign or unowned symlinks are
never overwritten, including dead links. A collision stops installation before
prompts change; inspect it and resolve ownership separately. Modified managed
launchers also stop installation. Full installs retire only obsolete aliases
still pointing at this command owner, preserving foreign replacements.
`--skill NAME` updates that skill's aliases while preserving unselected aliases;
it retains the existing requirement for the same installed model and source.
Command or prompt publication failures restore changed aliases and the previous
command catalog. The standalone materializer does not publish PATH commands.

Public aliases:

| Commands | Owning skill / entrypoint |
| --- | --- |
| `skill-audit-layout` | `frontend-ui-validation/scripts/audit-layout.mjs` |
| `skill-cleanup-inventory` | `cleanup/scripts/inventory.mjs` |
| [`skill-scratch`](skills/cleanup/SKILL.md#during-a-task) | `cleanup/scripts/skill-scratch` (Python 3.8+, macOS and Linux. Stopping detached helpers requires `lsof`.) |
| `skill-render-diagram`, `skill-check-rendered-diagram` | `design-technical-diagrams/scripts/render-diagram.mjs`, `check-rendered-diagram.mjs` |
| `codex-handoff-tmux`, `detect-handoff-surface` | `handoff/scripts/<name>` |
| `game-dev` | `game-dev/scripts/game-dev` |
| `quiet-wait`, `estimate-gh-wait` | `wait-efficiently/scripts/<name>` |
| `pr-net-diff`, `github-verify-rendered-proof`, `proof-media` | `proof-pack/scripts/<name>` |
| `proof-publication` | `proof-pack/scripts/proof-publication.mjs` |

### Verify commands

After an authorized installation, verify the PATH aliases rather than resolving a skill directory:

```sh
command -v pr-net-diff quiet-wait
pr-net-diff --help
```

`codex-review` and `review-findings` are retired. An authorized reinstall removes only unchanged aliases managed by this installer; preserve foreign or modified commands. Existing SQLite review databases are historical data and need no migration or deletion. Retire an obsolete `AGENT_REVIEW_FINDINGS_BIN` export when updating its owning configuration.

## 11. Verify

Run:

```sh
./tests/skills-test
bun run validate:effect
```

Report:

- harness detected
- OpenClaw connected or skipped; when connected, report the extra skills root,
  collisions or ineligible skills, and whether a new session or restart is
  required
- Codex Default-mode question UI enabled, unsupported, or skipped
- skills linked
- selected model profile and whether it was an exact match or fallback
- retired Claude Code model-routing hooks removed, absent, or skipped
- Claude Code's one-hour prompt cache already set, added, left at the user's
  choice, or skipped
- Memory and suggestions for each of Claude Code, Codex, ChatGPT and Cursor: already
  off, turned off, left at the user's choice, needs the user, couldn't be confirmed or
  not installed
- existing local skills preserved
- third-party installs run or skipped
- repo runtime dependencies installed
- repo-owned CLIs verified
- test result
