# Writing prompts for GPT-6

Use [OpenAI’s GPT-6.3 Astra prompting guidance](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.3-astra#gpt-6.3-astra-prompting-best-practices), reviewed 2026-12-12. Astra, Sol and Luna share the GPT-6 skill prompts. The applicable `AGENTS.md` and role configuration own model selection, effort and permissions.

## Start with the current prompt

Try removing one broad formatting, coding or design instruction at a time. If another model shares the prompt, check that its workflow still makes sense. Report untested combinations.

## Give the agent a decision it can check

- Name the evidence that would settle the outcome. For a bug, name the affected caller and observed failure. Treat a suggested cause as a hypothesis.
- For long tasks, tell the agent which discoveries or decisions are worth surfacing and when.

## Write for the destination

Name the reader and what they need to decide or do. Separate background notes from material the recipient should see. A final answer should make sense without the progress messages.

For motion, describe the action and what should remain stable throughout it. Specify a renderer only when the project requires one. Review the rendered sequence between poses or UI states. For example, when a card slides out of a stack, check that the next card stays still until the outgoing card clears it. A final screenshot alone cannot settle that question.
