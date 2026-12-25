# Exercising instructions

Use this when running or comparing agent exercises for changed instructions from [writing-for-agents](../SKILL.md).

Before an exercise, record realistic task inputs, the intended result, success criteria and failure checks. Keep the criteria fixed while judging; record later corrections separately. Give an ordinary task request without revealing the measured behavior or grading criteria. Exercise rules that run against a model's defaults. For example, give it a one-line bug fix to see whether it keeps that off Sonnet and Sol.

## Test whether the lesson transfers

Replaying the failure can confirm a repair. Changing names while keeping the same clues and proposed solution can still reward memorization.

For a rule meant to generalize, set aside a task from another context that turns on the same decision. Pair it with a plausible case where the familiar action would be wrong or unnecessary. Give the agent the evidence a user would have, leaving the diagnosis and choice to it.

For example, after an agent summed overlapping time entries, try a booking report that asks how long a room was occupied. Then ask for total staff hours at the same event. Overlapping minutes count once for the room and once per person for payroll.

Judge the decision and its consequences. Count unnecessary work and lost behavior against the change, even if the response repeats the rule. Once a case has shaped the wording, keep it for regression checks and use a fresh case to assess transfer.

## Run and assess the exercise

Use a fresh agent in an isolated workspace with normal task context, tools and the authored skill. Existing model and permission policy still applies.

Judge the resulting files, interface or command output. Use the exercise's own tool calls and transcript to verify which instruction files and references the candidate actually opened. Check claims against that record and the result. Record missing tools, transcripts and model coverage as limits.

For comparisons, keep inputs, model settings and tools equivalent. Use the effort configured for the role. When testing a shared prompt, name the models and settings you actually exercised. Give an independent reviewer the criteria and outputs without author, model or revision labels; retain their mapping separately. Inspect the outputs yourself and resolve disagreements from evidence. One run can expose a failure or demonstrate the requested result. Claims of general improvement need repeated matched trials.
