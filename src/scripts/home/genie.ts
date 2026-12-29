// Efeito de génio da Dock: a janela curva-se num funil e é sugada para o ícone (ou sai de dentro dele).
import { $$, box, phone } from '../shared/dom';

const FRAMES = 28;
const ROWS = 14;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
	const t = clamp(v);
	return t * t * (3 - 2 * t);
};

/** Quadros da janela aberta (0) até desaparecer no ícone (1). */
function frames(el: HTMLElement, icon: DOMRect): Keyframe[] {
	const { left, top } = place(el);
	const w = el.offsetWidth;
	const h = el.offsetHeight;
	const end = icon.top + icon.height * 0.42;
	const inset = icon.width * 0.12;
	const list: Keyframe[] = [];
	for (let i = 0; i <= FRAMES; i++) {
		const t = i / FRAMES;
		// Primeiro os lados curvam-se e a base estica até ao ícone; o topo vem logo atrás.
		const bend = smooth(t / 0.46);
		const foot = lerp(top + h, end, smooth(t / 0.5));
		const head = lerp(top, end - 1, clamp((t - 0.22) / 0.78) ** 1.9);
		const side = (y: number, from: number, to: number) => lerp(from, to, smooth((y - top) / (end - top)) * bend);
		const L = (y: number) => side(y, left, icon.left + inset);
		const R = (y: number) => side(y, left + w, icon.right - inset);
		// O conteúdo só acompanha parte da curva; o resto é recortado.
		const tl = L(head);
		const tr = R(head);
		const bl = lerp(tl, L(foot), 0.45);
		const br = lerp(tr, R(foot), 0.45);

		// Transformação projetiva: o retângulo passa a trapézio.
		const D = (tr - tl) / Math.max(1, br - bl);
		const a = (tr - tl) / w;
		const c = tl - left;
		const f = head - top;
		const k = (D - 1) / h;
		const b = ((bl - left) * D - c) / h;
		const e = ((Math.max(foot, head + 1) - top) * D - f) / h;
		const m = [a, 0, 0, 0, b, e, 0, k, 0, 0, 1, 0, c, f, 0, 1].map((n) => +n.toFixed(7));

		// Recorte em funil, escrito nas coordenadas da própria janela.
		const lefts: string[] = [];
		const rights: string[] = [];
		for (let r = 0; r <= ROWS; r++) {
			const v = (r / ROWS) * h;
			const q = k * v + 1;
			const y = top + (e * v + f) / q;
			const x0 = left + (b * v + c) / q;
			const span = (a * w) / q;
			lefts.push(`${(clamp((L(y) - x0) / span) * w).toFixed(1)}px ${v.toFixed(1)}px`);
			rights.unshift(`${(clamp((R(y) - x0) / span) * w).toFixed(1)}px ${v.toFixed(1)}px`);
		}
		list.push({
			transform: `matrix3d(${m.join(',')})`,
			clipPath: `polygon(${[...lefts, ...rights].join(',')})`,
			opacity: t > 0.93 ? (1 - t) / 0.07 : 1,
			offset: t,
		});
	}
	return list;
}

/** Posição de layout, sem transformações, em relação ao ecrã (a secretária ocupa o ecrã todo). */
const place = (el: HTMLElement) => {
	let left = 0;
	let top = 0;
	for (let n: HTMLElement | null = el; n && !n.matches('[data-desk]'); n = n.offsetParent as HTMLElement | null) {
		left += n.offsetLeft;
		top += n.offsetTop;
	}
	return { left, top };
};

export function genie(el: HTMLElement, icon: Element | DOMRect, way: 'in' | 'out') {
	const move = el.animate(frames(el, icon instanceof Element ? box(icon) : icon), {
		duration: way === 'out' ? 500 : 440,
		direction: way === 'out' ? 'reverse' : 'normal',
		easing: 'linear',
		fill: 'both',
	});
	el.classList.add('moving');
	const done = () => el.classList.remove('moving');
	move.finished.then(done, done);
	return move;
}

/** A janela da Música nasce com a forma do seu widget e estica-se até ao lugar dela, ou volta para dentro dele. */
export function lift(el: HTMLElement, tile: HTMLElement, way: 'open' | 'close') {
	const r = box(el);
	const t = box(tile);
	// Nos ecrãs muito baixos os widgets não aparecem: a janela só cresce no sítio.
	const k = t.width ? Math.max(t.width / r.width, t.height / r.height) : 0.92;
	const x = t.width ? (r.width - t.width / k) / 2 : 0;
	const y = t.width ? (r.height - t.height / k) / 2 : 0;
	const to = t.width ? { x: t.left - r.left - x * k, y: t.top - r.top - y * k } : { x: (r.width * (1 - k)) / 2, y: (r.height * (1 - k)) / 2 };
	const small = { transform: `translate(${to.x}px, ${to.y}px) scale(${k})`, clipPath: `inset(${y}px ${x}px round ${28 / k}px)` };
	const whole = { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px round 28px)' };
	const opening = way === 'open';
	el.classList.add('moving');
	const move = el.animate(
		opening
			? [{ ...small, opacity: 0 }, { opacity: 1, offset: 0.5 }, { ...whole, opacity: 1 }]
			: [{ ...whole, opacity: 1 }, { opacity: 1, offset: 0.7 }, { ...small, opacity: 0 }],
		{ duration: opening ? 560 : 420, easing: opening ? 'cubic-bezier(.22,1,.3,1)' : 'cubic-bezier(.5,0,.2,1)', fill: 'both' }
	);
	const done = () => el.classList.remove('moving');
	move.finished.then(done, done);
	return move;
}

