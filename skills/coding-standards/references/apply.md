# Apply to a repository

Leave working checks using existing tools, short local agent guidance, and an honest adoption record. The current repository is the target unless the user names another. If `lint/standards/manifest.json` exists, use the sync path. If only `lint/standards/ADOPTION.md` exists, apply here and preserve the decisions it records.

## Steps

1. **Inspect the target, including unrepresented stacks.**

   The catalog's `ecosystems.*.detect` entries are hints, not an exhaustive language detector. For each unrepresented ecosystem, follow the translation workflow loaded by the entrypoint and bring its proposed mapping back here. Do not stop at a missing catalog column or modify the catalog as a prerequisite.

2. **Choose checks and guidance by principle.**

   Give every relevant principle a disposition under the shared adoption policy loaded by the entrypoint.

   Bundled presets are optional candidates. Their `applies` fields suggest relevance; they do not select an entire preset on the user's behalf. Inspect every rule a proposed preset enables. Use the whole preset only when its rules fit the adoption; otherwise configure selected dependency-owned rules directly. Do not write a preset-filtering framework or load a custom checker just because it exists.

   Show the proposed checks, guidance, partial coverage, gaps, and exceptions.

3. **Get permission for dependency changes.**

   Ask before installing, upgrading, or replacing any tool, with exact packages and versions, why they are needed, and their important maintenance, security, licensing, runtime, and size trade-offs.

   For a selected bundle, its catalog package pins describe the supported versions; include runtime tooling it needs, such as ESLint itself. For an existing native integration, use that version's supported settings rather than forcing a catalog pin.

   If a proposal is declined, leave dependent config inactive and record the gap.

4. **Wire only the selected checks.**

   Extend the active configuration; do not create a competing config that shadows it. Scope checks to real source, excluding generated output and vendored files. Reuse the target's task runner and existing lint/check command, including its CI invocation when present. Do not refactor target source or change runtime dependencies.

   When selecting bundled assets, use the implementation notes below. Copy only tracked catalog content needed at runtime, not tests or tool caches.

   A guidance-only adoption can legitimately add no tool or runnable check; state that explicitly.

5. **Leave the guidance and records.**

   Write `lint/standards/ADOPTION.md` and the scoped agent-instruction pointer described in the shared adoption policy loaded by the entrypoint. Record proposed checks as unverified until the next step establishes coverage. Write the provenance manifest defined by the shared adoption policy, even when no catalog files were copied.

6. **Verify behavior and report.**

   Run each selected command and check effective settings for representative real source files, for example with `eslint --print-config <source>`. Confirm the normal task command and CI actually invoke the selected checks. A successful command alone does not prove a particular rule is enabled.

   Where effective settings do not establish the claimed behavior, use a bounded clean/violating example through the real tool, without changing target source or committing a fixture suite. Do not write tests of skill prose or add custom-linter test infrastructure as part of adoption.

   Report baseline violation counts from tool output. Existing source violations are a baseline, not permission to auto-fix, add suppressions, or weaken selected rules. Leave coverage affected by tool, parse, or configuration errors unverified. Update the record from observed results. If the target has no CI, say so.

   Offer source cleanup separately.

## Optional bundled implementations

These are wiring notes for assets selected in step 2, not a list to install.

### ESLint

Bundled factories use flat config. Ask before migrating a legacy configuration or changing the installed ESLint version. Each factory's own options are the authoritative interface; there is no preset index.

Use a standalone global `ignores` entry for generated output and `lint/standards/**`. Scope each selected factory with `files`. Supply compiling tsconfigs to the base resolver, not a solution-only config with `files: []`. Keep type-aware parsing opt-in and configure its project scope when selected. Use the preset's existing token-module exemptions where the target defines its design tokens.

Factories import shared rules and `standards-plugin.mjs`. When using a bundled JavaScript factory, vendor the tracked `eslint/` runtime tree under `lint/standards/eslint/`, excluding `*.test.mjs`. Unused files are inert, not enforced coverage; only imported factories belong in `manifest.presets`.

### Baselines and scripts

Catalog baselines and `enforcement.script` files are also optional. Copy a selected baseline only when the target has no equivalent active configuration; check alternate filenames and embedded package settings first. Never install a tool just to adopt its baseline. Extend compiling tsconfigs when choosing the strict baseline, preserving their local options and comments.

A selected script also needs its interpreter recorded.
