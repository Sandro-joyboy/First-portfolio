import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** Verdadeiro quando as animações estão em pausa ou o sistema pede menos movimento. */
export const still = () => reduced.matches || root.dataset.motion === 'off';

export const onMotionChange = (run: () => void) => {
	addEventListener('motionchange', run);
	reduced.addEventListener('change', run);
};

/** Rolagem suave com a roda do rato. No ecrã tátil, fica a do próprio aparelho. */
export const smoothScroll = () => {
	const lenis = new Lenis({ autoRaf: true, lerp: 0.085, anchors: true, smoothWheel: !still() });
	onMotionChange(() => {
		lenis.options.smoothWheel = !still();
	});
};

/** Guarda uma preferência; se o navegador não deixar, vale só nesta visita. */
export const save = (key: string, value: string) => {
	try {
		localStorage.setItem(key, value);
	} catch {}
};
