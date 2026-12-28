// A leitura de um projeto: rolagem suave dentro da janela, mensagens que aparecem à medida que se avança
// (com as reticências antes de cada resposta) e capturas que passam por dentro das molduras.
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { calm } from './prefs';

export type Talk = {
	/** Começa (ou continua) a conversa. `known`: mensagens que já tinham sido ditas noutra página. */
	start: (known?: number) => void;
	/** Pára tudo, sem perder o ponto onde ia. */
	stop: () => void;
	top: () => void;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export function openTalk(page: HTMLElement): Talk {
	const items = [...page.querySelectorAll<HTMLElement>('[data-pop]')];
	const pans = [...page.querySelectorAll<HTMLElement>('[data-pan]')].map((el) => ({ el, inner: el.querySelector('picture') as HTMLElement }));
	let lenis: Lenis | null = null;
	let run = 0;
	let wake = () => {};

	/** A captura fica no topo até a moldura estar à vista e depois desce com a leitura. */
	const pan = () => {
		const view = page.getBoundingClientRect();
		for (const { el, inner } of pans) {
			if (calm()) {
				inner.style.transform = '';
				continue;
			}
			const r = el.getBoundingClientRect();
			if (r.bottom < view.top - 60 || r.top > view.bottom + 60) continue;
			const room = inner.offsetTop + inner.offsetHeight - el.clientHeight;
			if (room <= 1) continue;
			const travel = view.height + r.height;
			const seen = clamp(((view.bottom - r.top) / travel - 0.3) / 0.6);
			inner.style.transform = `translate3d(0, ${-Math.min(room, travel * 0.75) * seen}px, 0)`;
		}
	};
	const moved = () => {
		pan();
		wake();
	};

	/** Diz as mensagens uma a uma. As que já ficaram para trás aparecem logo. */
	const talk = async (id: number) => {
		for (const el of items) {
			if (el.classList.contains('said')) continue;
			for (;;) {
				if (id !== run) return;
				const view = page.getBoundingClientRect();
				const r = el.getBoundingClientRect();
				if (r.bottom < view.top + view.height * 0.2) {
					el.classList.add('said', 'past');
					break;
				}
				if (r.top < view.bottom - Math.min(70, r.height * 0.6)) {
					const dots = el.previousElementSibling;
					if (dots?.matches('.pj-dots')) {
						dots.classList.add('on');
						await pause(520);
						dots.classList.remove('on');
						if (id !== run) return;
					}
					el.classList.add('said');
					await pause(el.closest('[data-row]') ? 90 : el.matches('.me') ? 300 : 280);
					break;
				}
				await new Promise<void>((done) => (wake = done));
			}
		}
	};

	return {
		start(known = 0) {
			if (lenis) return;
			items.slice(0, known).forEach((el) => el.classList.add('said', 'past'));
			// No telemóvel, as imagens em fila rolam para o lado: têm de se alcançar com o teclado.
			page.querySelectorAll<HTMLElement>('[data-row]').forEach((row) => {
				if (row.scrollWidth <= row.clientWidth + 2) return;
				row.tabIndex = 0;
				row.setAttribute('role', 'group');
				row.setAttribute('aria-label', row.dataset.row!);
			});
			lenis = new Lenis({ wrapper: page, content: page.firstElementChild as HTMLElement, autoRaf: true, lerp: 0.09, smoothWheel: !calm() });
			page.classList.add('live');
			page.addEventListener('scroll', moved, { passive: true });
			addEventListener('resize', moved);
			pan();
			if (calm()) items.forEach((el) => el.classList.add('said', 'past'));
			else void talk(++run);
		},
		stop() {
			run++;
			wake();
			page.querySelectorAll('.pj-dots.on').forEach((d) => d.classList.remove('on'));
			page.removeEventListener('scroll', moved);
			removeEventListener('resize', moved);
			lenis?.destroy();
			lenis = null;
		},
		top() {
			page.scrollTop = 0;
			lenis?.scrollTo(0, { immediate: true, force: true });
		},
	};
}
