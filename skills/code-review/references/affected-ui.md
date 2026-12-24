# Assess affected UI

Review visuals and interactions in the same rounds as the code. Before round one, derive criteria from the user's goal, affected journey and design system. Include loading, empty and error states, and transition stability across intermediate frames, without adding latency. Record baseline and any reference screenshots with their provenance. Never invent a missing capture. Keep criteria, states and viewports fixed across rounds unless the user changes them.

The implementation owner captures the UI and exercises interactions with `frontend-ui-validation`, including video or intermediate-frame proof when the change touches loading states, view switches, lazy code, caching, search pickers, or interactive layout transitions. Give each reviewer that proof and report missing captures or interactions as a limit. Visual improvement requires rendered evidence.

Tie each finding to a screenshot region or interaction, the unmet criterion, its impact on the user and a small proposed fix. Distinguish observed defects from design judgment. Each applied improvement triggers another round. Apply supported, in-scope improvements with clear user impact. Keep taste-level refinements minor in ordinary review. Preserve product direction and functionality, and keep redesign, feature work and separate visual review outside this workflow.
