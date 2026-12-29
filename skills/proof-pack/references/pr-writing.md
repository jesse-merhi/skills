# PR writing

Give the PR a title that describes the outcome. Use `speak-fking-english` for the opening, explanation and proof captions. Put the requested outcome, additional changes and consequential open issues above the proof. Keep details that affect review or rollout visible.

Adapt this template's headings and detail to the change.

```md
<What got in the way and what can people do now?>

<What else changed and why? Include relevant choices and deferred findings here or beside the affected change.>

## Proof

<Group evidence by outcome. Place any useful explanation diagram before the practical evidence.>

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
