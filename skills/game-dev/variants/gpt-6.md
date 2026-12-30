---
name: game-dev
description: 'Use for game development, animation, player-facing game text, playtesting, filming and review, including any Godot project.'
metadata:
  sources: |
    - [IGDA game localization guide](https://igda-website.s3.us-east-2.amazonaws.com/wp-content/uploads/2021/04/09142137/Best-Practices-for-Game-Localization-v22.pdf#page=20) — shared terms and context.
    - [W3C on consistent identification](https://www.w3.org/WAI/WCAG22/Understanding/consistent-identification.html) — recognizing the same control across screens.
    - [Andersen et al., CHI 2012](https://grail.cs.washington.edu/wp-content/uploads/2015/08/andersen2012tio.pdf) — tutorial effects varied by game.
---

# Game development

## Keep the owner's decisions

Each game keeps one short file of its owner's decisions, in their own words and dated. The owner is usually the user. It's `docs/CONSTITUTION.md` unless the game already keeps them somewhere else. Give it to every worker and reviewer, and add each new decision when it's given. If it's missing, start it with your first change to the game. If only the owner may edit it, use the game's notes from the owner instead. Mark a decision that a newer one replaces.

- Don't change the art style, a mechanic or a rule unless the owner asked for that change. Suggest it instead.
- "Too much going on" means calm the idea down: fewer things at once, slower, quieter. Don't swap it for a plainer idea.

## Work out the movement first

Base movement on real footage of a person or animal doing the action, or the nearest thing to it, and say which. Note how long each part takes, where the weight goes and what touches what. Keep the game's own art style. Wikimedia Commons has free footage. Its search often refuses automated requests, but its category pages work. If you can only see stills, `game-dev film <footage>` makes timed contact sheets.

Give each action character: the body prepares, the action reaches one clear peak, then the body recovers and somebody reacts.

If feet slide, compare the same walk at different speeds. Match the stride to distance travelled. Track each planted foot against the ground while it bears weight, allowing for heel lift and toe roll. Check turns and stops separately.

These are the faults owners and viewers keep finding. Look for each one in your own film:

- An object moves with nothing touching it, or appears, vanishes or changes hands without the viewer seeing where it came from or went.
- A hand floats near what it should hold, or a blow stops short of what it hits.
- A joint bends or twists in a way that body couldn't.
- Anything passes through anything else, including a character through itself.
- A character freezes when it has nothing to do, or returns to a rest pose between repeated actions.
- Something starts, stops or snaps suddenly, or moves too fast or slowly for its weight.
- The target of an action doesn't react, or reacts before it's touched.

If the user rejects the same movement twice, stop adjusting values. Change the approach (the reference, rig, physics or staging) and tell them which.

## Film gameplay for developers

Play toward one clear goal. Time even scripted inputs as a player would, using cues on screen. Keep fast action fast. Disclose scripted or replayed inputs and any staging that affects what the clip proves.

Show the target before the move and keep the reaction in view. When you control the camera, turn toward the action and let the view settle. Correcting for every small movement makes the shot jitter.

Watch the final clip at normal speed. Can you follow the player's move and the game's response in one pass? If the staging or recording gets in the way, adjust it and film again. Keep and report faults in the game itself, including camera jitter.

## Prove it by looking

Passing tests and good numbers don't show that movement looks natural. Film the real game, with the scene, camera and models the player gets, before and after your change. Give the two films different names, because filming again replaces the file unless the run failed, and use the same seed or staging so that only your change differs.

```sh
game-dev film build/jump.mp4 -- --path game --quit-after 180 res://scenes/jump.tscn
```

Look through every contact sheet. Stills on a full sheet are too small to judge contact, so make closer ones of each touch and fast moment:

```sh
game-dev film build/jump.mp4 --from 2 --to 3 --sheet-fps 15 --crop 640:360:320:180
```

Any visible clipping fails the clip. Say something is fixed only when your latest film shows it, and always say what's still wrong. If you saw only stills, say that nobody has watched it at speed.

Run the game's own checks too. Some games can test for clipping or play whole matches.

### Ask viewers who don't know

You know what the action is meant to be, so you can't judge whether it's clear. For a new or reworked action, or when the user asks, get blind viewers to say what they see and then criticise it:

```sh
game-dev blind --from 0.5 build/jump.mp4
```

- Film with any label or icon that gives the answer away turned off. Set `--from` to cut off a title screen, and check the first stills.
- Start each viewer in a fresh session with only the neutral folder for that round. One started in the game's project isn't blind, because it can see the name and commit titles. If you can't start sessions, pass on the folder and questions.
- If players need advance warning, first make a separate `game-dev blind` round with `--to` set before contact. Share only that folder and record what viewers predict will happen and to whom. Save the printed questions for the full action.
- For the full action, ask the printed questions in order, waiting for each answer. Check weight and rhythm too. A longer windup can make a clear strike feel stiff.
- To compare versions, show each viewer only one of them first. Then give the same viewers a new round that holds every version and ask for the ranking. Don't tell them how any was made.
- If viewers can't say who did what to whom, change the action itself. Don't add a label to explain it.

Treat what they report as leads, and check each one in the film before changing anything.

## Keep the screen calm

Give the player one thing to look at. Use few words, and show nothing that pops up unless the player needs it at that moment. Use [design](../design/SKILL.md) for menus, HUDs and other interface work, and [frontend-ui-validation](../frontend-ui-validation/SKILL.md) to check them.

## Write for the player

Read the game's copy guide (often `docs/COPY.md`) and the owner's latest corrections. If there's no guide, use the game's existing notes. When wording is settled, keep the term, where it applies and a short example there. Mark old wording as replaced. In the handoff to the next thread, link the current entry so it can pick up the decision without the chat.

- Follow the same action from help and controls through the choice to the result. Reuse its name in buttons, bindings, accessible names and recovery instructions. When it changes, update those appearances and the guide together. Keep the player's actual binding.
- Show what the player needs to decide even with tips off and nothing selected. Keep the action label short. Put the missing fact beside it once, such as who claims what, the target or the cost. Keep a claim distinct from proof and a possible outcome distinct from what actually happened.
- Keep the game's voice in dialogue, item names and recaps. Characters can disagree, joke or lie. The interface must still tell the truth about the choice.
- For a confusing choice, show a fresh reader the actual screen at playing size. Ask what is happening and what they expect each choice to do. Compare their answer and the displayed text with the rules, including what that player can know. Fix the missing or misleading cue before adding coaching.

## Test what the player can do

For automated playtests, read the findings even if the process exits successfully. Check the result of each required action, such as opening a saved picture. When testing what the game teaches, compare the displayed instructions with the actual rules. A bot can open a guide that teaches the wrong way to win.

For checks that only need game time to pass, prefer stepping the simulation without waiting between frames. Compare the same actions and outcomes at normal speed before relying on it. Keep real-time checks for player feel, performance and anything tied to a wall clock or another process. A passing fast run can miss a timing bug.

## Keep captures small

Prefer `game-dev film` for a video. For custom captures, stream frames to the encoder or use [bounded scratch](../cleanup/SKILL.md#during-a-task) for each batch of frames, pose files and throwaway project copies. Keep the shared game queue in use. Check where the script actually writes before scaling up. A fixed output path under `build/` bypasses the scratch limit.

Keep requested source frames, saved worlds, reference runs and the evidence needed to reproduce a failure. A matching frame count in a lossy video does not prove the source images are disposable.

## Share CPU and memory across projects

Keep light work parallel. Use `game-dev` for each job that needs a lot of CPU or memory. It lets a few run at once across projects and starts fewer when the machine is busy. Check `game-dev status` to see what's running and waiting.

- Use `game-dev run` for Godot and `game-dev film` for captures. Never start a long-running bare `godot`.
- Use `game-dev exec -- COMMAND ARGS` for other heavy work such as a separate video encode. Limit the tool's own worker threads too.
- Check what project scripts launch. Queue each heavy job where the script starts it. Wrapping a whole batch hides its parallel jobs from the limit. Never queue a job twice or give each agent a separate queue.

Godot can exit with 0 after a script error or run for ever. `game-dev run` catches both.

```sh
game-dev run --expect "all passed" -- --headless --path game --script res://tests/all.gd
```

- When you change a game, also set `worker_pool/max_threads.editor=2` under `[threading]` in its `project.godot`. Otherwise every Godot process starts a thread for each processor core.
- Look at every error before you ignore it. Many games print a harmless "resources still in use at exit" when they quit, which fails the run. Once you know it's harmless in this game, pass `--allow "resources still in use at exit"`.
- Stop only processes you started. Never stop Godot by name.
- If the command isn't installed, run `scripts/game-dev` from this skill's folder. See `game-dev --help` for the rest.

Read [Godot traps](references/godot.md) before writing checks, benchmarks, captures, exports, multiplayer tests or playtests.

## Show the user

Show a short film of what changed without being asked, the whole scene first and then closer. During long work, show the current state now and then, so they can correct you early. Use [proof-pack](../proof-pack/SKILL.md) for before-and-after video editing and delivery.
