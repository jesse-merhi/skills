# Native UI checks

The implementation owner launches the app through the repository's mobile workflow and uses Maestro to exercise the changed screen on a simulator or device. Reuse existing flows instead of introducing a second native harness.

For routine local iOS UI checks, default to [SimSlim](https://github.com/MobAI-App/simslim) when installed and the task owns a disposable simulator. Use the repository's launcher and profile. If you manage the simulator directly, run `simslim on "$UDID" --no-boot` before first boot on iOS 18.5+ and `simslim verify "$UDID"` after boot. Pass `--profile "$PROFILE"` to both when the project supplies one. Never run `simslim watch` or reconfigure a shared or user-selected simulator.

Use a stock simulator for performance measurements, tests of system services such as push, universal links or photo picking, or whenever the required services are uncertain. SimSlim settings persist across reboots. Confirm stock with `simslim status "$UDID"` or use a fresh unmodified simulator. Reproduce suspected service failures on stock before reporting an app defect.

For an existing Maestro flow:

```sh
maestro test <flow.yaml>
```

For Expo Go, open the development link; standalone/development builds use their bundle/package ID. See [Maestro React Native support](https://docs.maestro.dev/get-started/supported-platform/react-native) and [CLI commands](https://docs.maestro.dev/maestro-cli/maestro-cli-commands-and-options), checked 2026-09-05.

Check the actual interaction, keyboard, scrolling, long content, and relevant failure states. Capture the screen and app logs, and record video for changed screen, tab, sheet, or loading transitions so intermediate frames are checked for blank flashes, pop-in, or layout shifts. Use hardware when gesture feel matters.

Keep Maestro/E2E runs manually triggered. Adding tooling or remote builds, uploads, and cloud tests needs separate authorization.

If Maestro or the required device is unavailable, report the gap, deliver the evidence you have and continue with other work. A permitted manual interaction can provide partial evidence but does not count as a Maestro run. Do not install tools or alter authentication to make the check appear complete.

Record evidence using [Keep evidence useful](../SKILL.md#keep-evidence-useful).
