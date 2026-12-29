import * as Schema from "effect/Schema";
import { execFile } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";

const execute = promisify(execFile);
const home = process.env.T3CODE_HOME ?? path.join(os.homedir(), ".t3");

const optional = (schema) => Schema.optional(Schema.NullOr(schema));
const PullRequest = Schema.Struct({
  url: Schema.String,
  number: Schema.Number,
  source: Schema.String,
  watch: optional(Schema.Any),
  endedWatch: optional(Schema.Struct({ wakes: optional(Schema.Number) })),
  snapshot: Schema.NullOr(Schema.Struct({
    state: Schema.String,
    title: optional(Schema.String),
    headBranch: optional(Schema.String),
    isDraft: optional(Schema.Boolean),
    checksState: optional(Schema.String),
    mergeability: optional(Schema.String),
  })),
});
const Thread = Schema.fromJsonString(Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  branch: optional(Schema.String),
  providerInstanceId: Schema.String,
  pullRequests: optional(Schema.Array(PullRequest)),
  lineage: Schema.Struct({ relationshipToParent: optional(Schema.String) }),
  archivedAt: optional(Schema.String),
  deletedAt: optional(Schema.String),
  settledOverride: optional(Schema.String),
  snoozedUntil: optional(Schema.String),
}));
const ErrorItem = Schema.fromJsonString(Schema.Struct({
  failure: optional(Schema.Struct({ class: optional(Schema.String), code: optional(Schema.String), message: optional(Schema.String) })),
}));
const decodeThread = Schema.decodeUnknownSync(Thread);
const decodeError = Schema.decodeUnknownSync(ErrorItem);

/** T3 ends a watch after this many wakes for comments alone, so that two bots can't reply to each other forever. */
const commentWakeLimit = 10;

const time = (value) => (value ? Date.parse(value) : null);

/**
 * Reads what T3 already knows about its threads, without ever writing. T3 has no supported way to list failures or
 * pull request state, so this reads its database. A T3 update that changes these tables makes `readThreads` throw,
 * which stops the program from acting rather than letting it guess.
 */
