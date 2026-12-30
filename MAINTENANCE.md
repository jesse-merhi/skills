# Repository maintenance

These notes are for agents changing this repository's source. They are not installation steps or instructions for users of the installed skills.

During repository work, check an open item if its last successful check was at least seven days ago. Check at most once per task. This is an opportunistic check, not a scheduled monitor; do not wait for the next due date. If access fails, leave the last-checked date unchanged and continue the requested work.

After a successful check, update the item's date and status here. Tell the user about meaningful changes, such as a maintainer response, a workaround, or a released fix. An unchanged issue needs no separate status message. Read-only checks do not authorize posting comments or changing installed configuration.

## Async question notifications

- Issue: [openai/codex#42433 — New inline questions don’t trigger pet or desktop notifications](https://github.com/openai/codex/issues/42433).
- Last checked: 2026-12-28.
- Status: Open, three user comments. The latest (2026-10-17) adds a Windows desktop reproduction from 2026-09-28: an unanswered `request_user_input_async` question showed no pet waiting animation or question card. No maintainer response or linked fix shown.
- Context: Non-blocking questions reportedly fail to trigger desktop notifications even with question notifications enabled. The report also describes missing pet indicators and unanswered questions disappearing when work finishes.
- Current user preference: The synchronous-question rule lives in `AGENTS.md` under Communication. Installation continues to use that shared instruction file; this maintenance check applies only to source-repository work.

When due, read the issue, its comments, and any linked fix or release information. If an update claims to fix notification delivery, tell the user what version and evidence are available. Keep the synchronous preference until the user chooses to revisit it; issue closure alone is not proof that notifications work in their installed app. Once a fix is verified and the user settles the preference, record the outcome here and retire the recurring check.

## Model routing

The table in [`AGENTS.md`](AGENTS.md#model-turns) decides which model does which work. This section holds the reasons and the steps for changing it.

- Last checked for releases: 2026-12-22.
- Table last reviewed: 2026-12-22, against Claude Opus 5.6, GPT-6.3 Astra and Gemini 4 Neon.
- Due: as soon as a new model releases or an agent reports one newer than the table's. The weekly check above covers looking for releases.

### Evidence

Most rows rest on one early-access reviewer's opinion: Theo (t3.gg), [Opus is back on top?](https://youtu.be/ezKv7ToxU60), 2026-12-22. None of it has been checked in our own work yet. Replace a claim here when our own results confirm or contradict it.

| Rows | Theo's claim |
| --- | --- |
| Long or hard implementation | Opus is better at the hardest and longest work and stays on task. |
| Performance | Opus got a 4.5x gain on a compiler where Astra made little headway, and landed 27 performance PRs. Neon is good at this but behind Opus. |
| New screens and visual direction | Opus has more creative range. Pairing works: Opus plans and creates, Astra refines. |
| UI polish and matching a design | Astra is more consistent and polishes 3D and design details better. |
| Product copy | Opus is "horrible" at it and buries important facts. Astra explains its work better. Neon is a strong communicator. |
| Audio | Astra understands audio in video. Opus cannot process audio. |
| Reviews | Astra is the more thorough reviewer. Opus 5.6 improved on 5.5 but still trails it. |

Other claims from the same video: Astra is faster. Opus over-checks, runs slow commands and is nearly unusable at `max` effort. The two cost about the same. Deleting most of his CLAUDE.md, especially the writing-style rules, made Opus much better, which is why the Communication section of `AGENTS.md` keeps workflow rules and few style rules.

The oracle, council, other implementation and basic edit rows come from the user's earlier choices, not from this video.

Counterevidence: [CursorBench 4.1](https://cursor.com/cursorbench), read 2026-12-22, puts Astra at `high` (62.1%) above every Opus 5.6 setting except `max` (63.9%). At `high`, Opus scored 61.0% and Neon 63.7%. Average cost per task at `high` was $3.25 for Opus, $4.27 for Astra and $6.54 for Neon. It gives one overall score, so it does not show which model is better at each type of work.

### Effort

The user chose `medium` by default and `high` for review on 2026-12-28. Before that every role ran at `high`. These public results informed the choice. None has been checked in our own work yet.

| Test | Astra low / medium / high | Opus low / medium / high |
| --- | --- | --- |
| [CursorBench 4.1](https://cursor.com/cursorbench), score | 44.5 / 56.5 / 62.1 | 58.9 / 58.6 / 61.0 |
| CursorBench 4.1, cost per task | $0.71 / $1.86 / $4.27 | $2.27 / $2.56 / $3.25 |
| [20 coding prompts](https://aicodingdaily.com/subscription-usage), score | 89.0 / 92.1 / 92.9 | 91.1 / 91.6 / 91.2 |
| 20 coding prompts, share of the 5-hour limit on a $20 plan | 32% / 44% / 93% | 45% / 48% / 54% |
| Find and fix 105 real bugs, score ([Astra](https://x.com/PawelHuryn/status/2131530399620768067), [Opus](https://x.com/PawelHuryn/status/2135220628999295196)) | 50.3 / 52 / 59.7 | 51.3 / 51 / 52.7 |

- **Review at `high`:** The bug results support it for Astra. For Opus the evidence is mixed: in Theo's 16-task test, `high` and above reportedly scored 5/5 on PR review against 2/5 at `medium` ([secondhand](https://x.com/Yanan83064301/status/2136462540905287902)), but CodeRabbit's catch rate [barely moved between levels](https://vanja.io/opus-5-6-tuning/).
- **Never `low`:** Astra drops sharply. Opus barely changes, but it saves little over `medium`.
- **One attempt at `high` when stuck:** This is a judgement. No test of it was found.

### When a new model releases

1. Read the vendor's prompting and migration guides, then reviews and benchmarks you trust. Note who said what and when.
2. Go through the table row by row. Propose which rows move and why, including rows where the evidence conflicts. Check the effort levels too, because the same name can mean a different amount of work on a new model. Wait for the user to agree.
3. Change the table in `AGENTS.md` first, then the evidence above.
4. Update the places that must name exact models. They include agent pins, Codex profiles, launch commands, the Gemini CLI paragraph in `INSTALL.md`, and version matching in `materialize-skill-variants.mjs` with its tests. This command finds them, along with some links and history that stay as they are. Adjust the family names if they change:

   ```sh
   git grep -nIiE 'gpt-6\\?\.[0-9]|(opus|sonnet|haiku)[- ][0-9]|4[- ]neon|"(opus|sonnet|haiku)"' -- . ':!packages' ':!research' ':!claude/VERIFICATION.md'
   ```

5. Review the model's writing guide under `skills/writing-for-agents/references/`. Check whether the style rules in `AGENTS.md` and its Claude summary, `claude/CLAUDE.md`, still help it, and remove those that don't. Keep the summary in step with `AGENTS.md`. Follow [variants.md](skills/writing-for-agents/references/variants.md) for skill variants.
6. **Retire older model variants (standing rule):** Whenever a model family or older version leaves `AGENTS.md` (`Model turns`) and no active model still shares its profile, retire that obsolete profile in the same update — materialize any active symlinks pointing to it, delete its `variants/<profile>.md` files, writing guide, materializer profile, CLI aliases and tests, and record the retirement in `INSTALL.md`. Keep any profile still shared by a supported model.
7. Exercise the change as [writing-for-agents](skills/writing-for-agents/BASE.md#exercise-changed-instructions) describes: give the new model ordinary tasks from the rows that moved and compare it with the model it replaces.
8. Update the reviewed dates here, in the table and in the writing guide. Tell the user to reinstall the skills and profiles.
