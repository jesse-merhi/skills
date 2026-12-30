# Proof selection

For each changed behavior, choose the smallest example that lets someone see the result. If the evidence covers only part of a claim, narrow the claim or state the limit beside it.

## Comparisons

Show UI screenshots and short values side by side in a Markdown table with the headers `Before: <what happened before>` and `After: <what happens now>`. Give each compared state its own row, adding a first column that names the state when there are several. Highlight the changed values or visible behavior.

Use text for a textual comparison and matched media for a visual comparison. Table cells cannot hold fenced blocks or rendered videos, so show multi-line output and recordings as separate blocks, each labeled with what it shows, such as `Before: <what happened before>`.

## Textual Evidence

If the evidence is text based e.g.
- commands and terminal output;
- requests, responses, logs, traces, and error messages;
- records, emitted events, queue state, configuration, and structured data;
- concise before/after values or state transitions.

Use a fenced block, a short request/response example, or a small Markdown table.

If the reader asks for source, use actual excerpts, mark omissions and distinguish them from observed behavior.

However if the text based content has important visual traits then consider visual evidence. e.g.
- appearance, spacing, hierarchy, responsive layout, or rendered output;
- motion, timing, gesture, transition, or interaction feel;
- a UI flow whose visible states and recovery matter;
- media rendering or playback;
- a trace, chart, or spatial comparison whose shape carries the result.

## Visual Evidence

Show actual product states and interactions. Diagrams can explain how the parts fit together but cannot demonstrate behavior.

## Choosing Evidence types

Combine evidence types when they prove different claims; omit captures that repeat what another example already shows.

- **UI or interaction:** use actual product screenshots for a static appearance, layout, responsive, or rendered-state change. But also include an edited recording for motion, timing, gesture, or a manual interaction.
- **API or backend:** show the representative request, response, and persisted or rejected state as copyable text.
- **Infrastructure, migration, worker, or scheduled job:** show the operator input and resulting resource, record, delivery, cleanup, or rollback.
- **Test-only:** demonstrate the product behavior the test protects.
- **Performance:** provide matched measurements with environment, method, and sample size. Use a table for exact values and a chart or trace only when its shape reveals information the table cannot.

## Workflow based evidence

When a change introduces or materially changes a system or workflow, you may also load `design-technical-diagrams` and include a diagram.

Place it beside the task it explains.
