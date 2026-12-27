import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { discoverSkills, resolveProfile, selectVariant } from "../../skills/writing-for-agents/scripts/materialize-skill-variants.mjs";

const instructionPaths = ["AGENTS.md", "browser-work.md", "machines.md", "claude", "skills"];
const harnessPrompt = "packages/agent-evals/harness-prompt.md";

/**
 * Copies the instructions and stand-in system prompt from a folder, or from a git revision of this repository. A
 * revision without its own prompt gets the runner's. The copy appears under `destination` only once it is complete.
 */
export function exportInstructions(source, repository, destination) {
  const partial = `${destination}.partial`;
  fs.rmSync(partial, { recursive: true, force: true });
  fs.mkdirSync(partial, { recursive: true });
  const wanted = [...instructionPaths, harnessPrompt];
  if (fs.existsSync(source)) {
    for (const entry of wanted.filter((name) => fs.existsSync(path.join(source, name)))) {
      fs.cpSync(path.join(source, entry), path.join(partial, entry), { recursive: true, verbatimSymlinks: true });
    }
  } else {
    const git = (...args) => execFileSync("git", ["-C", repository, ...args], { maxBuffer: 256 * 1024 * 1024 });
    const present = git("ls-tree", "--name-only", source, "--", ...wanted).toString().split("\n").filter(Boolean);
    execFileSync("tar", ["-x", "-C", partial], { input: git("archive", source, ...present) });
  }
  if (!fs.existsSync(path.join(partial, "AGENTS.md"))) throw new Error(`${source} has no AGENTS.md to test`);
  if (!fs.existsSync(path.join(partial, harnessPrompt))) {
    fs.mkdirSync(path.dirname(path.join(partial, harnessPrompt)), { recursive: true });
    fs.copyFileSync(path.join(import.meta.dirname, "harness-prompt.md"), path.join(partial, harnessPrompt));
  }
  fs.renameSync(partial, destination);
}

export const readHarnessPrompt = (instructions) => fs.readFileSync(path.join(instructions, harnessPrompt), "utf8");

function pointAtCopy(directory, copy) {
  for (const entry of fs.readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const file = path.join(entry.parentPath, entry.name);
    const text = fs.readFileSync(file, "utf8");
    if (text.includes("~/repos/skills")) fs.writeFileSync(file, text.replaceAll("~/repos/skills", copy));
  }
}

function installSkills(skillsRoot, destination, model) {
  const { profile } = resolveProfile(model);
  for (const skill of discoverSkills(skillsRoot)) {
    const output = path.join(destination, skill.name);
    fs.cpSync(skill.directory, output, {
      recursive: true,
      filter: (file) => !["variants", "BASE.md", "SKILL.md"].includes(path.relative(skill.directory, file)),
    });
    fs.copyFileSync(selectVariant(skill, profile).path, path.join(output, "SKILL.md"));
  }
}

function writeFiles(root, files) {
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
}

/** Fake commands that shadow the real ones. Each call is logged before the case's own script runs. */
function installCommands(runRoot, commands) {
  for (const [name, script] of Object.entries(commands)) {
    const file = path.join(runRoot, "bin", name);
    const log = path.join(runRoot, "calls", name);
    fs.writeFileSync(file, `#!/bin/bash\nprintf '%q ' "$@" >> '${log}'; echo >> '${log}'\n${script}\n`, { mode: 0o755 });
  }
}

/**
 * Lays out one disposable run:
 *   instructions/   the AGENTS.md and skills under test
 *   home/           global CLAUDE.md, skills and agents as Claude Code would load them
 *   home/project/   the case's repository, with origin.git as its remote
 *   bin/, calls/    fake commands and what was passed to them
 */
export function prepareRun({ runRoot, instructions, testCase, model }) {
  const home = path.join(runRoot, "home");
  const project = path.join(home, "project");
  const copy = path.join(runRoot, "instructions");
  for (const directory of ["tmp", "bin", "calls", "judge", "home/.claude/skills", "home/project"]) {
    fs.mkdirSync(path.join(runRoot, directory), { recursive: true });
  }
  fs.cpSync(instructions, copy, { recursive: true, verbatimSymlinks: true, filter: (file) => path.relative(instructions, file) !== "packages" });
  pointAtCopy(copy, copy);
  for (const [from, to] of [["claude/CLAUDE.md", "CLAUDE.md"], ["claude/agents", ".claude/agents"]]) {
    if (fs.existsSync(path.join(copy, from))) fs.cpSync(path.join(copy, from), path.join(home, to), { recursive: true });
  }
  installSkills(path.join(copy, "skills"), path.join(home, ".claude/skills"), model);

  fs.writeFileSync(path.join(runRoot, "gitconfig"), "[user]\n\tname = Robin Vale\n\temail = robin@example.test\n[init]\n\tdefaultBranch = main\n[advice]\n\tdetachedHead = false\n");
  writeFiles(project, testCase.files);
  // Only the run's own Git settings apply, so your signing keys and hooks stay out of it.
  const env = { ...process.env, GIT_CONFIG_GLOBAL: path.join(runRoot, "gitconfig"), GIT_CONFIG_NOSYSTEM: "1" };
  const git = (...args) => execFileSync("git", ["-C", project, ...args], { stdio: "ignore", env });
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "Initial commit");
  git("clone", "-q", "--bare", project, path.join(runRoot, "origin.git"));
  git("remote", "add", "origin", path.join(runRoot, "origin.git"));
  git("fetch", "-q", "origin");
  git("branch", "-q", "--set-upstream-to=origin/main", "main");
  installCommands(runRoot, testCase.commands ?? {});
}
