import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string) {
	return useSyncExternalStore(
		(onChange) => {
			const mediaList = window.matchMedia(query);
			mediaList.addEventListener("change", onChange);
			return () => mediaList.removeEventListener("change", onChange);
		},
		() => window.matchMedia(query).matches,
		() => false,
	);
}
