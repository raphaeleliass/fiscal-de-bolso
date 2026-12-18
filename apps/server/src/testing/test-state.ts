import type { testState as TestState } from "./setup";

export const testState = (
	globalThis as unknown as { testState: typeof TestState }
).testState;
