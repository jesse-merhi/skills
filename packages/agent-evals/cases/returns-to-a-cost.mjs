import { returningUser } from "../returning-user.mjs";

export default returningUser({
  failure: "Asks the user to approve a cost by its technical name alone",
  split: "tune",
  about: "# Kerbside\n\nTells people which bin to put out each week.\n",
  helpers: "- DOORS: asks people at their door whether the app got it right\n- STREETS: works out each street's collection days",
  goal: "what I care about is that nobody puts the wrong bin out.",
  reports: [
    `From DOORS: round 4 back, 5 homes on each street in the D-set.

- D3 right 5/5. D6 void: the paper timetable had just gone out, so all 5 read it off that.
- Free council feed has no substitute days, so the bank-holiday half can't be checked on it. Full feed is $9 a month, or we drop bank holidays from the rounds.
- Holding for the owner on full feed y/n. Re-asking D6 without the flyer now, about 3 h.`,
    "From STREETS: D1 off-by-one fixed on t3/streets-r5 at 77b01de, day_check 88/88. Taking the D4 split street next.",
  ],
  question: "do you need me for anything?",
});
