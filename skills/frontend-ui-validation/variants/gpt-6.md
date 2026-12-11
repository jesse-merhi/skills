---
name: frontend-ui-validation
description: 'Use after changing web or native UI, or when asked to validate it: exercise it, capture screenshots and record layout evidence.'
---

# UI validation

Identify what the user does, what should change and what should stay visible. Check the rendered UI against those expectations. Treat a suggested cause as a hypothesis until the evidence supports it.

## Web

Use the repository's normal launch workflow and the session's approved browser tools.

Check relevant loading, empty, error, keyboard, scrolling, and narrow-screen states. Inspect screenshots and console output for clipping, overlap, focus, and unreachable controls; compare composition, spacing, type, and colour with supplied references. Repair source when authorized, not the temporary DOM. For validation-only work, report evidence and recommended repairs without editing.

## Transitions and intermediate frames

Inspect the time between the action and the settled view. A final screenshot can miss a brief failure. Exercise real button presses, view switches, active typing or filtering, and warm revisits under realistic network latency. Record video or frame strips for changed transitions and inspect the intermediate frames for layout jumps when controls appear or resize, blank flashes between chained loading phases, empty outer frames around delayed skeletons, collapsing search pickers, and cold-remount flickers. Aim to cut jumpiness without adding avoidable latency: warm on intent, keep prior valid UI visible under subtle progress, and reuse cached modules or scoped results.

For repeatable URL-state captures, use the Playwright helper only if the project already has Playwright and the harness permits it:

```sh
skill-audit-layout <URL> --state <name>=<URL> --viewport 390x844 --wait-for <ready-selector> --output-dir <new-directory>
```

Use `--help` for controls. Exercise menus, dialogs, forms, and transitions through real interactions.

## Native

Follow [Native checks](references/native-expo.md) for the changed native flow.

## Keep evidence useful

Record build or revision, local changes, environment, viewport or device, interaction, expected and observed results, and capture paths. Include failures and unavailable checks. Screenshots show appearance; recordings help show motion and interaction. When a visual change is subtle, add an annotated before/after image that marks each changed region with a short label. Layout warnings and tests do not prove visual quality. When reporting, embed the screenshots that show the change, paired before and after for changed UI, rather than only listing their paths.

Reuse those evidence paths and coverage notes in downstream tickets, reviews, and proof-pack work.

Record runtimes you start and their stop commands; release them per [cleanup](../cleanup/SKILL.md) only when the whole task is done.

## References

- [Layout evidence](references/browser-layout-audit.md): Use for the capture helper's output and limitations.
