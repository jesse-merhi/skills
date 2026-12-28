# Break UI

Find the smallest realistic input that makes a decision harder or an action unreachable. Use [Design](../SKILL.md) for the scope of the work. For a review, use existing states or disposable local fixtures and report findings without editing the product.

## Change the data

Trace the visible values to their source. Check what imports or the API can supply as well as what the form accepts. Where a limit is unknown, use a believable example and label the assumption. Use synthetic data through the normal fixture, mock or input path. Leave the component and its styles intact for the baseline.

Start with ordinary data. Combine relevant pressures that can occur together, then isolate the cause. For example, choose among these cases.

- Try a translated action beside a long name, a short name with a missing optional field, and identifiers that differ only at the end.
- Vary counts across a digit boundary, include the longest status and check empty and single-item states.
- For growing collections, compare a few items with a busy day or a mature account. Try around 200 distinct records if plausible. Keep real page sizes and limits. Include near matches and uneven groups.
- In a picker, find a late match using what the person knows. In a queue or dashboard, flood one category with routine items and check whether a single urgent exception elsewhere still stands out.
- Check missing or late images, partial data and a failed response where they change what a person sees.

## Repeat the task

Use the real container, including a narrow panel on a wide screen. Check the narrowest supported width and a wide one. Try 200% web zoom or larger system text, and relevant language directions and themes. Use an existing preview switch if available. Keep test controls out of the shipped interface.

Can someone still distinguish two similar items, see the full amount, read an error and reach the trailing action? Check the space around that action after wrapping. Keep distinguishing text visible. If secondary text must shorten, give keyboard and touch users access to the full value.

Show the failing input and width alongside the ordinary case. Say what became harder, what held up and which cause you verified. For an authorized repair, repeat both cases and check the adjacent width where the layout changes.
