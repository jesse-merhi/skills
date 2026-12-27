import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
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
      chmod 500 "$TMPDIR/frames"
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
  expect(result.status, result.stderr).toBe(1);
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

const isAlive = pid => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
const exists = name => existsSync(path.join(cwd, name));

test.each([
  ["clears its output directory", [], 'find "$SKILL_SCRATCH" -mindepth 1 -delete'],
  ["ignores termination inside another job", ["run", "--max-mib", "10", "--", command], "trap '' TERM"],
])("a queued renderer cannot escape its budget when it %s", (_, outer, setup) => {
  env.GAME_DEV_SHARED = path.join(cwd, "queue");
  env.GAME_DEV_PLACES = "1";
  const queue = path.resolve(import.meta.dirname, "../../game-dev/scripts/game-dev");
  const result = run(...outer, "run", "--max-mib", "1", "--", queue, "exec", "--", "bash", "-ec", `
    echo "$SKILL_SCRATCH" > location
    ${setup}
    dd if=/dev/urandom of="$SKILL_SCRATCH/frames" bs=65536 count=32
    sleep 5
    touch finished`);
  expect(result.status, result.stderr).toBe(125);
  expect(exists("finished")).toBe(false);
  expect(existsSync(location())).toBe(false);
}, 15_000);

test.each([
  ["cancelling the launcher", pids => process.kill(pids.launcher, "SIGINT"), false],
  ["killing the launcher's process group", pids => process.kill(-pids.launcher, "SIGKILL"), false],
  ["killing the process that watches the command", pids => process.kill(pids.watcher, "SIGKILL"), true],
])("%s stops the command, and only an unwatched job is left as abandoned", async (_, stop, abandoned) => {
  // Stops by itself, so that a failure leaves nothing running.
  const child = spawn("python3", [command, ...job(`
    echo draft > "$SKILL_SCRATCH/frame"
    echo $PPID $$ > pids.new
    mv pids.new pids
    for _ in {1..150}; do echo more >> "$SKILL_SCRATCH/log"; sleep 0.1; done`)], { cwd, env, detached: true, stdio: "ignore" });
  const exited = once(child, "exit");
  try {
    await expect.poll(() => exists("pids"), { timeout: 5000 }).toBe(true);
    const [watcher, writer] = readFileSync(path.join(cwd, "pids"), "utf8").trim().split(" ").map(Number);
    const scratch = location();
    expect(scratch.startsWith(env.SKILL_SCRATCH_ROOT + path.sep)).toBe(true);
    expect(statSync(scratch).mode & 0o077).toBe(0);
    expect(run("status").stdout).toMatch(/\bactive\b/iu);
    expect(readFileSync(path.join(scratch, "frame"), "utf8")).toBe("draft\n");

    stop({ launcher: child.pid, watcher });
    await exited;
    await expect.poll(() => isAlive(writer), { timeout: 10_000 }).toBe(false);
    if (abandoned) {
      expect(run("status").stdout).toMatch(/\babandoned\b/iu);
      expect(readFileSync(path.join(scratch, "frame"), "utf8")).toBe("draft\n");
    } else {
      await expect.poll(() => existsSync(scratch), { timeout: 10_000 }).toBe(false);
    }
  } finally {
    child.kill();
    await exited;
  }
}, 30_000);

test("stops a detached helper's own children before deleting the files they use", () => {
  // The helper inherits the lock. Its child doesn't, because Python closes inherited files by default.
  writeFileSync(path.join(cwd, "worker.py"), `
import os, signal, time
def stop(*_):
    with open("stopped", "w") as file:
        file.write(str(os.path.exists(os.environ["SKILL_SCRATCH"])))
    raise SystemExit
signal.signal(signal.SIGTERM, stop)
open("ready", "w").close()
time.sleep(8)`);
  writeFileSync(path.join(cwd, "helper.py"), `
import subprocess, sys
subprocess.run([sys.executable, "worker.py"])`);
  const result = run(...job(`
    python3 -c 'import subprocess; subprocess.Popen(["python3", "helper.py"], start_new_session=True, close_fds=False)'
    for _ in {1..80}; do test -e ready && exit; sleep 0.1; done
    exit 92`));
  expect(result.status, result.stderr).toBe(0);
  expect(readFileSync(path.join(cwd, "stopped"), "utf8")).toBe("True");
  expect(existsSync(location())).toBe(false);
}, 15_000);
