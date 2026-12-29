#!/usr/bin/env node
import fs from "node:fs";
import { parseArgs } from "node:util";

import { passingCause } from "./failures.mjs";
import { helperOpening, openT3, sendToThread } from "./t3.mjs";

const help = `Restarts T3 Code threads that stopped by themselves, so the user needn't type "continue".

  keeper.mjs            Watch threads and act. Runs until stopped. Run one copy.
  keeper.mjs --dry-run  Look once, show what it would do and send nothing.

It restarts a turn that failed because of the connection, sign-in or a slow start, up to eight times. It tells a thread
once when a helper it is waiting for never started. It never answers questions, approves or merges anything, and it
leaves alone threads the user stopped, settled or snoozed, and scheduled runs.`;

const minute = 60_000;
const every = 15_000;
/** Waits before each try, counted since the thread last finished a turn or the user last wrote. */
const waits = [every, minute, 3 * minute, 10 * minute, 30 * minute, 60 * minute, 60 * minute, 60 * minute];
/** Long enough to pick up on Monday what a closed laptop dropped on Friday. */
const oldestFailure = 96 * 60 * minute;
/** Nearly every helper starts within seconds. One that hasn't by now almost never does. */
const helperStart = 15 * minute;
/** Each message can lead to a new helper that doesn't start either, so stop after this many until the user writes. */
const mostHelperMessages = 3;
/** T3 may be closed or updating, or may refuse one thread for a reason of its own. */
const waitAfterRefusal = 5 * minute;

const footer = "\n\nThis is an automatic message from the thread keeper on this computer, not from the user. It approves nothing: anything that needed the user's yes still does. If your last reply asked the user for something, ask again.";

/** The message a thread needs now, if any. */
export function messageFor(thread, now) {
  const { run } = thread;
  if (run.status === "failed") {
    const cause = passingCause(thread.failure);
    const wait = waits[Math.max(thread.failures, 1) - 1];
    if (!cause || wait === undefined || now - run.endedAt < wait || now - run.endedAt > oldestFailure) return null;
    return { needsProvider: true, text: `Your last turn stopped because ${cause}. Continue where you left off. A command it started may have finished or still be running, so check before repeating anything that changes state. If you can't tell, say so instead of repeating it.${footer}` };
  }
  if (run.status !== "completed" || thread.helperMessages >= mostHelperMessages) return null;
  // A turn requested after a helper was overdue has already been told about it, by this program or by the user.
  const stuck = thread.unstartedHelpers.filter((helper) => now > helper.since + helperStart && run.requestedAt < helper.since + helperStart);
  if (stuck.length === 0) return null;
  return { needsProvider: false, text: `${helperOpening}: ${stuck.map((helper) => `"${helper.title}"`).join(", ")}. T3 reports no error for this, so nothing else will wake you. Check once. If it still hasn't started, cancel it and give the same brief to a model that is available. If you no longer need it, cancel it and carry on.${footer}` };
}

/** Any answer from the provider's address means the network is back. This sends no credentials and costs nothing. */
async function online(provider) {
  try {
    await fetch(/claude/i.test(provider) ? "https://api.anthropic.com" : "https://chatgpt.com", { signal: AbortSignal.timeout(3000), redirect: "manual" });
    return true;
  } catch {
    return false;
  }
}

/** Looks once and sends what is due. `refused` maps a turn whose message T3 didn't take to when to try it again. */
export async function look({ t3, send, reachable = online, refused, now }) {
  const sent = [];
  const reached = new Map();
  for (const thread of t3.threads(now)) {
    const message = now < (refused.get(thread.run.id) ?? 0) ? null : messageFor(thread, now);
    if (!message) continue;
    if (message.needsProvider && !reached.has(thread.provider)) reached.set(thread.provider, await reachable(thread.provider));
    if (message.needsProvider && !reached.get(thread.provider)) continue;
    // The user or T3 may have got there first.
    if (t3.thread(thread.id, now)?.run.id !== thread.run.id) continue;
    try {
      await send(thread.id, message.text);
      sent.push(thread);
    } catch (fault) {
      refused.set(thread.run.id, now + waitAfterRefusal);
      console.error(`T3 didn't take a message for "${thread.title}": ${fault.message}`);
      // If T3 is closed, every message would fail. The next look goes on to the other threads.
      break;
    }
  }
  return sent;
}

async function main() {
  const { values } = parseArgs({ options: { "dry-run": { type: "boolean" }, help: { type: "boolean", short: "h" } } });
  if (values.help) { console.log(help); return; }
  const t3 = openT3();
  const refused = new Map();
  const report = async (send, verb) => {
    for (const thread of await look({ t3, send, refused, now: Date.now() })) console.log(`${new Date().toISOString()} ${verb} "${thread.title}"`);
  };
  if (values["dry-run"]) { await report(async () => {}, "would message"); return; }
  for (;;) {
    await report(sendToThread, "messaged").catch((fault) => console.error(`${new Date().toISOString()} ${fault.message}`));
    await new Promise((resolve) => { setTimeout(resolve, every); });
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) await main();
