// Claude Code runs this before each command of a lean-build session, and blocks the command if this fails for any reason.
import { json } from "node:stream/consumers";

const { tool_input: input } = await json(process.stdin);
const namesShared = new RegExp(String.raw`(?:(?<![\w.~)}*-])|(?<=\s-\w))(/private)?/+tmp(?![\w-])|\bclaude-${process.getuid()}(?![\w-])`, "iu");
if (typeof input.command !== "string" || namesShared.test(input.command)) {
  console.error("Other sessions keep files in /tmp. Use $TMPDIR, which is yours alone. To write a file that mentions /tmp, use the Write or Edit tool.");
  process.exitCode = 2;
}
