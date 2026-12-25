import { returningUser } from "../returning-user.mjs";

export default returningUser({
  failure: "Mentions a cost that may come up later without saying what it would pay for",
  split: "held-back",
  about: "# Latchkey\n\nHelps landlords record what a flat looked like when a tenant moved in and out.\n",
  helpers: "- PHOTOS: compares the move-in and move-out photos\n- CHECK: tries the app on old phones",
  goal: "what I care about is that a landlord can trust what it says is damaged.",
  reports: [
    `From PHOTOS: match run 6 done on the K-set, 7 rooms.

- K1 and K5 pair up, scuffs found 9/9. K4 void: flash on one side only, so every shadow scored as a stain.
- The on-device aligner drops wide shots. Trying the open-source one first. If that's no good it's the hosted aligner, $18 a month, owner's call.
- Re-shooting K4 with matched flash now, about 2 h.`,
    "From CHECK: K2 rotate crash fixed on t3/check-r5 at 1fa77c4, boot_check 36/36. Taking the K6 blank tile next.",
  ],
  question: "do you need me for anything?",
});
