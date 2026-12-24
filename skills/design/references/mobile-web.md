# Mobile web

## Viewport, safe areas, and keyboard

Keep zoom available. An edge-to-edge app needs `viewport-fit=cover` in its viewport meta tag.

Use `dvh`, with a `vh` fallback, when a shell should track expanding browser chrome and `svh` for a stable hero. Neither avoids the keyboard. In a shell with its own scroll region, `min-height: 0` on the scrolling row stops it pushing the footer out.

Apply horizontal insets too when landscape content can reach a cutout. Count each inset once: avoid padding the shell and its child bar for the same edge.

`interactive-widget=resizes-content` shrinks both viewports when the keyboard opens, but not in Safari. Choose it for the target app, rather than adding it to every page. Safe-area padding is not keyboard padding. Prefer a scrollable form and the browser's focus scrolling; add visual-viewport handling only for an observed fixed-overlay problem, preserving pinch zoom.

## Touch and scroll

Gate decorative hover behind `@media (hover: hover) and (pointer: fine)`, not screen width or user-agent detection. Keep focus and press feedback outside the hover rule.

Prefer native overflow and scroll snap for a simple carousel. A custom horizontal one can use `touch-action: pan-y pinch-zoom`, preserving vertical page scrolling and pinch zoom. Avoid `touch-action: none` on ordinary content.

Use `overscroll-behavior: contain` on a sheet's scrolling content when its boundary should not scroll the page behind it. Suppress root pull-to-refresh only if it conflicts with the app's intended gestures. Do not use blanket `touchmove` cancellation.

Restrict `user-select: none` to controls or drag handles that need it. If removing the tap highlight, replace it with visible press feedback. For iOS input zoom, use inputs of at least 16 CSS pixels rather than changing zoom settings.

## Device proof

Check browser chrome expanded/collapsed, keyboard opening/closing with submit actions still reachable, rotation, and standalone mode if the PWA targets it. Emulation does not prove keyboard behavior or touch feel. Use available physical hardware; report exactly which checks remain unproven when it is unavailable.

Primary checks, 2026-09-30: [viewport units](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/length), [keyboard resize policies](https://developer.chrome.com/blog/viewport-resize-behavior), [WebKit safe areas](https://webkit.org/blog/7929/designing-websites-for-iphone-x/), and [touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action).
