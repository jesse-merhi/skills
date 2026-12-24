# Interface design

For a new direction, draw from the subject's visual language and invest in one or two distinctive choices rather than styling every element loudly.

## Type that survives real content

An action must stay readable and reachable with long or translated labels, narrow screens, and zoomed text. Avoid fixed-height text containers. Use tabular numerals for changing counters or aligned numeric columns.

## Materials and contrast

Use translucent surfaces when seeing underlying content helps explain a layer. Start with an opaque token background that is readable without blur, since support for `prefers-reduced-transparency` is incomplete. Check it over busy images and both themes. Avoid stacking translucent text surfaces.

For `prefers-contrast: more` and forced colours, retain a visible boundary and focus indicator; shadows and blur alone cannot identify controls.

## Access

Hover should supplement an action, never reveal its only affordance.

Primary checks, 2026-09-30: [text resizing](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html) and [reduced transparency support](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-transparency).
