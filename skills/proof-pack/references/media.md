# Screenshots and recordings

Frame the part of the product that matters. Use matching inputs, viewports, permissions, theme, data and scale for comparisons. Keep private information out of the media.

## Baselines and capture

Capture a genuine baseline before editing when possible, or recover an earlier recording or run the prior build in isolation. Never reset or switch an active checkout, overwrite pending edits or repoint a shared stack to get one. If no baseline is available, or a proactive demo would need substantial setup to rebuild one, deliver a clearly labelled after-only capture. If the user explicitly asked for A/B proof, report what is missing instead of calling after-only complete. Never fabricate previous behaviour, and label any mockup (which does not count as recorded evidence).

When recording, exercise the real controls from the usual starting point through the visible result. Keep the clicks, typing, transitions and meaningful waits. Stills cannot demonstrate motion. Split distinct tasks into separate clips when that makes them easier to follow. For backend or CLI work, record a real request, command or operator flow and its output; for API changes, show method, route, safe inputs, status and changed fields alongside sanitized request/response text. Run mutations only in local or test environments, never as production writes. If video capture is impossible, deliver screenshots or request/response evidence and state the limit; an explicit video request still needs a video or a clear blocker.

Keep originals, before footage and the final export outside temporary scratch storage. Stream new captures into the encoder when possible; if using disposable frame sequences, encode and verify the export in the same scratch job before those frames expire.

## Editing and composition

For a change to existing behaviour in video, default to a simultaneous side-by-side: **A · Before** on the left, **B · After** on the right, labels visible throughout, with corresponding actions aligned. Playing the old flow and then the new one is not A/B. When a step disappeared, hold the shorter side on its result while the longer catches up. Use equal scale and matching crops.

Open with a short title and the user outcome, give people time to read each choice and see what changed, caption each difference as it happens, and end on the result. Aim for 30–60 seconds for a small change, silent with captions (`--drop-audio`) unless narration is requested. Use a subtle spotlight to guide attention, keep the frame steady and zoom only when the relevant detail would otherwise be unreadable.

Disclose pauses, cuts or speed changes that affect a comparison (for example, "Pauses added to align actions"). For motion, check what moves and what stays anchored throughout the transition. An edited video is not a benchmark: claims like "faster" need separate unedited measurements under comparable conditions.

When available, record the live interaction with Cutaway and add captions and spotlights with HyperFrames; otherwise use an existing recorder and editor or FFmpeg. Export H.264 MP4 in `yuv420p` with fast-start metadata, typically 30 fps at 1080p or higher.

Use the bundled helper with the installed FFmpeg, ffprobe, and ImageMagick tools:

```sh
proof-media inspect raw.mov --output-dir inspection
proof-media cut raw.mov --keep 1-5.8 --keep 14.2-20 --output proof.mp4
proof-media compare before.png after.png --output comparison.png
```

Cuts preserve speed and audio unless `--drop-audio` is explicit. Use `compare` only where a table cannot render, such as outside a PR body.

## Verify and deliver

Inspect the final export, not just its sources: check images and every comparison beat at displayed size for readability, clipping, matched states, legibility without pausing, correct labels and annotations that never cover the action. Play edited recordings at normal speed where possible; otherwise inspect frames at key timestamps and report that playback was not checked. Decode the whole file to catch broken frames or truncation (`proof-media inspect` only samples frames), and confirm `hasAudio: false` for silent demos.

For local delivery, show the video with a direct file link and embed the absolute MP4 path using Markdown image syntax where the host supports it. State what the clip shows and any material limit.
