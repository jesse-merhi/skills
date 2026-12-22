import { NodeRuntime, NodeServices } from "@effect/platform-node"
import * as Config from "effect/Config"
import * as Console from "effect/Console"
import * as Effect from "effect/Effect"
import * as FileSystem from "effect/FileSystem"
import * as Option from "effect/Option"
import * as Path from "effect/Path"
import * as Schema from "effect/Schema"
import { Command, Flag } from "effect/unstable/cli"
import { fileURLToPath } from "node:url"

import { checkedInherit, checkedTrimmedText } from "../../../packages/effect-cli/CheckedProcess.ts"

export const quote = (value: string) => /^[A-Za-z0-9_./:%-]+$/u.test(value) ? value : `'${value.replaceAll("'", "'\\''")}'`
class HandoffError extends Schema.TaggedError<HandoffError>()("HandoffError", { message: Schema.String }) {}
const run = (command: string, args: ReadonlyArray<string>, cwd?: string) => checkedTrimmedText(command, args, cwd === undefined ? undefined : { cwd })

const gitCommonDir = Effect.fn("Handoff.gitCommonDir")(function*(directory: string) {
  const fs = yield* FileSystem.FileSystem
  const paths = yield* Path.Path
  return yield* fs.realPath(paths.resolve(directory, yield* run("git", ["-C", directory, "rev-parse", "--git-common-dir"])))
})

const verifyReusableWorktree = Effect.fn("Handoff.verifyReusableWorktree")(function*(worktreePath: string, repoTop: string, branch: Option.Option<string>) {
  const fs = yield* FileSystem.FileSystem
  const top = yield* run("git", ["-C", worktreePath, "rev-parse", "--show-toplevel"]).pipe(
    Effect.mapError(() => new HandoffError({ message: `Worktree path exists but is not a git worktree: ${worktreePath}` }))
  )
  if ((yield* fs.realPath(worktreePath)) !== (yield* fs.realPath(top))) return yield* new HandoffError({ message: `Worktree path exists but is not the root of a git worktree: ${worktreePath}` })
  if ((yield* gitCommonDir(top)) !== (yield* gitCommonDir(repoTop))) return yield* new HandoffError({ message: `Worktree path exists but belongs to a different repository than ${repoTop}: ${worktreePath}` })
  if (Option.isSome(branch)) {
    const current = yield* run("git", ["-C", top, "branch", "--show-current"])
    if (current !== branch.value) return yield* new HandoffError({ message: `Existing worktree is on ${current.length === 0 ? "a detached HEAD" : `branch ${current}`}, not ${branch.value}: ${worktreePath}` })
  }
  return top
})

