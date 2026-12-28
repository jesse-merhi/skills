---
name: frontend-ui-validation
description: 'Use after changing web or native UI, or when asked to validate it: exercise it, capture screenshots and record layout evidence.'
---

# UI validation

Identify what the user does, what should change and what should stay visible. Check the rendered UI against those expectations. Treat a suggested cause as a hypothesis until the evidence supports it.

## Control spacing

At normal and narrow widths, compare the gap from each changed control’s outer edge to nearby dividers or borders with the usual inset. Check wrapped rows and keyboard focus. Flag cramped gaps even without clipping. Preserve intentional joins.

## Web

Use the repository's normal launch workflow and the session's approved browser tools.

Check relevant loading, empty, error, keyboard, scrolling, and narrow-screen states, the console and any supplied design references. Repair source when authorized, not the temporary DOM. For validation-only work, report evidence and recommended repairs without editing.

## Transitions and intermediate frames

Exercise changed interactions under realistic latency on supported phone and desktop layouts. Include relevant presses, view switches, typing, filtering and warm revisits. Capture video or a frame strip from before input through the response and settling. Inspect intermediate frames for brief jumps, blank flashes between loading steps, empty frames before skeletons, collapsing pickers and flicker on return.

Track the trigger and next target against a fixed landmark. Check whether the original tap point would still hit, even mid-transition. Use hit testing or a safe local action. A locator can follow a moving target and cumulative layout shift can miss jumps after input.

For unexpected movement, record the action, largest displacement and where the target settled. Distinguish estimates from measurements. Use [Design](../design/SKILL.md) for unexpected shifts or content that crowds out an action.

For repeatable URL-state captures, use the Playwright helper only if the project already has Playwright and the harness permits it:

```sh
skill-audit-layout <URL> --state <name>=<URL> --viewport 390x844 --wait-for <ready-selector> --output-dir <new-directory>
```

URL captures alone cannot verify an interaction.

## Native

Follow [Native checks](references/native-expo.md) for the changed native flow.

## Check the decision

For new workflows and substantial interaction or visual changes, replay the decisive task from [design-critique](../design-critique/SKILL.md) in the actual build. Start before the first click. Change one input and check what actually changes downstream, including what another person receives or can see. Check what stays out. Leave, find the result again and try to correct it. Show the interaction in context and flag gaps between prototype and product.

## Keep evidence useful

Record build or revision, local changes, environment, viewport or device, interaction, expected and observed results, and capture paths. Include failures and unavailable checks. When a visual change is subtle, add an annotated before/after image that marks each changed region with a short label. Layout warnings and tests do not prove visual quality. When reporting, embed the screenshots that show the change, paired before and after for changed UI, rather than only listing their paths.

Reuse those evidence paths and coverage notes in downstream tickets, reviews, and proof-pack work.

Before each launch, follow [test process cleanup](../writing-good-tests/SKILL.md#execute-and-finish). Record runtimes you start and their stop commands. Release any previews kept across checks at [task cleanup](../cleanup/SKILL.md).

## References

- [Layout evidence](references/browser-layout-audit.md): Use for the capture helper's output and limitations.
