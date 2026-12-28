#!/usr/bin/env node
import * as Schema from "effect/Schema";
import { text } from "node:stream/consumers";

import { deadAddresses, readStatus } from "./status.mjs";
import { openT3 } from "./t3.mjs";

const Event = Schema.fromJsonString(Schema.Struct({
  stop_hook_active: Schema.optional(Schema.Boolean),
  last_assistant_message: Schema.optional(Schema.NullOr(Schema.String)),
}));

const longTurn = 3 * 60_000;

/** What a finished turn still owes the user. Each entry is a fact this program looked up, not the agent's own claim. */
export async function missingFrom({ thread, reply, hasReview, now, check }) {
  const missing = [];
  const open = thread.pullRequests.filter((pull) => pull.state === "open");
  const status = readStatus(reply);
  for (const pull of open) {
    if (pull.conflicting) missing.push(`Pull request #${pull.number} conflicts with its base branch. Resolve that and rerun the checks it affects. If the right resolution is the user's choice, ask them.`);
    // T3 shows a watched thread as waiting while checks run, which would hide a question from the user.
    const wouldHideQuestion = pull.checks === "pending" && status?.needs;
    if (!pull.watched && !wouldHideQuestion) missing.push(`Nothing will wake this thread when pull request #${pull.number} conflicts, fails or merges. Call watch_pull_request for ${pull.url} with until "checks", and leave it on when you hand back.`);
    if (!hasReview) missing.push(`No code review of pull request #${pull.number} has run in this thread. If the work is finished, run one. If it isn't, or the user waived the review, or it was reviewed elsewhere, say which.`);
  }
  const dead = await deadAddresses(reply, check);
  if (dead.length > 0) missing.push(`You gave the user an address that doesn't answer: ${dead.join(", ")}. Start it, or say it's stopped and how to start it.`);
  const worked = thread.run?.startedAt && now - thread.run.startedAt > longTurn;
  if ((worked || open.length > 0) && !status) {
    missing.push("End your reply with these three lines, for someone who has forgotten this thread. Name the thing itself, not a label:\nGoal: what this thread is for\nNow: where it stands, including whether anything is merged or live\nNeeds you: the one thing the user must do, or nothing");
  }
  return missing;
}

async function main() {
  const event = Schema.decodeUnknownSync(Event)(await text(process.stdin));
  // The agent has already been sent back once this turn. A second time could loop.
  if (event.stop_hook_active || !process.env.T3CODE_THREAD_ID) return;
  const t3 = openT3();
  const thread = t3.readThread(process.env.T3CODE_THREAD_ID);
  // Other agents are still working for this thread, so this isn't its final reply.
  if (!thread || thread.subagent || t3.waitingOnAgents(thread.id)) return;
  const missing = await missingFrom({ thread, reply: event.last_assistant_message, hasReview: t3.hasReview(thread.id), now: Date.now() });
  if (missing.length === 0) return;
  console.log(JSON.stringify({ decision: "block", reason: `Before you finish, fix what this check found. Then send your full final reply again, since the user reads only the last one.\n\n- ${missing.join("\n- ")}` }));
}

// A broken check must never trap an agent, so any fault lets the turn end and is reported on stderr.
if (import.meta.main) await main().catch((fault) => { console.error(`finish-check: ${fault.message}`); });
