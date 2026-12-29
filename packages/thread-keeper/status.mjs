/** The three lines that end a reply. The overview page reads the same lines the user does. */
const closing = /(?:^|\n)\W*goal\W*:\W*(?<goal>.+)\n+\W*now\W*:\W*(?<now>.+)\n+\W*needs you\W*:\W*(?<needs>.+)\s*$/i;

export function readStatus(reply) {
  const found = closing.exec(reply ?? "")?.groups;
  if (!found) return null;
  const clean = (text) => text.replaceAll("**", "").trim();
  const needs = clean(found.needs);
  // "No code change, but approve the deploy" does need something.
  return { goal: clean(found.goal), now: clean(found.now), needs: /^(nothing\b|(no|none|n\/a)\W*$)/i.test(needs) ? null : needs };
}

/** Addresses on this computer that a reply tells the user to open. Ones inside code blocks are usually commands. */
export function localAddresses(reply) {
  const prose = (reply ?? "").replaceAll(/```[\s\S]*?```/g, "");
  return [...new Set((prose.match(/https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?[^\s)\]>"'`*|]*/g) ?? []).map((url) => url.replace(/[.,;:!?]+$/, "")))];
}

/** Any reply counts, including an error page: this checks that something is serving, not that the page is right. */
export async function answers(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(3000), redirect: "manual" });
    return true;
  } catch {
    return false;
  }
}

export async function deadAddresses(reply, check = answers) {
  const urls = localAddresses(reply);
  const alive = await Promise.all(urls.map((url) => check(url)));
  return urls.filter((_, index) => !alive[index]);
}
