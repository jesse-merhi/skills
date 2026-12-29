import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { text } from "node:stream/consumers";
import { afterEach, beforeEach, expect, test } from "vitest";

const command = path.join(import.meta.dirname, "game-dev");
const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;

// Like Godot, it starts other programs in sessions of their own.
const fakeGodot = `#!/usr/bin/env python3
import os, subprocess, sys, time
what = sys.argv[-1]
if what == "script-error":
    print("SCRIPT ERROR: Cannot call method on a null value.")
elif what == "stuck":
    print("SCRIPT ERROR: Cannot call method on a null value.", flush=True)
    time.sleep(300)
elif what == "slow-suite":
    print("SCRIPT ERROR: Cannot call method on a null value.", flush=True)
    for number in range(3):
        time.sleep(2)
        print("test", number, flush=True)
elif what == "quiet-after-plain-error":
    print("ERROR: 2 resources still in use.", flush=True)
    time.sleep(6)
    print("test 2")
elif what == "recursive-export":
    command = sys.argv[-2]
    sys.exit(subprocess.call([command, "exec", "--", command, "run", "--", "--export-debug", "turn"]))
elif what == "hang":
    # The grandchild closes the files it inherits, as Python's children do by default.
    child = subprocess.Popen([sys.executable, "-c", """if True:
        import os, subprocess
        grandchild = subprocess.Popen(["sleep", "300"])
        with open("pids", "w") as file:
            file.write(f"{os.getppid()} {os.getpid()} {grandchild.pid}\\\\n")
        grandchild.wait()"""], start_new_session=True, close_fds=False)
    time.sleep(300)
elif what == "noisy-hang":
    print("noise " * 100_000, flush=True)
    time.sleep(300)
elif what == "talks-about-errors":
    print("PASS: SCRIPT ERROR and Parse Error messages are handled")
elif what == "turn":
    for word in ("in", "out"):
        with open("turns", "a") as file:
            file.write(word + "\\n")
        time.sleep(0.5)
elif what in ("movie", "broken-movie"):
    movie = sys.argv[sys.argv.index("--write-movie") + 1]
    subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=black:s=320x180:r=30:d=1",
                    "-f", "lavfi", "-i", "testsrc=s=320x180:r=30:d=2", "-filter_complex", "concat", "-c:v", "mjpeg", movie], check=True)
    if what == "broken-movie":
        print("SCRIPT ERROR: Cannot call method on a null value.")
`;

let folder;
let env;

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), "game-dev-test-"));
  mkdirSync(path.join(folder, "bin"));
  writeFileSync(path.join(folder, "bin/godot"), fakeGodot);
  chmodSync(path.join(folder, "bin/godot"), 0o755);
  env = {
    ...process.env,
    PATH: `${path.join(folder, "bin")}${path.delimiter}${process.env.PATH}`,
    GAME_DEV_PLACES: "1",
    GAME_DEV_SHARED: path.join(folder, "shared"),
  };
});

const children = new Set();
function launch(program, args, options) {
  const child = spawn(program, args, options);
  children.add(child);
  child.once("exit", () => children.delete(child));
  return child;
}

afterEach(async () => {
  await Promise.all([...children].map(async child => {
    child.kill();
    await once(child, "exit");
  }));
  rmSync(folder, { recursive: true, force: true });
});

// Runs the real command with some of its settings or what the system tells it replaced.
const withChanges = changes => ["-B", "-c", `
import importlib.machinery, importlib.util, sys
loader = importlib.machinery.SourceFileLoader("game_dev", sys.argv[1])
command = importlib.util.module_from_spec(importlib.util.spec_from_loader("game_dev", loader))
loader.exec_module(command)
${changes}
sys.argv = sys.argv[1:]
sys.exit(command.main())`, command];

const start = (...args) => launch(command, args, { cwd: folder, env, stdio: "ignore" });
const run = (...args) => {
  const { status, stdout, stderr } = spawnSync(command, args, { cwd: folder, env, encoding: "utf8", timeout: 20_000 });
  return { status, stdout, stderr, verdict: stderr.trim().split("\n").at(-1) };
};

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function hangingPids() {
  const file = path.join(folder, "pids");
  await expect.poll(() => existsSync(file) && readFileSync(file, "utf8").endsWith("\n"), { timeout: 10_000 }).toBe(true);
  return readFileSync(file, "utf8").trim().split(" ").map(Number);
}

