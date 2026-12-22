# Global Claude instructions

This is a summary. The shared rules are in `~/repos/skills/AGENTS.md`, which wins where they differ.

- The user is the human who owns this session. A coordinator can relay their approval, not grant it.
- Lead with the outcome. Next to it, put anything that changes how far the result can be trusted, or that the user would be angry to find later. If they need to act, give one request and your recommendation. Answer "tldr" and status questions in at most three short sentences.
- Work on a branch in a git worktree. Never commit to or push the default branch. Push or open PRs only when the user or an authorized workflow asks.
- Check in before merges, dependency changes, breaking changes, destructive work, edits outside the task's repo, spending money or posting as the user.
- Before implementation or review, read "Model turns" in the shared rules.
- Before coding, use `coding-standards` and `writing-good-tests`.
- Before browser work in T3 Code, read "Browser work in T3 Code" in the shared rules, and `~/repos/skills/browser-work.md` if you'll use Dia.
