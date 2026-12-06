import {
	Environment,
	Lightformer,
	useGLTF,
	useProgress,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
	type CSSProperties,
	type ReactNode,
	type RefObject,
	Suspense,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	Box3,
	type BufferGeometry,
	type Group,
	MathUtils,
	Matrix4,
	Mesh,
	type MeshStandardMaterial,
	PerspectiveCamera,
	Vector3,
} from "three";
import {
	phoneMotion,
	usePhoneTimeline,
} from "@/lib/animation/use-phone-timeline";
import { PhoneLoadingProgress } from "./phone-loading-progress";
import { useSmoothScroll } from "./smooth-scroll-provider";
import { TelegramScreen } from "./telegram-screen";

const modelUrl = `${import.meta.env.BASE_URL}iphone_16_black.glb`;
const screenWidth = 240;
function displayClip(
	geometry: BufferGeometry,
	matrix: Matrix4,
	bounds: Box3,
	scale: number,
) {
	const positions = geometry.getAttribute("position");
	const indices = geometry.getIndex();
	const point = new Vector3();
	const vertices = Array.from({ length: positions.count }, (_, index) => {
		point.fromBufferAttribute(positions, index).applyMatrix4(matrix);
		return `${((point.x - bounds.min.x) / scale).toFixed(4)} ${((bounds.max.y - point.y) / scale).toFixed(4)}`;
	});
	const triangles = [];
	for (
		let offset = 0;
		offset < (indices?.count ?? positions.count);
		offset += 3
	) {
		const a = vertices[indices?.getX(offset) ?? offset];
		const b = vertices[indices?.getX(offset + 1) ?? offset + 1];
		const c = vertices[indices?.getX(offset + 2) ?? offset + 2];
		triangles.push(`M${a}L${b}L${c}Z`);
	}
	return `path("${triangles.join("")}")`;
}

function ModelLoadingStatus() {
	const progress = useProgress((state) => state.progress);

	return (
		<div className="phone-stage-status">
			<PhoneLoadingProgress value={progress} />
		</div>
	);
}

