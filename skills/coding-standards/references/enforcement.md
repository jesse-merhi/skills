# Enforcement requests

Use this only for an explicit request to apply, sync or translate enforcement; [coding-standards](../SKILL.md) links each mode's reference. The `catalog.json` principles govern; enforcement entries and presets are candidates, not proof of coverage or a mandate to install everything.

## Apply, sync, or translate

Resolve `catalog.json`'s real path to its Git checkout. If the catalog is a copy, resolve the installed skill directory and read its parent directory's `.skill-variant-view.json` with the shell. Its `sourceRoot` points to the checkout's `skills/` directory. Record the source remote URL and commit. Disclose a dirty source or a commit with no containing remote-tracking branch.

Follow the requested mode:

- **Apply:** inspect the stack; leave working checks, local guidance and an adoption record.
- **Sync:** reconcile the adoption, vendored files, target choices and active configuration. Sync reuses apply's dependency, wiring and verification contracts.
- **Translate:** map principles to existing tools in the requested ecosystem. During apply, translate unrepresented stacks then resume. Standalone translation proposes a mapping unless application was also requested.

Apply and sync change the target, not the catalog. A reusable catalog contribution requires a separate explicit request and follows the catalog format reference.

## Boundaries

- Preserve existing checks, source code, configuration, and user exceptions. Do not silently weaken enforcement to fit the new adoption model.
- Do not expand into unrelated audits or a lint framework.

## Done

Report the source commit, active checks and results, local guidance location, and gaps or exceptions. Distinguish active enforcement, partial checks, guidance and uncovered requirements; a green command alone is not full coverage. Record every relevant principle's disposition, not necessarily a linter. Label standalone translation as a proposal, not installed coverage.
