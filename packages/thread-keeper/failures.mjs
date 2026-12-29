/**
 * Why a turn failed, from T3's own error record. Order matters: a refusal or a limit can also mention signing in or
 * the network. Anything else is `null` and is never retried.
 */
const causes = [
  // Trying again can't help. A person has to change something, or T3 resumes it when the limit resets.
  [null, /safeguards|usage policy|refused to serve|based on the content|not supported when using|managed (requirements|settings)|workspace preparation|modelNotFound|api_error_404|above.*ceiling/i],
  [null, /usage_limit|spend cap|usage limit|usage allocation|resource_exhausted/i],
  ["the connection to the model dropped", /ENOTFOUND|ECONN|EAI_AGAIN|failed to lookup|fetch failed|failed to reach|can't reach|connection (lost|dropped|refused|failed|stalled|error)|stream (closed|disconnected)|error sending request|request timed out|timed out\.|no response from api|sent nothing for|session was closed|API unknown|routing discovery failed/i],
  ["the model provider rejected the sign-in", /api_error_401|could not authenticate|authentication failed|credentials file not found|invalid_grant|sign-in is changing|unauthori[sz]ed/i],
  ["the agent didn't start in time", /before it started|starting up|did not answer|could not start this turn|agent\.create failed|failed to open .* session|failed to load configuration|exited unexpectedly/i],
];

export function passingCause(failure) {
  const text = [failure?.class, failure?.code, failure?.message].filter(Boolean).join(" ");
  return causes.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}
