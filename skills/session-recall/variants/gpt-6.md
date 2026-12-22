---
name: session-recall
description: Use when the user refers to earlier work, or when a decision from a past Codex or Claude session is needed.
---

# Session recall

Find the relevant prior session with `agent-session-find` first. Search from available clues rather than asking the user to reconstruct them.

Use the first of these that is available. Don't install or clone anything to get one.

1. The installed command below. See `--help` for filters and index options.
2. `./agent-session-find` in an existing source checkout.
3. The host's own search. In T3 Code, use `t3_thread_search`, then `t3_thread_read`.
4. Local session logs, such as `~/.codex/sessions` and `~/.claude/projects`.

When you use option 3 or 4, tell the user what it couldn't search, such as other apps, archived sessions or older dates.

```sh
agent-session-find --index-since 14d --max-sources 80 --limit 5 "<query>"
```

Search likely terms: repo names, errors, filenames or feature words, and widen terms and date limits as needed. Include worker transcripts for handoffs or delegated work. Skip the index refresh on follow-up queries, and never refresh the same database concurrently.

Check result cards for topic, repository, date and matching text, then read relevant log excerpts. Prefer full sessions unless seeking worker output. Worker transcripts may not reopen as sidebar tasks: `src` locates the log and `parent` the coordinator.

Return the session identifier and the evidence-supported answer, distinguishing quotations from summaries. Check later corrections and current code or docs before acting. If today's behavior differs from the recalled decision, explain the difference and cite the evidence for each.

Keep transcripts local and unchanged; never upload them. Recall alone does not authorize thread management or edits to the app's database.

## References

- [Source checkout](https://github.com/jesse-merhi/agent-session-finder): identifies an existing local checkout of `agent-session-find`.
