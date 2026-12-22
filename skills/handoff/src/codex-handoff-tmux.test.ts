import { assert, describe, it } from "@effect/vitest"
// @effect-diagnostics-next-line nodeBuiltinImport:off
import { execFileSync, spawnSync } from "node:child_process"
// @effect-diagnostics-next-line nodeBuiltinImport:off
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
// @effect-diagnostics-next-line nodeBuiltinImport:off
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const launcher = fileURLToPath(new URL("../scripts/codex-handoff-tmux", import.meta.url))

const runGit = (root: string, ...args: ReadonlyArray<string>) => execFileSync("git", args, { cwd: root, encoding: "utf8" })

const initRepo = (root: string) => {
  mkdirSync(root)
  runGit(root, "init", "-q", "-b", "main")
  runGit(root, "-c", "user.name=Test", "-c", "user.email=test@example.com", "commit", "-q", "--allow-empty", "-m", "initial")
}

type Launch = (...args: ReadonlyArray<string>) => { readonly launchedIn: string | undefined; readonly output: string; readonly status: number | null }

const withFixture = (test: (fixture: { readonly root: string; readonly handoff: Launch; readonly tmuxHandoff: Launch }) => void) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "codex-handoff-test-")))
  try {
    initRepo(join(root, "app"))
    mkdirSync(join(root, "bin"))
    writeFileSync(join(root, "bin", "codex"), `#!/bin/sh\npwd -P > '${join(root, "launched")}'\n`, { mode: 0o755 })
    // Run the pane command in the requested directory, as tmux split-window -h -c DIR -t TARGET COMMAND does.
    writeFileSync(join(root, "bin", "tmux"), '#!/bin/sh\n[ "$1" = split-window ] || exit 0\ncd "$4" && eval "$7"\n', { mode: 0o755 })
    writeFileSync(join(root, "brief.md"), "Continue the work.\n")
    const launch: Launch = (...args) => {
      const result = spawnSync(process.execPath, [launcher, "--file", "brief.md", "--cd", "app", ...args], {
        cwd: root,
        encoding: "utf8",
        // @effect-diagnostics-next-line processEnv:off
        env: { ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH ?? ""}`, TMUX: "fake", TMUX_PANE: "%0" }
      })
      const marker = join(root, "launched")
      return {
        launchedIn: existsSync(marker) ? readFileSync(marker, "utf8").trim() : undefined,
        output: result.stdout + result.stderr,
        status: result.status
      }
    }
    test({ root, handoff: (...args) => launch("--run-codex", ...args), tmuxHandoff: launch })
  } finally {
    rmSync(root, { recursive: true })
  }
}

// Each case starts several real processes, which can outlast the default timeout on a busy machine.
describe("Codex handoff launcher", { timeout: 60_000 }, () => {
  it("does not launch Codex in an unrelated repository that has the requested worktree name", () => withFixture(({ handoff, root }) => {
    initRepo(join(root, "unrelated"))
    const result = handoff("--worktree-name", "unrelated")
    assert.isUndefined(result.launchedIn)
    assert.notStrictEqual(result.status, 0)
    assert.include(result.output, "belongs to a different repository")
  }))

  it("does not reuse a worktree on another branch or a directory inside a worktree", () => withFixture(({ handoff, root }) => {
    const linked = join(root, "linked")
    runGit(join(root, "app"), "worktree", "add", "-q", "-b", "feature", linked)
    mkdirSync(join(linked, "nested"))

    const wrongBranch = handoff("--worktree-name", "linked", "--branch", "other")
    assert.isUndefined(wrongBranch.launchedIn)
    assert.notStrictEqual(wrongBranch.status, 0)
    assert.include(wrongBranch.output, "is on branch feature, not other")

    const nested = handoff("--worktree", join(linked, "nested"))
    assert.isUndefined(nested.launchedIn)
    assert.notStrictEqual(nested.status, 0)
    assert.include(nested.output, "not the root of a git worktree")
  }))

  it("launches in a matching worktree given its branch, or only its path as the tmux relaunch does", () => withFixture(({ handoff, root }) => {
    const linked = join(root, "linked")
    runGit(join(root, "app"), "worktree", "add", "-q", "-b", "feature", linked)
    assert.strictEqual(handoff("--worktree-name", "linked", "--branch", "feature").launchedIn, linked)
    rmSync(join(root, "launched"))
    assert.strictEqual(handoff("--worktree", linked).launchedIn, linked)
  }))

  it("resolves relative file, directory and worktree paths once, before relaunching in tmux", () => withFixture(({ root, tmuxHandoff }) => {
    const current = tmuxHandoff()
    assert.strictEqual(current.launchedIn, join(root, "app"), current.output)
    rmSync(join(root, "launched"))
    const created = tmuxHandoff("--worktree", "linked")
    assert.strictEqual(created.launchedIn, join(root, "linked"), created.output)
  }))

  it("rejects an empty branch instead of matching a detached worktree", () => withFixture(({ handoff, root }) => {
    runGit(join(root, "app"), "worktree", "add", "-q", "--detach", join(root, "linked"))
    const result = handoff("--worktree-name", "linked", "--branch", "")
    assert.isUndefined(result.launchedIn)
    assert.notStrictEqual(result.status, 0)
    assert.include(result.output, "--branch must not be empty")
  }))

  it("prints the Codex command without launching it on a dry run", () => withFixture(({ handoff, root }) => {
    const linked = join(root, "linked")
    runGit(join(root, "app"), "worktree", "add", "-q", "-b", "feature", linked)
    const result = handoff("--dry-run", "--worktree-name", "linked", "--branch", "feature")
    assert.isUndefined(result.launchedIn)
    assert.strictEqual(result.status, 0, result.output)
    assert.include(result.output, `codex --cd ${linked}`)
  }))
})
