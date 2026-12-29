#!/usr/bin/env node
import * as Schema from "effect/Schema";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import { overviewPage } from "./overview.mjs";
import { planHelperNotices, planResumes } from "./rules.mjs";
import { answers } from "./status.mjs";
import { openT3, sendToThread } from "./t3.mjs";

const help = `Keeps T3 Code threads moving without the user typing "continue".

  keeper.mjs            Watch threads and act. Runs until stopped.
  keeper.mjs --dry-run  Show what it would do and send nothing.
  keeper.mjs --once     Look once, then exit. Combine with --dry-run to try it.

  --only <thread id>    Act on this thread alone. Repeat for more.
  --port <number>       Overview page on 127.0.0.1 (default 4777).

It restarts turns that failed because of the connection, sign-in or a slow start. It tells a thread when a helper it is
waiting for never started. It never answers questions, approves
or merges anything.
To pause it, create ~/.local/state/thread-keeper/paused.

finish-check.mjs, beside this file, is a Stop hook for Claude Code and Codex. It sends an agent back once when its own
pull request conflicts, isn't watched or wasn't reviewed, when an address it gave doesn't answer, or when its reply
doesn't end with the thread's goal, state and what it needs from the user.`;

const Saved = Schema.fromJsonString(Schema.Struct({ memory: Schema.Any, told: Schema.Array(Schema.String), log: Schema.Array(Schema.Any) }));
const every = 15_000;
/** Any answer from the provider's address means the network is back. This sends no credentials and costs nothing. */
const hostOf = (provider) => (/claude/i.test(provider) ? "https://api.anthropic.com" : "https://chatgpt.com");

export function createKeeper({ t3, send, folder, dryRun = false, only = [], check = answers, clock = Date.now }) {
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, dryRun ? "dry-run.json" : "state.json");
  const state = fs.existsSync(file) ? structuredClone(Schema.decodeUnknownSync(Saved)(fs.readFileSync(file, "utf8"))) : { memory: {}, told: [], log: [] };
  const save = () => { fs.writeFileSync(`${file}.partial`, JSON.stringify(state)); fs.renameSync(`${file}.partial`, file); };

  return {
    state,
    async tick() {
      const now = clock();
      if (fs.existsSync(path.join(folder, "paused"))) return [];
      const threads = t3.readThreads().filter((thread) => only.length === 0 || only.includes(thread.id));
      const providers = [...new Set(threads.filter((thread) => thread.run?.status === "failed").map((thread) => thread.provider))];
      const up = new Set((await Promise.all(providers.map(async (name) => await check(hostOf(name)) ? name : null))).filter(Boolean));
      const resumes = planResumes({ threads, lastGoodAt: t3.lastGoodAt, memory: state.memory, now, reachable: (name) => up.has(name) });
      const notices = planHelperNotices({ threads, helpers: t3.unstartedHelpers(), told: state.told, now });
      const seen = new Map(threads.map((thread) => [thread.id, thread.run?.id]));
      // Saved before sending. A crash here loses one message, where the other order could send it twice.
      Object.assign(state, { memory: resumes.memory, told: notices.told });
      save();
      const done = [];
      for (const { message, ...action } of [...resumes.actions, ...notices.actions]) {
        const current = t3.readThread(action.threadId);
        // The user or T3 got there first. T3 would deliver this as the answer to an open question, so never send into one.
        if (!current || current.hidden || current.queued || current.question || current.run?.id !== seen.get(action.threadId)) continue;
        const entry = { ...action, at: now };
        if (!dryRun) await send(action.threadId, message).catch((fault) => {
          entry.failed = fault.message;
          // Nothing arrived, so this failure still needs a restart. The try still counts, which keeps retries limited.
          if (action.kind === "resume") state.memory[action.threadId].lastRun = null;
        });
        done.push(entry);
      }
      state.log = [...state.log, ...done].slice(-200);
      if (done.length > 0) save();
      return done;
    },
  };
}

async function main() {
  const { values } = parseArgs({ options: { "dry-run": { type: "boolean" }, once: { type: "boolean" }, only: { type: "string", multiple: true }, port: { type: "string", default: "4777" }, help: { type: "boolean", short: "h" } } });
  if (values.help) { console.log(help); return; }
  const t3 = openT3();
  const folder = path.join(process.env.XDG_STATE_HOME ?? path.join(os.homedir(), ".local/state"), "thread-keeper");
  const keeper = createKeeper({ t3, send: sendToThread, folder, dryRun: values["dry-run"], only: values.only });
  const look = async () => {
    for (const entry of await keeper.tick()) console.log(`${new Date(entry.at).toISOString()} ${values["dry-run"] ? "would " : ""}${entry.kind === "resume" ? "restart" : "report a stuck helper to"} "${entry.title}" (${entry.why})${entry.failed ? ` FAILED: ${entry.failed}` : ""}`);
  };
  if (values.once) { await look(); return; }
  const environment = fs.readFileSync(path.join(process.env.T3CODE_HOME ?? path.join(os.homedir(), ".t3"), "userdata/environment-id"), "utf8").trim();
  const link = (id) => `https://app.t3.codes/threads/${environment}/${encodeURIComponent(id)}`;
  http.createServer((request, response) => {
    // Another site's page can point its own name at this address, so only answer to the local name.
    if (!["127.0.0.1", "localhost"].includes((request.headers.host ?? "").split(":")[0])) { response.writeHead(403).end(); return; }
    response.setHeader("content-type", "text/html; charset=utf-8");
    response.end(overviewPage({ threads: t3.readThreads(), log: keeper.state.log, link, now: Date.now() }));
  }).listen(Number(values.port), "127.0.0.1");
  for (;;) {
    await look().catch((fault) => console.error(`${new Date().toISOString()} ${fault.message}`));
    await new Promise((resolve) => { setTimeout(resolve, every); });
  }
}

if (import.meta.main) await main();
