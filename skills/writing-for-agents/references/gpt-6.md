# Writing prompts for GPT-6

Use [OpenAI’s GPT-6.3 Astra prompting guidance](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.3-astra#gpt-6.3-astra-prompting-best-practices), reviewed 2026-12-12. Astra, Sol and Luna share the GPT-6 skill prompts. The applicable `AGENTS.md` and role configuration own model selection, effort and permissions.

## Start with the current prompt

Identify the task where the prompt falls short. Try removing one broad formatting, coding or design instruction at a time. Keep what a caller, reader or product relies on, including required output fields, exact commands, repository conventions, accessibility and proof. A one-line status request needs no closing checklist. A handoff still needs enough context for someone else to resume.

Compare the same task before and after at the effort used for that role. Hold tools, inputs and permissions constant. Check the result against criteria set in advance, including what the agent must leave alone. If another model shares the prompt, check that its workflow still makes sense. Report untested combinations.

## Give the agent a decision it can check

- Identify the outcome and the evidence that would settle it. For a bug, name the affected caller and observed failure. Treat a suggested cause as a hypothesis. If challenged, check the evidence, correct mistakes and explain why a sound conclusion still holds.
- Allow another in-scope approach when a method fails. Preserve the requested result and ask before replacing it. Finish work that can proceed independently and explain the specific gap. Keep assessment, approval and publication boundaries intact.
- For long tasks, tell the agent which discoveries or decisions are worth surfacing and when. Follow the host’s update cadence. Silent waits need no repeated status messages.

## Write for the destination

Name the reader and what they need to decide or do. Separate background notes from material the recipient should see. Keep the facts, qualifications and requested voice. Preserve wording outside a requested edit. A final answer should make sense without the progress messages.

For motion, describe the action and what should remain stable throughout it. Specify a renderer only when the project requires one. Review the rendered sequence between poses or UI states. For example, when a card slides out of a stack, check that the next card stays still until the outgoing card clears it. A final screenshot alone cannot settle that question.
