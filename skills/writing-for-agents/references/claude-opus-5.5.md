# Claude Opus 5.5 and 5.6 writing guidance

Official guide: [Prompting Claude Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5). Claude Code usage: [Getting the most out of Opus 5.5](https://claude.dev/blog/getting-the-most-out-of-opus-5-5/).

Reviewed: 2026-12-22.

Keep the existing Opus 5.5 prompts for 5.6. Apply the following advice from [Prompting Claude Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6) only when an exercise shows the behavior.

Anthropic wrote that page's prompt additions for applications that call the API directly. It says of Claude Code: "you don't need to add this page's prompts to Claude Code itself."

- If non-coding research reads too much, ask for narrow searches and small tool outputs. Anthropic advises against adding this instruction to coding prompts.
- If Opus checks in too often, specify which actions need approval. If it treats another agent's warning as a rule, ask it to verify the warning. Anthropic says its own text for reducing check-ins "made the model less likely to follow some system prompt and tool instructions", so before using it, exercise a case where the model must stop.
- If slow tests or builds delay the work, run independent parts concurrently and keep every required check.
- If terse writing omits details from the only record, ask for a complete account. Remove older rules that sacrifice grammar for brevity.
- If Opus slightly exceeds a strict word limit, ask it to aim for about 70% of the limit. For edits to the user's own text or a form entry, ask it to stay just under.
- If visuals are too simple, describe the polish the result needs.
- If tools start before a required plan, ask for the plan before the first tool call.

## Shared guidance

Opus variants began as Opus 5 prompts, which Anthropic calls a reasonable starting point for Opus 5.5. The Opus 5.5 guide no longer describes the behavior behind their compensations (scope bounding, delegation caps, document-length limits and narration limits). Remove one when it duplicates a rule owned elsewhere or an exercise shows it is unnecessary; keep it where it states the skill's own contract. Make targeted changes when the workflow or observed behavior needs them:

- Remove instructions to think carefully, step by step, harder or less. Thinking is always on and effort sets its depth. Remove ritual steps that are not completion criteria, such as scratchpads and verify-twice rules. Keep reproduction, regression tests, rendered proof, ownership checks and required review passes.
- Request decisions, evidence and concise explanations, never a transcript of private reasoning; Opus can refuse such requests as reasoning extraction. Allow agents to revise conclusions when later evidence warrants it.
- Define what done means and name the stops the workflow wants. Opus follows instructions that name the unwanted ones: a summary that announces the next step without taking it, an offer to continue, choices that do not block the work, or pausing at a milestone to report. `AGENTS.md` owns the general rule; keep deliberate human decision points.
- Say when updates are wanted, such as a line before starting and a short recap at the end. Add narration or length limits only where an exercise shows padding. If updates are missing, check the harness's display of thinking blocks before adding prompt text.
- On loosely specified work, name the sources, files or connected apps to read before acting; Opus tends to start quickly.
- During review, collect every genuine scoped candidate before a separate actionability decision. This repository's review workflow depends on that separation; it does not require another worker or review round.
- For frontend or visual design, name the specific default patterns to avoid rather than asking for a less generic look, then check which styles the first result used in their place and add unwanted ones to the list. Reassess visual-reading scaffolding through an exercise before removing it; keep image tools, required rendered proof and access boundaries.
- Keep literal boundaries for diagnosis-only work, publication, destructive changes and user-owned decisions. General prompting advice never expands those permissions.

Use specific edits to the skill's workflow, not a shared generic prefix on an otherwise untouched prompt. Do not change model effort or tool contracts as a side effect of editing instructions.

For harness integrations, consult the [Opus 5.5 migration guide](https://platform.claude.com/docs/en/models/opus-5-5/migration-guide) or the [Opus 5.6 migration guide](https://platform.claude.com/docs/en/models/opus-5-6/migration-guide). Thinking is always adaptive and new evaluations can start at the default medium effort; neither fact overrides the task's configured effort. API compatibility and progress rendering belong to the harness, not to every skill prompt.
