import { isGraded } from "./records.mjs";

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

/**
 * A Markdown table of passes per case, each split's score with its lowest and highest round, then reply length.
 * Runs that failed, never started or were graded before the case changed count as unfinished.
 */
export function summarize({ records, cases, sources }) {
  const results = records.filter((record) => cases.some((testCase) => testCase.name === record.case && isGraded(record, testCase)));
  const missing = records.filter((record) => !results.includes(record));
  const splitOf = (record) => cases.find((testCase) => testCase.name === record.case)?.split ?? record.split;
  const row = (cells) => `| ${cells.join(" | ")} |`;
  const lines = [row(["Case", "Split", ...sources]), row(["---", "---", ...sources.map(() => "---:")])];
  const unfinished = (matches) => {
    const count = missing.filter(matches).length;
    return count === 0 ? "" : ` (${count} unfinished)`;
  };
  const rows = [...new Map(records.map((record) => [record.case, splitOf(record)]))].sort((left, right) => right[1].localeCompare(left[1]) || left[0].localeCompare(right[0]));
  for (const [name, split] of rows) {
    lines.push(row([name, split, ...sources.map((source) => {
      const matches = (record) => record.source === source && record.case === name;
      const selected = results.filter(matches);
      return `${selected.filter((result) => result.passed).length}/${selected.length}${unfinished(matches)}`;
    })]));
  }
  for (const split of new Set(rows.map(([, name]) => name))) {
    lines.push(row([`**All ${split}**`, "", ...sources.map((source) => {
      const matches = (record) => record.source === source && splitOf(record) === split;
      const selected = results.filter(matches);
      return `${selected.length === 0 ? "–" : `${percent(selected)}% (rounds ${roundSpread(selected)})`}${unfinished(matches)}`;
    })]));
  }
  lines.push(row(["Words in the last reply (median)", "", ...sources.map((source) => {
    const selected = results.filter((result) => result.source === source);
    return selected.length === 0 ? "–" : medianWords(selected);
  })]));
  return { table: lines.join("\n"), unfinished: missing.length };
}
