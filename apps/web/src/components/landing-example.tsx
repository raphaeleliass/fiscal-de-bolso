import {
	Component,
	lazy,
	type ReactNode,
	Suspense,
	useEffect,
	useState,
} from "react";
import { PhoneLoadingProgress } from "./phone-loading-progress";
import "./phone-scene.css";

const PhoneScene = lazy(() => import("./phone-scene"));

class PhoneBoundary extends Component<
	{ children: ReactNode },
	{ failed: boolean }
> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	render() {
		return this.state.failed ? null : this.props.children;
	}
}

export default function LandingExample() {
	const [showScene, setShowScene] = useState(false);
	useEffect(() => {
		const preference = window.matchMedia(
			"(prefers-reduced-motion: no-preference)",
		);
		const update = () => setShowScene(preference.matches);
		update();
		preference.addEventListener("change", update);
		return () => preference.removeEventListener("change", update);
	}, []);

	return (
		<figure
			className="landing-example"
			aria-label="Exemplo ilustrativo: mensagem de 12,50 Café e registro de R$ 12,50 no histórico"
		>
			<div className="landing-example-proof">
				<div className="landing-example-panel">
					<div className="landing-example-label">No Telegram</div>
					<p className="landing-example-message">12,50 Café</p>
				</div>
				<div className="landing-example-panel">
					<div className="landing-example-label">No histórico da web</div>
					<div className="landing-example-record">
						<span>Café</span>
						<strong>R$ 12,50</strong>
					</div>
				</div>
			</div>
			<p className="landing-example-alternative">
				Prefere registrar pela web? Você também pode adicionar despesas por lá.
			</p>
			<figcaption>
				Exemplo ilustrativo com valores fictícios. A aparência das mensagens
				pode mudar.
			</figcaption>
			{showScene && (
				<div className="landing-example-decoration" aria-hidden="true">
					<PhoneBoundary>
						<Suspense
							fallback={
								<div className="phone-stage phone-stage-status">
									<PhoneLoadingProgress />
								</div>
							}
						>
							<PhoneScene fallback={null} />
						</Suspense>
					</PhoneBoundary>
				</div>
			)}
		</figure>
	);
}
