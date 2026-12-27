---
name: design
description: 'Use when building or restyling screens or components, prototyping design alternatives, or reviewing visual design, motion or mobile-web behaviour.'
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
    - Interface copy informed by [GOV.UK](https://www.gov.uk/service-manual/design/writing-for-user-interfaces) and [Nielsen Norman Group](https://www.nngroup.com/articles/tooltip-guidelines/).
    - Informed by [Anthropic frontend-design](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md), researched 2026-09-05; not an installed dependency.
---

# Design

## Research before choosing a workflow

Start with the existing journey and a real decision the person needs to make. For a new workflow or a substantial interaction or visual change, study a strong example of that interaction in another product, including outside the category. Prefer a working flow, first-party walkthrough or screenshots. Cite the exact source, say what you observed, which choice it changes and where the analogy fails. Respect browsing limits. If evidence is unavailable, name the assumption and test it. Reuse relevant research while it still applies. A small repair to an established pattern needs only its local precedent.

For new workflows and substantial design changes, prototype two materially different approaches with the same realistic data. One can be a small improvement. Keep the existing experience in contention. Follow one real example past the last button. What can each person rely on, where will they find it later, and what happens if the action is interrupted or repeated? Show the answer in the design. A citation alone cannot answer those questions.

Use [design-critique](../design-critique/SKILL.md) to challenge the alternatives before choosing and check the implemented result against the chosen behaviour. Keep explicit user decisions open until the user makes them.

## Composition

Preserve the product's visual language unless the brief asks for a new direction, and avoid any anti-references the brief or spec names.

Name the user’s action in their own words. Omit routine follow-up steps from buttons, hints and tooltips. Show progress afterwards. Mention a consequence up front only if it could change the decision. Remove explanations that repeat a heading, describe a familiar control or restate a visible result. If the action still needs explaining, try a clearer label or layout first.

With help closed, can someone predict the result, recognise what happened and recover? Keep the facts that change their decision beside the action, including scope, unusual requirements and errors. “Saved on this device” can matter even when “Saved” adds nothing. Reserve tooltips for short optional details. Give longer answers a named disclosure. Keep accessible names independent of help and make help usable by keyboard and touch.

When neither the product nor the brief sets a visual direction, avoid these stock defaults: a cream or off-white background, italic accent words in headlines, numbered "01/02/03" section labels, monospace labels, and pill-shaped buttons. When implementing, check the first render: list your other style choices and where each came from, and replace any that are stock rather than drawn from the product or its subject.

Build with realistic content and the relevant empty, loading, error, and narrow-screen states. Keep transitions calm without adding avoidable latency: reserve space for dynamic controls and chrome, keep previous valid content or options visible under subtle progress while refreshing or loading lazy views, and share one delay timer across chained loading steps so actions do not make the screen jump or flash blank. Warm a likely next view on intent only when you observe a loading problem there.

Reviews and requests for suggestions are read-only: report observed problems and ideas, not edits. For implementation, use `frontend-ui-validation` or project-native UI checks.

## References

- For layout and visual decisions, use [interface design](references/frontend.md).
- For web animation and gestures, use [motion](references/motion.md).
- For mobile websites, PWAs, viewport, keyboard, or touch problems, use [mobile web](references/mobile-web.md).
- For React Native or Expo animation and gestures, use [native motion](references/native-motion.md).
- For requested alternatives, use [prototypes](references/prototype.md) and the optional [picker](references/prototype-picker.md).
- For multi-screen visual approvals, use the [A/B decision deck](references/ab-decision-deck.md).
