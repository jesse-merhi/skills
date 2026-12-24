# React Native and Expo motion

Use the APIs of the installed React Native, Expo SDK, navigation, Reanimated, and gesture versions. This reference does not authorize adding dependencies.

## Choose the owner

Let the navigator own screen transitions and back gestures. Keep the platform's default transition unless the task needs another. Reuse an installed sheet or gesture component before writing one.

For a simple transform/opacity transition, React Native's `Animated` native driver may be enough.

With Reanimated, send events such as a completed snap to application logic once, using the installed version's thread bridge.

## Drag, release, and interruption

Keep the element under the finger during a drag. On release, choose a target from direction, distance, and velocity, then continue from the current value. If a second grab interrupts settling, start there rather than resetting to the old snap point.

In Reanimated 4, call `cancelAnimation` on grab and pass `withSpring` a release velocity in the same units per second as the offset. Choose either stiffness/damping or duration/dampingRatio. `stiffness: 300, damping: 30, overshootClamping: true` gives a non-bouncy settle; prefer the product's tested spring values.

## Layout, access, and feedback

Respect system reduced motion for both programmatic and entering/exiting animations while keeping state changes clear. Provide a button alternative to drag-only actions. Decorative movement should not delay access to content.

For custom native stack transitions, use a reduced-motion fallback such as `animation: "fade"` in place of a slide. See [native stack options](https://reactnavigation.org/docs/native-stack-navigator/).

Consume a safe-area inset once at the edge that needs it; a bar already padded by its parent needs no second inset. Insets do not account for the keyboard.

Use the app's existing keyboard avoidance strategy, and check it with a scrollable form and the keyboard open. Avoid combining multiple keyboard controllers that each add the same offset.

A recycled row should not replay an entrance on every scroll. Avoid unbounded stagger that delays the final items.

## Check on both platforms

Exercise rapid reopening, interrupted settling, back swipe, nested scrolling, cancellation, a second finger, rotation, larger text, screen readers, and reduced motion. Inspect slow playback for jumps, then normal speed for response. Use a physical device when gesture feel or performance matters, and state any missing device evidence.

Primary checks, 2026-09-30: [React Native native-driver limits](https://reactnative.dev/docs/animations#using-the-native-driver), [Reanimated 4 spring options](https://docs.swmansion.com/react-native-reanimated/docs/animations/withSpring/), [Expo Reanimated compatibility](https://docs.expo.dev/versions/latest/sdk/reanimated/), [safe areas](https://docs.expo.dev/versions/latest/sdk/safe-area-context/), and [keyboard avoidance](https://reactnative.dev/docs/keyboardavoidingview).
