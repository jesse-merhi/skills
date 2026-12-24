# ADR format

ADRs live in the user's Obsidian-backed project notes unless the user explicitly asks for repo-local docs.

Prefer:

```text
repos/
  <repo>/
    ADRs/
      0001-slug.md
```

If the vault, target path or write access is unclear, ask, or return the draft in chat and say it wasn't saved.

## Template

```md
# {Short title of the decision}

{Briefly state the context, decision, and why.}
```

A single paragraph is enough when it records the decision and why.

## Optional sections

Most ADRs will not need these.

- Status frontmatter: `proposed`, `accepted`, `deprecated`, or `superseded by ADR-NNNN`.
- Considered Options: only when rejected alternatives are worth remembering.
- Consequences: only when downstream effects need to be called out.

## Numbering

Scan the target `ADRs/` directory for the highest existing number and increment it by one.

## When to offer an ADR

All three of these must be true:

1. The decision is hard to reverse.
2. A future reader would be surprised without the context.
3. The decision came from a real trade-off.
