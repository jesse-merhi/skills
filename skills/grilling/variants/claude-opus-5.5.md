---
name: grilling
description: 'Stress-test a plan, decision, or idea through relentless questions, optionally grounded in code, docs and Obsidian notes.'
metadata:
  sources: |
    - adapted from [skills/productivity/grilling](https://github.com/mattpocock/skills/tree/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/productivity/grilling) — recorded upstream review.
---

# Grilling

Map the full decision tree. Investigate facts yourself. The user decides scope, behavior, meaningful trade-offs, and irreversible or user-facing choices. Resolve routine, reversible implementation details from evidence and repository conventions. The deliverable is the shared understanding, not implementation.

In each round, ask all questions that need the user's judgment and have settled prerequisites. Give a short recommendation for each and phrase the question so “yes” accepts it. Leave dependent questions for later rounds.

```markdown
❓ **Q1**. **<question title>**: <question body and choices, worded so "yes" accepts the recommendation>

➡️ <recommended answer>

---

❓ **Q2**. **<question title>**: <question body and choices, worded so "yes" accepts the recommendation>

➡️ <recommended answer>
```

Wait for answers, update the tree, and repeat. Establish blocking environmental facts in the background with `Agent` and `subagent_type: "investigator"`, and continue with independent questions. If unavailable, report it and investigate locally.

Once you've visited every branch and the user has settled all their decisions, summarize the shared understanding, including routine choices and their assumptions. Ask the user to confirm it, then wait.

## Ground it in project evidence

When the plan touches a repository or notes, ground the questions in current evidence before asking, without reopening settled decisions:

```sh
skill-collect-context --repo <checkout> --query "<topic>"
```

The read-only helper finds documents, code and configured Obsidian notes. If vault access fails, use an available connector or disclose the gap. The helper needs a Git checkout with at least one commit. For a notes-only plan or a new repository, read the files or notes directly.

Check factual premises against code. If the evidence contradicts a proposal, explain the consequence. Use concrete scenarios and settle the acceptance criteria and first useful delivery slice. For UI plans, also settle design direction, important states and viewports, and rendered proof. Divide a plan only when one session is impractical.

Return the tightened plan, gaps and next questions with the inspected paths and the claims or contradictions they support. Use [ADR guidance](references/adr-format.md) to decide whether to offer an ADR and to write one after acceptance.
