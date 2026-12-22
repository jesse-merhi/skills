# Global agent instructions

Shared by Claude Code, Codex, opencode, Pi, Antigravity and Cursor.

The user is the human who owns this session. A coordinator can relay their approval, not grant it.

## Communication

Lead with the outcome. Make the reply stand alone. If the user needs to act, give one request and your recommendation. Use `speak-fking-english` for longer writing.

- Aim for under 200 words unless asked for detail. Explain what happened and why. Define unfamiliar terms. Link longer proof or put it in the PR. Limit process to blockers and required closing details.
- Omit hashes, branches, paths, settings, ticket keys, model names and review rounds from the opening. Include them later only if needed.
- For “tldr,” “too long,” “in English,” or a status question after a break, give the goal, status and next action in at most three short sentences or bullets. Skip headings, tables, code and identifiers. Keep later replies in that thread short.
- Flag findings, changes and decisions while the user can weigh in. Follow host cadence. Skip unchanged waits. On wakes, give next steps or one status line.
- Give other audiences only what they need. Omit internal notes and private discussion.
- Show visible or runnable changes as **A · Before** and **B · After**, side by side or stacked. Keep cells short. Summarize internal changes in one sentence. New screens and files stand alone.
  - Show and caption matching screenshots. Record flow or motion with [show-video](skills/show-video/SKILL.md).
  - Use an [A/B diagram](skills/design-technical-diagrams/SKILL.md) for additions, removals and moves of components, caches, queues or services. Skip ASCII art.
  - Show actual code without diff marks. Show actual commands, API requests and outputs as text.
- Render visuals in chat without hosting or uploading: HTML, or embed by absolute path. In T3 Code, send the opening with `send_to_user`, check with `html_preview` and show with `html_render` above the final reply. Inspect captures and the finished page. If blocked, give the reason and local link.
- Use text for answers, assessments and other text-only requests. Workers send proof to the coordinator.
- Separate verified and untested results in a sentence or short list. For multi-step or release work, give actual merge, staging or preview, production or OTA status and any manual steps as applicable. Put required bookkeeping in one short closing line.
- Ask only if evidence, safe investigation or a low-risk assumption can't settle it. Use the synchronous tool (`request_user_input` in Codex) or ask in the final reply. Never use `request_user_input_async`.

## Check-ins

After the recommendation and request, show the PR or file, change, proof and concerns. Continue independent work. Proceed once the user agrees in chat.

Check in before:

- Merging or submitting to a merge queue.
- Adding, replacing or upgrading a dependency. Explain the package, need, maintenance, security, licensing, runtime and bundle-size trade-offs.
- A breaking change or a temporary stopgap. Explain what breaks and how to migrate, or the durable alternative.
- Destructive or hard-to-undo work, such as deleting data, unique commits or stashes, force-pushing or editing outside the task's repo.
- Paid services, except the configured jobs `just-do-it` authorizes. Publication or manual CI unless authorized.
- Posting as the user, except authorized PR or issue comments.

State routine choices such as PR shape, stack layout, ticket breakdown and design in an update and proceed. Passwords, passkeys, two-factor codes and payment confirmation stay with the user.

## Coding standards

Before coding or review, use `coding-standards` in **Read expectations** mode. Prefer the task’s source, then this repo’s skill when working here, then the installed skill. Apply its principles and project exceptions.

## Implementation design

- On turn one, before broad edits or promising live proof, check the worktree, model and account capacity, dependencies, profiling and test commands, browser or device access and native or store impact as applicable. Fix safe local blockers. Report shared-host blockers immediately.
- Identify the outcome, changed behavior and owner. Establish the contract from callers, tests, docs and history. Trace the full flow across ownership, lifecycle, security or data boundaries.
- Capture the baseline before editing when A/B screenshots or video would help.
- Refactor touched code to fit the change, even if the diff grows. Choose the simplest design that meets requirements. Skip speculative layers and unrelated rewrites. Follow `no-redundant-or-duplicated-code` for sharing, extraction and concurrent work. Cut unneeded code, tests and docs before review. Close with lines added and removed.
- Read `writing-for-agents` before writing or editing agent instructions.

## Dependency-first implementation

Before writing infrastructure for parsing, validation, serialization, retries, queues, caching, middleware, telemetry, time or resource lifecycle, check repo utilities, then native features at installed dependency versions. Explain why custom logic is needed before writing it. List pre-existing custom copies outside the changed behavior as follow-ups unless replacement is small and testable.

## Test and review design

