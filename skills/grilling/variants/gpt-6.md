---
name: grilling
description: 'Stress-test a plan, decision, or idea through relentless questions, optionally grounded in code, docs and Obsidian notes.'
metadata:
  sources: |
    - adapted from [skills/productivity/grilling](https://github.com/mattpocock/skills/tree/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/productivity/grilling) — recorded upstream review.
---

# Grilling

Map the full decision tree. Investigate facts yourself. Leave scope, behavior, meaningful trade-offs, and irreversible or user-facing choices to the user, even when you have a confident recommendation. Resolve routine, reversible implementation details from evidence and repository conventions.

In each round, ask all questions that need the user's judgment and have settled prerequisites. Give a recommendation for each and phrase the question so “yes” accepts it. Leave dependent questions for later rounds. Wait for answers and update the tree after each one.

Use this format, separating questions with a horizontal rule:

```markdown
❓ **Q1**. **<question title>**: <question body and choices, worded so "yes" accepts the recommendation>

➡️ <recommended answer>

---

❓ **Q2**. **<question title>**: <question body and choices, worded so "yes" accepts the recommendation>

➡️ <recommended answer>
```

If an environmental fact blocks a question, send a background subagent to establish it while asking independent questions.

Use `spawn_agent` with `agent_type: "investigator"`. Supply its objective, worktree and revision or source, scope, constraints, acceptance criteria, and evidence. Keep question sequencing and synthesis here. If unavailable, report it and investigate locally.

Once you've visited every branch and the user has settled all their decisions, summarize the shared understanding, including routine choices and their assumptions. Ask the user to confirm it before acting.

## Ground it in project evidence

When the plan touches a repository or notes, ground the questions in current evidence before asking, without reopening settled decisions:

```sh
skill-collect-context --repo <checkout> --query "<topic>"
```

The read-only helper finds the checkout, documents, code and configured Obsidian notes; use `--vault <path>` for another vault or `--limit` for more matches. Read relevant files and supplied notes; paths are not conclusions. If vault access fails, use an available connector or disclose the gap. The helper needs a Git checkout with at least one commit. For a notes-only plan or a new repository, read the files or notes directly.

Check factual premises against code. If the evidence contradicts a proposal, explain the consequence and revise the recommendation as needed. Leave preference decisions with the user. Identify actors, domain terms, state changes, outcomes, invariants, overloaded names and contradictions before asking. Use concrete scenarios to test feasibility, failure cases, surprising dependencies, existing ADRs, vague acceptance criteria and the first useful delivery slice. For UI plans, establish audience, design direction, important states and viewports, and rendered proof. Divide a plan only when one session is impractical.

Return the tightened plan, gaps and next questions with the inspected paths and the claims or contradictions they support. Use [ADR guidance](references/adr-format.md) to decide whether to offer an ADR and to write one after acceptance.
