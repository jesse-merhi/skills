---
name: frontend-ui-validation
description: 'Validate web or native UI after edits or during audits. Check control spacing, layout shifts and moving targets in the rendered flow.'
---

# UI validation

Identify what the user does, what should change and what should stay visible. Check the rendered UI against those expectations. Treat a suggested cause as a hypothesis until the evidence supports it. For validation-only work, report evidence and recommended repairs without editing.

## Control spacing

For audits and edits affecting layout, content or control states, inspect the affected area and neighbouring controls at normal and narrow widths. Compare gaps from outer control edges to dividers or borders with the usual inset. Try the longest credible content, wrapped rows and keyboard focus. Flag cramped gaps even without clipping. Preserve intentional joins.

On a phone, compare button heights, internal padding and space to nearby borders. Keep familiar actions concise and icon buttons clearly named for assistive technology. Tap near the facing edges of neighbouring controls to check that each activates only its own action.

## Collections that can grow

In the rendered UI, including prototypes, repeat the main task with a few items and a realistically busy set. Use about 200 varied records when plausible, keeping normal page sizes. On a narrow screen, can someone find the right item among similar matches deep in a list and act without scanning every row? In queues and dashboards, check that routine items cannot bury urgent work or push other tasks out of reach. Report the volume tried and where the task slowed or failed.

At phone width, check the table against its container. Keep the outer margin of a grouping card, let rows reach its inner edges and keep text comfortably inset. Check that compact rows remain easy to tap.

For paginated lists, use at least two pages of data. With normal page sizes, filter before paging or scrolling for a unique match beyond the initial results. Verify only that record appears. Clear the filter and check the full set returns. For numbered pages, also confirm page two differs, then change the filter there and verify results restart on page one.

## Transitions and intermediate frames

Exercise the affected flow under realistic latency on supported phone and desktop layouts. Include relevant presses, view switches, typing, filtering and warm revisits. For transitions, reported jumps or dynamic changes to labels, counts, loading states or layout, capture video or a frame strip from the initial state through settling. Inspect intermediate frames for brief jumps, blank flashes between loading steps, empty frames before skeletons, collapsing pickers and flicker on return.

Track the trigger and next target against a fixed landmark, even if they settle back. Allow intended movement. Could a tap aimed at the next control’s original position miss or hit a different action mid-transition? Use hit testing or a safe local action. A locator can follow a moving target and cumulative layout shift can miss jumps after input.

For unexpected movement, record the action, largest displacement and where the target settled. Distinguish estimates from measurements. Use [Design](../design/SKILL.md) to diagnose shifts or stress-test crowded content.

## Web

Use the repository's normal launch workflow and the session's approved browser tools.

Check relevant loading, empty, error, keyboard, scrolling, and narrow-screen states, the console and any supplied design references. Repair source when authorized, not the temporary DOM.

For repeatable URL-state captures, use the Playwright helper only if the project already has Playwright and the harness permits it:

```sh
skill-audit-layout <URL> --state <name>=<URL> --viewport 390x844 --wait-for <ready-selector> --output-dir <new-directory>
```

URL captures alone cannot verify an interaction.

## Native

Follow [Native checks](references/native-expo.md) for the affected native flow.

## Check the decision

For new workflows and substantial interaction or visual changes, replay the decisive task from [design-critique](../design-critique/SKILL.md) in the actual build. Start before the first click. Change one input and check what actually changes downstream, including what another person receives or can see. Check what stays out. Leave, find the result again and try to correct it. Show the interaction in context and flag gaps between prototype and product.

## Keep evidence useful

Record build or revision, local changes, environment, viewport or device, interaction, expected and observed results, and capture paths. Include failures and unavailable checks. When a visual change is subtle, add an annotated before/after image that marks each changed region with a short label. Layout warnings and tests do not prove visual quality. Use `proof-pack` to present UI work in chat, including local changes. If unavailable, embed captioned screenshots inline, pairing matching before and after states when useful. Keep diagnostic recordings for validation unless motion or timing matters to the reader.

Reuse those evidence paths and coverage notes in downstream tickets, reviews, and proof-pack work.

Before each launch, follow [test process cleanup](../writing-good-tests/SKILL.md#execute-and-finish). Record runtimes you start and their stop commands. Release any previews kept across checks at [task cleanup](../cleanup/SKILL.md).

## References

- [Layout evidence](references/browser-layout-audit.md): Use for the capture helper's output and limitations.
