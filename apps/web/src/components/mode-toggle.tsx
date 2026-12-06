import { RiMoonLine, RiSunLine } from "@remixicon/react";
import { useEffect } from "react";

import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";

export function ModeToggle() {
	const { theme, setTheme } = useTheme();
	const nextTheme = theme === "light" ? "dark" : "light";

	useEffect(() => {
		if (theme === "system") setTheme("dark");
	}, [theme, setTheme]);

	return (
		<Button
			type="button"
			variant="outline"
			size="icon-lg"
			aria-label={
				nextTheme === "light" ? "Ativar tema claro" : "Ativar tema escuro"
			}
			onClick={() => setTheme(nextTheme)}
		>
			<RiMoonLine aria-hidden="true" className="dark:hidden" />
			<RiSunLine aria-hidden="true" className="hidden dark:block" />
		</Button>
	);
}
