// Mudança de tema como um eclipse: a lua tapa o sol, a luz baixa e o tema novo abre-se num anel dourado.
import { calm, isDark, setTheme } from './prefs';

const root = document.documentElement;
type Theme = 'light' | 'dark';
type WithTransition = Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };
let busy = false;
/** Um pedido feito a meio de uma mudança cumpre-se quando ela acabar. */
let next: Theme | null = null;

const fade = (theme: Theme) => {
	root.classList.add('theming');
	setTheme(theme);
	setTimeout(() => root.classList.remove('theming'), 450);
};

/** `from` é o botão que recebe a luz; sem ele, usa-se o do menu. */
export async function switchTheme(theme: Theme, from?: Element | null) {
	if (busy) return void (next = theme);
	if ((theme === 'dark') === isDark()) return;
	const doc = document as WithTransition;
	const sky = document.querySelector<HTMLElement>('[data-theme-toggle] .sky-face')!;
	const source = [from, sky].find((el) => el && el.getBoundingClientRect().width > 0);
	if (calm() || !doc.startViewTransition || !source || document.visibilityState !== 'visible') return fade(theme);
	busy = true;
	const r = source.getBoundingClientRect();
	const x = r.left + r.width / 2;
	const y = r.top + r.height / 2;
	const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 90;
	const shade = document.createElement('div');
	shade.className = `eclipse eclipse-${theme}`;
	shade.innerHTML = '<i class="eclipse-dim"></i><i class="eclipse-flare"></i>';
	shade.style.setProperty('--x', `${x}px`);
	shade.style.setProperty('--y', `${y}px`);
	document.body.append(shade);
	root.style.setProperty('--ex', `${x}px`);
	root.style.setProperty('--ey', `${y}px`);
	try {
		// 1. A lua entra à frente do sol (ou sai) e a luz da página muda.
		root.classList.add(theme === 'dark' ? 'moon-in' : 'moon-out');
		const dim = shade.firstElementChild!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 430, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'forwards' });
		await dim.finished;
		const flare = shade.lastElementChild!.animate(
			[
				{ opacity: 0, transform: 'scale(.2)' },
				{ opacity: 1, transform: 'scale(1)', offset: 0.35 },
				{ opacity: 1, transform: 'scale(1.1)', offset: 0.6 },
				{ opacity: 0, transform: 'scale(1.3)' },
			],
			{ duration: 620, easing: 'ease-out', fill: 'forwards' }
		);
		await new Promise((done) => setTimeout(done, 150));

		// 2. O tema novo abre-se a partir do ícone.
		root.classList.add('eclipsing');
		const change = doc.startViewTransition(() => {
			setTheme(theme);
			root.classList.remove('moon-in', 'moon-out');
			(shade.firstElementChild as HTMLElement).style.display = 'none';
		});
		await change.ready;
		const grow = { duration: 560, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'both' } as const;
		root.animate({ '--er': ['0px', `${reach}px`] } as PropertyIndexedKeyframes, { ...grow, pseudoElement: '::view-transition-new(root)' });
		root.animate({ '--er': ['0px', `${reach}px`] } as PropertyIndexedKeyframes, { ...grow, pseudoElement: '::view-transition-group(corona)' });
		await change.finished;
		await flare.finished;
	} catch {
		setTheme(theme);
	} finally {
		root.classList.remove('eclipsing', 'moon-in', 'moon-out');
		shade.remove();
		busy = false;
		const after = next;
		next = null;
		if (after) switchTheme(after);
	}
}
