"use client";

import Lenis from "lenis";
import {
	createContext,
	type ReactNode,
	type RefObject,
	useContext,
	useEffect,
	useRef,
} from "react";
import "lenis/dist/lenis.css";

const SmoothScrollContext = createContext<RefObject<Lenis | null> | null>(null);

export function useSmoothScroll() {
	return useContext(SmoothScrollContext);
}

export default function SmoothScrollProvider({
	children,
	enabled,
}: {
	children: ReactNode;
	enabled: boolean;
}) {
	const instance = useRef<Lenis>(null);
	useEffect(() => {
		if (!enabled) return;
		const lenis = new Lenis({
			autoRaf: true,
			anchors: true,
			respectReducedMotion: true,
		});
		instance.current = lenis;
		return () => {
			instance.current = null;
			lenis.destroy();
		};
	}, [enabled]);
	return (
		<SmoothScrollContext.Provider value={instance}>
			{children}
		</SmoothScrollContext.Provider>
	);
}
