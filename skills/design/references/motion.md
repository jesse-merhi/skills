# Web motion and gestures

## Purpose and timing

Motion should explain feedback, state, spatial continuity, or direct manipulation. Keep repeated expert actions instant or restrained; occasional panels can move more, and rare celebrations can be expressive. Otherwise, let menus, panels and disclosures open and close with a short visible transition rather than snapping. Keep it brief for menus people use constantly.

Give immediate press feedback; commit the action through the control's normal activation so dragging away can cancel and keyboard activation still works. Do not wait for an entrance to finish before accepting input.

## Pick the smallest suitable tool

Prefer CSS, then the Web Animations API for programmatic pause, seek, or reversal. Use an already installed library for momentum, coordinated layout/exit, or gesture values, and check its installed API. Do not install a library for a fade.

On HTML elements, `motion` 14.2+ combines `x`, `y`, `scale`, and `rotate` into a hardware-accelerated transform when the browser supports it. With `motion` or `framer-motion` below 14.2, animate a full `transform` string when compositor animation matters. Layout animation (`layout` or `layoutId`), `onUpdate`, `transformTemplate`, inertia, and motion values updated per frame (drag or `useTransform`) still run on the main thread. See the [Motion performance guide](https://motion.dev/docs/performance).

## Entry without a mount effect

Use `@starting-style`, with the visible state as the default so unsupported browsers show the content immediately. Put the starting rule after the final rule so an equal-specificity rule does not override it. Under reduced motion, reset the starting rule as well as the transition.

## Interruption and gestures

Interrupted motion continues from the rendered value. Reverse a running animation when retracing the same path; do not create another entrance on every click.

A drag keeps the grab offset, including when the user grabs the element while it settles. Combine velocity, direction, and distance when choosing snap points. Pass release velocity in the installed spring's units, and check that the spring keeps position and velocity through retargeting; not every wrapper does.

Use increasing resistance beyond boundaries. Keep enter/exit and forward/back directions coherent; anchor menus and popovers to their trigger using the positioning primitive's origin.

## Tooltips as a group

Reuse the installed tooltip primitive and its provider's delay/skip-delay controls. Delay the first hover. While someone explores adjacent controls, show subsequent tips immediately; reset the delay after they leave the group. Skip the repeated entrance too where the primitive exposes that state. Keep this state within the group, not globally across unrelated UI.

Keep the tip visible when the pointer moves onto it. Support keyboard focus, Escape dismissal, and the primitive's accessible description. Interactive content needs a popover/dialog primitive. Keep a control's accessible name and essential instructions available without the tooltip.

## Check the result

Exercise rapid repetition, interruption, cancellation, a second finger, scrolling versus dragging, and reduced motion. Under reduced motion, replace large travel, scale, parallax, or ambient repetition with restrained or immediate feedback without hiding state changes.

Inspect slow motion or single frames to catch jumps, drifting origins, and mistimed exits. Use real hardware when gesture feel matters. For findings, show observed behavior, consequence, and a narrow fix. For opportunities, explain the purpose and reduced-motion alternative.

Primary checks, 2026-09-30: [starting styles](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@starting-style), [WAAPI reversal](https://developer.mozilla.org/en-US/docs/Web/API/Animation/reverse), [W3C tooltip behavior](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/), and [hover/focus content](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html).
