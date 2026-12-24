---
name: writing-for-agents
description: 'Use before creating or editing AGENTS.md, CLAUDE.md or any skill.'
metadata:
  source: https://github.com/mattpocock/skills
  source-path: skills/productivity/writing-for-agents
  source-revision: abeeaf95660ba9e8b7c753eb38f441ca707a8823
  sources: |
    - Informed by [pstack evaluation guidance](https://github.com/cursor/plugins/blob/792440e8a560a4a3f63748cdee70491ecd412982/pstack/skills/poteto-mode/playbooks/eval.md) — independent tasks, withheld criteria and artifact-based assessment.
---

# Writing for agents

Start from the current prompt and the task it needs to solve. Preserve the user's settled decisions and deliberate edits.

Define success, its evidence and the decisions reserved for the user.

## Say what you want, not how to do it

State the outcome, the limits and what the agent couldn't know. Leave the method to the agent. For each line ask: would a capable agent get this right without it? If so, cut it.

Keep a line that records:

- a decision or preference of the user's, such as which model does which work
- an approval, safety or privacy boundary
- a fact that is hard to discover, such as an exact command, a broken tool or a known trap
- an order, format or completion check that something else depends on
- a correction for a mistake agents have actually made; check the history before cutting a line that looks odd

Cut steps the agent would choose anyway, instructions the host or command help already gives, lists of things to consider, and rules that slow every task to prevent a rare failure.

For example, "Delegate every edit, including one-word typos" becomes "Delegate long or parallel work. Make small edits yourself."

## Write plainly

Use ordinary words and concrete actions. Introduce unfamiliar steps before referring to them.

Let the name and description explain the purpose and triggers. Start the body with useful guidance. Use numbered stages when order matters and examples when they clarify a decision. Keep templates flexible unless an interface requires exact structure. Write paragraphs without manual line wrapping.

For example: "Explain what changed, why it matters, and show the result." Caption proof with what happened before and what happens now, not just "base" and "PR."

## Give each instruction one home

Read applicable skills and scoped AGENTS.md or CLAUDE.md instructions. Consult linked documents when they govern the current decision. Resolve routine choices from evidence and contradictions at their owner; preserve decisions reserved for the user.

Link another owner's instruction where it applies; do not repeat its rules. Put guardrails beside the actions they govern. Keep short, routinely needed guidance inline. Route distinct workflows and substantial examples to references, saying when to read them. A separate skill needs a distinct job.

Record verified external origins, paths and known revisions in frontmatter metadata. Keep operational links in the body.

## Let tools handle mechanics

Show runnable commands by their installed names; leave options to command help. Use existing tools before building helpers. Put detection, routing, counters, scoring, limits and supported settings in scripts or configuration; keep prose for decisions and non-obvious context.

Describe the normal path before troubleshooting. Retain checks that prove the result or protect safety.

## Maintain the skill

Preserve invocation policy unless the user requests a change. Keep descriptions short and specific to the triggering action and artifact. Codex explicit-only skills use `policy.allow_implicit_invocation: false` in `agents/openai.yaml`; model-invoked skills omit it.

Keep every-turn skills in one file and `SKILL.md` within 500 lines. References may link only to their own `SKILL.md` among files under `skills/`, never to other references.

Keep edits in scope. Installation and model switching follow repository `INSTALL.md` and README; prompt edits authorize neither.

## Write for the consuming models

For shared instructions such as AGENTS.md or CLAUDE.md, use only the named target models' guides; otherwise stay model-neutral. These files need no variants.

For skill changes, edit `BASE.md` first, then make the same change in every variant under `variants/`, adapting it with each model's guide: [GPT-6](references/gpt-6.md), [Fable](references/claude-fable-5.1.md) or [Opus](references/claude-opus-5.5.md). Read [variants.md](references/variants.md) before changing variants or adding a model.

## Exercise changed instructions

Validate skill instructions through independent agent exercises and review, not deterministic tests of prose, headings, links or wording. Keep deterministic tests for executable scripts and machine-readable contracts. Don't write tests for linters; `validate:effect` runs them on this repository.

Give a fresh agent an ordinary task without revealing the measured behavior. For comparisons, hold the task, tools and configured effort constant. A coordinator exercise alone cannot establish how an implementation worker responds. Judge the result against criteria recorded beforehand. Read [exercises.md](references/exercises.md) before running or comparing exercises.