test("fails on a script error that Godot itself exits 0 after, unless it is allowed", () => {
  const failed = run("run", "--", "script-error");
  expect(failed.status).toBe(1);
  expect(failed.stdout).toContain("SCRIPT ERROR");
  expect(failed.verdict).toMatch(/FAIL.*SCRIPT ERROR: Cannot call method/u);

  expect(run("run", "--allow", "null value", "--", "script-error").status).toBe(0);
  expect(run("run", "--expect", "all passed", "--allow", "null value", "--", "script-error").status).toBe(1);
  expect(run("run", "--", "talks-about-errors").status).toBe(0);
}, 30_000);

test("stops a run that goes quiet after a script error, but not one that keeps printing or had another error", async () => {
  env.GAME_DEV_PLACES = "3";
  const [stuck, slowSuite, plainError] = await Promise.all(["stuck", "slow-suite", "quiet-after-plain-error"].map(async what => {
    const child = launch("python3", [...withChanges("command.QUIET = 5"), "run", "--limit", "25", "--", what], { cwd: folder, env });
    const [stdout, stderr, [status]] = await Promise.all([text(child.stdout), text(child.stderr), once(child, "exit")]);
    return { status, stdout, stderr };
  }));

  expect(stuck.status).toBe(1);
  expect(stuck.stderr).toMatch(/FAIL.*went quiet for 5 s.*script error/u);
  for (const finished of [slowSuite, plainError]) {
    expect(finished.status).toBe(1);
    expect(finished.stdout).toContain("test 2");
    expect(finished.stderr).not.toContain("went quiet");
  }
}, 40_000);

test("stops a hang at the limit, with what it started", async () => {
  const stopped = run("run", "--limit", "2", "--", "hang");
  const pids = await hangingPids();

  expect(stopped.status).toBe(124);
  expect(stopped.verdict).toContain("still running after 2 s");
  expect(pids.filter(isAlive)).toEqual([]);
}, 30_000);

test("stops at the limit even if nobody reads the output", async () => {
  // Nothing reads this pipe, so it fills up.
  const child = launch(command, ["run", "--limit", "2", "--", "noisy-hang"], { cwd: folder, env, stdio: ["ignore", "pipe", "ignore"] });
  const [status] = await once(child, "exit");
  child.stdout.destroy();
  expect(status).toBe(124);
}, 20_000);

test("stops Godot and frees its place when the command itself is killed", async () => {
  const killed = start("run", "--", "hang");
  const pids = await hangingPids();
  expect(pids.filter(isAlive)).toEqual(pids);
  killed.kill("SIGKILL");

  // There is one place, so this run only gets it once the killed one has let go.
  expect(run("run", "--", "turn").status).toBe(0);
  expect(pids.filter(isAlive)).toEqual([]);
}, 30_000);

test("refuses a linked place without touching its target", () => {
  const locks = path.join(env.GAME_DEV_SHARED, "game-dev");
  mkdirSync(locks, { recursive: true });
  const target = path.join(folder, "unrelated");
  writeFileSync(target, "keep");
  symlinkSync(target, path.join(locks, "place-0"));
  expect(run("exec", "--", "true").status).toBe(1);
  expect(readFileSync(target, "utf8")).toBe("keep");
});

test("a sandbox that denies process checks still shares places with other agents", async () => {
  const holder = start(...lasting("other"));
  await started("other");
  const sandbox = withChanges(`
kill = command.os.kill
def restricted(pid, number):
    if number == 0:
        raise PermissionError()
    return kill(pid, number)
command.os.kill = restricted`);
  const status = spawnSync("python3", [...sandbox, "status"], { cwd: folder, env, encoding: "utf8", timeout: 5000 });
  expect(status.stdout).toContain("Running: 1");
  const next = launch("python3", [...sandbox, "exec", "--", "true"], { cwd: folder, env, stdio: "ignore" });
  await waiting(1);
  const result = once(next, "exit");
  finish("other");
  expect((await result)[0]).toBe(0);
}, 30_000);

test("upgrading a public empty place keeps the new job details private", () => {
  const place = path.join(env.GAME_DEV_SHARED, "game-dev", "place-0");
  mkdirSync(path.dirname(place), { recursive: true });
  writeFileSync(place, "");
  chmodSync(place, 0o644);
  expect(run("exec", "--", "true").status).toBe(0);
  expect(statSync(place).mode & 0o777).toBe(0o600);
});

