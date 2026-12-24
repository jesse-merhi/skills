# Prototype picker

Copy `assets/prototype-picker/` from this skill into the prototype; its README shows the wiring. Do not rebuild the control from prose.

Keep the picker visually stable across alternatives: it frames the designs and is not being judged. Set `data-position="top"` only when bottom-center obscures the design.

Number and arrow keys switch variants, R replays the current one, and `?v=2` selects the second.

For framework-native integration, keep the behavior of `picker.js` and `picker.css`. Verify every variant, keyboard operation, replay, narrow layout, and reduced motion in the rendered prototype.
