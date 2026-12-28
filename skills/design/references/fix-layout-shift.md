# Fix layout shift

Start with the reported action and its neighbours. For an app-wide audit, map routes and common tasks first. Include signed-in states you can reach and identify gaps. Follow [Design](../SKILL.md) for scope and permission to edit.

## Find the first moving frame

Use the project’s existing tools. Replay the same data and viewport before and after a repair. Check a phone and a desktop where supported. For load problems start cold with a slow connection, then revisit warm. For interaction problems try focus, selection, pending, success, error and undo where relevant. Let delayed responses arrive.

Watch the recording frame by frame. Compare the trigger and next target with the surrounding page. Keep shifts immediately after input in the investigation even if a performance score excludes them. If the user expands a row, the following rows should move. An unrelated toolbar moving sideways, or the same row jumping again when data arrives, needs an explanation.

## Trace the cause

Work back from the first frame that changed. Inspect what grew, vanished or wrapped above or beside the moving element. Group repeats by shared cause.

| Symptom | What to inspect |
| --- | --- |
| A nearby action slides when selected or busy | Label width, new borders, checkmarks, a spinner or a count crossing a digit. Reserve the changing part’s space and allow long labels to wrap. |
| A second row appears briefly | Compare the combined widths of controls, gaps and insets against the actual container just before wrapping. |
| The whole page moves sideways | Compare the page width and scroll lock before and after opening an overlay. Check a device with a visible scrollbar. |
| A reader loses their place | Check late media dimensions, fallback font metrics, mismatched placeholders and content inserted above the viewport. |
| A validation message moves the next action | Keep feedback by its field with room for typical errors. Let longer messages remain readable. |

For an authorized fix, correct the shared sizing or placement that caused the movement. Preserve focus, announcements and access to the full content. Avoid hiding the page, clipping text or delaying the response to disguise the jump.

Replay the original sequence under matching conditions. Compare the worst frame as well as the final position. Report any remaining jitter, lost targets or blocked checks alongside the paired evidence.
