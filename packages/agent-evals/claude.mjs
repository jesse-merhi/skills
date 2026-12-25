import * as Schema from "effect/Schema";
import { spawn } from "node:child_process";
import readline from "node:readline";

const decodeJson = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Any));

/** Tools that work through Claude's own service, so the sandbox can't stop them reaching the internet or real sessions. */
const outsideTools = ["ListAgents", "PushNotification", "RemoteTrigger", "SavePlugin", "SendMessage", "WebSearch"];

export class UsageLimitError extends Error {}

/** The replies to what the user said. Claude Code also emits a result when a background task ends, which isn't one. */
export const isAnswer = (event) => event.type === "result" && event.origin?.kind !== "task-notification";

/** The environment for everything a run starts. It carries no API key, so Claude Code can only use the subscription. */
export function runEnvironment({ home, runRoot, proxyUrl }) {
  return {
    HOME: home,
    USER: process.env.USER,
    LOGNAME: process.env.USER,
    SHELL: "/bin/zsh",
    TERM: "dumb",
    LANG: "en_US.UTF-8",
    TMPDIR: `${runRoot}/tmp`,
    CLAUDE_CODE_TMPDIR: `${runRoot}/tmp`,
    // Claude Code looks for a different sign-in when this is set, even to its default.
    ...(process.env.CLAUDE_CONFIG_DIR === undefined ? {} : { CLAUDE_CONFIG_DIR: process.env.CLAUDE_CONFIG_DIR }),
    GIT_CONFIG_GLOBAL: `${runRoot}/gitconfig`,
    HTTPS_PROXY: proxyUrl,
    HTTP_PROXY: proxyUrl,
    PATH: [`${runRoot}/bin`, `${home}/.local/bin`, process.execPath.replace(/\/node$/, ""), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":"),
  };
}

/** Sends the turns one after another to a single Claude Code session and returns every event it emitted. */
export function runClaude({ turns, args, cwd, env, profile, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const command = ["-f", profile, "claude", "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
      "--setting-sources", "project", "--strict-mcp-config", "--no-session-persistence", "--no-chrome", "--disallowedTools", outsideTools.join(","), ...args];
    const child = spawn("sandbox-exec", command, { cwd, env, stdio: ["pipe", "pipe", "pipe"] });
    const events = [];
    const pending = [...turns];
    let stderr = "";
    let timedOut = false;
    const stop = (error) => {
      child.kill("SIGTERM");
      reject(error);
    };
    const send = () => {
      const text = pending.shift();
      if (text === undefined) child.stdin.end();
      else child.stdin.write(`${JSON.stringify({ type: "user", message: { role: "user", content: text } })}\n`);
    };
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, timeoutMs);
    readline.createInterface({ input: child.stdout }).on("line", (line) => {
      if (!line.startsWith("{")) return;
      let event;
      try {
        event = decodeJson(line);
      } catch {
        stop(new Error("Claude Code printed an event that isn't valid JSON"));
        return;
      }
      events.push(event);
      if (event.subtype === "init" && event.apiKeySource !== "none") stop(new Error("Claude Code is using an API key, which would be billed. Sign in with a subscription."));
      const limit = event.type === "rate_limit_event" ? event.rate_limit_info : undefined;
      if (limit?.status === "rejected") stop(new UsageLimitError("The subscription's usage limit was reached."));
      else if (limit?.isUsingOverage) stop(new UsageLimitError("The subscription's included usage has run out, and the next runs would cost extra."));
      else if (isAnswer(event)) send();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.stdin.on("error", () => stop(new Error(`Claude Code stopped reading: ${stderr.trim()}`)));
    child.on("error", reject);
    child.on("close", () => {
      clearTimeout(timer);
      resolve({ events, stderr, timedOut });
    });
    send();
  });
}
