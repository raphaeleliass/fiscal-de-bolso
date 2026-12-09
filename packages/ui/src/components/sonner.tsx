"use client";

import {
	CircleCheckIcon,
	InfoIcon,
	Loader2Icon,
	OctagonXIcon,
	TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
	const { theme = "system" } = useTheme();

	return (
		<Sonner
			theme={theme as ToasterProps["theme"]}
			className="toaster group"
			icons={{
				success: <CircleCheckIcon className="size-4" />,
				info: <InfoIcon className="size-4" />,
				warning: <TriangleAlertIcon className="size-4" />,
				error: <OctagonXIcon className="size-4" />,
				loading: <Loader2Icon className="size-4 animate-spin" />,
			}}
			style={
				{
					"--normal-bg": "var(--popover)",
					"--normal-text": "var(--popover-foreground)",
					"--normal-border": "var(--border)",
					// Square like every other surface in the system.
					"--border-radius": "0px",
				} as React.CSSProperties
			}
			toastOptions={{
				classNames: {
					// Sonner ships its own font and shadow; the app's font and a
					// plain border keep toasts in the same flat world.
					toast: "cn-toast font-sans! shadow-none!",
					// Toasts stay neutral; only a failure is worth color.
					error: "text-destructive! border-destructive/40!",
					actionButton:
						"rounded-none! h-auto! min-h-9 max-sm:min-h-11 px-3! text-xs! font-semibold! tracking-widest uppercase",
				},
			}}
			{...props}
		/>
	);
};

export { Toaster };
