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

/** One record per case, version and round. A graded run counts over an attempt that stopped before it. */
function latestAttempts(records) {
  const attempts = new Map();
  for (const record of records) {
    const key = [record.source, record.case, record.round].join("\n");
    if (attempts.get(key)?.grades === undefined) attempts.set(key, record);
  }
  return [...attempts.values()];
}

/** A Markdown table of passes per case, each split's score with its lowest and highest round, then reply length. */
export function summarize(records) {
  const attempts = latestAttempts(records);
  const results = attempts.filter((record) => record.grades !== undefined);
  const missing = attempts.filter((record) => record.grades === undefined);
  if (results.length === 0) return { table: `No finished runs, ${missing.length} unfinished.`, unfinished: missing.length };
  const sources = [...new Set(attempts.map((result) => result.source))];
  const cases = [...new Map(attempts.map((result) => [result.case, result.split]))].sort((left, right) => right[1].localeCompare(left[1]) || left[0].localeCompare(right[0]));
  const row = (cells) => `| ${cells.join(" | ")} |`;
  const cell = (selected, format) => (selected.length === 0 ? "–" : format(selected));
  const lines = [row(["Case", "Split", ...sources]), row(["---", "---", ...sources.map(() => "---:")])];
  const unfinished = (source, name) => {
    const count = missing.filter((record) => record.source === source && record.case === name).length;
    return count === 0 ? "" : ` (${count} unfinished)`;
  };
  for (const [name, split] of cases) {
    lines.push(row([name, split, ...sources.map((source) => {
      const selected = results.filter((result) => result.source === source && result.case === name);
      return `${selected.filter((result) => result.passed).length}/${selected.length}${unfinished(source, name)}`;
    })]));
  }
  for (const split of ["tune", "held-back"]) {
    lines.push(row([`**All ${split}**`, "", ...sources.map((source) => cell(
      results.filter((result) => result.source === source && result.split === split),
      (selected) => `${percent(selected)}% (rounds ${roundSpread(selected)})`,
    ))]));
  }
  lines.push(row(["Words in the last reply (median)", "", ...sources.map((source) => cell(results.filter((result) => result.source === source), medianWords))]));
  return { table: lines.join("\n"), unfinished: missing.length };
}
