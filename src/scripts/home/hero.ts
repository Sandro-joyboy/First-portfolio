// Autocolantes da apresentação: colam-se um a um, arrastam-se e inclinam-se.
import { calm } from '../shared/prefs';
import { gsap } from '../shared/smooth';

/** Avisa a história de que a composição do título mudou (o verbo tem outra largura, um autocolante saiu do sítio). */
export const changed = () => dispatchEvent(new Event('hero:change'));
/** Dentro da janela do navegador (turn.ts) a apresentação está mais pequena: as distâncias do ecrã valem mais. */
export const shrunk = () => {
	const hero = document.querySelector<HTMLElement>('[data-hero]')!;
	return hero.getBoundingClientRect().width / hero.offsetWidth || 1;
};

/** Cola um autocolante: a dobra percorre-o e o verso branco vai desaparecendo. Devolve `t => …`, de 0 (por colar) a 1 (colado). */
export function peel(sticker: HTMLElement) {
	const svg = sticker.querySelector('svg')!;
	const id = sticker.dataset.sticker!;
	const face = svg.querySelector('[data-face]')!;
	const flap = svg.querySelector<SVGGElement>('[data-flap]')!;
	const front = svg.querySelector('[data-front]')!;
	const back = svg.querySelector('[data-back]')!;
	const grad = svg.querySelector('linearGradient')!;
	const [bx, by, bw, bh] = svg.getAttribute('viewBox')!.split(' ').map(Number);
	const cx = bx + bw / 2;
	const cy = by + bh / 2;
	const a = (+sticker.dataset.fold! * Math.PI) / 180;
	const dx = Math.cos(a);
	const dy = Math.sin(a);
	const reach = (Math.abs(dx) * bw + Math.abs(dy) * bh) / 2;
	const far = 900;
	const pts = (list: number[][]) => list.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
	const crease = (q: number) => {
		const px = cx + dx * q;
		const py = cy + dy * q;
		const edge = [
			[px - dy * far, py + dx * far],
			[px + dy * far, py - dx * far],
		];
		front.setAttribute('points', pts([...edge, [edge[1][0] - dx * far, edge[1][1] - dy * far], [edge[0][0] - dx * far, edge[0][1] - dy * far]]));
		back.setAttribute('points', pts([...edge, [edge[1][0] + dx * far, edge[1][1] + dy * far], [edge[0][0] + dx * far, edge[0][1] + dy * far]]));
		// Reflexão pela linha da dobra.
		const p = px * dx + py * dy;
		flap.setAttribute('transform', `matrix(${1 - 2 * dx * dx} ${-2 * dx * dy} ${-2 * dx * dy} ${1 - 2 * dy * dy} ${2 * p * dx} ${2 * p * dy})`);
		grad.setAttribute('x1', String(px));
		grad.setAttribute('y1', String(py));
		grad.setAttribute('x2', String(cx + dx * reach));
		grad.setAttribute('y2', String(cy + dy * reach));
	};
	let bent = face.hasAttribute('clip-path');
	return (t: number) => {
		if (bent !== t < 1) {
			bent = t < 1;
			if (bent) face.setAttribute('clip-path', `url(#st-a-${id})`);
			else face.removeAttribute('clip-path');
			flap.style.display = bent ? '' : 'none';
		}
		if (bent) crease(reach * (-0.3 + 1.32 * t));
	};
}

/** Os autocolantes que estão à vista, pela ordem em que se colam. */
export const stickersInOrder = () =>
	['designer', 'nib', 'mug', 'smile', 'megaphone', 'click'].map((id) => document.querySelector<HTMLElement>(`[data-sticker='${id}']`)!).filter((st) => st.offsetWidth);

/** Todos os autocolantes, um a um, dentro de uma linha do tempo (que também pode andar para trás). */
export function peelIn(tl: gsap.core.Timeline, stickers: HTMLElement[], at: number, each = 0.1, duration = 0.62, ease = 'power2.inOut') {
	stickers.forEach((st, i) => {
		const fold = peel(st);
		const state = { t: 0 };
		const start = at + i * each;
		tl.set(st, { opacity: 0 }, 0)
			.to(st, { opacity: 1, duration: 0.14 }, start)
			.to(state, { t: 1, duration, ease, onUpdate: () => fold(state.t) }, start)
			.fromTo(st, { scale: 1.12 }, { scale: 1, duration: duration * 0.97, ease: 'power2.out' }, start);
	});
}

// Arrastam-se com o rato ou o dedo e inclinam-se com a velocidade.
export function initStickers() {
	document.querySelectorAll<HTMLElement>('[data-drag]').forEach((st) => {
		let x = 0;
		let y = 0;
		let start: { px: number; py: number; x: number; y: number; k: number } | null = null;
		let lastX = 0;
		let tilt = 0;
		st.addEventListener('pointerdown', (e) => {
			if (e.button !== 0) return;
			start = { px: e.clientX, py: e.clientY, x, y, k: shrunk() };
			lastX = e.clientX;
			st.setPointerCapture(e.pointerId);
			st.classList.add('dragging');
		});
		st.addEventListener('pointermove', (e) => {
			if (!start) return;
			x = start.x + (e.clientX - start.px) / start.k;
			y = start.y + (e.clientY - start.py) / start.k;
			tilt += ((calm() ? 0 : Math.max(-18, Math.min(18, (e.clientX - lastX) * 1.6))) - tilt) * 0.35;
			lastX = e.clientX;
			st.style.translate = `${x}px ${y}px`;
			st.style.rotate = `calc(var(--tilt) + ${tilt.toFixed(2)}deg)`;
		});
		const end = () => {
			if (!start) return;
			start = null;
			tilt = 0;
			st.classList.remove('dragging');
			st.style.rotate = '';
			changed();
		};
		st.addEventListener('pointerup', end);
		st.addEventListener('pointercancel', end);
	});
}
