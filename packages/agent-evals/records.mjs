import * as Schema from "effect/Schema";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { grader } from "./judge.mjs";

const decodeJson = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Any));

export const readJson = (file) => decodeJson(fs.readFileSync(file, "utf8"));

/**
 * What each run was, kept outside the run's own folder so neither the agent nor the grader can learn which version
 * is being tested. Runs live in `runs/<random id>`, their records in `records/<random id>.json`.
 */
export function openRecords(out) {
  const folder = path.join(out, "records");
  fs.mkdirSync(folder, { recursive: true });
  const fileFor = (id) => path.join(folder, `${id}.json`);
  return {
    all: () => fs.readdirSync(folder).filter((name) => name.endsWith(".json")).map((name) => readJson(path.join(folder, name))),
    save(record) {
      const file = fileFor(record.id);
      fs.writeFileSync(`${file}.partial`, JSON.stringify(record, null, 2));
      fs.renameSync(`${file}.partial`, file);
    },
  };
}

export const randomId = () => crypto.randomBytes(5).toString("hex");

/** Changes whenever the value does. Functions count by their source text. */
export const fingerprint = (value) => crypto.createHash("sha256")
  .update(JSON.stringify(value, (_key, entry) => (typeof entry === "function" ? String(entry) : entry)) ?? "")
  .digest("hex").slice(0, 16);

/** What the agent is given. A saved run can't stand in for a case whose inputs have changed since. */
export const inputsOf = ({ files, commands, turns }) => fingerprint({ files, commands, turns });

/** What the run is graded on, including the grader itself. */
export const rulesOf = ({ checks, judge, facts, lastReplyOnly }) => fingerprint({ checks, judge, facts, lastReplyOnly, grader });

/** A grade counts only under today's rules. After a rule changes, old grades show as unfinished until they are redone. */
export const isGraded = (record, testCase) => record.grades !== undefined && record.rules === rulesOf(testCase);

export function fingerprintFolder(folder) {
  const files = fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name)).sort();
  return fingerprint(files.map((file) => [path.relative(folder, file), fs.readFileSync(file, "base64")]));
}
