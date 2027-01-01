---
name: proof-pack
description: 'Explain finished work with screenshots, video or text in chat, or check and update PR descriptions and proof after pushing.'
---

# Proof pack

Write for someone who missed the conversation. Give the title a verb and name the full outcome, including what happens after the action. For example, “Schedule PDF exports and email each client their own report”. For a typo, just show the correction in one sentence.

## Check the whole result

Compare the original request, ticket and follow-ups with the final diff or finished artifact yourself. Include relevant uncommitted and new files for local work. Treat summaries as leads. Reconcile review fixes and reversions through the current revision. Reuse evidence only where it still applies.

## Show the result

In chat and PRs, lead with what people can do now, then walk through the main tasks. Start where the person would discover the feature. Show the action and its result together. Show each step with real screenshots. Use [live recordings](references/media.md) only when the claim depends on motion or timing, such as a gesture, transition or layout jump, or when explicitly requested; follow [game-dev](../game-dev/SKILL.md#film-gameplay-for-developers) for gameplay and keep recordings outside [temporary storage](../cleanup/SKILL.md#during-a-task). Multiple steps alone call for stills. For nonvisual work, show representative input and actual output. Pair comparable before and after states. Show a new capability on its own.

For UI changes, draw a box around the affected area on each real screenshot. Attach a short, plain-language label to each box. On A, say what happened before. On B, say what changed and why it helps. For example, “Checkmark at the far right” and “Checkmark beside the name for easier scanning”. A shared caption alone is insufficient. Anchor boxes and labels to the image as it scales. If space is tight, key each box to a numbered note beside its screenshot. Keep the UI readable.

Finish with short lists of every meaningful change in the revision, in this order. Skip empty lists.

- **What you asked for** — match each outcome to an explicit request. Keep local follow-ups distinct from what the PR includes.
- **What wasn’t explicitly requested** — include added behaviour, defaults, small unrelated fixes and worthwhile cleanup. Say what each changes and show visible extras with a screenshot or clip beside each item. Reuse a relevant moment by timestamp if it’s already shown above.

Include design choices left open and alternatives actually considered, including those reported by workers. Never infer alternatives from the diff. Flag consequential gaps beside the affected claim, including deferred work and its tracking status. Keep private details and internal deliberations out.

Do the checks privately. Leave out routine assurances such as “verified locally”. Unless requested or required by the destination, omit verification sections, test and CI summaries, code-only proof, change counts, review history and release checklists. Keep limitations that change what readers can rely on or need to do.

## Chat or local handoff

On the first or full UI handoff, inventory the entire change against its base. Cover every affected page and meaningful state, including relevant desktop and phone layouts, dialogs, empty and populated views, errors, permission differences and outcomes. Inspect real app captures. Label older evidence and name any missing views.

Treat back-to-back feedback as one batch. Apply all clear fixes, including trivial ones. In each follow-up handoff, briefly recap what changed and show the latest screenshots of substantive fixes only. Skip repeat screenshots for trivial edits such as typos.

Assume the user missed earlier updates until they comment on the revised result or explicitly acknowledge it. Until then, carry the recap and current substantive views forward alongside new fixes. Comments on older screenshots, unrelated feedback and “continue” don’t count. Once they respond to the update, show only subsequent changes. Never wait for acknowledgement to keep working.

In T3, show a user-paced inline gallery with named views, direct navigation and previous/next buttons. Show matching **A · Before** on the left and **B · After** on the right at the same scale. Show new screens alone. If the pair becomes hard to read, use a full-width Before/After switch that keeps the same view and framing. Let readers hide the annotations. Size to the chat pane, with wrapping controls and comfortable tap targets. No hover-only actions or horizontal page scrolling.

Before `html_render`, check `html_preview` at desktop and phone widths (e.g. 728 and 360 CSS pixels). Inspect the tightest view in both layouts for readable details, accurate marks and reachable controls. If inline HTML is unavailable, embed captioned screenshots directly in chat. Links alone are insufficient. Follow [Media](references/media.md) for local video delivery. Keep PRs in the provider’s native format.

Use [Proof selection](references/proof-selection.md) when choosing examples. Stop here for chat alone. No PR, provider access or upload is required.

## PR

### 1. Check

Read the PR and diff using the [GitHub](references/github.md) or [Bitbucket](references/bitbucket.md) guide. Check the description and attachments against the full base-to-head change. Preserve accurate material. Resolve routine choices from PR and repository evidence.

In the target checkout, count the changes against the PR's resolved base and head:

```sh
pr-net-diff --base <BASE-SHA> --head <HEAD-SHA> --markdown
```

For a check-only request, also assess the PR's evidence and existing attachments against [Proof selection](references/proof-selection.md) without changing them, then report the findings and stop.

### 2. Capture

Choose evidence with [Proof selection](references/proof-selection.md) and handle screenshots or recordings with [Media](references/media.md). Reuse current UI proof from the implementation owner; ask that owner for missing or stale UI coverage instead of repeating validation. Capture other proof only if missing or stale.

### 3. Update

Use [PR writing](references/pr-writing.md) for a reviewer who missed the development conversation. Keep private notes and internal deliberations out of the PR.

Verify the signed-in account belongs to the user and they authored the PR. Update the title, description or proof attachments only when the user's request or an authorized workflow covers publishing. Otherwise deliver the draft and media locally and skip publication. For another author's PR, prepare the proposed changes, then ask before editing. Limit changes to the proof pack; put evidence in the body, not comments.

Before publishing, recheck the PR's base, head, title and body. If anything changed, reconcile newer edits and repeat the affected checks, counts and captures before publishing.

### 4. Verify

Verify publication using the provider guide, and inspect the finished media using [Media](references/media.md). Report the PR link, what changed and anything unfinished.
