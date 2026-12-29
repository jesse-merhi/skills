---
name: design
description: 'Build, restyle, prototype or stress-test UI, review visual design and motion, fix layout shifts or mobile web issues, or learn design preferences on request.'
metadata:
  license: Preserve the upstream notice in [LICENSE](LICENSE) when redistributing adapted material.
  sources: |
    - adapted from [skills/emil-design-eng](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/emil-design-eng) — recorded upstream review.
    - adapted from [skills/find-animation-opportunities](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/find-animation-opportunities) — recorded upstream review.
    - adapted from [skills/apple-design](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/apple-design) — recorded upstream review.
    - adapted from [skills/animation-vocabulary](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/animation-vocabulary) — recorded upstream review.
    - adapted from [skills/prototype](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/prototype) — recorded upstream review.
    - adapted from [skills/review-animations](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/review-animations) — recorded upstream review.
    - adapted from [skills/animate](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/animate) — practical motion recipes.
    - adapted from [skills/mobile-native](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/mobile-native) — mobile web guidance.
    - adapted from [skills/animation-performance](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/animation-performance) — Motion acceleration guidance.
    - adapted from [skills/animate-expo](https://github.com/emilkowalski/skills/tree/64eb3deb9a5fbfa041faf783e0bc3fd635872e9c/skills/animate-expo) — native motion guidance.
    - adapted from [skills/fix-layout-shift](https://github.com/emilkowalski/skills/tree/3ee2f065beba5b627beba0217d79d17b9c2a8423/skills/fix-layout-shift) — diagnosis and replay with existing tools.
    - adapted from [skills/break-ui](https://github.com/emilkowalski/skills/tree/3ee2f065beba5b627beba0217d79d17b9c2a8423/skills/break-ui) — stress cases using existing fixtures.
    - adapted from [skills/learn-taste](https://github.com/emilkowalski/skills/tree/3ee2f065beba5b627beba0217d79d17b9c2a8423/skills/learn-taste) — user-requested guidance only.
    - Control choices informed by IBM Carbon’s [dropdown](https://www.carbondesignsystem.com/building-blocks/core/components/dropdown/guidelines) and [tooltip](https://www.carbondesignsystem.com/building-blocks/core/components/tooltip/guidelines) guidance.
    - Interface copy informed by [GOV.UK](https://www.gov.uk/service-manual/design/writing-for-user-interfaces) and [Nielsen Norman Group](https://www.nngroup.com/articles/tooltip-guidelines/).
    - Informed by [Anthropic frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md), researched 2026-09-05; not an installed dependency.
---

# Design

## Research before choosing a workflow

Start where the person needs something done. For a new workflow or substantial redesign, study how a mature product handles the hardest interaction. Prefer the working flow or a first-party walkthrough. Cite what changed your decision and where the analogy breaks. Use community examples to find ideas worth testing. Reuse relevant research, respect browsing limits and test assumptions where evidence is missing. For small repairs, follow the local precedent.

Prototype new workflows and substantial redesigns with the product’s shell, components, spacing, type and sample data. Share these with anyone building alternatives. Capture the old screen for comparison, but when rethinking the layout, give builders the tasks and constraints separately from the old arrangement. Keep any layout the user wants preserved.

When the direction is open, try materially different ways to do the job. A small change to the existing flow can win. Give each option the same permissions, fields, data and viewport. Compare an ordinary case and the busiest credible one. A design that looks simpler because it dropped a requirement is incomplete.

Use [design-critique](../design-critique/SKILL.md) on working prototypes before choosing and on the implemented result before handoff. Honour decisions the user has made or reserved.

## Composition

Preserve the product’s visual language unless the brief asks for a new direction. Avoid examples the user has rejected.

Reuse the product’s own table, dropdown, filter, tabs, panel and icons before building new ones. If a shared component falls short, extend it where the product owns it and check the other places that use it.

Group content inside a card with spacing and headings, without another card, outline or tinted panel. Lines between rows are fine. Centre icons on the first line of the text beside them, give items in a row the same height and keep padding even.

Keep the common task direct. Put controls beside what they change. Separate actions on the current item from navigation to a collection. Keep advanced settings optional and put them at the step they affect. Let people see the result as they edit without entering the same information twice. Keep the main action reachable as content grows.

Show a few choices directly, wrapping or stacking them on narrow screens. Keep routine settings visible and grouped. Reserve labelled disclosures for optional details. Use a dropdown for larger sets of familiar values and search for long lists. Keep the selection visible afterwards and the dropdown’s width steady as it changes. Tabs switch views. Give actions a clear button and repeated items consistent controls.

On phones, prefer a familiar icon alone when its context makes the action obvious, such as + beside a collection title. Keep a clear accessible name and a generous tap target. Label ambiguous or consequential actions visibly.

Give tables and record lists useful filters and pagination by default, including inside tabs and in mobile card views. Skip both for small, fixed sets. Filter the whole collection before paging and return to page one when filters change.

Name the action in the person’s words. Cut instructions for familiar controls, repeated facts and routine follow-up from labels. Show the effect directly where possible, such as “Weekly hours 32 → 40”. If a paragraph explains how to use the screen, try changing the layout or control first.

With help closed, can someone predict the result, recognise what happened and recover? Keep the facts that change their decision beside the action, including scope, unusual requirements and errors. “Saved on this device” can matter even when “Saved” adds nothing. Reserve tooltips for short optional details. Keep accessible names independent of help and make help usable by keyboard and touch.

When neither the product nor the brief sets a visual direction, avoid these stock defaults: a cream or off-white background, italic accent words in headlines, numbered "01/02/03" section labels, monospace labels, and pill-shaped buttons. When implementing, check the first render: list your other style choices and where each came from, and replace any that are stock rather than drawn from the product or its subject.

On phones, align neighbouring icon and text buttons at the same compact height through shared responsive sizes. Trim excess padding inside buttons and around the group. Keep a visible gap to nearby edges and generous tap targets that don’t overlap.

Avoid stacked side insets on phones. Keep cards and their outer margins where they group related content. Let table rows and dividers span the inside of their container, with one comfortable inset for cell content. Use screen-wide rows only when the list itself spans the screen. Respect safe areas and preserve tap targets.

Use the surrounding spacing scale to leave room between standalone controls and nearby dividers or borders, including after wrapping.

Build with realistic content and check empty, loading, error and narrow-screen states. Keep the next target still when labels, counts or pending states change. Reserve room for dynamic controls and chrome. Keep previous valid content or options visible under subtle progress during refresh or lazy loading. Share one delay timer across chained loading steps to avoid blank flashes. Warm a likely next view on intent only when you observe a loading problem there.

Reviews and requests for suggestions are read-only: report observed problems and ideas, not edits. For UI audits and after edits, follow [UI validation](../frontend-ui-validation/SKILL.md) using the project’s checks. [Check the decision](../frontend-ui-validation/SKILL.md#check-the-decision) in the running product for new workflows and substantial changes.

## References

- When designing or changing a collection that can grow, [stress-test the task](references/break-ui.md) at realistic volume. Also use this check on request or when content crowds controls or hides information.
- For jumps, jitter or flicker, use the [interaction checks](../frontend-ui-validation/SKILL.md#transitions-and-intermediate-frames) even during diagnosis, then [trace the cause](references/fix-layout-shift.md).
- Only when explicitly asked to turn feedback into reusable guidance, use [Learn taste](references/learn-taste.md) with [Writing for agents](../writing-for-agents/SKILL.md). Ordinary feedback applies to the current task.
- For layout and visual decisions, use [interface design](references/frontend.md).
- For web animation and gestures, use [motion](references/motion.md).
- For mobile websites, PWAs, viewport, keyboard, or touch problems, use [mobile web](references/mobile-web.md).
- For React Native or Expo animation and gestures, use [native motion](references/native-motion.md).
- For requested alternatives, use [prototypes](references/prototype.md) and the optional [picker](references/prototype-picker.md).
- For multi-screen visual approvals, use the [A/B decision deck](references/ab-decision-deck.md).
