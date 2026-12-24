---
name: grilling
description: 'Stress-test a plan, decision, or idea through relentless questions, optionally grounded in code, docs and Obsidian notes.'
metadata:
  sources: |
    - adapted from [skills/productivity/grilling](https://github.com/mattpocock/skills/tree/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/productivity/grilling) — recorded upstream review.
---

# Grilling

Map the full decision tree. Investigate facts yourself. The user decides scope, behavior, meaningful trade-offs, and irreversible or user-facing choices. Use evidence and repository conventions to settle routine, reversible implementation details.

1. In each round, ask all questions that need the user's judgment and have settled prerequisites. Leave dependent questions for later rounds.
2. Establish blocking facts in the background with `Agent` and `subagent_type: "investigator"`, batching independent fact-finding, and continue with questions that do not depend on them. If unavailable, report it and investigate locally.
3. Recommend an answer for each question and phrase it so “yes” accepts your recommendation. Use a horizontal rule between questions:

   ```markdown
   ❓ **Q1**. **<question title>**: <question body and choices, worded so "yes" accepts the recommendation>

   ➡️ <recommended answer>

   ---

   ❓ **Q2**. **<question title>**: <question body and choices, worded so "yes" accepts the recommendation>

   ➡️ <recommended answer>
   ```

4. Wait for answers, update the tree, and repeat until you've visited every branch and the user has settled all their decisions.
5. Summarize the shared understanding, including routine choices and their assumptions. Ask the user to confirm it before acting.

Keep recommendations short. Report facts when they change a question or recommendation, not as a research log.

## Ground it in project evidence

When the plan touches a repository or notes, ground the questions in current evidence before asking, without reopening settled decisions:

```sh
skill-collect-context --repo <checkout> --query "<topic>"
```

The read-only helper finds documents, code and configured Obsidian notes. If vault access fails, use an available connector or disclose the gap. The helper needs a Git checkout with at least one commit. For a notes-only plan or a new repository, read the files or notes directly.

Check factual premises against code. If the evidence contradicts a proposal, explain the consequence. Use concrete scenarios and settle the acceptance criteria and first useful delivery slice. For UI plans, also settle design direction, important states and viewports, and rendered proof. Divide a plan only when one session is impractical.

Return the tightened plan, gaps and next questions with the inspected paths and the claims or contradictions they support. Use [ADR guidance](references/adr-format.md) to decide whether to offer an ADR and to write one after acceptance.
