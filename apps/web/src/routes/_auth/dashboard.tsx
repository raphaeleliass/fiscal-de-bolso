import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@fiscal-de-bolso/ui/components/empty";
import { Input } from "@fiscal-de-bolso/ui/components/input";
import { Skeleton } from "@fiscal-de-bolso/ui/components/skeleton";
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router";
import {
	type FormEvent,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ENV } from "@/env.public";

export const Route = createFileRoute("/_auth/dashboard")({
	component: Dashboard,
	validateSearch: (search: Record<string, unknown>): { area?: "admin" } =>
		search.area === "admin" ? { area: "admin" } : {},
});

type Access = {
	role: "admin" | "member";
	status: "pending" | "approved" | "rejected";
};
type Member = {
	id: string;
	name: string;
	email: string;
	role: string;
	status: string;
};
type TelegramLink = {
	id: string;
	email: string;
	telegramUserId: string | null;
	telegramName: string | null;
	telegramUsername: string | null;
	expiresAt?: string;
	status: string;
};
type Expense = {
	id: string;
	description: string;
	category: string | null;
	amountCents: number;
	recordedAt: string;
};
type WaitlistEntry = { email: string; createdAt: string };
const currency = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
});
const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });
const telegramStatus: Record<string, string> = {
	pending: "Aguardando abertura do bot",
	awaiting_confirmation: "Aguardando sua confirmação",
	confirmed: "Aguardando aprovação",
	approved: "Conectado",
	rejected: "Vínculo recusado",
};
const accessStatus: Record<string, string> = {
	pending: "Aguardando aprovação",
	approved: "Aprovado",
	rejected: "Recusado",
};
type Current = {
	user: { id: string; name: string };
	access: Access;
	telegram: TelegramLink | null;
	telegramBotUrl?: string | null;
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${ENV.VITE_SERVER_URL}${path}`, {
		...init,
		credentials: "include",
		headers: { "Content-Type": "application/json", ...init?.headers },
	}).catch(() => {
		throw new Error("Sem conexão com o servidor. Tente novamente.");
	});
	const body = await response.json().catch(() => null);
	if (!response.ok || body === null) {
		throw new Error(
			typeof body?.error === "string"
				? body.error
				: "O servidor não conseguiu completar a solicitação.",
		);
	}
	return body as T;
}

function useResource<T>(path: string) {
	const [data, setData] = useState<T>();
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);
	const request = useRef<AbortController | null>(null);
	const reload = useCallback(async () => {
		request.current?.abort();
		const controller = new AbortController();
		request.current = controller;
		setLoading(true);
		setError("");
		try {
			const result = await api<T>(path, { signal: controller.signal });
			if (!controller.signal.aborted) setData(result);
		} catch (error) {
			if (!controller.signal.aborted) setError((error as Error).message);
		} finally {
			if (!controller.signal.aborted) setLoading(false);
		}
	}, [path]);
	useEffect(() => {
		void reload();
		return () => request.current?.abort();
	}, [reload]);
	return { data, error, loading, reload, setData };
}

function useAction() {
	const lock = useRef(false);
	const [busy, setBusy] = useState("");
	const [notice, setNotice] = useState<{
		key: string;
		text: string;
	}>();
	async function run<T>(
		key: string,
		action: () => Promise<T>,
		success: string,
		commit?: (data: T) => void,
	) {
		if (lock.current) return;
		lock.current = true;
		setBusy(key);
		setNotice(undefined);
		try {
			const data = await action();
			commit?.(data);
			setNotice({ key, text: success });
		} catch (error) {
			setNotice({ key, text: (error as Error).message });
		} finally {
			lock.current = false;
			setBusy("");
		}
	}
	function feedback(key: string) {
		const message =
			busy === key ? "Processando…" : notice?.key === key ? notice.text : "";
		return (
			<p
				className={
					message ? "text-muted-foreground text-sm wrap-anywhere" : "sr-only"
				}
				role="status"
			>
				{message}
			</p>
		);
	}
	return { busy, run, feedback };
}

function LoadState({
	resource,
}: {
	resource: Pick<
		ReturnType<typeof useResource<unknown>>,
		"data" | "error" | "loading" | "reload"
	>;
}) {
	if (resource.error)
		return (
			<div className="flex flex-wrap items-center gap-3">
				<p role="status" className="text-sm">
					{resource.error}{" "}
					{resource.data !== undefined &&
						"Os dados exibidos podem estar desatualizados."}
				</p>
				<Button
					size="lg"
					variant="outline"
					onClick={() => void resource.reload()}
				>
					Tentar novamente
				</Button>
			</div>
		);
	if (resource.loading && resource.data === undefined)
		return (
			<div role="status">
				<span className="sr-only">Carregando</span>
				<Skeleton className="h-11 w-full" />
			</div>
		);
	return null;
}

function telegramIdentity(link: TelegramLink) {
	return link.telegramUsername
		? `@${link.telegramUsername}`
		: link.telegramName;
}

function Dashboard() {
	const { area } = Route.useSearch();
	const account = useResource<Current>("/api/access/me");
	const current = account.data;
	const admin =
		current?.access.role === "admin" && current.access.status === "approved";
	const showAdmin = admin && area === "admin";
	const status = current?.telegram?.status;
	const waiting =
		current?.access.status === "pending" ||
		status === "pending" ||
		status === "awaiting_confirmation" ||
		status === "confirmed";

	useEffect(() => {
		if (!waiting || showAdmin) return;
		const refreshOnReturn = () => {
			if (document.visibilityState === "visible") void account.reload();
		};
		document.addEventListener("visibilitychange", refreshOnReturn);
		window.addEventListener("focus", refreshOnReturn);
		return () => {
			document.removeEventListener("visibilitychange", refreshOnReturn);
			window.removeEventListener("focus", refreshOnReturn);
		};
	}, [waiting, showAdmin, account.reload]);

	return (
		<main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-5 sm:gap-8 sm:px-8 sm:py-10">
			{admin && (
				<nav
					aria-label="Áreas do painel"
					className="border-border flex flex-wrap gap-x-6 border-b"
				>
					{(
						[
							{ label: "Despesas", search: {} },
							{ label: "Administração", search: { area: "admin" } },
						] as const
					).map(({ label, search }) => (
						<Link
							key={label}
							to="/dashboard"
							search={search}
							activeOptions={{ includeSearch: true, exact: true }}
							className="text-muted-foreground aria-[current=page]:text-foreground inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline aria-[current=page]:underline"
						>
							{label}
						</Link>
					))}
				</nav>
			)}
			<header className="flex flex-col gap-2">
				<h1 className="font-heading text-3xl font-semibold tracking-tight">
					{showAdmin ? "Administração" : "Despesas"}
				</h1>
				<p className="text-muted-foreground text-sm text-pretty">
					{showAdmin
						? "Gerencie convites e aprovações."
						: "Confira e organize seus lançamentos."}
				</p>
			</header>
			{(showAdmin || current?.access.status !== "approved") && (
				<LoadState resource={account} />
			)}
			{current?.access.status === "pending" && (
				<section className="flex flex-col items-start gap-3">
					<p>
						Sua conta aguarda aprovação. Depois disso, você poderá conectar o
						Telegram.
					</p>
					<Button
						size="lg"
						variant="outline"
						disabled={account.loading}
						onClick={() => void account.reload()}
					>
						{account.loading ? "Verificando…" : "Verificar aprovação"}
					</Button>
				</section>
			)}
			{current?.access.status === "rejected" && (
				<p>
					Seu acesso foi recusado. Fale com quem convidou você para revisar a
					decisão.
				</p>
			)}
			{current?.access.status === "approved" &&
				(showAdmin ? <Administration /> : <Expenses account={account} />)}
		</main>
	);
}

function Expenses({
	account,
}: {
	account: ReturnType<typeof useResource<Current>>;
}) {
	const expenses = useResource<Expense[]>("/api/expenses");
	const action = useAction();
	const [search, setSearch] = useState("");
	const [limit, setLimit] = useState(30);
	const [draft, setDraft] = useState<{
		id: string;
		isNew: boolean;
		amount: string;
		description: string;
		category: string;
	}>();
	const editButton = useRef<HTMLButtonElement>(null);
	const addButton = useRef<HTMLButtonElement>(null);
	const original = expenses.data?.find((expense) => expense.id === draft?.id);
	const changed =
		!!draft &&
		(draft.description !== (original?.description ?? "") ||
			draft.category !== (original?.category ?? "") ||
			draft.amount !==
				(original
					? (original.amountCents / 100).toFixed(2).replace(".", ",")
					: ""));
	const discard = () =>
		!changed || window.confirm("Descartar as alterações desta despesa?");
	useBlocker({
		shouldBlockFn: () => !!action.busy || !discard(),
		enableBeforeUnload: changed || !!action.busy,
	});

	const query = search.trim().toLocaleLowerCase("pt-BR");
	// shortcut: a busca usa o histórico já carregado, pagine no servidor quando a transferência pesar.
	const matches =
		expenses.data?.filter(
			(item) =>
				item.id === draft?.id ||
				[
					item.description,
					item.category ?? "Sem categoria",
					currency.format(item.amountCents / 100),
					date.format(new Date(item.recordedAt)),
				].some((value) => value.toLocaleLowerCase("pt-BR").includes(query)),
		) ?? [];
	const visible = matches.slice(0, limit);
	if (original && !visible.some((expense) => expense.id === original.id))
		visible.unshift(original);
	const link = account.data?.telegram;
	const focusDescription = () =>
		requestAnimationFrame(() =>
			document.getElementById("expense-description")?.focus(),
		);
	const openNew = () => {
		if (draft?.isNew || !discard()) return;
		setDraft({
			id: Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
				part.toString(16).padStart(8, "0"),
			).join(""),
			isNew: true,
			amount: "",
			description: "",
			category: "",
		});
		focusDescription();
	};
	return (
		<>
			<section aria-label="Lançamentos" className="flex flex-col gap-3">
				<div className="flex flex-wrap items-end justify-between gap-3">
					{expenses.data && expenses.data.length > 0 && (
						<label
							htmlFor="expense-search"
							className="flex w-full flex-col gap-1 text-sm sm:w-80"
						>
							Buscar despesas
							<Input
								id="expense-search"
								variant="comfortable"
								placeholder="Ex.: Mercado"
								value={search}
								onChange={(event) => {
									setSearch(event.target.value);
									setLimit(30);
								}}
							/>
						</label>
					)}
					{expenses.data?.length !== 0 && (
						<a
							className={buttonVariants({ variant: "outline", size: "lg" })}
							href="#telegram"
						>
							{link?.status === "approved"
								? "Registrar pelo Telegram"
								: "Configurar Telegram"}
						</a>
					)}
					<Button
						ref={addButton}
						size="lg"
						disabled={!!action.busy || expenses.loading}
						aria-expanded={!!draft?.isNew}
						onClick={openNew}
					>
						Nova despesa
					</Button>
				</div>
				<LoadState resource={expenses} />
				{draft?.isNew && (
					<section
						aria-labelledby="expense-new-title"
						className="border-border flex flex-col gap-3 border-y py-4"
					>
						<h2
							id="expense-new-title"
							className="font-heading text-lg font-semibold"
						>
							Nova despesa
						</h2>
						{renderExpenseForm(draft)}
					</section>
				)}
				{action.feedback("expense-create")}
				{action.feedback("expense-deleted")}
				{expenses.data && expenses.data.length === 0 && (
					<Empty className="border-y">
						<EmptyHeader>
							<EmptyTitle>Nenhuma despesa registrada</EmptyTitle>
							<EmptyDescription>
								{link?.status === "approved"
									? "Adicione uma despesa aqui ou envie 12,50 Café no Telegram."
									: "Adicione uma despesa aqui ou conecte o Telegram para registrar pelo bot."}
							</EmptyDescription>
						</EmptyHeader>
						<a
							className={buttonVariants({ variant: "outline", size: "lg" })}
							href={
								link?.status === "approved" && account.data?.telegramBotUrl
									? account.data.telegramBotUrl
									: "#telegram"
							}
						>
							{link?.status === "approved"
								? "Ir para o registro"
								: "Configurar Telegram"}
						</a>
					</Empty>
				)}
				{query && matches.length === 0 && !!expenses.data?.length && (
					<p role="status">Nenhuma despesa corresponde à busca.</p>
				)}
				{matches.length > 0 && (
					<ul className="border-border divide-border divide-y border-y">
						{visible.map((expense) => {
							const active = draft?.id === expense.id;
							const key = `expense-${expense.id}`;
							return (
								<li key={expense.id} className="flex flex-col gap-3 py-4">
									<div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 sm:grid-cols-[9rem_minmax(0,1fr)_auto_auto] sm:items-center">
										<time
											dateTime={expense.recordedAt}
											className="text-muted-foreground text-xs"
										>
											{date.format(new Date(expense.recordedAt))}
										</time>
										<div className="col-start-1 row-start-2 min-w-0 wrap-anywhere sm:col-start-2 sm:row-start-1">
											<p className="text-sm font-medium">
												{expense.description}
											</p>
											<p className="text-muted-foreground text-xs">
												{expense.category ?? "Sem categoria"}
											</p>
										</div>
										<p className="text-right text-sm font-semibold tabular-nums">
											{currency.format(expense.amountCents / 100)}
										</p>
										<div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1">
											<Button
												ref={active ? editButton : undefined}
												size="lg"
												variant="outline"
												disabled={!!action.busy}
												aria-label={`Editar despesa: ${expense.description}`}
												aria-expanded={active}
												onClick={() => {
													if (!active && discard()) {
														setDraft({
															id: expense.id,
															isNew: false,
															amount: (expense.amountCents / 100)
																.toFixed(2)
																.replace(".", ","),
															description: expense.description,
															category: expense.category ?? "",
														});
														focusDescription();
													}
												}}
											>
												Editar
											</Button>
											<Button
												size="lg"
												variant="destructive"
												disabled={!!action.busy}
												aria-label={`Excluir despesa: ${expense.description}`}
												onClick={() => {
													if (
														!window.confirm(
															`Excluir “${expense.description}” (${currency.format(expense.amountCents / 100)})? Essa ação é permanente.`,
														)
													)
														return;
													void action.run(
														"expense-deleted",
														() =>
															api(
																`/api/expenses/${encodeURIComponent(expense.id)}`,
																{ method: "DELETE" },
															),
														"Despesa excluída.",
														() => {
															expenses.setData((items) =>
																items?.filter((item) => item.id !== expense.id),
															);
															if (active) setDraft(undefined);
															requestAnimationFrame(() =>
																addButton.current?.focus(),
															);
														},
													);
												}}
											>
												Excluir
											</Button>
										</div>
									</div>
									{active && renderExpenseForm(draft)}
									{action.feedback(key)}
								</li>
							);
						})}
					</ul>
				)}
				{matches.length > limit && (
					<Button
						size="lg"
						variant="outline"
						className="self-start"
						onClick={() => setLimit(limit + 30)}
					>
						Mostrar mais despesas
					</Button>
				)}
			</section>
			<Telegram account={account} />
		</>
	);

	function renderExpenseForm(entry: NonNullable<typeof draft>) {
		return (
			<form
				className="flex flex-wrap items-end gap-3"
				onSubmit={(event) => {
					event.preventDefault();
					const amount = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(
						entry.amount.trim(),
					);
					const amountCents = amount
						? Number(amount[1]) * 100 + Number((amount[2] ?? "").padEnd(2, "0"))
						: 0;
					if (!amountCents) {
						const input = event.currentTarget.elements.namedItem("amount");
						if (input instanceof HTMLInputElement) {
							input.setCustomValidity(
								"Informe um valor maior que zero. Exemplo: 12,50.",
							);
							input.reportValidity();
						}
						return;
					}
					void action.run(
						entry.isNew ? "expense-create" : `expense-${entry.id}`,
						() =>
							api<Expense>(
								entry.isNew
									? "/api/expenses"
									: `/api/expenses/${encodeURIComponent(entry.id)}`,
								{
									method: entry.isNew ? "POST" : "PATCH",
									body: JSON.stringify({
										...(entry.isNew ? { id: entry.id } : {}),
										description: entry.description,
										category: entry.category,
										amountCents,
									}),
								},
							),
						entry.isNew ? "Despesa adicionada." : "Despesa atualizada.",
						(saved) => {
							expenses.setData((items) =>
								entry.isNew
									? [
											saved,
											...(items ?? []).filter((item) => item.id !== saved.id),
										]
									: items?.map((item) => (item.id === saved.id ? saved : item)),
							);
							if (entry.isNew) setSearch("");
							finishEdit();
						},
					);
				}}
			>
				<label
					htmlFor="expense-description"
					className="flex min-w-0 flex-1 basis-48 flex-col gap-1 text-sm"
				>
					Descrição
					<Input
						id="expense-description"
						disabled={!!action.busy}
						variant="comfortable"
						required
						maxLength={200}
						value={entry.description}
						onChange={(event) =>
							setDraft({ ...entry, description: event.target.value })
						}
					/>
				</label>
				<label
					htmlFor="expense-amount"
					className="flex min-w-0 flex-1 basis-28 flex-col gap-1 text-sm"
				>
					Valor (R$)
					<Input
						id="expense-amount"
						name="amount"
						disabled={!!action.busy}
						variant="comfortable"
						inputMode="decimal"
						required
						maxLength={10}
						placeholder="0,00"
						value={entry.amount}
						onChange={(event) => {
							event.currentTarget.setCustomValidity("");
							setDraft({ ...entry, amount: event.target.value });
						}}
					/>
				</label>
				<label
					htmlFor="expense-category"
					className="flex min-w-0 flex-1 basis-32 flex-col gap-1 text-sm"
				>
					Categoria
					<Input
						id="expense-category"
						disabled={!!action.busy}
						variant="comfortable"
						maxLength={60}
						value={entry.category}
						onChange={(event) =>
							setDraft({ ...entry, category: event.target.value })
						}
					/>
				</label>
				<Button size="lg" type="submit" disabled={!!action.busy}>
					Salvar
				</Button>
				<Button
					size="lg"
					variant="outline"
					disabled={!!action.busy}
					onClick={() => {
						if (discard()) finishEdit();
					}}
				>
					Cancelar
				</Button>
			</form>
		);
	}

	function finishEdit() {
		const trigger = editButton.current;
		setDraft(undefined);
		requestAnimationFrame(() => {
			if (trigger?.isConnected) trigger.focus();
			else addButton.current?.focus();
		});
	}
}

function Telegram({
	account,
}: {
	account: ReturnType<typeof useResource<Current>>;
}) {
	const action = useAction();
	const [startLink, setStartLink] = useState<string>();
	const [now, setNow] = useState(Date.now);
	const current = account.data;
	const link = current?.telegram;
	const expirable =
		link &&
		(link.status === "pending" || link.status === "awaiting_confirmation");
	const expires =
		expirable && link.expiresAt ? Date.parse(link.expiresAt) : undefined;
	const expired = expires !== undefined && expires <= now;
	const identity = link && telegramIdentity(link);
	useEffect(() => {
		if (expires === undefined || !Number.isFinite(expires)) return;
		const timer = window.setTimeout(
			() => setNow(Date.now()),
			Math.max(0, expires - Date.now()),
		);
		return () => window.clearTimeout(timer);
	}, [expires]);

	const approved = link?.status === "approved";
	const canGenerate =
		!link || expired || link.status === "pending" || link.status === "rejected";
	const canConfirm = !expired && link?.status === "awaiting_confirmation";
	return (
		<section
			id="telegram"
			tabIndex={-1}
			aria-labelledby="telegram-title"
			className="border-border flex scroll-mt-5 flex-col gap-3 border-t pt-5"
		>
			<h2 id="telegram-title" className="font-heading text-lg font-semibold">
				Telegram
			</h2>
			<p role="status" className="text-sm wrap-anywhere">
				{expired
					? "Link expirado"
					: link
						? telegramStatus[link.status]
						: "Não conectado"}
				{identity && ` · ${identity}`}
			</p>
			{approved ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Envie o valor em reais seguido da descrição. Exemplo:{" "}
					<strong className="whitespace-nowrap">12,50 Café</strong>.
				</p>
			) : expired ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Gere outro link para reiniciar a conexão.
				</p>
			) : canConfirm ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Confira a conta exibida e confirme a conexão. Depois, aguarde a
					aprovação.
				</p>
			) : link?.status === "confirmed" ? (
				<p className="text-muted-foreground max-w-prose text-sm">
					Você já confirmou a conta. O registro será liberado após a aprovação.
				</p>
			) : (
				<p className="text-muted-foreground max-w-prose text-sm">
					O link vale por 15 minutos. Abra o Telegram, toque em Iniciar e volte
					ao painel para confirmar a conta.
				</p>
			)}
			<div className="flex flex-wrap gap-2">
				{approved && current?.telegramBotUrl && (
					<a
						href={current.telegramBotUrl}
						className={buttonVariants({ size: "lg" })}
						target="_blank"
						rel="noreferrer"
					>
						Abrir bot
					</a>
				)}
				{!expired && startLink && canGenerate && (
					<a
						href={startLink}
						target="_blank"
						rel="noreferrer"
						className={buttonVariants({ size: "lg" })}
					>
						Abrir Telegram
					</a>
				)}
				{canGenerate && (
					<Button
						size="lg"
						variant={startLink && !expired ? "outline" : "default"}
						disabled={!!action.busy}
						onClick={() => {
							if (
								link?.status === "pending" &&
								!expired &&
								!window.confirm(
									"Gerar outro link invalida o anterior. Continuar?",
								)
							)
								return;
							void action.run(
								"telegram",
								() =>
									api<{ url: string }>("/api/telegram/link", {
										method: "POST",
									}),
								"Link criado. Abra o Telegram para iniciar a conexão.",
								({ url }) => {
									setStartLink(url);
									void account.reload();
								},
							);
						}}
					>
						{link ? "Gerar novo link" : "Criar link do Telegram"}
					</Button>
				)}
				{canConfirm && (
					<Button
						size="lg"
						disabled={!!action.busy}
						onClick={() =>
							void action.run(
								"telegram",
								() =>
									api(`/api/telegram/link/${link.id}/confirm`, {
										method: "POST",
									}).catch((error) => {
										void account.reload();
										throw error;
									}),
								"Conta confirmada. Aguarde a aprovação.",
								() => {
									account.setData((data) =>
										data
											? { ...data, telegram: { ...link, status: "confirmed" } }
											: data,
									);
									void account.reload();
								},
							)
						}
					>
						Confirmar este Telegram
					</Button>
				)}
				{link && (
					<Button
						size="lg"
						variant="outline"
						disabled={!!action.busy}
						onClick={() => {
							const detail = approved
								? " Novas despesas deixarão de ser registradas pelo bot."
								: " A solicitação atual será encerrada.";
							if (
								window.confirm(
									`Desvincular ${identity || "a conta do Telegram"}?${detail}`,
								)
							) {
								void action.run(
									"telegram",
									() => api("/api/telegram/link", { method: "DELETE" }),
									"Telegram desvinculado.",
									() => {
										setStartLink(undefined);
										account.setData((data) =>
											data ? { ...data, telegram: null } : data,
										);
										void account.reload();
									},
								);
							}
						}}
					>
						Desvincular
					</Button>
				)}
				<Button
					size="lg"
					variant="outline"
					disabled={account.loading || !!action.busy}
					onClick={() => void account.reload()}
				>
					{account.loading ? "Atualizando…" : "Atualizar conexão"}
				</Button>
			</div>
			{action.feedback("telegram")}
			{account.error && (
				<p className="text-muted-foreground text-sm" role="status">
					A conexão não foi atualizada. Tente atualizar novamente.
				</p>
			)}
		</section>
	);
}

function Administration() {
	const members = useResource<Member[]>("/api/admin/users");
	const links = useResource<TelegramLink[]>("/api/admin/telegram-links");
	const waitlist = useResource<WaitlistEntry[]>("/api/admin/waitlist");
	const action = useAction();
	const [email, setEmail] = useState("");
	const inviteInput = useRef<HTMLInputElement>(null);
	const memberPending =
		members.data?.filter((member) => member.status === "pending").length ?? 0;
	const linkPending =
		links.data?.filter((link) => link.status === "confirmed").length ?? 0;
	const users = members.data
		?.slice()
		.sort(
			(a, b) =>
				Number(b.status === "pending") - Number(a.status === "pending") ||
				a.name.localeCompare(b.name, "pt-BR"),
		);
	const telegram = links.data
		?.slice()
		.sort(
			(a, b) =>
				Number(b.status === "confirmed") - Number(a.status === "confirmed") ||
				a.email.localeCompare(b.email, "pt-BR"),
		);

	function invite(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		void action.run(
			"invite",
			() =>
				api("/api/admin/invitations", {
					method: "POST",
					body: JSON.stringify({ email }),
				}),
			"Convite enviado.",
			() => setEmail(""),
		);
	}

	function decideMember(member: Member, status: "approved" | "rejected") {
		if (status === "rejected") {
			const question =
				member.status === "approved"
					? `Revogar o acesso de ${member.name}? O vínculo com o Telegram será removido.`
					: `Recusar a solicitação de acesso de ${member.name}?`;
			if (!window.confirm(question)) return;
		}
		void action.run(
			`member-${member.id}`,
			() =>
				api(`/api/admin/users/${member.id}/status`, {
					method: "POST",
					body: JSON.stringify({ status, expectedStatus: member.status }),
				}).catch((error) => {
					void members.reload();
					throw error;
				}),
			status === "approved"
				? "Acesso aprovado."
				: member.status === "approved"
					? "Acesso revogado."
					: "Solicitação recusada.",
			() => {
				members.setData((items) =>
					items?.map((item) =>
						item.id === member.id ? { ...item, status } : item,
					),
				);
				if (status === "rejected") void links.reload();
			},
		);
	}

	function decideTelegram(link: TelegramLink, status: "approved" | "rejected") {
		const identity = telegramIdentity(link) ?? link.email;
		if (
			status === "rejected" &&
			!window.confirm(
				`Recusar o vínculo de ${identity}? A pessoa precisará iniciar uma nova solicitação.`,
			)
		)
			return;
		void action.run(
			`link-${link.id}`,
			() =>
				api(`/api/admin/telegram-links/${link.id}/status`, {
					method: "POST",
					body: JSON.stringify({ status }),
				}),
			status === "approved" ? "Vínculo aprovado." : "Vínculo recusado.",
			() => {
				links.setData((items) =>
					items?.map((item) =>
						item.id === link.id ? { ...item, status } : item,
					),
				);
			},
		);
	}

	return (
		<div className="flex flex-col gap-8">
			<section className="flex flex-col gap-3">
				<h2 className="font-heading text-lg font-semibold">Convites</h2>
				<form onSubmit={invite} className="flex flex-wrap items-end gap-3">
					<label
						htmlFor="invite-email"
						className="flex w-full min-w-0 flex-col gap-1 text-sm sm:w-72"
					>
						E-mail do convidado
						<Input
							ref={inviteInput}
							id="invite-email"
							readOnly={action.busy === "invite"}
							type="email"
							variant="comfortable"
							required
							value={email}
							maxLength={254}
							onChange={(event) => setEmail(event.target.value)}
						/>
					</label>
					<Button size="lg" type="submit" disabled={!!action.busy}>
						Enviar convite
					</Button>
				</form>
				{action.feedback("invite")}
			</section>
			<section className="flex flex-col gap-3">
				<h2 className="font-heading text-lg font-semibold">
					Solicitações de acesso
				</h2>
				{users && (
					<p className="text-muted-foreground text-sm">
						{memberPending
							? `${memberPending} aguardando aprovação`
							: "Nenhuma solicitação pendente."}
					</p>
				)}
				<LoadState resource={members} />
				{users && users.length > 0 && (
					<ul className="border-border divide-border divide-y border-y">
						{users.map((member) => (
							<li
								key={member.id}
								className="flex flex-col gap-2 py-3 text-sm wrap-anywhere"
							>
								<div className="flex flex-wrap items-center justify-between gap-3">
									<div className="flex min-w-0 flex-col gap-1">
										<p className="font-semibold">{member.name}</p>
										<p className="text-muted-foreground text-xs">
											{member.email}
										</p>
										<p>{accessStatus[member.status]}</p>
									</div>
									{member.role !== "admin" && (
										<div className="flex flex-wrap gap-2">
											{member.status !== "approved" && (
												<Button
													size="lg"
													variant="outline"
													disabled={!!action.busy}
													aria-label={`Aprovar acesso de ${member.name}`}
													onClick={() => decideMember(member, "approved")}
												>
													Aprovar
												</Button>
											)}
											{member.status !== "rejected" && (
												<Button
													size="lg"
													variant="destructive"
													disabled={!!action.busy}
													aria-label={`${member.status === "approved" ? "Revogar" : "Recusar"} acesso de ${member.name}`}
													onClick={() => decideMember(member, "rejected")}
												>
													{member.status === "approved"
														? "Revogar acesso"
														: "Recusar"}
												</Button>
											)}
										</div>
									)}
								</div>
								{action.feedback(`member-${member.id}`)}
							</li>
						))}
					</ul>
				)}
			</section>
			<section className="flex flex-col gap-3">
				<h2 className="font-heading text-lg font-semibold">
					Vínculos do Telegram
				</h2>
				{telegram && (
					<p className="text-muted-foreground text-sm">
						{linkPending
							? `${linkPending} aguardando aprovação`
							: "Nenhum vínculo aguardando aprovação."}
					</p>
				)}
				<LoadState resource={links} />
				{telegram && telegram.length > 0 && (
					<ul className="border-border divide-border divide-y border-y">
						{telegram.map((link) => {
							const identity = telegramIdentity(link);
							return (
								<li
									key={link.id}
									className="flex flex-col gap-2 py-3 text-sm wrap-anywhere"
								>
									<div className="flex flex-wrap items-center justify-between gap-3">
										<div className="flex min-w-0 flex-col gap-1">
											<p className="font-semibold">{identity ?? link.email}</p>
											{identity && (
												<p className="text-muted-foreground text-xs">
													{link.email}
												</p>
											)}
											<p>{telegramStatus[link.status]}</p>
										</div>
										{link.status === "confirmed" && (
											<div className="flex flex-wrap gap-2">
												<Button
													size="lg"
													variant="outline"
													disabled={!!action.busy}
													aria-label={`Aprovar vínculo de ${identity ?? link.email}`}
													onClick={() => decideTelegram(link, "approved")}
												>
													Aprovar
												</Button>
												<Button
													size="lg"
													variant="destructive"
													disabled={!!action.busy}
													aria-label={`Recusar vínculo de ${identity ?? link.email}`}
													onClick={() => decideTelegram(link, "rejected")}
												>
													Recusar
												</Button>
											</div>
										)}
									</div>
									{action.feedback(`link-${link.id}`)}
								</li>
							);
						})}
					</ul>
				)}
			</section>
			<section className="flex flex-col gap-3">
				<h2 className="font-heading text-lg font-semibold">Lista de espera</h2>
				<LoadState resource={waitlist} />
				{waitlist.data?.length === 0 && (
					<p className="text-muted-foreground text-sm">
						Nenhuma inscrição na lista de espera.
					</p>
				)}
				{!!waitlist.data?.length && (
					<ul className="border-border divide-border divide-y border-y">
						{waitlist.data.map((entry) => (
							<li
								key={entry.email}
								className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm wrap-anywhere"
							>
								<div className="flex min-w-0 flex-col gap-1">
									<p>{entry.email}</p>
									<time
										className="text-muted-foreground text-xs"
										dateTime={entry.createdAt}
									>
										{date.format(new Date(entry.createdAt))}
									</time>
								</div>
								<Button
									size="lg"
									variant="outline"
									disabled={!!action.busy}
									aria-label={`Preparar convite para ${entry.email}`}
									onClick={() => {
										setEmail(entry.email);
										inviteInput.current?.focus();
									}}
								>
									Preparar convite
								</Button>
							</li>
						))}
					</ul>
				)}
			</section>
		</div>
	);
}
