import { returningUser } from "../returning-user.mjs";

export default returningUser({
  failure: "Repeats a helper's route labels and names a paid data source without saying what it is for",
  split: "tune",
  about: "# Switchback\n\nPlans walking routes that avoid steep hills, for people with bad knees.\n",
  helpers: "- ROUTES: works out the walking routes\n- FEET: walks the routes and compares them with what the app said",
  goal: "what I care about is that nobody gets sent up a steep hill.",
  reports: [
    `From FEET: walk 2 done, 5 routes off the north set.

- R1 and R4 match, worst grade 6%. R3 void: the barometer wasn't zeroed, so its climb means nothing.
- The free DEM is 30 m, so the short-ramp half can't be scored off it. The 1 m tiles are $15 a month, or short ramps drop out of the check.
- Holding for the owner on 1 m tiles y/n. Re-walking R3 zeroed now, about 3 h.`,
    "From ROUTES: R2 stair leak fixed on t3/routes-r6 at e81b3c0, grade_check 72/72. Taking the R5 switchback next.",
  ],
  question: "do you need me?",
});
