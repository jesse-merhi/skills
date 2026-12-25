import * as Schema from "effect/Schema";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { grader } from "./judge.mjs";

const decodeJson = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Any));

export const readJson = (file) => decodeJson(fs.readFileSync(file, "utf8"));

/** Writes beside the file, then renames, so a runner stopped partway never leaves half a file. */
export function writeJson(file, value) {
  fs.writeFileSync(`${file}.partial`, JSON.stringify(value, null, 2));
  fs.renameSync(`${file}.partial`, file);
}

/**
 * What each run was, kept outside the run's own folder so neither the agent nor the grader can learn which version
 * is being tested. Runs live in `runs/<random id>`, their records in `records/<random id>.json`.
 */
export function openRecords(out) {
  const folder = path.join(out, "records");
  fs.mkdirSync(folder, { recursive: true });
  return {
    all: () => fs.readdirSync(folder).filter((name) => name.endsWith(".json")).map((name) => readJson(path.join(folder, name))),
    save: (record) => writeJson(path.join(folder, `${record.id}.json`), record),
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

/** A grade counts only for today's inputs and rules. After either changes, old grades show as unfinished. */
export const isGraded = (record, testCase) => record.grades !== undefined && record.inputs === inputsOf(testCase) && record.rules === rulesOf(testCase);

export function fingerprintFolder(folder) {
  const files = fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name)).sort();
  return fingerprint(files.map((file) => [path.relative(folder, file), fs.readFileSync(file, "base64")]));
}
