---
name: design-technical-diagrams
description: 'Use when asked for an architecture, flow or sequence diagram, or when a change introduces or reshapes a system worth diagramming.'
---

# Design technical diagrams

Take facts from current code or documentation. Explain one system relationship at the destination width; do not present explanation as runtime proof. For a change to an existing system, draw **A · Before** and **B · After** side by side at the same scale and layout, taking the before from the base revision.

Prefer a layout engine over hand-positioning boxes and connectors. For Graphviz, write a small DOT graph and use the installed `dot` through:

```sh
skill-render-diagram flow.dot --output-dir <new-directory> --width 960
```

The helper writes SVG, HTML preview, and source, and rejects undersized labels. An existing Mermaid or project-native renderer also works.

Use the reader’s names for components. Group them by actual ownership or phase and use product colours sparingly. Split a crowded graph by reader question rather than shrinking everything; say so when you deliver more than one diagram.

Inspect the export at destination width for readable labels, clipping, overlap, arrow direction, crossings, and an obvious main path. Fix and inspect until no issues remain.

Show the diagram in the reply with its editable source, inspected size, and limitations.

## References

- [DOT syntax example](assets/flow.dot): For Graphviz, start from this only as a syntax example, not a topology to copy.
- [Layout and checks](references/layout-and-checks.md): For custom SVG, styling, or automated geometry checks, use this guidance.
- [Diagram page](assets/diagram-page.html): Use only when a standalone page is requested.