const cli = Command.make("codex-handoff-tmux", {
  file: Flag.string("file"), focus: Flag.string("focus").pipe(Flag.withDefault("")), cwd: Flag.string("cd").pipe(Flag.withDefault(process.cwd())),
  mode: Flag.choice("mode", ["new", "fork-last"] as const).pipe(Flag.withDefault("new")), windowName: Flag.string("window-name").pipe(Flag.withDefault("handoff")),
  relationship: Flag.choice("relationship", ["continuation", "aside"] as const).pipe(Flag.withDefault("continuation")),
  model: Flag.optional(Flag.string("model")),
  reasoningEffort: Flag.choice("reasoning-effort", ["none", "minimal", "low", "medium", "high", "xhigh"] as const).pipe(Flag.withDefault("medium")),
  tmuxTarget: Flag.optional(Flag.string("tmux-target")), worktree: Flag.optional(Flag.string("worktree")), worktreeName: Flag.optional(Flag.string("worktree-name")),
  branch: Flag.optional(Flag.string("branch")), base: Flag.string("base").pipe(Flag.withDefault("HEAD")), dryRun: Flag.boolean("dry-run"), runCodex: Flag.boolean("run-codex")
}, Effect.fn("Handoff.handler")(function*(args) {
  const fs = yield* FileSystem.FileSystem
  const paths = yield* Path.Path
  const file = paths.resolve(args.file)
  const cwd = paths.resolve(args.cwd)
  const handoffInfo = yield* fs.stat(file).pipe(Effect.option)
  if (Option.isNone(handoffInfo)) return yield* new HandoffError({ message: `Handoff file does not exist: ${file}` })
  if (handoffInfo.value.type !== "File") return yield* new HandoffError({ message: `Handoff path is not a file: ${file}` })
  const cwdInfo = yield* fs.stat(cwd).pipe(Effect.option)
  if (Option.isNone(cwdInfo)) return yield* new HandoffError({ message: `Working directory does not exist: ${cwd}` })
  if (cwdInfo.value.type !== "Directory") return yield* new HandoffError({ message: `Working path is not a directory: ${cwd}` })
  if (Option.isSome(args.worktree) && Option.isSome(args.worktreeName)) return yield* new HandoffError({ message: "Use only one of --worktree or --worktree-name." })
  if (Option.isSome(args.branch) && args.branch.value.trim().length === 0) return yield* new HandoffError({ message: "--branch must not be empty." })

  let workdir = cwd
  const wantsWorktree = Option.isSome(args.worktree) || Option.isSome(args.worktreeName)
  if (wantsWorktree) {
    const repoTop = yield* run("git", ["-C", cwd, "rev-parse", "--show-toplevel"])
    const worktreePath = Option.isSome(args.worktree) ? paths.resolve(args.worktree.value) : paths.join(paths.dirname(repoTop), Option.getOrThrow(args.worktreeName))
    const name = paths.basename(worktreePath)
    const branch = Option.getOrElse(args.branch, () => `handoff/${name.toLowerCase().replace(/[^a-z0-9._-]+/gu, "-").replace(/^-+|-+$/gu, "")}`)
    if (yield* fs.exists(worktreePath)) {
      workdir = yield* verifyReusableWorktree(worktreePath, repoTop, args.branch)
      yield* Console.log(`Using existing git worktree: ${workdir}`)
    } else if (args.dryRun) {
      yield* Console.log(`Dry run: would prepare dedicated worktree before launching Codex: ${worktreePath}`)
      workdir = worktreePath
    } else {
      const branchExists = yield* run("git", ["-C", repoTop, "show-ref", "--verify", "--quiet", `refs/heads/${branch}`]).pipe(Effect.as(true), Effect.catch(() => Effect.succeed(false)))
      yield* run("git", ["-C", repoTop, "worktree", "add", ...(branchExists ? [] : ["-b", branch]), worktreePath, ...(branchExists ? [branch] : [args.base])])
      yield* Console.log(`Created git worktree ${worktreePath} on branch ${branch} from ${args.base}`)
      workdir = worktreePath
    }
  }

  const prompt = [`Read the handoff document before acting:\n\n${file}\n`, ...(args.focus.length === 0 ? [] : [`Next session focus:\n\n${args.focus}\n`]), `Working directory:\n\n${workdir}\n`, ...(wantsWorktree ? ["This directory was prepared as this session's dedicated git worktree. Do not use the originating worktree for implementation.\n"] : []), "Start by reading the handoff, then continue from it as a full independent session. Keep the final reply short and report what you did."].join("\n")
  const modelArgs = Option.isSome(args.model) ? ["--model", args.model.value] : []
  if (args.runCodex) {
    const codexArgs = [...(args.mode === "fork-last" ? ["fork", "--last"] : []), "--cd", workdir, ...modelArgs, "-c", `model_reasoning_effort="${args.reasoningEffort}"`, prompt]
    if (args.dryRun) yield* Console.log(`codex ${codexArgs.map(quote).join(" ")}`)
    else yield* checkedInherit("codex", codexArgs, { cwd: workdir, displayCommand: "codex [handoff prompt]" })
    return
  }
  const tmux = yield* Config.option(Config.string("TMUX"))
  if (Option.isNone(tmux)) {
    yield* Console.log(`No tmux session detected; handoff file is ready: ${file}`)
    return
  }
  const tmuxPane = yield* Config.option(Config.string("TMUX_PANE"))
  const target = Option.getOrElse(args.tmuxTarget, () => Option.getOrElse(tmuxPane, () => ""))
  if (args.relationship === "continuation" && target.length === 0) return yield* new HandoffError({ message: "A continuation handoff requires TMUX_PANE or --tmux-target." })
  const helper = fileURLToPath(new URL("../scripts/codex-handoff-tmux", import.meta.url))
  const nested = [helper, "--run-codex", "--file", file, ...(args.focus.length === 0 ? [] : ["--focus", args.focus]), "--cd", workdir, "--mode", args.mode, ...modelArgs, "--reasoning-effort", args.reasoningEffort, ...(wantsWorktree ? ["--worktree", workdir] : [])].map(quote).join(" ")
  const tmuxArgs = args.relationship === "continuation"
    ? ["split-window", "-h", "-c", workdir, "-t", target, nested]
    : ["new-window", "-c", workdir, "-n", args.windowName, nested]
  if (args.dryRun) yield* Console.log(`tmux ${tmuxArgs.map(quote).join(" ")}`)
  else {
    if (target.length > 0) yield* run("tmux", ["display-message", "-p", "-t", target, "#{session_name}:#{window_index}:#{pane_id}"])
    yield* run("tmux", tmuxArgs)
    yield* Console.log(`Opened tmux ${args.relationship === "continuation" ? "pane in the current task window" : `window ${args.windowName}`} with Codex handoff: ${file}`)
  }
})).pipe(Command.withDescription("Open a full Codex handoff session in the related tmux pane or a separate tmux window"))

cli.pipe(Command.run({ version: "2.0.0" }),
  // @effect-diagnostics-next-line strictEffectProvide:off
  Effect.provide(NodeServices.layer), NodeRuntime.runMain)