function PhoneModel({
	track,
	ui,
	onReady,
	onComplete,
	onLost,
}: {
	track: RefObject<HTMLDivElement | null>;
	ui: RefObject<HTMLDivElement | null>;
	onReady: () => void;
	onComplete: () => void;
	onLost: () => void;
}) {
	const { scene } = useGLTF(modelUrl);
	const {
		model,
		center,
		size,
		screenCenter,
		screenGeometry,
		screenHeight,
		pixelsToModel,
		clip,
	} = useMemo(() => {
		const model = scene.clone();
		const displayNode = model.getObjectByName("Object_18");
		const screen =
			displayNode instanceof Mesh ? displayNode : displayNode?.children[0];
		// Meshopt quantization can put the display mesh under its named node.
		if (!(screen instanceof Mesh))
			throw new Error("Display do iPhone ausente no GLB");

		const bounds = new Box3().setFromObject(model);
		const display = new Box3().setFromObject(screen);
		const geometry: BufferGeometry = screen.geometry;
		const screenMatrix = screen.matrixWorld.clone();
		screen.removeFromParent();
		const screenCenter = display.getCenter(new Vector3());
		const dimensions = display.getSize(new Vector3());
		const pixelsToModel = dimensions.x / screenWidth;

		return {
			model,
			center: bounds.getCenter(new Vector3()).negate(),
			size: bounds.getSize(new Vector3()),
			screenHeight: dimensions.y / pixelsToModel,
			pixelsToModel,
			clip: displayClip(geometry, screenMatrix, display, pixelsToModel),
			screenCenter,
			screenGeometry: { geometry, matrix: screenMatrix },
		};
	}, [scene]);
	const invalidate = useThree((state) => state.invalidate);
	const canvas = useThree((state) => state.gl.domElement);
	const shot = usePhoneTimeline(track, invalidate, onComplete);
	const rig = useRef<Group>(null);
	const body = useRef<Group>(null);
	const glass = useRef<MeshStandardMaterial>(null);

	const screenAnchor = useRef<Group>(null);
	const projection = useMemo(() => {
		const pixels = new Matrix4().makeScale(pixelsToModel, -pixelsToModel, 1);
		pixels.setPosition(
			(-screenWidth * pixelsToModel) / 2,
			(screenHeight * pixelsToModel) / 2,
			0,
		);
		return {
			pixels,
			css: new Matrix4(),
			previous: new Matrix4(),
			viewport: new Matrix4(),
		};
	}, [pixelsToModel, screenHeight]);
	const elements = useRef<{
		bubbles: NodeListOf<HTMLElement>;
		reads: NodeListOf<HTMLElement>;
		typing: HTMLElement | null;
	} | null>(null);
	const lastChat = useRef(-1);
	const firstFrame = useRef(true);

	useEffect(() => {
		const element = ui.current;
		if (element) {
			element.style.width = `${screenWidth}px`;
			element.style.height = `${screenHeight}px`;
			element.style.clipPath = clip;
			elements.current = {
				bubbles: element.querySelectorAll(
					".landing-example-thread [data-slot='bubble-content']",
				),
				reads: element.querySelectorAll("[data-read]"),
				typing: element.querySelector("[data-typing]"),
			};
			lastChat.current = -1;
			invalidate();
		}
		canvas.addEventListener("webglcontextlost", onLost);
		return () => canvas.removeEventListener("webglcontextlost", onLost);
	}, [canvas, clip, invalidate, onLost, screenHeight, ui]);

	useFrame(({ camera, size: viewport }) => {
		if (
			!(camera instanceof PerspectiveCamera) ||
			!rig.current ||
			!body.current ||
			viewport.height <= 0
		)
			return;
		if (firstFrame.current) {
			firstFrame.current = false;
			onReady();
		}
		const { distance, x, y, pitch, yaw, roll, display, chat, drift } =
			shot.current;
		const aspect = viewport.width / viewport.height;
		const halfFov = Math.tan(MathUtils.degToRad(phoneMotion.fov / 2));
		const fit =
			Math.max(
				1 / phoneMotion.portraitHeight,
				size.x / size.y / (aspect * phoneMotion.portraitWidth),
			) /
			(2 * halfFov);
		const travel = MathUtils.clamp(
			(distance - phoneMotion.macro.distance) /
				(1 - phoneMotion.macro.distance),
			0,
			1,
		);
		const z =
			MathUtils.lerp(phoneMotion.macro.distance, fit, travel) +
			Math.max(distance - 1, 0) * fit;
		rig.current.position.set(x, y, z);
		rig.current.rotation.set(-Math.atan2(y * (1 - travel) * 0.13, z), 0, 0);
		camera.updateWorldMatrix(true, false);

		const progress =
			phoneMotion.conversation + chat * (1 - phoneMotion.conversation);
		const float = Math.sin(drift) * phoneMotion.floatAngle;
		body.current.rotation.set(pitch + float * 0.35, yaw + float, roll);
		if (glass.current) glass.current.emissiveIntensity = display * 0.045;
		const screen = screenAnchor.current;
		if (!screen || !ui.current || !elements.current) return;
		const opacity = String(display);
		if (ui.current.style.opacity !== opacity)
			ui.current.style.opacity = opacity;
		if (display > 0) {
			screen.updateWorldMatrix(true, false);
			const halfWidth = viewport.width / 2;
			const halfHeight = viewport.height / 2;
			// Convert clip coordinates to stage pixels with the same perspective divide as WebGL.
			projection.viewport.set(
				halfWidth,
				0,
				0,
				halfWidth,
				0,
				-halfHeight,
				0,
				halfHeight,
				0,
				0,
				1,
				0,
				0,
				0,
				0,
				1,
			);
			projection.css
				.copy(projection.viewport)
				.multiply(camera.projectionMatrix)
				.multiply(camera.matrixWorldInverse)
				.multiply(screen.matrixWorld)
				.multiply(projection.pixels);
			if (!projection.css.equals(projection.previous)) {
				projection.previous.copy(projection.css);
				ui.current.style.transform = `matrix3d(${projection.css.elements.join(",")})`;
			}
		}
		if (lastChat.current === chat) return;
		lastChat.current = chat;

		const { bubbles, reads, typing } = elements.current;
		for (const [index, bubble] of bubbles.entries()) {
			const start = phoneMotion.messageTimes[index];
			const amount = MathUtils.smoothstep(
				progress,
				start,
				start + phoneMotion.messageDuration,
			);
			bubble.style.opacity = String(amount);
			bubble.style.transform = `translateY(${(1 - amount) * 8}px)`;
		}
		for (const [index, read] of reads.entries()) {
			const reply = phoneMotion.messageTimes[index * 2 + 1];
			read.dataset.read = String(progress >= reply);
		}
		if (typing) {
			const visible = [1, 3].some((index) => {
				const reply = phoneMotion.messageTimes[index];
				return progress >= reply - 0.022 && progress < reply;
			});
			typing.style.opacity = visible ? "1" : "0";
		}
	}, -1);

	return (
		<>
			<group ref={rig}>
				<CameraInRig />
			</group>
			<group ref={body}>
				<group scale={1 / size.y}>
					<group position={center}>
						<primitive object={model} dispose={null} />
						<mesh
							geometry={screenGeometry.geometry}
							matrix={screenGeometry.matrix}
							matrixAutoUpdate={false}
						>
							<meshStandardMaterial
								ref={glass}
								color="#010306"
								emissive="#668dc6"
								emissiveIntensity={0}
								metalness={0.24}
								roughness={0.25}
								toneMapped={false}
							/>
						</mesh>
						<group ref={screenAnchor} position={screenCenter} />
					</group>
				</group>
			</group>
		</>
	);
}

