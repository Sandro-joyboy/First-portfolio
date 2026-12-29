// No telemóvel, uma app cresce a partir do seu ícone na Dock (a Música, do seu widget) até encher o ecrã.
// Volta para lá com o botão de fechar ou ao puxar para cima a barra que está em baixo.
import { $, $$, box } from '../shared/dom';

export type Rect = { left: number; top: number; width: number; height: number };

const TIME = 620;
const FRAMES = 38;
/** Cantos da app enquanto não enche o ecrã. */
const ROUND = 44;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Mola sem ressalto, como a da janela dos projetos. */
const spring = (t: number) => (1 - (1 + 7.4 * t) * Math.exp(-7.4 * t)) / (1 - 8.4 * Math.exp(-7.4));

const desk = $('[data-desk]');
/** A página escurece por trás da app. */
const dim = $('[data-dim]', desk);
/** O que se vê no sítio de onde a app sai: o desenho do ícone ou o widget inteiro. */
const isTile = (el: Element) => el.matches('.widget');
const drawing = (icon: Element) => (isTile(icon) ? (icon as HTMLElement) : $<SVGElement>('svg', icon));
/** O retângulo de um elemento visto de dentro de `frame` (o ecrã do telemóvel); sem ele, visto da janela. */
const seenFrom = (el: Element, frame?: Element): Rect => {
	const r = box(el);
	const o = frame ? box(frame) : { left: 0, top: 0 };
	return { left: r.left - o.left, top: r.top - o.top, width: r.width, height: r.height };
};

/** A app dentro de um retângulo do ecrã: encolhe até à largura dele e o que sobra em baixo é cortado. */
const inside = (r: Rect, W: number, H: number, round: number) => {
	const k = r.width / W;
	const seen = Math.min(H, r.height / k);
	return { seen, transform: `translate(${r.left.toFixed(2)}px, ${r.top.toFixed(2)}px) scale(${k.toFixed(5)})`, clipPath: `inset(0px 0px ${(H - seen).toFixed(1)}px 0px round ${round.toFixed(1)}px)` };
};
const rest = (app: HTMLElement) => {
	app.style.transform = '';
	app.style.clipPath = '';
};

/** Onde a app está, a meio de um movimento. */
export const midway = (app: HTMLElement, icon: Element, frame?: Element): Rect => {
	const now = seenFrom(app, frame);
	const spot = seenFrom(drawing(icon), frame);
	const p = clamp((now.width - spot.width) / (app.offsetWidth - spot.width));
	return { left: now.left, top: now.top, width: now.width, height: mix(spot.height, app.offsetHeight, p) };
};

/** `from`: o retângulo de onde parte, quando não está nem no ícone nem no ecrã inteiro. */
export function zoom(app: HTMLElement, icon: Element, way: 'open' | 'close', from?: Rect) {
	dim.classList.toggle('on', way === 'open');
	return grow(app, icon, way, from);
}
/** O movimento em si. `frame`: o ecrã onde a app vive, quando não é a janela toda. */
export function grow(app: HTMLElement, icon: Element, way: 'open' | 'close', from?: Rect, frame?: Element) {
	const W = app.offsetWidth;
	const H = app.offsetHeight;
	const tile = isTile(icon);
	const face = drawing(icon);
	const whole = { left: 0, top: 0, width: W, height: H };
	const spot = seenFrom(face, frame);
	const a = from ?? (way === 'open' ? spot : whole);
	const b = way === 'open' ? whole : spot;

	// O desenho do ícone estica-se por cima da app e desvanece; o widget cresce com ela, sem se deformar.
	$$('.app-art', app).forEach((old) => old.remove());
	const art = document.createElement('i');
	art.className = 'app-art';
	const copy = face.cloneNode(true) as HTMLElement | SVGElement;
	if (tile) {
		copy.classList.add('widget-ghost');
		copy.removeAttribute('aria-labelledby');
		$$('[id]', copy).forEach((n) => n.removeAttribute('id'));
		copy.style.cssText = `width:${spot.width}px;height:${spot.height}px;scale:${W / spot.width}`;
	} else copy.setAttribute('preserveAspectRatio', 'none');
	art.append(copy);
	app.append(art);
	face.style.visibility = 'hidden';
	rest(app);

	/** Cantos no ponto de partida, à escala da app. */
	const corner = tile ? (28 * W) / spot.width : W * 0.225;
	const moves: Keyframe[] = [];
	const skins: Keyframe[] = [];
	for (let i = 0; i <= FRAMES; i++) {
		const p = spring(i / FRAMES);
		// 1 em ecrã inteiro, 0 no ícone.
		const q = way === 'open' ? p : 1 - p;
		const r = { left: mix(a.left, b.left, p), top: mix(a.top, b.top, p), width: mix(a.width, b.width, p), height: mix(a.height, b.height, p) };
		// Ao encostar às margens do ecrã, os cantos ficam direitos (o do telemóvel desenhado já os corta).
		const flat = (way === 'open' || !from) && !frame ? clamp((q - 0.96) / 0.04) : 0;
		const { seen, ...shape } = inside(r, W, H, mix(mix(corner, ROUND, clamp(q / 0.3)), 0, flat));
		moves.push(shape);
		skins.push({ transform: tile ? 'none' : `scaleY(${(seen / H).toFixed(4)})`, opacity: way === 'open' ? 1 - clamp((q - 0.2) / 0.4) : 1 - clamp((q - 0.37) / 0.5) });
	}
	const timing = { duration: TIME, easing: 'linear', fill: 'both' } as const;
	art.animate(skins, timing);
	const move = app.animate(moves, timing);
	app.classList.add('moving');
	const done = () => {
		app.classList.remove('moving');
		art.remove();
		face.style.visibility = '';
	};
	move.finished.then(() => {
		done();
		// O ícone pousa na Dock com um pequeno salto.
		if (way === 'close' && !tile) face.animate([{ scale: '1.1 1.02', translate: '0 -5px' }, { scale: '1.02 0.94', translate: '0 2px', offset: 0.45 }, { scale: '1', translate: '0 0' }], { duration: 300, easing: 'ease-out' });
	}, done);
	return move;
}

