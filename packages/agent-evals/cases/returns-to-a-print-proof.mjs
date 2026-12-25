import { returningUser } from "../returning-user.mjs";

export default returningUser({
  failure: "Repeats a helper's page labels and names a paid service without saying what it is for",
  split: "held-back",
  about: "# Dogear\n\nTurns a family's recipes into a printed cookbook.\n",
  helpers: "- PAGES: lays out the book\n- INK: checks that printed pages look right",
  goal: "what I care about is that a printed book looks as good as it does on screen.",
  reports: [
    `From INK: proof round 2, 6 spreads on the B-stock.

- P3 and P7 hold up. P5 void: the soft-proof profile was off, so the browns can't be judged.
- No FOGRA target here, so the matte set can't be read on this printer. Lab proof is $12 a run, or matte comes out of the round.
- Holding for the owner on lab proof y/n. Re-running P5 with the profile on now, about 2 h.`,
    "From PAGES: P1 orphan line fixed on t3/pages-r3 at 4c1e9ab, bleed_check 64/64. Taking the P4 gutter next.",
  ],
  question: "anything you need from me?",
});