test("the launcher forwards cancellation before the next poll, even if a place opens", () => {
  const args = withChanges(`
from pathlib import Path
sleep = command.time.sleep
def cancel(seconds):
    if command.os.getpid() == command.FRONT and Path("queued").exists() and not Path("free").exists():
        command.os.kill(command.FRONT, command.signal.SIGTERM)
        Path("free").touch()
        sleep(1)
    else:
        sleep(seconds)
def capacity(loads, memory):
    Path("queued").touch()
    return int(Path("free").exists()), "test"
command.time.sleep = cancel
command.capacity = capacity
def unexpected(*args, **kwargs):
    raise AssertionError("started after cancellation")
command.subprocess.Popen = unexpected`);
  const result = spawnSync("python3", [...args, "exec", "--", "true"], { cwd: folder, env, encoding: "utf8", timeout: 10000 });
  expect(result.status).toBe(130);
  expect(result.stderr).toContain("stopped by SIGTERM");
}, 15_000);

test("gives up when no place comes free", async () => {
  const holder = start("run", "--", "hang");
  await hangingPids();
  const { status, stderr } = spawnSync("python3", [...withChanges("command.PATIENCE = 1"), "run", "--", "turn"], { cwd: folder, env, encoding: "utf8", timeout: 20_000 });
  holder.kill();
  await once(holder, "exit");

  expect(status).toBe(1);
  expect(stderr).toMatch(/FAIL.*no place came free, after waiting 1 s/u);
  expect(existsSync(path.join(folder, "turns"))).toBe(false);
}, 30_000);

test("runs that share one place take turns, and waiting doesn't count towards the limit", async () => {
  // Each takes a second, so the last one is only done after more than its limit.
  const queued = (...args) => launch("python3", [...withChanges("command.PATIENCE = 3"), "run", "--limit", "3.5", "--", ...args, "turn"], { cwd: folder, env, stdio: "ignore" });
  const runs = Array.from({ length: 4 }, () => queued());
  runs.push(queued("--export-debug"));
  const codes = await Promise.all(runs.map(async child => (await once(child, "exit"))[0]));

  expect(codes).toEqual(runs.map(() => 0));
  expect(readFileSync(path.join(folder, "turns"), "utf8")).toBe("in\nout\n".repeat(runs.length));
}, 30_000);

const started = async name => {
  await expect.poll(() => existsSync(path.join(folder, name)), { timeout: 10_000 }).toBe(true);
};
const finish = name => writeFileSync(path.join(folder, `${name}.end`), "");
// A job that says when it has started and lasts until it is told to finish.
const lasting = name => ["exec", "--", "sh", "-c", `touch ${name}; until [ -e ${name}.end ]; do sleep 0.05; done`];
const waiting = async count => {
  await expect.poll(() => run("status").stdout, { timeout: 10_000 }).toContain(`Waiting: ${count}\n`);
};

test("all commands share the places, first come first served, and a cancelled one leaves the line", async () => {
  const film = path.join(folder, "film.mp4");
  writeFileSync(film, "not a film");
  const holder = start("run", "--", "hang", "secret-argument", "hang");
  const pids = await hangingPids();
  const cancelled = start("exec", "--", "touch", "cancelled");
  await waiting(1);
  const line = [];
  for (const number of [1, 2, 3, 4]) {
    line.push(start("exec", "--", "sh", "-c", `echo ${number} >> order`));
    await waiting(1 + line.length);
  }
  const last = hasFfmpeg ? start("film", film) : start("run", "--", "script-error");
  await waiting(6);

  const { stdout } = run("status");
  expect(stdout).toMatch(/Places: 1 .*Running: 1\n {2}run in game-dev-test-.*Waiting: 6\n {2}exec touch in .*\n {2}exec sh in .*\n {2}(film|run) in /su);
  expect(stdout).not.toMatch(/secret-argument|cancelled|order/u);

  cancelled.kill();
  expect((await once(cancelled, "exit"))[0]).toBe(130);
  await waiting(5);
  const finished = Promise.all([...line, last].map(child => once(child, "exit")));
  holder.kill();
  expect((await finished).map(([code]) => code)).toEqual([0, 0, 0, 0, 1]);
  expect(readFileSync(path.join(folder, "order"), "utf8")).toBe("1\n2\n3\n4\n");
  expect(pids.filter(isAlive)).toEqual([]);
  expect(existsSync(path.join(folder, "cancelled"))).toBe(false);
  expect(run("status").stdout).toMatch(/Running: 0\nWaiting: 0/u);
}, 60_000);

