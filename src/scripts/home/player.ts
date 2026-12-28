// Janela "Música": os discos ficam numa diagonal e o que está a tocar passa para o meio.
import { $$ } from '../shared/dom';
import { current } from '../shared/music';

export function initPlayer() {
	const discs = $$('[data-cd]');
	const n = discs.length;
	let at = current();
	const paint = () => {
		discs.forEach((disc, i) => {
			// Lugar em relação ao disco do meio, pelo caminho mais curto.
			const k = ((((i - at + n / 2) % n) + n) % n) - n / 2;
			const slot = Math.round(Math.max(-2, Math.min(2, k)));
			disc.dataset.k = String(slot);
			const near = Math.abs(slot) < 2;
			disc.tabIndex = near ? 0 : -1;
			disc.setAttribute('aria-hidden', String(!near));
		});
	};
	addEventListener('music:change', (e) => {
		const next = (e as CustomEvent<number>).detail;
		const tracks = new Set(discs.map((d) => d.dataset.musicDisc)).size;
		// Entre as cópias do mesmo disco, escolhe a que está mais perto.
		const options = discs.map((_, i) => i).filter((i) => i % tracks === next);
		const far = (i: number) => {
			const d = Math.abs(i - at) % n;
			return Math.min(d, n - d);
		};
		at = options.sort((a, b) => far(a) - far(b))[0];
		paint();
	});
	paint();
}
