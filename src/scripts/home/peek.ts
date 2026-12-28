// Pré-visualização rápida: com o rato (ou o foco) num projeto, a barra de espaço mostra a capa em grande.
import { $, $$, box } from '../shared/dom';
import { calm } from '../shared/prefs';
import { closeApp, onAppChange, onExit, openApp, returnTo, swipe } from './apps';
import { isOpen } from './project';

export function initPeek() {
	const dialog = $<HTMLDialogElement>('#peek');
	const title = $('[data-peek-title]', dialog);
	const sum = $('[data-peek-sum]', dialog);
	const link = $<HTMLAnchorElement>('[data-peek-open]', dialog);
	const pic = $('[data-peek-pic]', dialog);
	const list = () => $$('[data-grid] .card-item').filter((li) => !li.hidden);
	let hovered: HTMLElement | null = null;
	// Verdadeiro quando foi o rato o último a apontar para um projeto (e não o teclado).
	let aiming = false;
	let shown: HTMLElement | null = null;

	const show = (li: HTMLElement) => {
		shown = li;
		title.textContent = $('.card-text b', li).textContent;
		sum.textContent = $('.card-sum', li).textContent;
		link.href = $<HTMLAnchorElement>('.card', li).href;
		const small = $<HTMLImageElement>('.card-pic img', li);
		const img = new Image();
		img.alt = '';
		img.sizes = '(max-width: 1100px) 88vw, 960px';
		img.srcset = li.dataset.srcset!;
		img.src = li.dataset.src!;
		// Enquanto a grande não chega, vê-se a pequena.
		pic.style.backgroundImage = small.currentSrc ? `url("${small.currentSrc}")` : $('.card-pic', li).style.backgroundImage;
		pic.replaceChildren(img);
	};
	/** Posição e escala que põem a pré-visualização exatamente sobre a capa do cartão. */
	const overCard = (li: HTMLElement) => {
		const from = box($('.card-cover', li));
		const to = box(dialog);
		return `translate(${from.left + from.width / 2 - to.left - to.width / 2}px, ${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${from.width / to.width})`;
	};
	const open = (li: HTMLElement) => {
		show(li);
		openApp('peek', $('.card', li));
		if (calm()) return;
		dialog.animate([{ transform: overCard(li), opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.25,1.1,.4,1)' });
	};
	// Ao fechar, volta para dentro do cartão que estava a mostrar.
	onExit('peek', () => dialog.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.55 }, { transform: shown ? overCard(shown) : 'scale(.96)', opacity: 0 }], { duration: 280, easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards' }));
	const step = (d: number) => {
		const all = list();
		const next = all[(all.indexOf(shown!) + d + all.length) % all.length];
		show(next);
		returnTo('peek', $('.card', next));
		if (!calm()) pic.animate([{ opacity: 0.2, transform: `translateX(${d * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.9,.3,1)' });
	};

	const grid = $('[data-grid]');
	grid.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse') return;
		hovered = (e.target as Element).closest<HTMLElement>('.card-item');
		aiming = !!hovered;
	});
	grid.addEventListener('pointerleave', () => (hovered = null));
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Tab') aiming = false;
		if (e.key !== ' ' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || isOpen()) return;
		const active = document.activeElement;
		if (dialog.open) {
			// Dentro da pré-visualização, o espaço fecha (a não ser que esteja num botão).
			if (active?.closest('button, a')) return;
			e.preventDefault();
			return void closeApp(dialog);
		}
		if (active?.closest('input, textarea, [contenteditable]') || document.querySelector('dialog[open]')) return;
		const pointed = aiming ? hovered : null;
		// Num botão escolhido com o teclado, o espaço carrega no botão.
		if (!pointed && active?.closest('button')) return;
		const li = pointed ?? active?.closest<HTMLElement>('.card-item') ?? hovered;
		if (!li || li.hidden) return;
		e.preventDefault();
		open(li);
	});
	$$('[data-peek-step]', dialog).forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.peekStep))));
	dialog.addEventListener('keydown', (e) => {
		if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1);
		else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1);
		else return;
		e.preventDefault();
	});
	swipe(dialog, step);
	onAppChange((id, state) => {
		if (id === 'peek' && state !== 'open') shown = null;
	});
}
