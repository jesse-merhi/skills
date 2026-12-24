---
name: game-dev
description: 'Use when building, animating, testing, filming or reviewing a game, including any Godot project or change to how a game looks, moves or plays.'
---

# Game development

## Keep the owner's decisions

Each game keeps one short file of the decisions its owner, usually the user, has made, in their own words and dated. It's `docs/CONSTITUTION.md` unless the game already keeps them somewhere else. If there isn't one, start it with the decisions in this conversation.

- Read it before you start. Give it to every worker and reviewer.
- Add each new decision when it's given. If only the owner may edit that file, add it wherever the game keeps the owner's notes. If it replaces an older one, mark the old one replaced and say so.
- Don't change the art style, a mechanic or a rule unless the owner asked for that change. Suggest it instead.
- "Too much going on" means calm the idea down: fewer things at once, slower, quieter. Don't swap it for a plainer idea.

## Work out the movement first

Before animating, find real footage of a person or animal doing the action. Wikimedia Commons is a good place to look. If you can't find the exact action, use the nearest one and say so. Write down what you'll copy: how long each part takes, where the weight goes, what touches what and when, and how each joint bends.

If you can only see stills, save the footage and run `game-dev film <footage>` to get timed contact sheets of it. For a creature that doesn't exist, use the nearest real one. Copy how it moves and keep the game's art style.

Give each action character. The body prepares before it moves, the action reaches one clear peak, and then the body recovers or somebody reacts.

These are the faults owners keep finding. Look for each one in your own film:

- An object moves with nothing touching it.
- A hand floats near what it should hold, or misses it.
- A wrist, elbow or shoulder bends or twists in a way that body couldn't.
- Anything passes through anything else, including a character through itself.
- A character returns to a rest pose between repeated actions instead of flowing into the next one.
- Something starts, stops or snaps suddenly.
- Something moves too fast or too slowly for its weight.
- The target of an action doesn't react.
- A character freezes when it has nothing to do.

If the user rejects the same movement twice, stop adjusting values. Change the approach (the reference, rig, physics or staging) and tell them which.

## Prove it by looking

Passing tests and good numbers don't show that movement looks natural. For anything visible:

1. Film the real game, with the scene, camera and models the player gets. Film it before your change too, under another name, because filming again replaces the file. Use the same seed or staging both times so only your change differs.

   ```sh
   game-dev film build/jump.mp4 -- --path game --quit-after 180 res://scenes/jump.tscn
   ```

2. Look through every contact sheet. Stills on a full sheet are too small to judge hands and feet. For contacts and fast moments, make closer sheets of that time and part of the picture, then open full-size stills:

   ```sh
   game-dev film build/jump.mp4 --from 2 --to 3 --sheet-fps 15 --crop 640:360:320:180
   ffmpeg -y -ss 2.40 -i build/jump.mp4 -frames:v 1 build/jump-2.40.png
   ```

   If your model takes video, watch the film at full speed as well. If it sees only stills, use the sheets and say that nobody has watched it at speed.
3. Write down every fault you see, with its time, before you decide whether it's done. Any visible clipping fails the clip.
4. Fix the faults, film the same scene again and repeat from step 2.

Say something is fixed only when your latest film shows it. Always say what's still wrong.

### Check that people can follow the action

You know what the action is meant to be, so you can't judge whether it's clear. Ask viewers who don't know:

1. Film it with any label or icon that gives the answer away turned off.
2. Trim it so that nothing on screen names the game, as a title screen would: `ffmpeg -y -ss 3 -to 8 -i build/jump.mp4 build/jump-trimmed.mp4`. Check every still to make sure.
3. Run `game-dev blind build/jump-trimmed.mp4`. It prints a neutral folder and two questions.
4. Start each viewer as a fresh session in that folder and ask the questions in order. A subagent or session started in the project isn't blind, because it can see the project's name and commit titles. If you can't start sessions, pass the folder and questions to whoever gave you the task.
5. If viewers can't say who did what to whom, change the action itself. Don't add a label to explain it.

## Keep the screen calm

Give the player one thing to look at. Use few words, and show nothing that pops up unless the player needs it at that moment. Use [design](../design/SKILL.md) for menus, HUDs and other interface work, and [frontend-ui-validation](../frontend-ui-validation/SKILL.md) to check them.

## Run Godot through `game-dev`

Many agents share this computer, and Godot can exit with 0 after a script error or run for ever. `game-dev run` catches both and waits its turn:

```sh
game-dev run --expect "all passed" -- --headless --path game --script res://tests/all.gd
```

- Use it inside the game's own check scripts too. Never start a long-running bare `godot`.
- Commit `worker_pool/max_threads.editor=2` under `[threading]` in `project.godot`. Otherwise every Godot process starts a thread for each processor core.
- Look at every error before you ignore it. Many games print a harmless "resources still in use at exit" when they quit, which fails the run. Once you know it's harmless in this game, pass `--allow "resources still in use at exit"`.
- Stop only processes you started. Never stop Godot by name.
- If the command isn't installed, run `scripts/game-dev` from this skill's folder. See `game-dev --help` for the rest.

Read [Godot traps](references/godot.md) before writing checks, benchmarks, captures, exports, multiplayer tests or playtests.

## Show the user

Show a short film of what changed without being asked. Start with the whole scene, then go closer. During long work, show a film of the current state now and then, so they can correct you early. Use [show-video](../show-video/SKILL.md) for before-and-after editing and delivery.