test("exec leaves the command's streams and exit code alone, and nothing running", () => {
  const exec = (input, ...args) => spawnSync(command, ["exec", ...args], { cwd: folder, env, input, encoding: "utf8", timeout: 20_000 });
  const done = exec("in", "--limit", "10", "--", "sh", "-c", 'cat; echo "$1" >&2; sleep 300 & echo $! > pid; exit 7', "sh", "a  b");
  expect(done.status).toBe(7);
  expect(done.stdout).toBe("in");
  expect(done.stderr).toMatch(/^a {2}b\ngame-dev: FAIL in .* sh exited with 7\n$/u);
  expect(isAlive(Number(readFileSync(path.join(folder, "pid"), "utf8")))).toBe(false);

  expect(exec("", "--", "sh", "-c", "kill -9 $$").status).toBe(137);
  expect(exec("", "--limit", "1", "--", "sleep", "300").status).toBe(124);
  expect(exec("", "--", "no-such-program").status).toBe(127);
}, 60_000);

test("commands inside a job use its place, one at a time, but a leftover of an ended job doesn't", async () => {
  const inside = run("exec", "--", "sh", "-c", 'env | grep ^GAME_DEV_INSIDE= > inside; for n in 1 2; do "$0" run -- turn & done; wait; "$0" exec -- "$0" run -- --export-debug turn', command);
  expect(inside.status).toBe(0);
  expect(readFileSync(path.join(folder, "turns"), "utf8")).toBe("in\nout\n".repeat(3));

  const holder = start(...lasting("holder"));
  await started("holder");
  env.GAME_DEV_INSIDE = readFileSync(path.join(folder, "inside"), "utf8").trim().split("=")[1];
  const outside = start(...lasting("outside"));
  await waiting(1);
  const done = once(holder, "exit");
  finish("holder");
  await started("outside");
  finish("outside");
  await once(outside, "exit");
  expect((await done)[0]).toBe(0);
}, 60_000);

test("an export cannot wait on its own lock through an intermediate command", () => {
  const result = run("run", "--limit", "5", "--", "--export-debug", command, "recursive-export");
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("already exporting");
  expect(existsSync(path.join(folder, "turns"))).toBe(false);
  expect(run("run", "--", "--export-debug", "turn").status).toBe(0);
}, 30_000);

test("an export that waits for another one doesn't hold up other jobs", async () => {
  env.GAME_DEV_PLACES = "2";
  const exporting = start("run", "--", "--export-debug", "hang");
  await hangingPids();
  const next = start("run", "--", "--export-debug", "turn");
  await waiting(1);
  expect(run("exec", "--", "true").status).toBe(0);
  expect(existsSync(path.join(folder, "turns"))).toBe(false);

  exporting.kill();
  expect((await once(next, "exit"))[0]).toBe(0);
}, 40_000);

test("lets in fewer jobs under pressure and more when it is quiet, without going over a lowered number", async () => {
  delete env.GAME_DEV_PLACES;
  const adaptive = withChanges(`
command.CORES, command.PLACES = 12, 3
def system():
    minute, five, memory = open("system").read().split()
    return float(minute), float(five), memory
command.os.getloadavg = lambda: (*system()[:2], 0)
command.memory_pressure = lambda: system()[2]`);
  const pressure = (...values) => {
    const next = path.join(folder, "next");
    writeFileSync(next, values.join(" "));
    renameSync(next, path.join(folder, "system"));
  };
  const status = () => spawnSync("python3", [...adaptive, "status"], { cwd: folder, env, encoding: "utf8", timeout: 5000 }).stdout;
  const places = (...values) => {
    pressure(...values);
    return Number(/Places: (\d+)/u.exec(status())[1]);
  };
  expect(places(8, 8, "normal")).toBe(3);
  expect(places(2, 2, "normal")).toBe(4);
  expect(places(20, 20, "normal")).toBe(2);
  expect(places(20, 8, "normal")).toBe(3); // a burst
  expect(places(2, 20, "normal")).toBe(3); // a lull
  expect(places(2, 2, "high")).toBe(2);
  expect(places(2, 2, "critical")).toBe(1);
  expect(places(2, 2, "unknown")).toBe(2);

  const startAdaptive = name => launch("python3", [...adaptive, ...lasting(name)], { cwd: folder, env, stdio: "ignore" });
  const line = async shown => {
    await expect.poll(status, { timeout: 10_000 }).toMatch(shown);
  };
  const jobs = [];
  pressure(20, 20, "normal");
  for (const name of ["a", "b", "c"]) {
    jobs.push(startAdaptive(name));
    await line(new RegExp(`Running: ${Math.min(jobs.length, 2)}\\n(.*\\n)*Waiting: ${Math.max(jobs.length - 2, 0)}`, "u"));
  }
  pressure(6, 6, "normal");
  await started("c");

  pressure(6, 6, "critical");
  jobs.push(startAdaptive("d"));
  await line(/Running: 3\n(.*\n)*Waiting: 1/u);
  finish("a");
  finish("b");
  await line(/Running: 1\n(.*\n)*Waiting: 1/u);
  // Long enough for the waiting one to look again a few times.
  await new Promise(resolve => setTimeout(resolve, 1000));
  expect(existsSync(path.join(folder, "d"))).toBe(false);
  finish("c");
  await started("d");
  finish("d");
  await expect.poll(() => jobs.map(job => job.exitCode), { timeout: 10_000 }).toEqual([0, 0, 0, 0]);
}, 60_000);