/** Puxar a barra de baixo encolhe a app debaixo do dedo; `close` recebe o ponto onde foi largada. */
export function initHomeBars(close: (app: HTMLDialogElement, from: Rect) => void) {
	$$('[data-home-bar]', desk).forEach((bar) => {
		const app = bar.closest('dialog')!;
		let drag: { id: number; y: number; at: number; t: number; speed: number } | null = null;
		let rect: Rect | null = null;
		const pull = (dy: number) => {
			const W = app.offsetWidth;
			const H = app.offsetHeight;
			const k = 1 - Math.min(Math.max(0, dy), H * 0.6) * (0.692 / H);
			rect = { left: (W * (1 - k)) / 2, top: (H * (1 - k)) / 2, width: W * k, height: H * k };
			const { transform, clipPath } = inside(rect, W, H, ROUND * clamp(dy / 24));
			Object.assign(app.style, { transform, clipPath });
			dim.classList.add('on');
		};
		bar.addEventListener('pointerdown', (e) => {
			if (e.button || drag || app.classList.contains('moving')) return;
			bar.setPointerCapture(e.pointerId);
			drag = { id: e.pointerId, y: e.clientY, at: e.clientY, t: e.timeStamp, speed: 0 };
			rect = null;
		});
		bar.addEventListener('pointermove', (e) => {
			if (!drag || e.pointerId !== drag.id) return;
			const dt = e.timeStamp - drag.t;
			if (dt > 0) drag.speed = drag.speed * 0.4 + ((drag.at - e.clientY) / dt) * 0.6;
			drag.at = e.clientY;
			drag.t = e.timeStamp;
			pull(drag.y - e.clientY);
		});
		const drop = (e: PointerEvent) => {
			if (!drag || e.pointerId !== drag.id) return;
			const { speed, y, t } = drag;
			drag = null;
			if (!rect) return;
			const quick = e.timeStamp - t < 90 && speed > 0.35;
			if (e.type === 'pointerup' && (y - e.clientY > 90 || (quick && y - e.clientY > 14))) return close(app, rect);
			// Puxão curto: a app volta a encher o ecrã.
			const back = app.animate([{ transform: app.style.transform, clipPath: app.style.clipPath }, { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1)' });
			rest(app);
			app.classList.add('moving');
			const end = () => app.classList.remove('moving');
			back.finished.then(end, end);
		};
		bar.addEventListener('pointerup', drop);
		bar.addEventListener('pointercancel', drop);
	});
}

/** Limpa o que ficou na app depois de fechada; `last` quando não há outra por baixo. */
export const settle = (app: HTMLElement, last: boolean) => {
	rest(app);
	if (last) dim.classList.remove('on');
};
