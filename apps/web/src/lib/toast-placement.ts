import { useSyncExternalStore } from "react";

// A bottom sheet on a phone covers the edge where toasts appear, Salvar
// included. While one is open, toasts move to the top of the screen.
let isBottomEdgeCovered = false;
const listeners = new Set<() => void>();

export function setBottomEdgeCovered(isCovered: boolean) {
	isBottomEdgeCovered = isCovered;
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function useIsBottomEdgeCovered() {
	return useSyncExternalStore(subscribe, () => isBottomEdgeCovered);
}
