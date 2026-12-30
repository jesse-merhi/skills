# Screenshots and recordings

Frame the part of the product that matters. Use matching inputs, viewports and scale for comparisons. Keep private information out of the media.

Record real interactions from the usual starting point through the visible result. Keep the clicks, typing, transitions and meaningful waits. A sequence of stills cannot demonstrate a flow. Split distinct tasks into separate clips when that makes them easier to follow.

Give people time to read each choice and see what changed before moving on. Use short captions and a subtle spotlight to guide attention. Keep the frame steady and zoom only when the relevant detail would otherwise be unreadable. When available, record the live interaction with Cutaway and add captions and spotlights to that footage with HyperFrames. Use an existing recorder and editor or FFmpeg otherwise.

Use the bundled helper with the installed FFmpeg, ffprobe, and ImageMagick tools:

```sh
proof-media inspect raw.mov --output-dir inspection
proof-media cut raw.mov --keep 1-5.8 --keep 14.2-20 --output proof.mp4
proof-media compare before.png after.png --output comparison.png
```

Cuts preserve speed and audio unless `--drop-audio` is explicit. Use `compare` only where a table cannot render, such as outside a PR body.

Inspect the finished images at their displayed size and play the edited recordings at normal speed. Check that labels, captions and results are legible without pausing and that annotations never cover the action.
