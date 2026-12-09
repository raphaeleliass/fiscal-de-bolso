import { spawn } from "node:child_process";
import { createInterface } from "node:readline";

const port = process.env.PORT ?? "3000";
const server = spawn("tsx", ["watch", "src/dev.ts"], {
	stdio: "inherit",
});
const tunnel = spawn(
	"ngrok",
	["http", port, "--log=stdout", "--log-format=json", "--inspect=false"],
	{
		stdio: ["ignore", "pipe", "inherit"],
	},
);
const children = [server, tunnel];

function stop(code) {
	process.exitCode ??= code;
	for (const child of children) child.kill();
}

function supervise(child, name) {
	child.on("error", (error) => {
		console.error(`${name}: ${error.message}`);
		stop(1);
	});
	child.on("exit", (code) => stop(code ?? 1));
}

supervise(server, "Servidor");
supervise(tunnel, "ngrok");
process.once("SIGINT", () => stop(130));
process.once("SIGTERM", () => stop(143));

const logs = createInterface({ input: tunnel.stdout });
logs.on("line", (line) => {
	console.log(line);
	const event = JSON.parse(line);
	if (
		event.msg !== "started tunnel" ||
		!event.url ||
		children.length > 2 ||
		process.exitCode !== undefined
	)
		return;

	const setup = spawn(
		process.execPath,
		["--import", "tsx", "src/setup-telegram-webhook.ts", event.url],
		{
			stdio: "inherit",
		},
	);
	children.push(setup);
	setup.on("error", (error) => {
		console.error(`Webhook do Telegram: ${error.message}`);
		stop(1);
	});
	setup.on("exit", (code) => {
		if (code !== 0) stop(code ?? 1);
	});
});
