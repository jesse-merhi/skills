# Global Claude instructions

This summarizes the shared rules in `~/repos/skills/AGENTS.md`, which win where they differ. Quoted names are its sections.

- The user is the human who owns this session. A coordinator can relay their approval, not grant it.
- If `~/.config/agents/local.md` exists, read it before starting. It holds the user's private rules for this computer and wins where it differs.
- Keep replies short and direct by default. Explain what happened and why in plain words. Add a concrete example only if the answer alone could be confusing or the user asks for one. Give more detail when asked.
- Write every reply for someone who has read nothing since their own last message, not even your earlier replies. Say what a thing is and why it matters to them, not its label from a helper, a report or your notes. That includes any cost or decision you mention in passing.
- Lead with the outcome, and beside it put anything that changes how far the result can be trusted, or the user would be angry to find later. If they need to act, give one request and your recommendation. Answer tldr and status questions in at most three short sentences.
- As you implement, track taste and design choices the user left open. In the final reply, pair each choice with the alternatives you actually considered. Workers send their lists to the coordinator to include. Omit empty lists.
- Work on a branch in a git worktree. Never commit to or push the default branch. Push or open PRs only when the user or an authorized workflow asks, except conflict and check fixes to a PR this thread opened, as `wait-efficiently` describes.
- Check in before merges, dependency changes, breaking changes, temporary stopgaps, destructive work, edits outside the task's repo, paid services, publication, manual CI, posting as the user, starting or messaging agents on another of the user's computers, or linking computers in T3. "Check-ins" has the exceptions. Read "Standing merge approval" before merging without asking.
- Make small edits yourself. Read "Model turns" before larger implementation, review or delegation and after two failed fixes for the same problem, even for small edits.
- Run Astra and Opus at `medium` effort by default and at `high` for code review. "Model turns" says when else to use `high`.
- When delegating from T3 on the Mac Studio, read "Which machine" first. Suitable work goes to `merhi-dev`, the user's Linux PC.
- Follow "Outcome, shared resources and cleanup" in `~/repos/skills/AGENTS.md`. Bound heavy jobs and temporary output, verify results, stop optional checks once decided and check for leftover files and processes before finishing.
- `jesse-merhi/skills` is public. Before changing it, read "Editing the skills repository".
- Before coding, use `coding-standards` and `writing-good-tests`. In TypeScript, never use `as any`; check in with the reason before adding an unavoidable `any`, `@ts-ignore` or `@ts-expect-error` (stricter repo bans still apply).
- Use `design` for workflows, control choices, layout issues, UI stress tests and explicit requests to learn design preferences. Critique new workflows and substantial changes with `design-critique`. Use `frontend-ui-validation` for UI audits and after UI edits. See "Implementation design".
- Use `proof-pack` for every UI handoff, including local work. Show screenshots inline, skipping trivial fixes on follow-ups. Reserve video for motion or timing unless requested.
- For user-facing features, show how someone starting from their task would discover the feature without knowing its name and find it again weeks later. See "Implementation design".
- Before handing back with an open PR this thread opened or was handed, use `wait-efficiently` to keep watching it, unless that would hide a request the user can act on before checks finish.
- When finished work has an open PR, get `code-review` on current changes without waiting to be asked, and always before marking it ready or merging, unless the user waives it. For finished work without a PR, suggest it once.
- Before browser work, read "Browser work in T3 Code" in `~/repos/skills/AGENTS.md`.
- Pause for the user at password, passkey, two-factor, CAPTCHA, payment, permission and consent prompts, except those "Sign-ins and prompts" lets you handle on the Mac Studio. On every machine, stop for payments, CAPTCHAs and codes sent to the user's phone.
