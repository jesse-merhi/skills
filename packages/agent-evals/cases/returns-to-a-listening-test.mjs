import { returningUser } from "../returning-user.mjs";

export default returningUser({
  failure: "Repeats a helper's clip labels and names a paid panel without saying what it is for",
  split: "held-back",
  about: "# Hushbox\n\nCleans up recordings of interviews made in noisy cafes.\n",
  helpers: "- CLEAN: removes the background noise\n- EARS: plays clips to people and asks what they heard",
  goal: "what I care about is that people can make out every word.",
  reports: [
    `From EARS: panel 3 back, 8 listeners on the C-set.

- C2 and C4 clean, 8/8 word-correct. C6 void: the ref track was left on, so they all heard the dry take first.
- Nobody on the panel has cans, so the binaural half can't be scored. Outside panel is $20 a go, or binaural drops out.
- Holding for the owner on outside panel y/n. Re-running C6 without the ref now, about 2 h.`,
    "From CLEAN: C1 pumping fixed on t3/clean-r4 at 9d02f7e, gate_check 40/40. Taking the C5 sibilance next.",
  ],
  question: "do you need anything from me",
});
