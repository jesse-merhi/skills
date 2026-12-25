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
  return { url: `http://127.0.0.1:${server.address().port}`, stop: () => server.close() };
}

/**
 * Writes a macOS sandbox profile. A run can write only inside its own folder. It can't read the
 * real home folder, apart from the Claude program, its sign-in and Node.
 */
export function writeProfile(runRoot, home, configRoot) {
  const quote = (value) => `"${value}"`;
  const readable = [
    ...[".local/bin", ".local/share/claude", "Library/Keychains", "Library/Preferences"].map((entry) => path.join(home, entry)),
    path.dirname(path.dirname(fs.realpathSync(process.execPath))),
  ];
  const profile = `(version 1)
(allow default)
(deny file-write*)
(allow file-write* (subpath ${quote(runRoot)}) (subpath "/dev"))
(deny file-read* (subpath ${quote(home)}))
(allow file-read-metadata (subpath ${quote(home)}))
(allow file-read* ${readable.map((entry) => `(subpath ${quote(entry)})`).join(" ")})
(allow file-read* (literal ${quote(configRoot)}) (literal ${quote(path.join(configRoot, ".claude.json"))}) (literal ${quote(path.join(configRoot, ".credentials.json"))}))
(deny network-outbound (remote ip))
(allow network-outbound (remote ip "localhost:*"))
`;
  const file = path.join(runRoot, "sandbox.sb");
  fs.writeFileSync(file, profile);
  return file;
}
