/**
 * Why a turn failed, from T3's own error record. Order matters: a refusal or a limit can also mention signing in or
 * the network. Anything unrecognised stays `unknown`, which is never retried.
 */
const causes = [
  // Trying again can't help. A person has to change something first.
  ["refused", /safeguards|usage policy|refused to serve|based on the content|not supported when using|managed (requirements|settings)|workspace preparation|modelNotFound|api_error_404|above.*ceiling/i],
  // T3 resumes these itself when the limit has a reset time.
  ["limit", /usage_limit|spend cap|usage limit|usage allocation|resource_exhausted/i],
  ["connection", /ENOTFOUND|ECONN|EAI_AGAIN|failed to lookup|fetch failed|failed to reach|can't reach|connection (lost|dropped|refused|failed|stalled|error)|stream (closed|disconnected)|error sending request|request timed out|timed out\.|no response from api|sent nothing for|session was closed|API unknown|routing discovery failed/i],
  ["sign-in", /api_error_401|could not authenticate|authentication failed|credentials file not found|invalid_grant|sign-in is changing|unauthori[sz]ed/i],
  ["startup", /before it started|starting up|did not answer|could not start this turn|agent\.create failed|failed to open .* session|failed to load configuration|exited unexpectedly/i],
];

export function causeOf(failure) {
  const text = [failure?.class, failure?.code, failure?.message].filter(Boolean).join(" ");
  return causes.find(([, pattern]) => pattern.test(text))?.[0] ?? "unknown";
}

/** What to tell the agent and the user, in words that don't need the raw error. */
export const causeInWords = {
  connection: "the connection to the model dropped",
  "sign-in": "the model provider rejected the sign-in",
  startup: "the agent didn't start in time",
  refused: "the provider refused the request, so trying again won't help",
  limit: "a usage limit was reached",
  unknown: "of an error this program doesn't recognise",
};

export const retryable = new Set(["connection", "sign-in", "startup"]);