export function openT3(file = path.join(home, "userdata/statev2.sqlite")) {
  const db = new DatabaseSync(file, { readOnly: true });
  const threads = db.prepare(`select payload_json from orchestration_v2_projection_threads
    where archived_at is null and deleted_at is null and json_extract(payload_json, '$.settledOverride') is not 'settled'`);
  const oneThread = db.prepare("select payload_json from orchestration_v2_projection_threads where thread_id = ?");
  const lastRun = db.prepare(`select run_id, ordinal, status, requested_at, completed_at, json_extract(payload_json, '$.startedAt') as started_at
    from orchestration_v2_projection_runs where thread_id = ? and status <> 'queued' order by ordinal desc limit 1`);
  // The last turn of a thread that finished or that the user started. Failures since then are the ones restarting hasn't fixed.
  const freshStart = db.prepare(`select max(runs.ordinal) as ordinal from orchestration_v2_projection_runs runs
    left join orchestration_v2_projection_messages messages on messages.message_id = json_extract(runs.payload_json, '$.userMessageId')
    where runs.thread_id = ? and (runs.status = 'completed' or json_extract(messages.payload_json, '$.createdBy') = 'user')`);
  const failures = db.prepare("select count(*) as count from orchestration_v2_projection_runs where thread_id = ? and status = 'failed' and ordinal >= ?");
  // T3's restarts, finished helpers and watched pull requests also start turns, so look back to the user or schedule that began the work.
  const startedBy = db.prepare(`select messages.message_id as message from orchestration_v2_projection_runs runs
    join orchestration_v2_projection_messages messages on messages.message_id = json_extract(runs.payload_json, '$.userMessageId')
    where runs.thread_id = ? and runs.ordinal <= ? and (messages.message_id like 'scheduled-task-message:%' or json_extract(messages.payload_json, '$.createdBy') = 'user')
    order by runs.ordinal desc limit 1`);
  const output = db.prepare(`select max(updated_at) as at from orchestration_v2_projection_turn_items
    where thread_id = ? and run_id = ? and type in ('assistant_message', 'reasoning', 'command_execution', 'dynamic_tool', 'file_change')`);
  const byNativeId = db.prepare(`select thread_id from orchestration_v2_projection_provider_threads
    where json_extract(payload_json, '$.nativeThreadRef.nativeId') = ? order by updated_at desc limit 1`);
  const queued = db.prepare("select 1 from orchestration_v2_projection_runs where thread_id = ? and status = 'queued' limit 1");
  const errorOf = db.prepare(`select payload_json from orchestration_v2_projection_turn_items
    where thread_id = ? and run_id = ? and type = 'error' and status = 'failed' order by ordinal desc limit 1`);
  const stopped = db.prepare(`select 1 from orchestration_v2_projection_turn_items
    where thread_id = ? and run_id = ? and type = 'run_interrupt_request' limit 1`);
  const asked = db.prepare("select 1 from orchestration_v2_projection_runtime_requests where thread_id = ? and status = 'pending' limit 1");
  const lastReply = db.prepare(`select json_extract(payload_json, '$.text') as text, created_at from orchestration_v2_projection_messages
    where thread_id = ? and role = 'assistant' and json_extract(payload_json, '$.text') <> '' order by created_at desc limit 1`);
  const lastGood = db.prepare(`select max(completed_at) as at from orchestration_v2_projection_runs
    where status = 'completed' and provider_instance_id = ?`);
  const working = db.prepare(`select child_thread_id as child from orchestration_v2_projection_subagents
    where thread_id = ? and status in ('pending', 'running', 'waiting')`);
  // A helper whose turn was requested but never began. T3 records no error for it, so nothing wakes the thread that asked.
  const unstarted = db.prepare(`select runs.run_id as id, runs.requested_at, runs.thread_id as thread, helpers.thread_id as parent, json_extract(helpers.payload_json, '$.title') as title
    from orchestration_v2_projection_subagents helpers join orchestration_v2_projection_runs runs on runs.thread_id = helpers.child_thread_id
    where helpers.status in ('pending', 'running') and runs.status in ('preparing', 'starting') and json_extract(runs.payload_json, '$.startedAt') is null`);
  const finishedHelpers = db.prepare(`select json_extract(payload_json, '$.title') as title from orchestration_v2_projection_subagents
    where thread_id = ? and status = 'completed'`);

  function describe(row) {
    const thread = decodeThread(row.payload_json);
    const run = lastRun.get(thread.id);
    const reply = lastReply.get(thread.id);
    return {
      id: thread.id,
      title: thread.title,
      provider: thread.providerInstanceId,
      subagent: thread.lineage.relationshipToParent === "subagent",
      hidden: Boolean(thread.archivedAt || thread.deletedAt || thread.settledOverride === "settled"),
      snoozedUntil: time(thread.snoozedUntil),
      question: asked.get(thread.id) !== undefined,
      queued: queued.get(thread.id) !== undefined,
      // T3 also links pull requests a thread only read about. Its own are those it opened or has checked out.
      pullRequests: (thread.pullRequests ?? []).filter((link) => link.snapshot
        && (link.source === "created" || (thread.branch && link.snapshot.headBranch === thread.branch)))
        .map((link) => ({ url: link.url, number: link.number, watched: Boolean(link.watch),
          watchExhausted: !link.watch && (link.endedWatch?.wakes ?? 0) >= commentWakeLimit, title: link.snapshot.title ?? "",
          state: link.snapshot.state, draft: Boolean(link.snapshot.isDraft), checks: link.snapshot.checksState ?? null,
          conflicting: link.snapshot.mergeability === "conflicting" })),
      reply: reply ? { text: reply.text, at: time(reply.created_at) } : null,
      run: run ? {
        id: run.run_id,
        status: run.status,
        startedAt: time(run.started_at ?? run.requested_at),
        endedAt: time(run.completed_at),
        failures: run.status === "failed" ? failures.get(thread.id, freshStart.get(thread.id).ordinal ?? 0).count : 0,
        scheduled: String(startedBy.get(thread.id, run.ordinal)?.message).startsWith("scheduled-task-message:"),
        stoppedByUser: stopped.get(thread.id, run.run_id) !== undefined,
        failure: run.status === "failed" ? decodeError(errorOf.get(thread.id, run.run_id)?.payload_json ?? "{}").failure ?? null : null,
      } : null,
    };
  }

  const unstartedHelpers = () => unstarted.all().map((helper) => ({ id: helper.id, thread: helper.thread, parent: helper.parent, title: helper.title ?? "untitled", since: time(helper.requested_at) }));
  return {
    unstartedHelpers,
    readThreads: () => threads.all().map(describe),
    readThread: (id) => { const row = oneThread.get(id); return row ? describe(row) : null; },
    lastGoodAt: (provider) => time(lastGood.get(provider)?.at),
    lastOutputAt: (thread) => time(output.get(thread.id, thread.run.id).at),
    threadOfSession: (id) => byNativeId.get(id)?.thread_id ?? null,
    workingHelpers: (id) => working.all(id).map((helper) => helper.child),
    hasReview: (id) => finishedHelpers.all(id).some((helper) => /\breview\b/i.test(helper.title ?? "")),
    close: () => db.close(),
  };
}

/** Goes through T3's own command, which records the message as coming from an agent and never from the user. */
export async function sendToThread(threadId, message) {
  await execute(path.join(home, "bin/t3"), ["thread", "send", threadId, message], { timeout: 60_000 });
}
