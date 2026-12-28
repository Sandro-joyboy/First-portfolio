// O mapa em grande: cresce a partir do widget enquanto a câmara recua, e responde ao rato, aos dedos e ao teclado.
// O motor 3D (scripts/city) só é descarregado quando a secretária aparece ou quando o mapa é aberto.
import { $, box, phone } from '../shared/dom';
import { calm, isDark } from '../shared/prefs';
import type { City, View } from '../city/city';
import { onAppChange } from './apps';

/** Tamanho da imagem do widget e lente com que foi desenhada (ver components/MapStill). */
const STILL = { w: 1200, h: 1654, lens: 3158 };
const OPEN = 560;
type XY = [number, number];

/** Curvas iguais às do CSS, para a câmara e o recorte do painel andarem juntos. */
const bezier = (x1: number, y1: number, x2: number, y2: number) => (t: number) => {
	if (t <= 0 || t >= 1) return Math.min(1, Math.max(0, t));
	const at = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
	let lo = 0;
	let hi = 1;
	let u = t;
	for (let i = 0; i < 24; i++) {
		const x = at(x1, x2, u);
		if (Math.abs(x - t) < 1e-5) break;
		if (x < t) lo = u;
		else hi = u;
		u = (lo + hi) / 2;
	}
	return at(y1, y2, u);
};
const grow = bezier(0.22, 1, 0.3, 1);
const shrink = bezier(0.5, 0, 0.2, 1);
const pull = bezier(0.42, 0, 0.08, 1);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export function initMap() {
	const sheet = $('#sheet-map');
	const view = $('[data-map]', sheet);
	let canvas = $<HTMLCanvasElement>('canvas', view);
	const wait = $<HTMLImageElement>('[data-map-wait]', view);
	const dot = $('.map-dot', view);
	const needle = $('[data-map-needle]', sheet);
	const compass = $('[data-map-compass]', sheet);
	const locate = $('[data-map-locate]', sheet);
	const tile = document.querySelector<HTMLElement>('.w-map');
	const small = phone.matches;

	type Kit = typeof import('../city/city');
	let kit: Kit | null = null;
	let city: City | null = null;
	let parts: Promise<[Kit, { default: unknown }]> | null = null;
	let making: Promise<City | null> | null = null;
	let shown = false;

	const fetchParts = () => (parts ??= Promise.all([import('../city/city'), import('../../data/mapa/luanda.json')]));
	const make = () =>
		(making ??= fetchParts()
			.then(async ([code, data]) => {
				kit = code;
				city = await code.createCity(canvas, data.default as never, {
					dark: isDark(),
					calm: calm(),
					small,
					onView: (pin) => {
						dot.style.transform = `translate(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px)`;
						dot.style.setProperty('--flat', pin.flat.toFixed(3));
						needle.style.rotate = `${-pin.turn}rad`;
					},
				});
				return city;
			})
			.catch((err) => {
				console.warn(err);
				return null;
			}));

	/* ---------- Abrir e fechar ---------- */
	/** Sítio e escala do widget, medidos dentro do painel. */
	const tilePose = () => {
		const r = box(view);
		const t = tile && box(tile);
		if (!t || !t.width || t.bottom < 0 || t.top > innerHeight || calm()) return null;
		return { cx: (t.left + t.width / 2 - r.left) / r.width, cy: (t.top + t.height / 2 - r.top) / r.height, k: Math.max(t.width / STILL.w, t.height / STILL.h) };
	};
	const cover = () => Math.max(view.clientWidth / STILL.w, view.clientHeight / STILL.h);
	const poster = () => {
		const img = tile && [...tile.querySelectorAll('img')].find((i) => i.currentSrc && i.offsetWidth);
		return img?.currentSrc ?? wait.dataset[isDark() ? 'night' : 'day']!;
	};
	const show = () => {
		if (!shown || !city || !kit) return;
		city.size(view.clientWidth, view.clientHeight);
		city.start();
	};
	type Pose = { cx: number; cy: number; k: number };
	const pose = (p: Pose) => `translate(${p.cx * view.clientWidth}px, ${p.cy * view.clientHeight}px) translate(-50%, -50%) scale(${p.k})`;
	const enter = async () => {
		shown = true;
		const from = tilePose();
		const full = { cx: 0.5, cy: 0.5, k: cover() };
		const start = from ?? full;
		const t0 = performance.now();
		view.classList.remove('ready', 'still');
		if (!city) {
			// Enquanto o motor não chega, a imagem do widget cresce com o painel.
			wait.src = poster();
			wait.hidden = false;
			wait.style.transform = pose(full);
			dot.style.transform = `translate(${view.clientWidth / 2}px, ${view.clientHeight / 2}px)`;
			if (from) wait.animate([{ transform: pose(from) }, { transform: pose(full) }], { duration: OPEN, easing: 'cubic-bezier(.22,1,.3,1)' });
			if (!(await make())) {
				wait.src = wait.dataset[isDark() ? 'night' : 'day']!;
				view.classList.add('still');
				return;
			}
			if (!shown) return;
		}
		if (!city || !kit) return;
		show();
		const late = performance.now() - t0;
		const p = grow(Math.min(1, late / OPEN));
		const { HOME, SMALL } = kit;
		// Se a imagem já estava a crescer, a câmara pega nela exatamente onde vai.
		const now = { cx: mix(start.cx, 0.5, p), cy: mix(start.cy, 0.5, p), k: wait.hidden ? start.k : mix(start.k, full.k, p) };
		wait.getAnimations().forEach((a) => a.cancel());
		if (calm()) city.look({ ...HOME, focal: city.lens(), cx: 0.5, cy: 0.5 });
		else {
			city.look({ ...SMALL, focal: STILL.lens * now.k, cx: now.cx, cy: now.cy });
			city.draw();
		}
		view.classList.add('ready');
		setTimeout(() => (wait.hidden = true), 180);
		if (calm()) return;
		const { view: v } = city;
		void city.fly({ ...HOME, focal: city.lens() }, 1750, pull, (t) => {
			// O centro da cidade acompanha o centro do painel, que cresce com a sua própria curva.
			const q = grow(Math.min(1, (late + t * 1750) / OPEN));
			v.cx = mix(start.cx, 0.5, q);
			v.cy = mix(start.cy, 0.5, q);
			if (!wait.hidden) wait.style.transform = pose({ cx: v.cx, cy: v.cy, k: v.focal / STILL.lens });
		});
	};
	const leave = async () => {
		if (!shown) return;
		shown = false;
		const to = tilePose();
		if (!city || !kit) return;
		if (to) await city.fly({ ...kit.SMALL, focal: STILL.lens * to.k, cx: to.cx, cy: to.cy }, 400, shrink);
		if (shown) return;
		city.stop();
		// Fechado, não ocupa memória da placa gráfica com um ecrã inteiro.
		canvas.width = canvas.height = 1;
	};
	onAppChange((id, state) => id === 'sheet-map' && void (state === 'open' ? enter() : leave()));
	new ResizeObserver(() => shown && city && city.size(view.clientWidth, view.clientHeight)).observe(view);
	addEventListener('prefs', () => city?.theme(isDark()));
	const watch = () =>
		canvas.addEventListener(
			'webglcontextlost',
			() => {
				// O navegador recuperou a placa gráfica: começa-se de novo numa tela nova.
				city?.stop();
				city = null;
				making = null;
				view.classList.remove('ready');
				const next = canvas.cloneNode() as HTMLCanvasElement;
				canvas.replaceWith(next);
				canvas = next;
				watch();
				if (shown) void enter();
			},
			{ once: true }
		);
	watch();

	/* ---------- Adiantar trabalho ---------- */
	const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1200));
	const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
	addEventListener('desk:active', (e) => (e as CustomEvent<boolean>).detail && !saving && idle(() => void fetchParts()));
	const ready = () => void make();
	tile?.addEventListener('pointerenter', ready, { once: true });
	tile?.addEventListener('focusin', ready, { once: true });

	/* ---------- Gestos ---------- */
	const fingers = new Map<number, XY>();
	let speed: XY = [0, 0];
	let last = 0;
	let spin = false;
	const at = (e: PointerEvent | MouseEvent): XY => {
		const r = box(view);
		return [e.clientX - r.left, e.clientY - r.top];
	};
	const still = () => {};
	view.addEventListener('pointerdown', (e) => {
		if (!city || (e.pointerType === 'mouse' && e.button === 1)) return;
		view.setPointerCapture(e.pointerId);
		fingers.set(e.pointerId, at(e));
		spin = e.button === 2 || e.ctrlKey || e.shiftKey || e.altKey;
		speed = [0, 0];
		last = e.timeStamp;
		city.grab(true);
		city.hold(at(e), at(e), still);
		view.classList.add('drag');
	});
	view.addEventListener('pointermove', (e) => {
		const old = fingers.get(e.pointerId);
		if (!city || !old) return;
		const now = at(e);
		if (fingers.size === 1 && spin) {
			// Botão direito (ou Shift): roda e inclina à volta do centro.
			const mid: XY = [view.clientWidth / 2, view.clientHeight / 2];
			city.hold(mid, mid, (v) => {
				v.turn += (now[0] - old[0]) * 0.0055;
				v.tilt -= (now[1] - old[1]) * 0.0042;
			});
		} else if (fingers.size === 1) {
			const [dx, dy] = city.hold(old, now, still);
			const dt = Math.max(1, e.timeStamp - last);
			speed = [mix(speed[0], dx / dt, 0.45), mix(speed[1], dy / dt, 0.45)];
		} else {
			// Dois dedos: aproximam, rodam e arrastam ao mesmo tempo.
			const other = [...fingers].find(([id]) => id !== e.pointerId)![1];
			const line = (p: XY) => [Math.hypot(p[0] - other[0], p[1] - other[1]), Math.atan2(p[1] - other[1], p[0] - other[0])];
			const [d0, a0] = line(old);
			const [d1, a1] = line(now);
			city.hold([(old[0] + other[0]) / 2, (old[1] + other[1]) / 2], [(now[0] + other[0]) / 2, (now[1] + other[1]) / 2], (v) => {
				v.dist *= d0 / Math.max(20, d1);
				v.turn -= Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
			});
			speed = [0, 0];
		}
		fingers.set(e.pointerId, now);
		last = e.timeStamp;
	});
	const drop = (e: PointerEvent) => {
		if (!fingers.delete(e.pointerId) || fingers.size) return;
		view.classList.remove('drag');
		// Parado antes de largar: não desliza.
		city?.grab(false, e.timeStamp - last > 70 || spin ? [0, 0] : speed);
	};
	view.addEventListener('pointerup', drop);
	view.addEventListener('pointercancel', drop);
	view.addEventListener('contextmenu', (e) => city && e.preventDefault());
	view.addEventListener(
		'wheel',
		(e) => {
			e.preventDefault();
			if (!city) return;
			const unit = e.deltaMode === 1 ? 32 : 1;
			const by = Math.max(-160, Math.min(160, e.deltaY * unit));
			city.hold(at(e), at(e), (v) => (v.dist *= Math.exp(by * (e.ctrlKey ? 0.009 : 0.0016))), true);
		},
		{ passive: false }
	);
	const zoom = (k: number, p: XY = [view.clientWidth / 2, view.clientHeight / 2]) => city?.hold(p, p, (v) => (v.dist *= k), true);
	view.addEventListener('dblclick', (e) => zoom(e.shiftKey ? 1.7 : 0.58, at(e)));

	const go: Record<string, XY> = { ArrowLeft: [-110, 0], ArrowRight: [110, 0], ArrowUp: [0, 110], ArrowDown: [0, -110] };
	sheet.addEventListener('keydown', (e) => {
		if (!city || e.metaKey || e.ctrlKey || e.altKey) return;
		const d = go[e.key];
		if (d && e.shiftKey) {
			const mid: XY = [view.clientWidth / 2, view.clientHeight / 2];
			city.hold(mid, mid, (v) => {
				v.turn += Math.sign(d[0]) * 0.22;
				v.tilt += Math.sign(d[1]) * 0.09;
			}, true);
		} else if (d) city.nudge(...d);
		else if (e.key === '+' || e.key === '=') zoom(0.72);
		else if (e.key === '-' || e.key === '_') zoom(1.38);
		else return;
		e.preventDefault();
	});

	/* ---------- Bússola e localização ---------- */
	compass.addEventListener('click', () => {
		if (!city || !kit) return;
		// Põe o norte para cima; se já lá está, volta ao rumo da chegada.
		const north = Math.abs(Math.sin(city.aim.turn / 2)) < 0.02;
		void city.fly({ turn: north ? kit.HOME.turn : 0 }, 760);
	});
	locate.addEventListener('click', () => {
		if (!city || !kit) return;
		const { HOME, NEAR } = kit;
		const v: View = city.aim;
		const close = Math.hypot(v.x, v.y) < 26 && v.dist < NEAR.dist * 1.15;
		void city.fly(close ? { x: 0, y: 0, dist: HOME.dist, tilt: HOME.tilt } : NEAR, 1150);
	});
}
