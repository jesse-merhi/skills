---
name: proof-pack
description: 'Explain finished work with evidence in chat, or check and update PR descriptions and proof after pushing.'
---

# Proof pack

Write for someone who missed the conversation. Lead with what changed for them and why it matters. Put any limit that affects their decision beside the claim.

## Check the whole result

Compare the request with the final diff or finished artifact yourself. Include relevant uncommitted and new files for local work. Treat summaries as leads. Reconcile review fixes and reversions through the current revision. Keep evidence that still applies and flag anything you can no longer verify.

Cover every meaningful change. Separate the requested outcome from extras, even a small unrelated fix. Group worthwhile cleanup by what it simplifies. Include taste and design choices the user left open, including those reported by workers, with the alternatives actually considered. Never infer alternatives from the diff. Say what was deferred and where it is tracked, or whether tracking is absent or unknown.

Match the detail to the reader. Skip empty sections, private details and internal deliberations. A verified typo can take one sentence.

## Chat or local handoff

Show the result directly. Pair comparable before and after values, output or inspected media with captions explaining the difference. Show a new capability on its own. Distinguish observations from supporting checks and untested behavior. Say what remains local or needs action when it matters. Stop here for chat alone. No PR, provider access or upload is required.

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
