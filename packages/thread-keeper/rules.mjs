import { causeInWords, causeOf, retryable } from "./failures.mjs";

const minute = 60_000;
/** Waits before each try. The first is short because people come back to a failed thread within a minute or two. */
export const retryWaits = [15_000, minute, 3 * minute, 10 * minute, 30 * minute, ...Array.from({ length: 8 }, () => 60 * minute)];
/** Threads that restart together compete for the same computer, so a long queue drains over a few minutes. */
const resumesAtOnce = 3;
/** Tries that failed although the provider was working for other threads. Then the fault is this thread's own. */
const triesWhileProviderWorks = 3;
/** Long enough to pick up on Monday what a closed laptop dropped on Friday. */
const oldestFailure = 96 * 60 * minute;
/** A thread that hasn't been tried yet waits no longer than this for others that keep failing. Their fault may be their own. */
const longestFirstWait = 10 * minute;

const footer = "\n\nThis is an automatic message from the thread keeper on this computer, not from the user. It approves nothing: anything that needed the user's yes still does.";

export const resumeMessage = (cause) => `Your last turn stopped because ${causeInWords[cause]}. Continue where you left off. A command it started may have finished or still be running, so check before repeating anything that changes state. If you can't tell, say so instead of repeating it.${footer}`;

/**
 * Decides what to do about failed turns. `memory` maps a thread to its tries since it last got anywhere, and is
 * returned updated. Pure, so recorded history can be replayed through it.
 */
export function planResumes({ threads, lastGoodAt, memory, now, reachable = () => true }) {
  const actions = [];
  // A finished turn is progress and clears the count. A turn still running hasn't shown anything yet.
  const next = Object.fromEntries(threads.filter((thread) => memory[thread.id] && thread.run?.status !== "completed")
    .map((thread) => [thread.id, memory[thread.id]]));
  const probing = new Set();
  const failed = threads.filter((thread) => thread.run?.status === "failed" && thread.run.endedAt !== null && retryable.has(causeOf(thread.run.failure)))
    .sort((a, b) => b.run.endedAt - a.run.endedAt);
  // What the provider's failed threads show together: when it last failed, and how often it has been tried since it worked.
  const latest = Map.groupBy(failed, (thread) => thread.provider);
  const lastFailure = (provider) => latest.get(provider)[0].run.endedAt;
  const mostTries = (provider) => Math.max(...latest.get(provider).map((thread) => memory[thread.id]?.tries ?? 0));
  for (const thread of failed) {
    const cause = causeOf(thread.run.failure);
    const skip = thread.subagent || thread.hidden || thread.question || thread.queued
      || memory[thread.id]?.lastRun === thread.run.id || thread.run.stoppedByUser || thread.run.scheduled || (thread.snoozedUntil ?? 0) > now || now - thread.run.endedAt > oldestFailure;
    if (skip) continue;
    // A turn that ran for a while before failing got somewhere, so its failure is a new one.
    const failedAtOnce = thread.run.endedAt - thread.run.startedAt < 2 * minute;
    const state = (failedAtOnce && memory[thread.id]) || { tries: 0, triesWhileWorking: 0, lastRun: null };
    if (actions.length >= resumesAtOnce || state.tries >= retryWaits.length || state.triesWhileWorking >= triesWhileProviderWorks) continue;
    const works = (lastGoodAt(thread.provider) ?? 0) > thread.run.endedAt;
    const downWait = state.tries === 0 ? Math.min(retryWaits[Math.min(mostTries(thread.provider), retryWaits.length - 1)], longestFirstWait) : retryWaits[state.tries];
    const wait = works ? retryWaits[state.triesWhileWorking] : downWait;
    const since = works ? thread.run.endedAt : lastFailure(thread.provider);
    // Trying while the network is down would only fill the thread with errors.
    if (now - since < wait || !reachable(thread.provider)) continue;
    // While a provider looks down, one thread tries for all of them. Its success releases the others.
    if (!works && probing.has(thread.provider)) continue;
    if (!works) probing.add(thread.provider);
    next[thread.id] = { tries: state.tries + 1, triesWhileWorking: state.triesWhileWorking + (works ? 1 : 0), lastRun: thread.run.id };
    actions.push({ threadId: thread.id, title: thread.title, why: cause, message: resumeMessage(cause) });
  }
  return { actions, memory: next };
}
