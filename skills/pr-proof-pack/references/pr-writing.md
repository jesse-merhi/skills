# PR writing

Give the PR a title that describes the outcome. Use `speak-fking-english` for the opening, explanation and proof captions. Make the experienced problem and fix clear before implementation detail.

Adapt this template's headings and detail to the change.

```md
**Problem:** <What is going wrong or getting in someone's way?>

**Fix:** <What changes for them?>

## Proof

<Place any useful explanation diagram before the practical evidence.>

<For UI screenshots or short values:>

| Before: <what happened before> | After: <what happens now> |
| --- | --- |
| <Screenshot or short value showing the previous behavior.> | <Comparable evidence making the change obvious.> |

<Multi-line output or recordings that cannot sit in a table cell, each labeled with what it shows.>

<Keep consequential limitations and necessary rollout actions visible here.>

<details>
<summary>Supporting checks and change details</summary>

<Relevant check results and their limits. Include reproduction steps or exact commands when the reader needs them to act.>

<Optional context affecting review or rollout, such as a migration or compatibility decision.>

<Category table from pr-net-diff, including files, additions, deletions, and totals.>

</details>
```

Include the category breakdown for every PR, with the helper's totals. If you refine its categories, keep the totals consistent.

Do not add a generic verification checklist just to fill the template. If the provider guide says `<details>` shows as literal text, use a plain `## Supporting checks and change details` heading instead.

For a new capability without a meaningful before state, explain that briefly and show what it enables.
