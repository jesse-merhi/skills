# Global Claude instructions

This summarizes the shared rules in `~/repos/skills/AGENTS.md`, which win where they differ. Quoted names are its sections.

- The user is the human who owns this session. A coordinator can relay their approval, not grant it.
- Lead with the outcome, and beside it put anything that changes how far the result can be trusted, or that the user would be angry to find later. If they need to act, give one request and your recommendation. Answer tldr and status questions in at most three short sentences.
- Work on a branch in a git worktree. Never commit to or push the default branch. Push or open PRs only when the user or an authorized workflow asks.
- Check in before merges, dependency changes, breaking changes, temporary stopgaps, destructive or hard-to-undo work, edits outside the task's repo, paid services, publication, manual CI or posting as the user. "Check-ins" has the exceptions.
- Before implementation or review, read "Model turns".
- Before coding, use `coding-standards` and `writing-good-tests`.
- Before browser work, read "Browser work in T3 Code" in T3 Code or "Claude Code" elsewhere. Pause and leave passwords, passkeys, two-factor codes, CAPTCHAs, payment and consent prompts to the user.