function CameraInRig() {
	const camera = useThree((state) => state.camera);
	return <primitive object={camera} />;
}

export default function PhoneScene({ fallback }: { fallback: ReactNode }) {
	const track = useRef<HTMLDivElement>(null);
	const ui = useRef<HTMLDivElement>(null);
	const [status, setStatus] = useState<"loading" | "ready" | "failed">(
		"loading",
	);
	const onReady = useCallback(() => setStatus("ready"), []);
	const onLost = useCallback(() => setStatus("failed"), []);
	const smoothScroll = useSmoothScroll();
	const onComplete = useCallback(() => {
		const section = track.current;
		if (!section || section.dataset.complete === "true") return;
		const height = section.offsetHeight;
		const lenis = smoothScroll?.current;
		// Preserve an anchor's destination while removing the completed scroll track.
		const scroll = lenis?.targetScroll ?? window.scrollY;
		section.dataset.complete = "true";
		const target = scroll - (height - section.offsetHeight);
		if (lenis) {
			lenis.resize();
			lenis.scrollTo(target, { immediate: true, force: true });
		} else {
			window.scrollTo({ top: target, behavior: "instant" });
		}
	}, [smoothScroll]);

	if (status === "failed") return fallback;

	return (
		<div
			className="phone-track"
			ref={track}
			style={
				{
					"--phone-track-height": `${100 * (1 + phoneMotion.scrollScreens)}svh`,
				} as CSSProperties
			}
		>
			<div className="phone-stage" data-ready={status === "ready"}>
				<div className="phone-shadow" aria-hidden="true" />
				<Canvas
					camera={{
						fov: phoneMotion.fov,
						near: 0.02,
						far: 30,
						position: [0, 0, 0],
					}}
					dpr={1}
					resize={{ scroll: false }}
					style={{ pointerEvents: "none" }}
					frameloop="demand"
					fallback={fallback}
				>
					<Suspense fallback={null}>
						<Environment resolution={64}>
							<Lightformer
								intensity={3.7}
								position={[-2.2, 1.5, 2]}
								rotation={[0, -0.65, 0]}
								scale={[2, 5, 1]}
							/>
							<Lightformer
								color="#a2ccff"
								intensity={2.8}
								position={[1.5, 0.7, -1.8]}
								rotation={[0, 2.55, 0]}
								scale={[1.4, 4, 1]}
							/>
							<Lightformer
								intensity={2.2}
								position={[0, 2.7, -0.7]}
								rotation={[Math.PI / 2, 0, 0]}
								scale={[4, 2, 1]}
							/>
						</Environment>
						<directionalLight intensity={1.1} position={[-2, 3, -2]} />
						<PhoneModel
							track={track}
							ui={ui}
							onReady={onReady}
							onComplete={onComplete}
							onLost={onLost}
						/>
					</Suspense>
				</Canvas>
				<div ref={ui} className="phone-display">
					<TelegramScreen />
				</div>
				{status === "loading" && <ModelLoadingStatus />}
			</div>
		</div>
	);
}

useGLTF.preload(modelUrl);
