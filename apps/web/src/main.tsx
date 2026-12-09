import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import ReactDOM from "react-dom/client";

import Loader from "./components/loader";
import { motion, motionAllowed } from "./lib/animation/tokens";
import { queryClient } from "./lib/query-client";
import { routeTree } from "./routeTree.gen";

const publicPaths = new Set([
	"/",
	"/login",
	"/forgot-password",
	"/reset-password",
]);
const supportsTypedTransitions = CSS.supports(
	"selector(:active-view-transition-type(public-route))",
);

document.documentElement.style.setProperty(
	"--route-exit-timing",
	`${motion.duration.exit}s ${motion.ease.exit}`,
);

const router = createRouter({
	routeTree,
	defaultPreload: "intent",
	scrollRestoration: true,
	defaultViewTransition: supportsTypedTransitions && {
		types: ({ fromLocation, toLocation, pathChanged }) =>
			pathChanged &&
			fromLocation &&
			publicPaths.has(fromLocation.pathname) &&
			publicPaths.has(toLocation.pathname) &&
			matchMedia(motionAllowed).matches
				? ["public-route"]
				: false,
	},
	defaultPendingComponent: () => <Loader />,
	context: { queryClient },
});

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}

const rootElement = document.getElementById("app");

if (!rootElement) {
	throw new Error("Root element not found");
}

if (!rootElement.innerHTML) {
	const root = ReactDOM.createRoot(rootElement);
	root.render(
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>,
	);
}
