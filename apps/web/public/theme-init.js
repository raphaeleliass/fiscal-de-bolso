// Apply the saved theme before the first paint.
try {
	const savedTheme = localStorage.getItem("vite-ui-theme");
	const theme = savedTheme === "light" ? "light" : "dark";
	document.documentElement.classList.add(theme);
	document.documentElement.style.colorScheme = theme;
} catch {
	document.documentElement.classList.add("dark");
}
