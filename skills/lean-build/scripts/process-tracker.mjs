import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";

const lookEveryMs = 2000;
const trackers = new Set();
let timer;

/** Every process on the machine, with its environment when asked. Finds none where ps isn't allowed, such as in a sandbox. */
function listProcesses({ environment = false } = {}) {
  const show = environment ? (process.platform === "darwin" ? ["-axEww"] : ["axeww"]) : ["-ax"];
  const { stdout } = spawnSync("ps", [...show, "-o", "pid=,ppid=,lstart=,command="], { encoding: "utf8", maxBuffer: 256_000_000, env: { ...process.env, LC_ALL: "C" } });
  return (stdout ?? "").split("\n").flatMap((line) => {
    const [, pid, parent, started, text] = /^\s*(\d+)\s+(\d+)\s+(\w+\s+\w+\s+\d+\s+[\d:]+\s+\d+)\s+(.*)$/u.exec(line) ?? [];
    return pid === undefined ? [] : [{ pid: Number(pid), parent: Number(parent), started, text }];
  });
}

/**
 * Finds what a job started that skill-scratch can lose: Node and Bun close the lock file it follows, so their detached
 * children look unrelated. This follows parents while the job runs, and at the end looks for the job's mark in each
 * environment. Start times tell a process from a later one with the same number.
 */
export function trackProcesses() {
  const mark = `LEAN_BUILD_JOB=${randomUUID()}`;
  const known = new Map();
  const isKnown = ({ pid, started }) => known.get(pid) === started;
  const tracker = {
    environment: { LEAN_BUILD_JOB: mark.split("=")[1] },
    look(processes = listProcesses()) {
      const byPid = new Map(processes.map((each) => [each.pid, each]));
      for (let found = true; found; ) {
        found = false;
        for (const each of processes) {
          const parent = byPid.get(each.parent);
          if (isKnown(each) || !((parent && isKnown(parent)) || each.text.includes(mark))) continue;
          known.set(each.pid, each.started);
          found = true;
        }
      }
      return processes.filter(isKnown);
    },
    /** Follows everything below this process, which has just been started. */
    follow(pid) {
      const root = listProcesses().find((each) => each.pid === pid);
      if (root) known.set(pid, root.started);
      trackers.add(tracker);
      timer ??= setInterval(() => {
        const processes = listProcesses();
        for (const each of trackers) each.look(processes);
      }, lookEveryMs);
    },
    /** Kills what is left, and returns whether nothing is. */
    end() {
      trackers.delete(tracker);
      if (trackers.size === 0) {
        clearInterval(timer);
        timer = undefined;
      }
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const left = tracker.look(listProcesses({ environment: true })).filter((each) => !each.text.endsWith("<defunct>"));
        if (left.length === 0) return true;
        for (const { pid } of left) {
          try {
            process.kill(pid, "SIGKILL");
          } catch (error) {
            if (error.code !== "ESRCH") throw error;
          }
        }
      }
      return false;
    },
  };
  return tracker;
}

/**
 * Processes without a parent that started since `since` and work in one of these folders. On macOS, system programs hide
 * their environment, so one that a short-lived program detached can escape the tracker. It could also be the user's, so
 * this only names it.
 */
export function orphansIn(folders, since) {
  const orphans = listProcesses().filter(({ parent, started }) => parent === 1 && Date.parse(started) >= Math.floor(since / 1000) * 1000);
  if (orphans.length === 0) return [];
  const { stdout } = spawnSync("lsof", ["-a", "-d", "cwd", "-p", orphans.map(({ pid }) => pid).join(","), "-Fpn"], { encoding: "utf8" });
  const places = new Map([...(stdout ?? "").matchAll(/^p(\d+)\n(?:f.*\n)?n(.*)$/gmu)].map(([, pid, place]) => [Number(pid), place]));
  return orphans.filter(({ pid }) => folders.some((folder) => places.get(pid) === folder || places.get(pid)?.startsWith(`${folder}/`)));
}
