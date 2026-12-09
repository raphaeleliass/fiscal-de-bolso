import { useEffect } from "react";

// Same breakpoint as the auth grid's two-column layout (auth-section.css).
const desktopQuery = "(min-width: 64rem)";

/**
 * Focuses the form's first field on load, on desktop only. On phones an
 * autofocused field opens the keyboard over the title and help before the
 * person has read them, so there they tap the field themselves.
 */
export function useDesktopAutofocus(focusFirstField: () => void) {
	// biome-ignore lint/correctness/useExhaustiveDependencies: focus once on mount, not on every render's new callback.
	useEffect(() => {
		if (window.matchMedia(desktopQuery).matches) focusFirstField();
	}, []);
}
