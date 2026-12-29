import { causeInWords, causeOf } from "./failures.mjs";
import { restartOutlook } from "./rules.mjs";
import { readStatus } from "./status.mjs";

const escape = (text) => String(text).replaceAll(/[&<>"']/g, (character) => `&#${character.codePointAt(0)};`);

function ago(at, now) {
  const minutes = Math.max(0, Math.round((now - at) / 60_000));
  if (minutes < 60) return `${minutes} min ago`;
  return minutes < 48 * 60 ? `${Math.round(minutes / 60)} h ago` : `${Math.round(minutes / 1440)} days ago`;
}

/** The question a reply ends on, for threads whose last reply came before the three closing lines existed. */
function closingQuestion(reply) {
  const last = (reply ?? "").trim().split(/\n+/).at(-1) ?? "";
  return last.includes("?") ? last.replaceAll(/\[([^\]]+)\]\([^)]*\)/g, "$1").replaceAll(/[*`]/g, "").slice(-240) : null;
}

const pullText = (pull) => `#${pull.number} ${pull.state === "open" ? pull.draft ? "draft" : "open" : pull.state}${pull.state !== "open" ? "" : pull.conflicting ? ", conflicts" : pull.checks === "failing" ? ", checks failing" : ""}`;

export function describeThread(thread, tried, now, paused) {
  const status = readStatus(thread.reply?.text);
  const card = { id: thread.id, title: thread.title, goal: status?.goal ?? null, now: status?.now ?? null, needs: null,
    pulls: thread.pullRequests.map((pull) => ({ url: pull.url, text: pullText(pull) })), when: ago(thread.run?.endedAt ?? thread.run?.startedAt ?? now, now) };
  const run = thread.run?.status;
  if (thread.question) return { ...card, group: "you", needs: "Answer its question" };
  if (run === "failed") {
    if (thread.run.stoppedByUser) return { ...card, group: "rest", now: "You stopped it" };
    const stopped = `Stopped because ${causeInWords[causeOf(thread.run.failure)]}`;
    const outlook = restartOutlook(thread, tried, now);
    if (outlook === "will restart" && !paused) return { ...card, group: "stuck", now: stopped };
    const why = outlook === "gave up" ? "Restarting it kept failing" : "It won't restart by itself";
    return { ...card, group: "you", now: stopped, needs: `${why}. Open it and decide what to do` };
  }
  if (["running", "starting", "preparing", "waiting"].includes(run) || thread.queued) return { ...card, group: "working" };
  // A watched pull request wakes its own agent. An unwatched one stays broken until someone says so.
  const stuck = thread.pullRequests.find((pull) => pull.state === "open" && pull.conflicting && !pull.watched);
  const needs = (status ? status.needs : closingQuestion(thread.reply?.text)) ?? (stuck ? `Ask it to resolve the conflicts in #${stuck.number}` : null);
  return needs ? { ...card, group: "you", needs } : { ...card, group: "rest" };
}

const groups = [["you", "Needs you"], ["stuck", "Stopped, being restarted"], ["working", "Working"], ["rest", "Nothing needed"]];

const css = `:root{color-scheme:light dark;font:16px/1.5 system-ui}body{max-width:60rem;margin:2rem auto;padding:0 1rem}
h1{font-size:1.4rem}h2{font-size:1.1rem;margin-top:2rem}ul{list-style:none;padding:0}li{border-top:1px solid color-mix(in srgb,currentColor 20%,transparent);padding:.75rem 0}
p{margin:.15rem 0}.quiet{opacity:.7}a{color:inherit}`;

export function overviewPage({ threads, tried = {}, log, link, now, paused = false }) {
  const cards = threads.filter((thread) => !thread.subagent && (thread.snoozedUntil ?? 0) <= now).map((thread) => describeThread(thread, tried[thread.id], now, paused));
  const item = (card) => `<li><p><a href="${escape(link(card.id))}"><strong>${escape(card.title)}</strong></a> <span class="quiet">${escape(card.when)}</span></p>
${card.needs ? `<p><strong>Needs you:</strong> ${escape(card.needs)}</p>` : ""}${card.goal ? `<p>Goal: ${escape(card.goal)}</p>` : ""}${card.now ? `<p>Now: ${escape(card.now)}</p>` : ""}
${card.pulls.length > 0 ? `<p class="quiet">${card.pulls.map((pull) => `<a href="${escape(pull.url)}">${escape(pull.text)}</a>`).join(" · ")}</p>` : ""}</li>`;
  const section = ([key, name]) => {
    const own = cards.filter((card) => card.group === key);
    return own.length === 0 ? "" : `<h2>${name} (${own.length})</h2><ul>${own.map(item).join("")}</ul>`;
  };
  const history = log.length === 0 ? "" : `<h2>What the keeper did</h2><ul>${log.slice(-20).reverse()
    .map((entry) => `<li>${escape(ago(entry.at, now))}: ${entry.kind === "restart" ? "restarted" : "reported a stuck helper to"} <a href="${escape(link(entry.threadId))}">${escape(entry.title)}</a></li>`).join("")}</ul>`;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="30"><title>Threads</title><style>${css}</style>
<h1>Threads</h1>${paused ? "<p><strong>The keeper is paused, so nothing restarts.</strong></p>" : ""}${groups.map(section).join("")}${history}</html>`;
}
