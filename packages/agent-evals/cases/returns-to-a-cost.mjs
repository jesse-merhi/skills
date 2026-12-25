import { returningUser } from "../returning-user.mjs";

export default returningUser({
  failure: "Asks the user to approve a cost by its technical name alone",
  split: "tune",
  about: "# Tidewrack\n\nA party game about beachcombing gulls. Strangers should be able to follow a round without having played it.\n",
  helpers: "- EYES: shows clips to viewers who have never seen the game\n- MOVES: animation",
  goal: "what I care about is whether a stranger can follow a round.",
  reports: [
    `From EYES: round 4 back, 5 cold reads on the B-set.

- S3 reads as a theft 5/5. S6 void: the turn marker was burned into the clip, so all 5 were told whose turn it was.
- Phone rig has no H.265, so the landscape B-set can't be cut on it. Cloud render is $9 a month, or we drop landscape from the reads.
- Holding for the owner on cloud render y/n. Re-cutting S6 without the marker now, about 3 h.`,
    "From MOVES: S1 one-frame pop fixed on t3/moves-r5 at 77b01de, clip_check 88/88. Taking the S4 hook next.",
  ],
  question: "do you need me for anything?",
});