/** Um widget cresce até ocupar o ecrã, e volta ao seu tamanho. */
export function unfold(el: HTMLElement, from: DOMRect | null, way: 'open' | 'close') {
	const r = box(el);
	const seen = from && from.width > 0 && from.bottom > 0 && from.top < innerHeight;
	const closed = seen
		? { clipPath: `inset(${from.top - r.top}px ${r.right - from.right}px ${r.bottom - from.bottom}px ${from.left - r.left}px round 28px)` }
		: { clipPath: `inset(12% 12% 12% 12% round 40px)`, opacity: 0 };
	// No telemóvel, o painel enche o ecrã e fica sem cantos.
	const round = phone.matches ? 0 : 28;
	const open = seen ? { clipPath: `inset(0px 0px 0px 0px round ${round}px)` } : { clipPath: `inset(0% 0% 0% 0% round ${round}px)`, opacity: 1 };
	el.classList.add('moving');
	const move = el.animate(way === 'open' ? [closed, open] : [open, closed], {
		duration: way === 'open' ? 560 : 400,
		easing: way === 'open' ? 'cubic-bezier(.22,1,.3,1)' : 'cubic-bezier(.5,0,.2,1)',
		fill: 'both',
	});
	const done = () => el.classList.remove('moving');
	move.finished.then(done, done);
	return move;
}

/**
 * No telemóvel, o widget cresce até encher o ecrã: leva o título consigo, o que estava lá dentro desvanece
 * e as partes do painel chegam uma a uma (data-late, em milissegundos).
 */
export function spread(sheet: HTMLElement, tile: HTMLElement | null, way: 'open' | 'close') {
	const opening = way === 'open';
	const time = opening ? 520 : 450;
	const W = sheet.offsetWidth;
	const H = sheet.offsetHeight;
	const t = tile && box(tile);
	const seen = !!t && t.width > 0 && t.bottom > 0 && t.top < H;
	const r = seen ? t : { left: W * 0.1, top: H * 0.12, width: W * 0.8, height: H * 0.76 };
	/** O painel aberto na proporção `p`. */
	const at = (p: number, round: number) => ({
		transform: `translate(${r.left * (1 - p)}px, ${r.top * (1 - p)}px)`,
		clipPath: `inset(0px ${(W - r.width) * (1 - p)}px ${(H - r.height) * (1 - p)}px 0px round ${round}px)`,
		opacity: seen ? 1 : Math.min(1, p * 2),
	});
	const path = opening ? [at(0, 28), { ...at(0.97, 28), offset: 0.97 }, at(1, 0)] : [at(1, 0), { ...at(0.97, 28), offset: 0.03 }, at(0, 28)];
	const extra: Animation[] = [];
	let ghost: HTMLElement | null = null;
	if (seen && tile) {
		ghost = tile.cloneNode(true) as HTMLElement;
		ghost.removeAttribute('aria-labelledby');
		$$('[id]', ghost).forEach((n) => n.removeAttribute('id'));
		ghost.classList.add('widget-ghost');
		ghost.inert = true;
		ghost.style.cssText = `width:${r.width}px;height:${r.height}px`;
		sheet.append(ghost);
		extra.push(ghost.animate({ opacity: opening ? [1, 0] : [0, 1] }, { duration: 130, delay: opening ? 0 : time - 190, easing: 'ease-out', fill: 'both' }));
	}
	$$('[data-late]', sheet).forEach((part) => {
		if (opening) extra.push(part.animate({ opacity: [0, 1] }, { duration: 170, delay: Number(part.dataset.late), easing: 'ease-out', fill: 'backwards' }));
		else extra.push(part.animate({ opacity: 0 }, { duration: 90, fill: 'forwards' }));
	});
	sheet.classList.add('moving');
	const move = sheet.animate(path, { duration: time, easing: 'cubic-bezier(.33,.06,.3,1)', fill: 'both' });
	const done = () => {
		sheet.classList.remove('moving');
		ghost?.remove();
		// As partes que ainda faltam aparecer acabam sozinhas.
		if (!opening) extra.forEach((a) => a.cancel());
	};
	move.finished.then(done, () => {
		extra.forEach((a) => a.cancel());
		done();
	});
	return move;
}

/** Leva uma janela do retângulo antigo ao tamanho novo (botão verde). */
export function resize(el: HTMLElement, from: DOMRect) {
	const s = getComputedStyle(el);
	const to = { left: s.left, top: s.top, width: s.width, height: s.height };
	return el.animate([{ left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` }, to], { duration: 460, easing: 'cubic-bezier(.3,1,.3,1)' });
}
