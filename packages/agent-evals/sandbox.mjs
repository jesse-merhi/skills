import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";

const allowedHosts = /(^|\.)(anthropic\.com|claude\.ai|claude\.com)$/;

/** Starts the only way out of the sandbox: a proxy that reaches Claude's own service and nothing else. */
export async function startProxy() {
  const server = http.createServer((_request, response) => {
    response.writeHead(403);
    response.end("The eval sandbox has no internet access.\n");
  });
  server.on("connect", (request, client, head) => {
    const [host, port] = request.url.split(":");
    client.on("error", () => {});
    if (!allowedHosts.test(host)) {
      client.end("HTTP/1.1 403 Forbidden\r\n\r\n");
      return;
    }
    const upstream = net.connect(Number(port), host, () => {
      client.write("HTTP/1.1 200 OK\r\n\r\n");
      upstream.write(head);
      upstream.pipe(client);
      client.pipe(upstream);
    });
    upstream.on("error", () => client.destroy());
    client.on("close", () => upstream.destroy());
  });
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  return { port, url: `http://127.0.0.1:${port}`, stop: () => server.close() };
}

/**
 * Writes a macOS sandbox profile. A run can write only inside its own folder. It can't read the real home folder,
 * other temporary files or other runs, apart from the Claude program, its sign-in and Node. The proxy is the only
 * thing it can connect to, so local services such as Docker are out of reach, as are servers a case might start.
 * It also can't open apps or run Shortcuts, which would act outside the sandbox, capture the screen, read saved
 * preferences or the clipboard, stop processes it didn't start, or list them, which would show the version labels on
 * the runner's own command line.
 */
export function writeProfile({ runRoot, out, home, proxyPort }) {
  const quote = (value) => `"${value}"`;
  const configRoot = process.env.CLAUDE_CONFIG_DIR ?? path.join(home, ".claude");
  const signIn = [configRoot, path.join(configRoot, ".claude.json"), path.join(configRoot, ".credentials.json"), path.join(home, ".claude.json")];
  const readable = [
    ...[".local/bin", ".local/share/claude", "Library/Keychains", "Library/Preferences/com.apple.security.plist"].map((entry) => path.join(home, entry)),
    path.dirname(path.dirname(fs.realpathSync(process.execPath))),
    runRoot,
  ];
  const hidden = [home, out, "/private/tmp", "/private/var/tmp", "/private/var/folders"].map((entry) => `(subpath ${quote(entry)})`).join(" ");
  // Without Apple's xcrun cache, every git command prints warnings the agent wouldn't normally see.
  const profile = `(version 1)
(allow default)
(deny file-write*)
(allow file-write* (subpath ${quote(runRoot)}) (subpath "/dev"))
(deny file-read* ${hidden})
(allow file-read-metadata ${hidden})
(allow file-read* ${readable.map((entry) => `(subpath ${quote(entry)})`).join(" ")})
(allow file-read* ${signIn.map((entry) => `(literal ${quote(entry)})`).join(" ")})
(allow file-read* (regex #"^/private/var/folders/[^/]+/[^/]+/T/xcrun_db"))
(deny network-outbound)
(allow network-outbound (remote ip "localhost:${proxyPort}"))
(deny signal)
(allow signal (target same-sandbox))
(deny process-exec (literal "/usr/bin/pgrep") (literal "/usr/sbin/lsof") (literal "/usr/sbin/screencapture") (literal "/usr/bin/shortcuts"))
(deny lsopen)
(deny appleevent-send)
(deny user-preference-read user-preference-write)
(deny mach-lookup (global-name "com.apple.pasteboard.1") (global-name "com.apple.replayd") (global-name-regex #"^com\\.apple\\.windowserver"))
`;
  const file = path.join(runRoot, "sandbox.sb");
  fs.writeFileSync(file, profile);
  return file;
}
