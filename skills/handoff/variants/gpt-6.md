---
name: handoff
description: 'Transfer the current work to a fresh full agent session, placing related work beside the current session and unrelated asides separately.'
metadata:
  sources: |
    - adapted from [skills/productivity/handoff](https://github.com/mattpocock/skills/tree/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/productivity/handoff) — recorded upstream review.
---

# Handoff

## Brief

Save a self-contained brief in the OS temporary directory covering:

- Objective, current state, paths, unfinished changes and next actions.
- Decisions, attempted approaches, failures/resolutions, proof and relevant PR/Obsidian links.
- User instructions, constraints, preferences and remaining authority, preserving later corrections and exact names, commands and errors.
- Pending decisions: observed problem, consequences, alternatives and recommendation.
- Owned runtimes (devices, servers, bundlers, stacks), identifiers, ownership evidence, state, stop instructions/failures and manual-testing needs.
- Owned PR watches and schedules, including their identities.

Write for a successor who cannot see this conversation. Link artifacts, omit secrets and give conclusions with their evidence. Distinguish rejected approaches from work still pending. Carry the PR/review plan without copying its workflow or asking for settled approval. Keep runtimes running for continuations and unrelated asides; the final task owner releases them through [cleanup](../cleanup/SKILL.md).

State in brief and launch prompt: parent and new session communicate only when explicitly requested, within that scope; both report to the user.

## Launch and confirm

Launch a full interactive session, not a subagent, ACPX or background agent. Preserve the intended checkout, dirty changes, base revision and requested settings; stop parent implementation before sharing its checkout. Verify an uncertain launch before retrying. Choose the launcher by destination app, not model provider.

**T3:** `t3_thread_launch` binds `workspaceStrategy` at launch: `existing_worktree` for a continuation or `worktree` with the intended `baseRef` for new work. Inherit unspecified project, model and modes subject to `AGENTS.md` (`Model turns`) rules for effort and fast mode; pass `runtimeMode: "auto"` when launching Codex from a `full-access` thread (omit otherwise). Pass the brief and objective in `message`. In chat, use the `link` it returns verbatim.

Watches and schedules don't move automatically: transfer owned monitoring once the destination owns the work, preserve stopped schedules and remove the old watch. Authorized archival follows [cleanup](../cleanup/SKILL.md#archive-the-session), retaining the continuation's runtimes.

**Codex/Claude app or CLI:** run `detect-handoff-surface`; use `--destination codex-app|claude-app|codex-cli|claude-cli` for an explicit destination. Default to `continuation`; use `--relationship aside` for unrelated work. Let the detector choose placement. For Codex, read [launch settings](references/codex-settings.md). Run the selected command/native tool; fork only for needed raw history.

Follow preparation with [wait-efficiently](../wait-efficiently/SKILL.md) and confirm one session started. If the destination lacks a supported launcher, retain the brief and report the gap. In chat, lead with whether the new session started. Then link the brief, link or locate any launched session (such as its tmux pane) and give the worktree.
