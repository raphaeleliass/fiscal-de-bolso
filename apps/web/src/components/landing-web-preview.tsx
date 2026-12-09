import { RiSearchLine } from "@remixicon/react";
import { formatReais } from "@/components/landing-bot-draft";
import {
	formatExampleDay,
	formatExampleMonth,
} from "@/components/landing-example-dates";

// Illustrative month. Labels match the dashboard: "Por categoria",
// "Buscar em todos os meses", "Despesa atualizada." with "Desfazer".
const exampleExpenses = [
	{
		day: formatExampleDay(0),
		description: "Supermercado",
		category: "Mercado",
		amountCents: 4790,
	},
	{
		day: formatExampleDay(0),
		description: "Café",
		category: "Alimentação",
		amountCents: 1250,
	},
	{
		day: formatExampleDay(1),
		description: "Ônibus",
		category: "Transporte",
		amountCents: 530,
	},
	{
		day: formatExampleDay(3),
		description: "Farmácia",
		category: "Saúde",
		amountCents: 3815,
	},
];

const exampleCategoryTotals = [
	{ category: "Mercado", amountCents: 41260 },
	{ category: "Alimentação", amountCents: 23840 },
	{ category: "Transporte", amountCents: 9870 },
	{ category: "Saúde", amountCents: 3815 },
];

const exampleMonthTotalCents = 78785;
const largestCategoryCents = exampleCategoryTotals[0]?.amountCents ?? 1;

export function LandingWebPreview() {
	return (
		<figure className="web-preview" aria-labelledby="web-preview-caption">
			<div className="web-preview-header">
				<span className="web-preview-month">{formatExampleMonth()}</span>
				<span className="web-preview-total">
					<span className="sr-only">Total do mês: </span>
					<span data-amount-cents={exampleMonthTotalCents}>
						{formatReais(exampleMonthTotalCents)}
					</span>
				</span>
			</div>

			<div className="web-preview-search" aria-hidden="true">
				<RiSearchLine size={16} />
				<span>Buscar em todos os meses</span>
			</div>

			<table className="web-preview-table">
				<caption className="sr-only">Despesas de exemplo</caption>
				<thead className="sr-only">
					<tr>
						<th scope="col">Dia</th>
						<th scope="col">Descrição</th>
						<th scope="col">Categoria</th>
						<th scope="col">Valor</th>
					</tr>
				</thead>
				<tbody>
					{exampleExpenses.map(
						({ day, description, category, amountCents }) => (
							<tr key={description}>
								<td className="web-preview-day">{day}</td>
								<td>{description}</td>
								<td className="web-preview-category">{category}</td>
								<td className="web-preview-amount">
									{formatReais(amountCents)}
								</td>
							</tr>
						),
					)}
				</tbody>
			</table>

			<div className="web-preview-breakdown">
				<span className="web-preview-label">Por categoria</span>
				<ul>
					{exampleCategoryTotals.map(({ category, amountCents }) => (
						<li key={category}>
							<span>{category}</span>
							<span className="web-preview-bar" aria-hidden="true">
								<span
									style={{
										width: `${(amountCents / largestCategoryCents) * 100}%`,
									}}
								/>
							</span>
							<span className="web-preview-amount">
								{formatReais(amountCents)}
							</span>
						</li>
					))}
				</ul>
			</div>

			<div className="web-preview-toast" role="presentation">
				<span>Despesa atualizada.</span>
				<span className="web-preview-undo">Desfazer</span>
			</div>

			<figcaption id="web-preview-caption" className="web-preview-caption">
				Exemplo com valores fictícios do painel na web.
			</figcaption>
		</figure>
	);
}
