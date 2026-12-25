import * as Schema from "effect/Schema";
import fs from "node:fs";
import path from "node:path";

const decodeResult = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Struct({
  case: Schema.String, split: Schema.String, source: Schema.String, round: Schema.Number, passed: Schema.Boolean,
  replies: Schema.Array(Schema.String),
})));

function readResults(out) {
  return fs.readdirSync(out, { recursive: true })
    .filter((file) => /round-\d+\/result\.json$/.test(file))
    .map((file) => decodeResult(fs.readFileSync(path.join(out, file), "utf8")));
}

const percent = (results) => Math.round((100 * results.filter((result) => result.passed).length) / results.length);

function medianWords(results) {
  const counts = results.map((result) => (result.replies.at(-1) ?? "").split(/\s+/).filter(Boolean).length).sort((left, right) => left - right);
  return counts[Math.floor(counts.length / 2)];
}

function roundSpread(results) {
  const rounds = [...new Set(results.map((result) => result.round))];
  const scores = rounds.map((round) => percent(results.filter((result) => result.round === round)));
  return `${Math.min(...scores)}–${Math.max(...scores)}%`;
}

/** A Markdown table of passes per case, each split's score with its lowest and highest round, then reply length. */
export function summarize(out) {
  const results = readResults(out);
  if (results.length === 0) return "No finished runs.";
  const sources = [...new Set(results.map((result) => result.source))];
  const cases = [...new Map(results.map((result) => [result.case, result.split]))].sort((left, right) => right[1].localeCompare(left[1]) || left[0].localeCompare(right[0]));
  const row = (cells) => `| ${cells.join(" | ")} |`;
  const cell = (selected, format) => (selected.length === 0 ? "–" : format(selected));
  const lines = [row(["Case", "Split", ...sources]), row(["---", "---", ...sources.map(() => "---:")])];
  for (const [name, split] of cases) {
    lines.push(row([name, split, ...sources.map((source) => cell(
      results.filter((result) => result.source === source && result.case === name),
      (selected) => `${selected.filter((result) => result.passed).length}/${selected.length}`,
    ))]));
  }
  for (const split of ["tune", "held-back"]) {
    lines.push(row([`**All ${split}**`, "", ...sources.map((source) => cell(
      results.filter((result) => result.source === source && result.split === split),
      (selected) => `${percent(selected)}% (rounds ${roundSpread(selected)})`,
    ))]));
  }
  lines.push(row(["Words in the last reply (median)", "", ...sources.map((source) => medianWords(results.filter((result) => result.source === source)))]));
  return lines.join("\n");
}
