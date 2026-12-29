#!/usr/bin/env node
import * as Schema from "effect/Schema";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import { overviewPage } from "./overview.mjs";
import { mayMessage, planHelperNotices, planRestarts } from "./rules.mjs";
import { answers } from "./status.mjs";
import { openT3, sendToThread } from "./t3.mjs";

/** Fixed, so that a second keeper finds it taken and stops instead of sending everything twice. */
const port = 4777;

const help = `Keeps T3 Code threads moving without the user typing "continue".

  keeper.mjs            Watch threads and act. Runs until stopped.
  keeper.mjs --dry-run  Show what it would do and send nothing.
  keeper.mjs --once     Look once, then exit. Combine with --dry-run to try it.

  --only <thread id>    Act on this thread alone. Repeat for more.

It restarts turns that failed because of the connection, sign-in or a slow start. It tells a thread when a helper it is
waiting for never started. It never answers questions, approves or merges anything.
http://localhost:${port} shows every thread and what it needs from you.
To pause it, create ~/.local/state/thread-keeper/paused.

finish-check.mjs, beside this file, sends an agent back once when its own pull request conflicts, isn't watched or wasn't
reviewed, when an address it gave doesn't answer, when a helper never started, or when its reply doesn't end with the
thread's goal, state and what it needs from the user. To turn it on, add this to ~/.claude/settings.json for Claude Code
or ~/.codex/hooks.json for Codex:

  {"hooks": {"Stop": [{"hooks": [{"type": "command", "command": "node ${path.join(import.meta.dirname, "finish-check.mjs")}", "timeout": 20}]}]}}`;

const Saved = Schema.fromJsonString(Schema.Struct({ handled: Schema.Record(Schema.String, Schema.String), told: Schema.Array(Schema.String), log: Schema.Array(Schema.Any) }));
const every = 15_000;
/** T3 refuses messages while it is closed or starting. */
const waitAfterRefusal = 60_000;
/** Any answer from the provider's address means the network is back. This sends no credentials and costs nothing. */
const hostOf = (provider) => (/claude/i.test(provider) ? "https://api.anthropic.com" : "https://chatgpt.com");

export function createKeeper({ t3, send, folder, dryRun = false, only = [], check = answers, clock = Date.now }) {
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, dryRun ? "dry-run.json" : "state.json");
  const state = fs.existsSync(file) ? structuredClone(Schema.decodeUnknownSync(Saved)(fs.readFileSync(file, "utf8"))) : { handled: {}, told: [], log: [] };
  const save = () => { fs.writeFileSync(`${file}.partial`, JSON.stringify(state)); fs.renameSync(`${file}.partial`, file); };
  const paused = () => fs.existsSync(path.join(folder, "paused"));
  let quietUntil = 0;

  /** Marks an action as done, and returns how to undo that if the message never arrives. */
  function record({ kind, threadId, turn, helpers }) {
    const before = { handled: { ...state.handled }, told: state.told };
    if (kind === "restart") state.handled[threadId] = turn;
    else state.told = [...state.told, ...helpers];
    return () => Object.assign(state, before);
  }

  return {
    paused,
    state,
    async tick() {
      const now = clock();
      if (paused() || now < quietUntil) return [];
      const threads = t3.readThreads().filter((thread) => only.length === 0 || only.includes(thread.id));
      const helpers = t3.unstartedHelpers();
      // Forget threads that got somewhere and helpers that are gone.
      state.handled = Object.fromEntries(threads.filter((thread) => state.handled[thread.id] && thread.run?.status !== "completed").map((thread) => [thread.id, state.handled[thread.id]]));
      state.told = state.told.filter((id) => helpers.some((helper) => helper.id === id));
      const providers = [...new Set(threads.filter((thread) => thread.run?.status === "failed").map((thread) => thread.provider))];
      const up = new Set((await Promise.all(providers.map(async (name) => await check(hostOf(name)) ? name : null))).filter(Boolean));
      const actions = [
        ...planRestarts({ threads, handled: state.handled, lastGoodAt: t3.lastGoodAt, responded: t3.responded, reachable: (name) => up.has(name), now }),
        ...planHelperNotices({ threads, helpers, told: state.told, now }),
      ];
      const done = [];
      for (const { message, ...action } of actions) {
        const current = t3.readThread(action.threadId);
        // The user or T3 got there first.
        if (!current || !mayMessage(current, now) || current.run?.id !== threads.find((thread) => thread.id === action.threadId).run.id) continue;
        // Saved before sending. A crash here loses one message, where the other order could send it twice.
        const undo = record(action);
        save();
        if (!dryRun) {
          try { await send(action.threadId, message); } catch (fault) {
            undo();
            save();
            if (quietUntil === 0) console.error(`T3 isn't taking messages. Trying again every minute. ${fault.message}`);
            quietUntil = now + waitAfterRefusal;
            break;
          }
          quietUntil = 0;
        }
        done.push({ kind: action.kind, threadId: action.threadId, title: action.title, why: action.why, at: now });
      }
      state.log = [...state.log, ...done].slice(-200);
      save();
      return done;
    },
  };
}

/** Resolves once this is the only keeper running. */
function listen(server) {
  return new Promise((resolve, reject) => {
    server.once("error", (fault) => reject(fault.code === "EADDRINUSE" ? new Error(`Port ${port} is taken, so a keeper is probably already running.`) : fault));
    server.listen(port, "127.0.0.1", resolve);
  });
}

async function main() {
  const { values } = parseArgs({ options: { "dry-run": { type: "boolean" }, once: { type: "boolean" }, only: { type: "string", multiple: true }, help: { type: "boolean", short: "h" } } });
  if (values.help) { console.log(help); return; }
  const t3 = openT3();
  const folder = path.join(process.env.XDG_STATE_HOME ?? path.join(os.homedir(), ".local/state"), "thread-keeper");
  const keeper = createKeeper({ t3, send: sendToThread, folder, dryRun: values["dry-run"], only: values.only });
  const look = async () => {
    for (const entry of await keeper.tick()) console.log(`${new Date(entry.at).toISOString()} ${values["dry-run"] ? "would " : ""}${entry.kind === "restart" ? "restart" : "report a stuck helper to"} "${entry.title}" (${entry.why})`);
  };
  if (values.once && values["dry-run"]) { await look(); return; }
  const environment = fs.readFileSync(path.join(process.env.T3CODE_HOME ?? path.join(os.homedir(), ".t3"), "userdata/environment-id"), "utf8").trim();
  const link = (id) => `https://app.t3.codes/threads/${environment}/${encodeURIComponent(id)}`;
  const server = http.createServer((request, response) => {
    // Another site's page can point its own name at this address, so only answer to the local name.
    if (!["127.0.0.1", "localhost"].includes((request.headers.host ?? "").split(":")[0])) { response.writeHead(403).end(); return; }
    try {
      const page = overviewPage({ threads: t3.readThreads(), log: keeper.state.log, link, now: Date.now(), paused: keeper.paused() });
      response.setHeader("content-type", "text/html; charset=utf-8");
      response.end(page);
    } catch (fault) {
      response.writeHead(500, { "content-type": "text/plain; charset=utf-8" }).end(`The keeper can't read T3's threads: ${fault.message}`);
    }
  });
  await listen(server);
  if (values.once) { await look(); server.close(); return; }
  for (;;) {
    await look().catch((fault) => console.error(`${new Date().toISOString()} ${fault.message}`));
    await new Promise((resolve) => { setTimeout(resolve, every); });
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) await main().catch((fault) => { console.error(fault.message); process.exitCode = 1; });
