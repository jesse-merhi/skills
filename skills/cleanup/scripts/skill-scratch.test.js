import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

const command = path.join(import.meta.dirname, "skill-scratch");
let cwd;
let env;

beforeEach(() => {
  cwd = realpathSync(mkdtempSync(path.join(tmpdir(), "scratch test-")));
  env = { PATH: process.env.PATH, HOME: cwd, TMPDIR: cwd, SKILL_SCRATCH_ROOT: path.join(cwd, "jobs") };
});

afterEach(() => {
  rmSync(cwd, { recursive: true });
});

const run = (...args) => spawnSync("python3", [command, ...args], { cwd, env, encoding: "utf8", timeout: 10_000 });
const job = script => ["run", "--max-mib", "1", "--", "bash", "-ec", `
  test -d "$SKILL_SCRATCH" && test "$SKILL_SCRATCH" -ef "$TMPDIR" || exit 91
  echo "$SKILL_SCRATCH" > location
  ${script}`];
const location = () => readFileSync(path.join(cwd, "location"), "utf8").trim();

test("each run clears its own files and keeps the output linked from scratch, even on failure", () => {
  const paths = [];
  for (const code of [0, 7]) {
    const result = run(...job(`
      mkdir "$TMPDIR/frames"
      echo frame > "$TMPDIR/frames/001"
      mkdir output-${code}
      cp "$TMPDIR/frames/001" output-${code}/preview
      ln -s "$PWD/output-${code}" "$SKILL_SCRATCH/output"
      exit ${code}`));
    expect(result.status, result.stderr).toBe(code);
    const scratch = location();
    paths.push(scratch);
    expect(existsSync(scratch)).toBe(false);
    expect(readFileSync(path.join(cwd, `output-${code}/preview`), "utf8")).toBe("frame\n");
  }
  expect(paths[0]).not.toBe(paths[1]);
});

test("never cleans a different directory moved into the original scratch path", () => {
  const result = run(...job(`
    mkdir original
    echo keep > original/notes
    mv "$SKILL_SCRATCH" moved
    mv original "$SKILL_SCRATCH"`));
  expect(readFileSync(path.join(location(), "notes"), "utf8")).toBe("keep\n");
  expect(result.stderr).toContain(location());
});

test.each([
  ["at exit", "exit 0"],
  ["while running", "sleep 4; touch finished"],
])("enforces the limit %s and removes oversized files", (_, end) => {
  const result = run(...job(`
    dd if=/dev/urandom of="$SKILL_SCRATCH/frames" bs=65536 count=32
    ${end}`));
  expect(result.status, result.stderr).toBe(125);
  expect(existsSync(location())).toBe(false);
  expect(existsSync(path.join(cwd, "finished"))).toBe(false);
}, 15_000);

test.each(["SIGINT", "SIGKILL"])("status leaves private files alone and reports what survives %s", async signal => {
  const child = spawn("python3", [command, ...job(`
    echo draft > "$SKILL_SCRATCH/frame"
    touch ready
    read -t 8 release`)], { cwd, env });
  const exited = once(child, "exit");
  const closed = once(child, "close");
  let scratch;
  try {
    await expect.poll(() => existsSync(path.join(cwd, "ready")), { timeout: 5000 }).toBe(true);
    scratch = location();
    expect(scratch.startsWith(env.SKILL_SCRATCH_ROOT + path.sep)).toBe(true);
    expect(statSync(scratch).mode & 0o077).toBe(0);
    expect(run("status").stdout).toMatch(/\bactive\b/iu);
    expect(readFileSync(path.join(scratch, "frame"), "utf8")).toBe("draft\n");
    expect(child.kill(signal)).toBe(true);
    await exited;
  } finally {
    // A killed wrapper cannot stop its command. Release it before checking status.
    child.stdin.end();
    if (!child.killed) child.kill();
    await closed;
  }
  if (signal === "SIGKILL") {
    expect(run("status").stdout).toMatch(/\babandoned\b/iu);
    expect(readFileSync(path.join(scratch, "frame"), "utf8")).toBe("draft\n");
  } else {
    expect(existsSync(scratch)).toBe(false);
  }
}, 20_000);
