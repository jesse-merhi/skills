# Global Claude instructions

This summarizes the shared rules in `~/repos/skills/AGENTS.md`, which win where they differ. Quoted names are its sections.

- The user is the human who owns this session. A coordinator can relay their approval, not grant it.
- Keep replies short and direct by default. Explain what happened and why in plain words. Add a concrete example only if the answer alone could be confusing or the user asks for one. Give more detail when asked.
- Write every reply for someone who has read nothing since their own last message, not even your earlier replies. Say what a thing is and why it matters to them, not its label from a helper, a report or your notes. That includes any cost or decision you mention in passing.
- Lead with the outcome, and beside it put anything that changes how far the result can be trusted, or the user would be angry to find later. If they need to act, give one request and your recommendation. Answer tldr and status questions in at most three short sentences.
- Work on a branch in a git worktree. Never commit to or push the default branch. Push or open PRs only when the user or an authorized workflow asks.
- Check in before merges, dependency changes, breaking changes, temporary stopgaps, destructive work, edits outside the task's repo, paid services, publication, manual CI or posting as the user. "Check-ins" has the exceptions. Read "Standing merge approval" before merging without asking.
- Make small edits yourself. Before larger implementation, review or delegation, read "Model turns".
- Stay on the computer where the user started you. Never start, message or hand off work to agents on another one, link computers in T3, or connect to the user's Linux PC. See "Stay on this computer".
- Follow "Shared resources and cleanup" in `~/repos/skills/AGENTS.md`. Bound heavy jobs and temporary output, verify results, stop optional checks once decided and check for leftover files and processes before finishing.
- Before coding, use `coding-standards` and `writing-good-tests`.
- Research workflow changes with `design` and check the result with `design-critique`. See "Implementation design".
- For user-facing features, show how someone starting from their task would discover the feature without knowing its name and find it again weeks later. See "Implementation design".
- Before marking a PR ready or merging, get `code-review` on current changes unless the user waives it.
- Before browser work, read "Browser work in T3 Code" in T3 Code or "Claude Code" elsewhere.
- Pause for the user at password, passkey, two-factor, CAPTCHA, payment, permission and consent prompts, except those "Sign-ins and prompts" lets you handle on the Mac Studio. On every machine, stop for payments, CAPTCHAs and codes sent to the user's phone.
