import { causeInWords, causeOf, retryable } from "./failures.mjs";
import { readStatus } from "./status.mjs";

const minute = 60_000;
/** Waits before each restart, counted from the user's last message or the last finished turn. After these it gives up. */
const waits = [15_000, minute, 3 * minute, 10 * minute, 30 * minute, 60 * minute, 60 * minute, 60 * minute];
/** Once the provider works for other threads there's no outage left to wait out. */
const longestWaitWhenWorking = 3 * minute;
/** A thread that hasn't been tried yet waits no longer than this for others that keep failing. Their fault may be their own. */
const longestFirstWait = 10 * minute;
/** Threads that restart together compete for the same computer, so a long queue drains over a few minutes. */
const messagesAtOnce = 3;
/** Long enough to pick up on Monday what a closed laptop dropped on Friday. */
const oldestFailure = 96 * 60 * minute;
/** Nearly every helper starts within seconds. One that hasn't by now almost never does. */
const helperStart = 15 * minute;

const footer = "\n\nThis is an automatic message from the thread keeper on this computer, not from the user. It approves nothing: anything that needed the user's yes still does.";

export const resumeMessage = (cause) => `Your last turn stopped because ${causeInWords[cause]}. Continue where you left off. A command it started may have finished or still be running, so check before repeating anything that changes state. If you can't tell, say so instead of repeating it.${footer}`;

export const helperMessage = (titles) => `${titles.length === 1 ? "A helper" : "Helpers"} you started never began working: ${titles.map((title) => `"${title}"`).join(", ")}. T3 reports no error for this, so nothing else will wake you. Check once. If it still hasn't started, cancel it and give the same brief to a model that is available. If you no longer need it, cancel it and carry on.${footer}`;

export const neverStarted = (helper, now) => now - helper.since > helperStart;

/** Whether the keeper may start a turn here at all. T3 delivers a message as the answer to an open question, so never then. */
export const mayMessage = (thread, now) => !(thread.subagent || thread.hidden || thread.question || thread.queued || thread.run?.scheduled || thread.run?.stoppedByUser || (thread.snoozedUntil ?? 0) > now);

/** What will happen to a failed thread. The overview shows the same answer the keeper acts on. */
export function restartOutlook(thread, now) {
  if (!mayMessage(thread, now) || !retryable.has(causeOf(thread.run.failure)) || now - thread.run.endedAt > oldestFailure) return "left alone";
  return thread.run.failures > waits.length ? "gave up" : "will restart";
}

/**
 * Picks the failed threads to restart now. `handled` maps each thread to the failed turn it was last restarted from.
 * Pure, so recorded history can be replayed through it.
 */
export function planRestarts({ threads, handled, lastGoodAt, responded, reachable, now }) {
  const failed = threads.filter((thread) => thread.run?.status === "failed" && restartOutlook(thread, now) === "will restart" && handled[thread.id] !== thread.run.id)
    .sort((a, b) => b.run.endedAt - a.run.endedAt);
  // A restart that is still running and hasn't produced anything says nothing yet about whether the provider works.
  const inFlight = threads.filter((thread) => handled[thread.id] && ["preparing", "starting", "running"].includes(thread.run?.status) && now - thread.run.startedAt < helperStart);
  const answering = new Set(inFlight.filter(responded).map((thread) => thread.provider));
  const trying = new Set(inFlight.map((thread) => thread.provider));
  const actions = [];
  for (const thread of failed) {
    if (actions.length >= messagesAtOnce) break;
    const { provider, run } = thread;
    const works = answering.has(provider) || (lastGoodAt(provider) ?? 0) > run.endedAt;
    // While a provider looks down, one thread tries for all of them. Its success releases the others.
    if (!works && trying.has(provider)) continue;
    const others = failed.filter((other) => other.provider === provider);
    const mostFailures = Math.max(...others.map((other) => other.run.failures));
    const whenDown = run.failures === 1 ? Math.min(waits[mostFailures - 1], longestFirstWait) : waits[run.failures - 1];
    const ready = works ? run.endedAt + Math.min(waits[run.failures - 1], longestWaitWhenWorking) : others[0].run.endedAt + whenDown;
    // Trying while the network is down would only fill the thread with errors.
    if (now < ready || !reachable(provider)) continue;
    trying.add(provider);
    const cause = causeOf(run.failure);
    actions.push({ kind: "restart", threadId: thread.id, title: thread.title, why: cause, turn: run.id, message: resumeMessage(cause) });
  }
  return actions;
}

/** Tells an idle thread, once for each helper, that a helper it is waiting for never started. `told` holds the helpers already mentioned. */
export function planHelperNotices({ threads, helpers, told, now }) {
  const news = helpers.filter((helper) => neverStarted(helper, now) && !told.includes(helper.id));
  return threads.filter((thread) => thread.run?.status === "completed" && mayMessage(thread, now)
    // A new turn would bury what the user still has to answer. The overview shows them that instead.
    && !readStatus(thread.reply?.text)?.needs).flatMap((thread) => {
    const own = news.filter((helper) => helper.parent === thread.id);
    if (own.length === 0) return [];
    return [{ kind: "helper", threadId: thread.id, title: thread.title, why: "a helper never started", helpers: own.map((helper) => helper.id), message: helperMessage(own.map((helper) => helper.title)) }];
  }).slice(0, messagesAtOnce);
}
