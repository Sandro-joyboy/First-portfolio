// Widgets abertos em grande: a linha do tempo da experiência e as conquistas. O mapa está em map.ts.
import { $, $$, backStep, focusSoon, phone } from '../shared/dom';
import { calm } from '../shared/prefs';
import { onAppChange, swipe } from './apps';

/* ---------- Experiência ---------- */
export function initTimeline() {
	const sheet = $('#sheet-exp');
	const buttons = $$<HTMLButtonElement>('[data-go]', sheet);
	const details = $$('[data-detail]', sheet);
	const [prev, next] = $$<HTMLButtonElement>('[data-step]', sheet);
	let at = 0;
	const go = (i: number) => {
		const to = Math.min(buttons.length - 1, Math.max(0, i));
		if (to === at) return;
		at = to;
		sheet.style.setProperty('--at', String(at));
		buttons.forEach((b, k) => {
			b.parentElement!.classList.toggle('on', k === at);
			b.parentElement!.classList.toggle('past', k < at);
			if (k === at) b.setAttribute('aria-current', 'step');
			else b.removeAttribute('aria-current');
		});
		details.forEach((d, k) => d.classList.toggle('on', k === at));
		prev.disabled = at === 0;
		next.disabled = at === buttons.length - 1;
		// O botão que se desligou não pode ficar com o foco.
		if (document.activeElement === document.body || (document.activeElement as HTMLButtonElement)?.disabled) (at === 0 ? next : prev).focus({ preventScroll: true });
	};
	[prev, next].forEach((b) => b.addEventListener('click', () => go(at + Number(b.dataset.step))));
	buttons.forEach((b, i) => b.addEventListener('click', () => go(i)));
	sheet.addEventListener('keydown', (e) => {
		if (e.key === 'ArrowRight') go(at + 1);
		if (e.key === 'ArrowLeft') go(at - 1);
	});
	swipe($('.time', sheet), (d) => go(at + d));
	// A roda do rato (ou o trackpad) também anda na linha do tempo.
	let sum = 0;
	let quiet = 0;
	sheet.addEventListener(
		'wheel',
		(e) => {
			if (sheet.scrollHeight > sheet.clientHeight + 4 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) return;
			if (e.timeStamp - quiet < 520) return;
			sum += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
			if (Math.abs(sum) < 60) return;
			go(at + Math.sign(sum));
			sum = 0;
			quiet = e.timeStamp;
		},
		{ passive: true }
	);
}

/* ---------- Conquistas e formação ---------- */
export function initAwards() {
	const sheet = $<HTMLDialogElement>('#sheet-awards');
	const picks = $$<HTMLButtonElement>('[data-award]', sheet);
	const views = $$('[data-award-view]', sheet);
	const side = $('.awards-side', sheet);
	const main = $('[data-awards-main]', sheet);
	const back = $<HTMLButtonElement>('[data-award-back]', main);
	let at = 0;
	const pick = (i: number) => {
		at = i;
		// No telemóvel são linhas que abrem uma página; no computador, uma escolha entre várias.
		picks.forEach((x, k) => (phone.matches ? x.removeAttribute('aria-pressed') : x.setAttribute('aria-pressed', String(k === i))));
		views.forEach((v, k) => v.classList.toggle('on', k === i));
	};
	addEventListener('award:pick', (e) => pick((e as CustomEvent<number>).detail));

	/* No telemóvel, a lista é uma página e cada conquista é outra, que entra pela direita. */
	let deep = false;
	const paint = () => {
		sheet.classList.toggle('deep', deep);
		side.inert = phone.matches && deep;
		main.inert = phone.matches && !deep;
	};
	const go = (on: boolean) => {
		if (deep === on) return;
		deep = on;
		if (on) step.wait();
		else step.rest();
		paint();
		if (phone.matches) focusSoon(on ? back : picks[at]);
	};
	picks.forEach((b, i) =>
		b.addEventListener('click', () => {
			pick(i);
			if (phone.matches) go(true);
			// Num ecrã estreito, a placa fica por baixo da lista.
			else if (sheet.scrollHeight > sheet.clientHeight + 4) views[i].scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest' });
		})
	);
	back.addEventListener('click', () => go(false));
	sheet.dataset.back = 'true';
	sheet.addEventListener('back', (e) => {
		if (!phone.matches || !deep) return;
		e.preventDefault();
		go(false);
	});
	const step = backStep(() => go(false));
	const reset = () => {
		deep = false;
		step.rest();
		pick(at);
		paint();
	};
	onAppChange((id, state) => {
		if (id !== 'sheet-awards') return;
		if (state === 'open') reset();
		else step.rest();
	});
	phone.addEventListener('change', reset);
	reset();

	// Deslizar para a direita também volta à lista (com o rato, só a partir da margem: no resto escolhe-se texto).
	let drag: { id: number; x: number; y: number; at: number; t: number; speed: number } | null = null;
	const pull = (dx: number | null) => {
		sheet.classList.toggle('dragging', dx !== null);
		const p = dx === null ? 0 : Math.min(1, Math.max(0, dx / main.offsetWidth));
		main.style.translate = dx === null ? '' : `${p * 100}% 0`;
		side.style.translate = dx === null ? '' : `${(p - 1) * 30}% 0`;
		sheet.style.setProperty('--shade', dx === null ? '' : String(1 - p));
	};
	main.addEventListener('pointerdown', (e) => {
		if (!deep || !phone.matches || e.button || drag || (e.pointerType === 'mouse' && e.clientX > 28)) return;
		drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.clientX, t: e.timeStamp, speed: 0 };
	});
	main.addEventListener('pointermove', (e) => {
		if (!drag || e.pointerId !== drag.id) return;
		const dx = e.clientX - drag.x;
		if (!sheet.classList.contains('dragging')) {
			const dy = Math.abs(e.clientY - drag.y);
			if (dy > 10 && dy > dx) return void (drag = null);
			if (dx < 8 || dx < dy) return;
			main.setPointerCapture(e.pointerId);
		}
		const dt = e.timeStamp - drag.t;
		if (dt > 0) drag.speed = drag.speed * 0.4 + ((e.clientX - drag.at) / dt) * 0.6;
		drag.at = e.clientX;
		drag.t = e.timeStamp;
		pull(dx);
	});
	const drop = (e: PointerEvent) => {
		if (!drag || e.pointerId !== drag.id) return;
		const { x, t, speed } = drag;
		const dx = e.clientX - x;
		drag = null;
		if (!sheet.classList.contains('dragging')) return;
		// A transição parte de onde o dedo largou a página.
		void main.offsetWidth;
		pull(null);
		if (e.type === 'pointerup' && (dx > main.offsetWidth * 0.35 || (speed > 0.4 && e.timeStamp - t < 90))) go(false);
	};
	main.addEventListener('pointerup', drop);
	main.addEventListener('pointercancel', drop);
}
