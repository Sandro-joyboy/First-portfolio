// Rolagem suave (Lenis) ligada ao relógio do GSAP, para a coreografia ficar certa.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { calm } from './prefs';

gsap.registerPlugin(ScrollTrigger);
// Uma pesquisa sem resultados deixa a linha do tempo sem cartões, e isso é normal.
gsap.config({ nullTargetWarn: false });

/**
 * Zonas com rolagem própria: só ficam com a roda do rato se tiverem para onde rolar.
 * Nas de tipo "chain" (a conversa final), ao chegar à ponta é a página que continua,
 * mas só num gesto novo, para o mesmo impulso não saltar de cena.
 */
let wheel = 0;
let latch = 0;
const scrolls = (el: HTMLElement) => {
	if (el.dataset?.scrolls === undefined || el.scrollHeight <= el.clientHeight + 1) return false;
	if (el.dataset.scrolls !== 'chain') return true;
	if (el.classList.contains('moving')) return false;
	const now = performance.now();
	const more = wheel < 0 ? el.scrollTop > 1 : el.scrollTop < el.scrollHeight - el.clientHeight - 1;
	if (!more && now - latch > 160) return false;
	latch = now;
	return true;
};

export const lenis = new Lenis({
	lerp: 0.085,
	smoothWheel: !calm(),
	syncTouch: false,
	anchors: false,
	prevent: scrolls,
	virtualScroll: ({ deltaY }) => {
		wheel = deltaY;
		return true;
	},
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
addEventListener('motionchange', () => {
	lenis.options.smoothWheel = !calm();
});

export { gsap, ScrollTrigger };