test.skipIf(!hasFfmpeg)("films with contact sheets and warnings, and hides what the films are from blind viewers", () => {
  const film = path.join(folder, "secret-move.mp4");
  const filmed = run("film", film, "--", "movie");
  expect(filmed.status).toBe(0);
  expect(filmed.stderr).toMatch(/secret-move\.mp4 is black from 0\.00 to 1\.\d+ s/u);
  expect(readdirSync(folder)).toContain("secret-move-sheet-01.jpg");
  const { stdout: format } = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_name,pix_fmt", "-of", "csv=p=0", film], { encoding: "utf8" });
  expect(format.trim()).toBe("h264,yuv420p");

  const fullSheet = readFileSync(path.join(folder, "secret-move-sheet-01.jpg"));
  const part = run("film", film, "--from", "0.5", "--to", "2.5", "--crop", "160:160:80:20");
  const partSheet = path.join(folder, "secret-move-0.5s-2.5s-160x160+80+20-sheet-01.jpg");
  expect(part.stdout.trim().split("\n").slice(1)).toEqual([partSheet]);
  expect(part.stderr).toMatch(/is black from 0\.50 to 1\.\d+ s/u);
  const { stdout: size } = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", partSheet], { encoding: "utf8" });
  expect(size.trim()).toBe("1596,1196"); // three rows of four square stills
  expect(readFileSync(path.join(folder, "secret-move-sheet-01.jpg")).equals(fullSheet)).toBe(true);
  expect(run("film", film, "--crop", "160:160:200:20").verdict).toContain("not inside secret-move.mp4, which is 320x180");
  expect(run("film", film, "--to", "2", "--", "movie").status).toBe(2);

  const blind = run("blind", "--from", "1", "--to", "2.5", film);
  const viewers = /nothing else: (.*)/u.exec(blind.stdout)[1];
  const key = /may see: (.*)/u.exec(blind.stdout)[1];
  expect(readdirSync(viewers).sort()).toEqual(["01-sheet-01.jpg", "01.mp4"]);
  const { stdout: kept } = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(viewers, "01.mp4")], { encoding: "utf8" });
  expect(Number(kept)).toBeCloseTo(1.5, 1);
  expect(blind.stderr).not.toContain("is black");
  expect(viewers).not.toContain("secret-move");
  expect(readFileSync(key, "utf8")).toContain("secret-move.mp4");
  expect(run("blind", "--to", "0", film).status).toBe(1);

  const whole = readFileSync(film);
  const broken = run("film", film, "--", "broken-movie");
  expect(broken.status).toBe(1);
  expect(broken.stdout).toContain("secret-move-failed.mp4");
  expect(readFileSync(film).equals(whole)).toBe(true);
  expect(readFileSync(path.join(folder, "secret-move-sheet-01.jpg")).equals(fullSheet)).toBe(true);
  expect(existsSync(partSheet)).toBe(true);
  expect(run("film", film, "--", "movie").status).toBe(0);
  expect(existsSync(partSheet)).toBe(false);

  writeFileSync(film, whole.subarray(0, whole.length / 2));
  const rounds = readdirSync(env.GAME_DEV_SHARED);
  expect(run("film", film).verdict).toMatch(/FAIL.*ffmpeg failed/u);
  expect(run("blind", film).verdict).toMatch(/FAIL.*ffmpeg failed/u);
  expect(readFileSync(path.join(folder, "secret-move-sheet-01.jpg")).equals(fullSheet)).toBe(true);
  expect(readdirSync(env.GAME_DEV_SHARED)).toEqual(rounds);
}, 60_000);
