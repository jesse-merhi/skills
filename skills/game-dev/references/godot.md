# Godot traps

Each of these has cost a real game time. Read the section for what you're about to write.

## Checks

- **Import once before checks that share a project.** Use the project's preparation step or `game-dev run -- --headless --path game --import`. Only reuse a clean import when the runner verifies the same engine, unchanged inputs and intact outputs. If in doubt, import again. Treat any error it prints as a failure, even if Godot exits with 0.
- **For frame-driven checks**, try `--fixed-fps 60` for a game that steps at 60 Hz. At normal time scale, each unpaused frame advances game time by 1/60 second. `--max-fps` only caps the rate. Check for real deadlines such as `Time.get_ticks_msec()` even when the test mostly waits for animation.
- **`--check-only` can't see autoloads**, so it reports errors in good scripts. Load every script in one process inside the project instead.
- **A `--script` file loads before autoloads exist.** Don't name an autoload, or a class that needs one, in that file. `load()` what you need once the game is running.
- **Input needs a full frame.** After sending input, allow at least one whole game frame. Wait for the expected result with a deadline, such as a button becoming usable after an animation. On timeout, record the game state and, if rendering, capture the screen to distinguish a slow animation from a missing control.
- **Losing focus releases held keys.** Press a held key again after the window loses focus.
- **Headless windows are 64 pixels wide.** Scale mouse positions and movement to the game's own size.
- **Sounds still playing at quit look like leaks.** Stop the players and wait briefly before quitting.
- **Quitting abruptly can lose saves.** Send the window-close notification (`NOTIFICATION_WM_CLOSE_REQUEST`) so the game can finish saving.
- **Saves mix between worktrees.** Give every run its own user data. `game-dev` does this, except for exports and with `--keep-home`.

## Captures

- **Plain headless can't draw**, and waiting there for `RenderingServer.frame_post_draw` waits for ever. Use a window for anything you need to see.
- **macOS limits a window to the screen's size.** Render larger shots in a `SubViewport`.

## Performance

- Compare draw calls and triangles first. Other work on the computer doesn't change them.
- For timings, warm up first, then alternate the before and after builds. Report p95 and p99, not only the average.
- Turn VSync off in code as well as on the command line, because the game's own settings can turn it back on.
- Check that frames were really drawn. A hidden window can report excellent times.
- Never time a recorded run. `game-dev film` uses a stepped clock, so its films can't show stutter either.
- `max_threads.editor` also limits benchmarks run with the editor's Godot. Say so with the results, or measure an exported build.

## Multiplayer and servers

- When a player stalls, measure game time advanced, elapsed time and each player's CPU time separately during play and while waiting. A paused world can still poll every frame. Check that all players completed their actions before comparing speeds.

- Start all the players a check needs from one Godot run, with `OS.create_process("godot", args)`. They then take one place and stop together. Separate `game-dev run`s in one check can hold up other checks.
- Don't start them with `OS.get_executable_path()`. That skips the `godot` launcher that keeps windows behind others.
- Those players share one `user://` folder, so give each its own save name or profile.
- Make the parent check each player's result and exit with a failure if any failed. `game-dev` sees everyone's output but only the parent's exit code.
- Let the system pick the port, or claim one under a lock. A fixed port can belong to another worktree.
- Check that the server that answers is the one you started.
- Start each server in its own process group and stop the whole group, so nothing it started is left behind.

## Exports

- Godot uses the same temporary file names for every export, so run one at a time. `game-dev run` queues them.
- Export from a clean copy of the project without `override.cfg`, which would otherwise change the build.

## Playtests by agents

- Send real key, mouse or touch input. Don't call game functions or set state to get past something.
- Tell players only the goal, and let them see only the screen. No source, notes or earlier reports.
- Keep runs by agents who know the game apart from blind ones, and report them separately.
- Test a checker on the same inputs in a clean copy and a scratch copy with a known fault. It should flag the broken step only in the latter. For a flaky ending, replay the same decisions with the button deliberately missing before trusting a longer wait.
