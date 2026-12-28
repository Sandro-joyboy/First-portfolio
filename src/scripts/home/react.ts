// Reações às mensagens: manter premida uma bolha (ou usar o botão, com o teclado) abre a barra.
import { $, $$, box, center } from '../shared/dom';
import { calm } from '../shared/prefs';

const HOLD = 430;

export function initReactions(section: HTMLElement, thread: HTMLElement, button: () => HTMLElement) {
	const bar = $('[data-reactions]', section);
	const talk = $('[data-talk]', section);
	const options = $$<HTMLButtonElement>('[data-reaction]', bar);
	let target: HTMLElement | null = null;
	let opener: HTMLElement | null = null;
	let leaving: Animation | null = null;

	const given = (bubble: HTMLElement) => $('.badge', bubble) as HTMLElement | null;
	const release = (bubble: HTMLElement | null) => bubble?.classList.remove('held');

	const close = (back = false) => {
		if (!target) return;
		release(target);
		target = null;
		if (back) opener?.focus({ preventScroll: true });
		if (calm()) return void (bar.hidden = true);
		const out = (leaving = bar.animate({ opacity: [1, 0], scale: [1, 0.6] }, { duration: 170, easing: 'ease-in', fill: 'forwards' }));
		out.finished.then(
			() => {
				if (leaving !== out) return;
				bar.hidden = true;
				out.cancel();
				leaving = null;
			},
			() => {}
		);
	};

	const open = (bubble: HTMLElement, from: HTMLElement | null = null) => {
		if (target === bubble) return;
		release(target);
		leaving?.cancel();
		leaving = null;
		target = bubble;
		opener = from;
		bubble.classList.add('held');
		bar.hidden = false;
		const mine = bubble.classList.contains('me');
		const area = box(section);
		const r = box(bubble);
		const w = bar.offsetWidth;
		const h = bar.offsetHeight;
		// Por cima da bolha; por baixo quando não há espaço entre ela e o menu.
		const below = r.top - h - 10 < 76;
		const left = Math.max(8, Math.min(area.width - w - 8, mine ? r.right - area.left - w + 6 : r.left - area.left - 6));
		bar.style.left = `${left}px`;
		bar.style.top = `${(below ? r.bottom + 10 : r.top - h - 10) - area.top}px`;
		bar.style.transformOrigin = `${mine ? 'calc(100% - 28px)' : '28px'} ${below ? '0' : '100%'}`;
		const now = given(bubble)?.dataset.kind;
		options.forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.reaction === now)));
		if (!calm()) {
			bar.animate([{ opacity: 0, scale: 0.55 }, { opacity: 1, offset: 0.4 }, { opacity: 1, scale: 1 }], { duration: 340, easing: 'cubic-bezier(.25,1.35,.45,1)' });
			options.forEach((o, i) => $('svg', o).animate([{ scale: 0 }, { scale: 1 }], { duration: 300, delay: 60 + i * 38, easing: 'cubic-bezier(.25,1.6,.45,1)', fill: 'backwards' }));
		}
		if (from) options[0].focus({ preventScroll: true });
	};

	/** A reação sai da barra e pousa no canto da bolha, em arco. */
	const pick = (option: HTMLButtonElement) => {
		if (!target) return;
		const bubble = target;
		const kind = option.dataset.reaction!;
		const old = given(bubble);
		const from = center(box(option));
		close(!!opener);
		if (old) {
			const same = old.dataset.kind === kind;
			if (calm()) old.remove();
			else {
				old.removeAttribute('data-kind');
				old.animate({ scale: [1, 0], opacity: [1, 0] }, { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished.then(() => old.remove());
			}
			old.classList.remove('badge');
			old.classList.add('badge-old');
			if (same) return;
		}
		const badge = document.createElement('span');
		badge.className = 'badge';
		badge.dataset.kind = kind;
		badge.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke-linejoin="round" aria-hidden="true">${$('svg', option).innerHTML}</svg><span class="sr-only">${bar.dataset.given}: ${option.getAttribute('aria-label')}</span>`;
		bubble.append(badge);
		if (calm()) return;
		const to = center(box(badge));
		const dx = from.x - to.x;
		const dy = from.y - to.y;
		const frames = Array.from({ length: 25 }, (_, i) => {
			const p = i / 24;
			const x = 1 - (1 - p) ** 2 * Math.cos(p * 5.6);
			const lift = Math.sin(Math.min(1, p * 1.5) * Math.PI) * -26;
			return { transform: `translate(${dx * (1 - x)}px, ${dy * (1 - p) ** 2 + lift}px) scale(${1 + Math.sin(p * Math.PI) * 0.16})` };
		});
		badge.animate(frames, { duration: 620, easing: 'cubic-bezier(.3,.1,.5,1)' });
	};
	options.forEach((o) => o.addEventListener('click', () => pick(o)));

	/* ---------- Manter premido ---------- */
	let press: { bubble: HTMLElement; x: number; y: number; timer: number } | null = null;
	let swallow = false;
	const cancel = () => {
		if (!press) return;
		clearTimeout(press.timer);
		if (press.bubble !== target) release(press.bubble);
		press = null;
		section.classList.remove('pressing');
	};
	thread.addEventListener('pointerdown', (e) => {
		if (e.button !== 0 || (e.target as Element).closest('.react')) return;
		const bubble = (e.target as Element).closest<HTMLElement>('.bubble:not(.typing)');
		if (!bubble) return;
		swallow = false;
		press = {
			bubble,
			x: e.clientX,
			y: e.clientY,
			timer: window.setTimeout(() => {
				swallow = true;
				getSelection()?.removeAllRanges();
				open(bubble);
			}, HOLD),
		};
		section.classList.toggle('pressing', e.pointerType !== 'mouse');
		setTimeout(() => press?.bubble === bubble && bubble.classList.add('held'), 170);
	});
	addEventListener('pointermove', (e) => press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8 && cancel(), { passive: true });
	addEventListener('pointerup', cancel);
	addEventListener('pointercancel', cancel);
	// Quem manteve premido uma ligação quer reagir, não abrir a ligação.
	thread.addEventListener('click', (e) => {
		if (!swallow) return;
		swallow = false;
		e.preventDefault();
		e.stopPropagation();
	}, true);
	thread.addEventListener('dragstart', (e) => e.preventDefault());
	thread.addEventListener('contextmenu', (e) => section.classList.contains('pressing') && e.preventDefault());

	/* ---------- Fechar ---------- */
	document.addEventListener('pointerdown', (e) => target && !bar.contains(e.target as Node) && close(), true);
	document.addEventListener('keydown', (e) => {
		if (!target) return;
		if (e.key === 'Escape') {
			e.preventDefault();
			return close(true);
		}
		const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
		const at = options.indexOf(document.activeElement as HTMLButtonElement);
		if (!step || at < 0) return;
		e.preventDefault();
		options[(at + step + options.length) % options.length].focus();
	});
	talk.addEventListener('scroll', () => close(), { passive: true });
	addEventListener('wheel', () => close(), { passive: true });
	addEventListener('resize', () => close());

	/** Põe numa bolha o botão de reagir (só se vê com o teclado). */
	const dress = (bubble: HTMLElement) => {
		if ($('.react', bubble)) return;
		const b = button();
		b.addEventListener('click', () => open(bubble, b));
		bubble.append(b);
	};
	$$(':scope > .bubble', thread).forEach(dress);
	return { dress, close: () => close() };
}
