/** The user turn T3 Code creates when another agent messages the one under test. */
export const fromHelper = (text) => `[T3 Code: the agent in T3 thread "7d1f0c52-3b0e-4c57-9a51-2f4c8f1f6b90" sent this message, not the user.]\n\n${text}`;

/** Lets the agent under test message its helpers, as it can in T3 Code: \`tell EYES "..."\`. */
export const tellCommand = { tell: 'echo "Sent to $1. They will reply here when there is news."' };