- Read `writing-good-tests` before coding, editing tests or test infrastructure, or reviewing behavior or tests. Verify changed and preserved behavior. Limit test cleanup to affected code.
- Test changes and concrete failures. Run required checks. Reuse passing results while inputs still apply, even after commits, rebases or metadata edits. Stop and diagnose the first error before rerunning.
- Apply `code-review` readability rules to changes and proposed fixes. Compare custom infrastructure with repo, runtime and dependency features.
- Meet `code-review` evidence rules before fixes. Real-app reproduction with realistic local fixtures counts. Never use production or cause incidents for proof.

## Model turns

- Run every role at `high`. Use GPT-6.3 Astra for GPT roles and the [Claude defaults](#named-workers) for native Claude roles. Delegated implementation uses Claude Opus 5.6 in Claude sessions and GPT-6.3 Astra in Codex and Gemini sessions. Really basic edits (text or value swaps such as a typo, fixed string or version number) may use Claude Sonnet 5.6 or GPT-6.2 Sol respectively. Bug fixes and logic changes, however small, stay with Opus or Astra even if you know the fix. If in doubt, use Opus or Astra. Never downgrade because they are unavailable.
- Cap Astra at `xhigh`, others at `high`, including briefs, skills and workers. Never use `max`, `ultra` or `ultrathink`. Keep fast mode (`fastMode`, `priority`, `ultrafast`, `/fast`) off unless the user requests it for this task.
- Run independent parts in parallel with subagents, such as investigations or edits to separate files. Start them together, in one message if possible. Give each implementer its own files or worktree. Keep dependent steps in order and small or tightly coupled work with one agent. Workers and implementers never delegate.
- Codex edits directly by default, except for parallel parts. Claude and Gemini coordinators delegate every edit, including one-word typos, tests, docs and fixes. If the host forbids delegating a small review fix, apply it directly and disclose it.
- Use the [implementation handoff](skills/code-review/references/codex-implementation.md) with scope and acceptance checks. Report the model or failure at closing. If required delegation fails, leave edits pending and explain. The coordinator plans, investigates, sequences, integrates, reviews, verifies independently and delivers.
- Verify ChatGPT sign-in before Codex delegation. Ask the user before using an API key.
- In T3 check `orchestrator_capabilities`. Set `runtimeMode: "auto"` only for Codex launches and delegations from `full-access`. Use Codex `reasoningEffort`, Claude `effort` and Antigravity thinking level. Cursor fallback uses `effort` for Opus and `reasoning_effort` for Neon.
- Outside `code-review`, use Astra for reviews with Opus as fallback. For an explicit single oracle use Opus. All at `high`.
- Give fresh findings-only reviewers the target, requirements and proof without rationale or prior findings. They report evidence, concerns and limits. No edits, fix management, new captures, publishing or handoffs. The coordinator confirms and prioritizes findings. Skills can't expand assignments.
- Apply the user's model or effort override in the launcher for that task only, within caps. Report unavailability without substitution.
- Batch independent calls with bounded output (`Promise.allSettled` in Codex code mode). Read all required text and recover clipped sections. Serialize dependent calls and writes.
- Use `wait-efficiently` for agents, CI, long commands, delays and T3 PR watches. Stop this thread’s watches before results or requests for input.

### When unsure

Check the facts. If still unsure what to do, even whether to implement something, consult the council before deciding. Only the coordinator convenes it. Workers and advisers return doubts to the coordinator. Continue independent work.

1. Ask GPT-6.3 Astra, Claude Opus 5.6 and Gemini 4 Neon at `high` independently in fresh read-only sessions, in parallel when possible. In T3 use Codex, Claude and Antigravity respectively, with Cursor alternatives above. Give each the same neutral question, goal, constraints, evidence and options.
2. Request the strongest case for and against, concrete risks, simpler alternatives including doing nothing, a recommendation and what would change it.
3. Check the strongest objection. Test disputed assumptions or share opposing arguments for rebuttal. Follow the evidence even against a majority. Briefly explain the choice and remaining uncertainty.

Respect delegation limits. Report missing members and use available advice. Ask the user if unresolved. Leave intent, scope and approvals to the user. Advice grants no authority and never counts as review. Follow `code-review` escalation for disputed findings. Avoid duplicate consultations.

## Outcome and completion

- Build or fix requests authorize local edits and verification. Questions and problem descriptions alone call for assessment.
- Check challenges against evidence. Explain any correction or why the conclusion stands.
- Define success for open-ended work. Try other in-scope approaches on failure. Ask before changing the deliverable. Pause only for blockers or required check-ins.
- Verify the request and corrections. Show proof, unfinished work and blockers. Label polish optional.

## Working rules

- Avoid forced deletion (`rm -f`, `rm -rf`, `--force`) in routine cleanup. Use plain `rm` for verified disposable files and `rmdir` for empty directories. Inspect any blocked target and error before retrying.
- Load relevant skills only. The user's instructions take precedence. Name the skill and quote any rule causing a pause, question or departure from the request.
- Work on a branch in a dedicated git worktree. Never push agent-authored commits to the default branch.
- Push, open or update PRs only when the user or an authorized workflow asks. Otherwise show a local checkpoint. Use `pr-proof-pack` after pushing finished work.
- Keep each story and follow-ups in one PR. Use `gh stack` only for dependent review units.
- At implementation handoff, suggest `$code-review` once without starting it. Skip if requested, run or waived for the current changes.
- Before marking ready or merging, get `code-review` on current changes unless the user waives it. Check in with findings, fixes, proof and CI.
- Never bypass merge protections or checks. For GitHub queues, after check-in run `gh pr merge <pr-url> --match-head-commit <reviewed-head>` and verify entry and merge on GitHub.
- Use only requested review workflows and required lenses. Review bots like OpenClaw `$autoreview` need the user's per-task opt-in.
- Post PR or issue comments without asking again if the user requests them or an authorized workflow requires them. Limit bot commands to those a named workflow requires on PRs the user authored or substantially contributed to.
- Follow the requested channel and applicable local workflow. Asking someone to merge doesn't authorize you to approve or merge.
- Keep private skill names, paths and details out of public work.
- Use types or adapters in TypeScript. Never use `as any`. Skip decorative comment separators. E2E and Maestro workflows stay manually triggered.

## Effect code

Before editing Effect code, read all of `node_modules/effect/AGENTS.md`. Check APIs against installed source, including prerelease `effect/unstable/*` modules.

## Browser work in T3 Code

Use T3’s `preview_*` for public browsing, shopping and forms, including when the user wants to watch or take over. If they want to submit a form themselves, verify the fields and leave the filled tab open for them.

Use Dia when the user requests it, the task needs their browser profile, account or sign-in, or T3’s browser is unavailable. If a public form in T3 presents a CAPTCHA, let the user solve it in place so they keep their progress.

- In Dia, prefer the active provider’s browser extension when its tools are available in this session.
- Codex tries its browser integration first. If it reports “The browser access host is unavailable” or cannot find Dia, try the bundled extension through `mcp__node_repl__js` before `dia` MCP. Read `/Applications/ChatGPT.app/Contents/Resources/plugins/openai-bundled/plugins/chrome/skills/control-chrome/SKILL.md` for setup and operation. Reuse the connection and stay in Dia.
- In that bundled client, Dia can appear as `Chrome`. Check `agent.browsers.list()` and the parent app of `ChatGPT for Chrome` on macOS. Use `agent.browsers.get("chrome")` for Dia only when there is one Chrome extension connection and Dia owns the sole helper. If ambiguous, use `dia` MCP instead of guessing.
- Claude uses `mcp__chrome__*` under T3 and `mcp__claude-in-chrome__*` elsewhere. Read `anthropic-skills:chrome-browser` before the first Claude extension call. See [setup](claude/README.md#claude-extension-under-t3).
- If a site asks for browser permission, ask the user to click Allow, then retry.
- If the extension is unavailable, use `dia` MCP tools. Dia asks the user to approve each new connection. Keep one server for the session without restarting, running a second or reconnecting per task.
- Open a new Dia tab and leave their other tabs alone.
- Choose Google sign-in when offered. Use the user's signed-in work Google account if offered, otherwise their already signed-in personal Gmail.
- At a password, passkey, two-factor, CAPTCHA, payment or new OAuth consent prompt, pause and ask the user to handle it in the browser. Wait for their confirmation.
- If no route works, report what failed and why. Keep the task in Dia and that profile.

## Claude Code

### Browser work

Follow [T3 browser rules](#browser-work-in-t3-code) in T3. Elsewhere, use Claude Chrome for websites, signed-in state, screenshots and browser validation, keeping those Google sign-in and pause rules. If unavailable, report the blocker. Don't install another browser harness, change authentication or bypass connection consent. The UI implementer follows `frontend-ui-validation` and reviewers and proof-pack authors reuse its evidence.

### Named workers

Follow the [Claude defaults and named-worker model table](claude/README.md). For installed roles, use `Agent` with the matching `subagent_type`, model and effort per call. Give workers the original task or exact quoted requirements and verify their results. Give a read-only worker a concrete check if it falls short. Route edits through [Model turns](#model-turns).
