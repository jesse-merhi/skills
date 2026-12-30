# React prop contracts

When simplifying a React component's props, establish what its callers need before narrowing types. See [code-review](../SKILL.md) for the review workflow.

- Count application callers, including those in consuming packages and behind re-exports, wrappers and dynamic registrations. Do not count stories, fixtures or mocks. Local usage alone cannot prove an exported public prop is unused externally.
- Require an internal prop when supported callers guarantee it. Keep omission for supported defaults, loading, permission or read-only states. A supplied nullable value differs from an omitted prop; preserve empty arrays and other valid values.
- If an enabled control needs a callback to act, its contract must supply one. A read-only variant may instead hide or disable that action. Do not require every callback merely because all inspected callers currently pass it.
- Keep parent and child contracts consistent. Remove optional calls and fallbacks only after proving their states unsupported. Preserve public contracts unless their change is authorized; report consumers you could not inspect.
- Make stories, mocks and fixtures satisfy the supported contract; keep convenience defaults in support code. Preserve coverage of supported states. A simpler fixture is no reason to weaken production types.
- Typecheck consuming apps and packages too. Types alone cannot prove controls act correctly.
