// O telemóvel da tecla "código": o ecrã principal, com as apps do Sandro, e o que cada uma mostra.
// A forma como ele aparece e desaparece está em turn.ts.
import { $, $$, backStep, phone } from '../shared/dom';
import { calm, lang } from '../shared/prefs';
import { closeApp, onAppChange } from './apps';
import { phoneTo, phoneToWeb, type Place } from './turn';
import { grow, midway } from './zoom';

export function initPhone(jump: (place: Place) => void) {
	const dialog = $<HTMLDialogElement>('#app-phone');
	const screen = $('[data-phone-screen]', dialog);
	const front = $('[data-ph-home]', dialog);
	const status = $('.ph-status', dialog);
	const bar = $('[data-ph-back]', dialog);
	const views = $$('[data-ph-view]', dialog);
	const locale = lang === 'pt' ? 'pt-PT' : 'en-US';
	dialog.dataset.back = 'true';

	const paint = () => {
		const d = new Date();
		$('[data-ph-time]', dialog).textContent = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
		$$('[data-cal-wide]', dialog).forEach((el) => (el.textContent = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(d)));
		$$('[data-cal-num]', dialog).forEach((el) => (el.textContent = String(d.getDate())));
		// O mês em pontos: os dias que já passaram, o de hoje a vermelho e os que faltam. A semana começa à segunda.
		const first = (new Date(d.getFullYear(), d.getMonth(), 1).getDay() + 6) % 7;
		const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
		const dot = (day: number) => `<i class="${day < d.getDate() ? '' : day === d.getDate() ? 'today' : 'next'}"${day === 1 ? ` style="grid-column:${first + 1}"` : ''}></i>`;
		$('[data-cal-dots]', dialog).innerHTML = Array.from({ length: days }, (_, i) => dot(i + 1)).join('');
	};

	let current: { view: HTMLElement; icon: HTMLElement; move: Animation | null } | null = null;
	const tone = (view: HTMLElement | null) => {
		// Apps de topo escuro (tempo, música, Lazy) ficam com as horas e a barra a branco.
		const dark = !view || view.dataset.tone === 'dark';
		screen.classList.toggle('in-app', !!view);
		screen.classList.toggle('tone-dark', dark);
		status.classList.toggle('dark', !dark);
		bar.setAttribute('aria-label', view ? bar.dataset.labelHome! : bar.dataset.labelClose!);
		front.inert = !!view;
	};
	const open = (button: HTMLElement) => {
		const view = views.find((v) => v.dataset.phView === button.dataset.phOpen);
		if (!view || current) return;
		view.hidden = false;
		view.scrollTop = 0;
		current = { view, icon: button, move: null };
		step.wait();
		tone(view);
		if (!calm()) {
			const move = grow(view, button, 'open', undefined, screen);
			current.move = move;
			move.finished.then(() => move.cancel(), () => {});
		}
		bar.focus({ preventScroll: true });
	};
	/** `quick`: sem animação, quando o próprio telemóvel se vai embora. */
	const goHome = (quick = false) => {
		if (!current) return false;
		const { view, icon, move } = current;
		const at = move?.playState === 'running' ? midway(view, icon, screen) : undefined;
		current = null;
		step.rest();
		move?.cancel();
		tone(null);
		if (quick || calm()) view.hidden = true;
		else {
			const out = grow(view, icon, 'close', at, screen);
			out.finished.then(
				() => {
					view.hidden = true;
					out.cancel();
					// O widget do mapa esteve escondido durante o movimento: só agora pode receber o foco. No Safari, um clique
					// não dá o foco à barra, dá-o ao que está à volta dela.
					if (document.activeElement?.contains(bar)) icon.focus({ preventScroll: true });
				},
				() => {}
			);
		}
		if (!quick) icon.focus({ preventScroll: true });
		return true;
	};

	const step = backStep(() => goHome());
	$$('[data-ph-open]', dialog).forEach((b) => b.addEventListener('click', () => open(b)));
	$$('[data-ph-go]', dialog).forEach((b) =>
		b.addEventListener('click', () => {
			const to = b.dataset.phGo!;
			if (to === 'home') void closeApp(dialog);
			else if (to === 'web') void phoneToWeb();
			else phoneTo(to as Place, jump);
		})
	);
	const leave = () => {
		if (!goHome()) void closeApp(dialog);
	};
	// A barra de baixo carrega-se ou puxa-se para cima.
	let from: number | null = null;
	let pulled = 0;
	bar.addEventListener('click', (e) => {
		// O clique que o navegador junta ao fim de um puxão não conta.
		if (e.timeStamp - pulled > 80) leave();
	});
	bar.addEventListener('pointerdown', (e) => {
		from = e.clientY;
		bar.setPointerCapture(e.pointerId);
	});
	bar.addEventListener('pointerup', (e) => {
		if (from !== null && from - e.clientY > 24) {
			pulled = e.timeStamp;
			leave();
		}
		from = null;
	});
	$('[data-device-back]', dialog).addEventListener('click', () => void closeApp(dialog));
	// No ecrã principal não há nada para rolar: a roda do rato volta à página.
	let turn = 0;
	dialog.addEventListener(
		'wheel',
		(e) => {
			if (current || dialog.classList.contains('flying')) return void (turn = 0);
			turn += Math.abs(e.deltaY);
			if (turn < 60) return;
			turn = 0;
			void closeApp(dialog);
		},
		{ passive: true }
	);
	// Esc: primeiro volta ao ecrã principal, depois fecha.
	dialog.addEventListener('back', (e) => {
		if (goHome()) e.preventDefault();
	});
	// A ilha abre-se por uns instantes para dizer quem está online.
	let talk = 0;
	onAppChange((id, state) => {
		if (id !== 'app-phone') return;
		clearTimeout(talk);
		status.classList.remove('talk');
		if (state !== 'open') return void goHome(true);
		paint();
		tone(null);
		talk = window.setTimeout(
			() => {
				status.classList.add('talk');
				talk = window.setTimeout(() => status.classList.remove('talk'), 2600);
			},
			calm() ? 300 : phone.matches ? 1650 : 1300
		);
	});
	paint();
}
