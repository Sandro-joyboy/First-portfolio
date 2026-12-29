// Janelas da página. Na secretária (com a história ligada) as apps saem da Dock e empilham-se sem tapar o menu;
// no telemóvel enchem o ecrã, como num iPhone; no resto dos casos são diálogos modais normais.
import { $, $$, backStep, box, phone } from '../shared/dom';
import { calm, lang } from '../shared/prefs';
import { lenis } from '../shared/smooth';
import { genie, lift, resize, spread, unfold } from './genie';
import { initHomeBars, midway, settle, zoom, type Rect } from './zoom';

export type AppState = 'open' | 'min' | 'closed';
/** O movimento de saída de uma janela: uma animação do CSS ou outra coisa que diga quando acaba. */
export type Move = { finished: Promise<unknown>; cancel: () => void };
type Listener = (id: string, state: AppState) => void;

const root = document.documentElement;
const locale = lang === 'pt' ? 'pt-PT' : 'en-GB';
const desk = $('[data-desk]');
const flow = $('[data-flow]');
const win = $('[data-win]');
const dock = $('[data-dock]');
const widgets = $('[data-widgets]');
const opener = new Map<HTMLDialogElement, HTMLElement | null>();
const leaving = new Map<HTMLDialogElement, Move | null>();
const listeners = new Set<Listener>();
/** Apps abertas na secretária, da mais funda para a da frente. */
const stack: HTMLDialogElement[] = [];
const modals = new Set<HTMLDialogElement>();
/** As apps com ícone na Dock. A Música não tem: sai do seu widget e volta para ele. */
const icons: Record<string, string> = { 'app-notes': 'notes', 'app-photos': 'photos', 'app-terminal': 'terminal' };

export const onAppChange = (fn: Listener) => listeners.add(fn);
/** Animação de saída própria de uma janela modal. */
const exits = new Map<string, (dialog: HTMLElement) => Move>();
export const onExit = (id: string, fn: (dialog: HTMLElement) => Move) => exits.set(id, fn);
/** O gesto de voltar do Android fecha a app da frente (nos modais, o navegador já o faz). */
const steps = new Map<HTMLDialogElement, ReturnType<typeof backStep>>();
/** Muda o sítio para onde o foco volta ao fechar. */
export const returnTo = (id: string, el: HTMLElement) => opener.set(document.getElementById(id) as HTMLDialogElement, el);
export const dockIcon = (app: string) => $(`[data-app="${app}"]`, dock);
const live = new Set<string>();
const tell = (id: string, state: AppState) => {
	if (state === 'open') live.add(id);
	else live.delete(id);
	listeners.forEach((fn) => fn(id, state));
};
const isSheet = (d?: HTMLElement) => !!d?.classList.contains('sheet');
const onDesk = (d: HTMLElement) => d.parentElement === desk && root.classList.contains('story');

/** Só a janela da frente recebe o teclado; o que ela tapa fica fora de alcance. */
let paused = false;
let held = false;
const arrange = () => {
	const front = stack.at(-1);
	const whole = phone.matches && !!front;
	const covers = whole || isSheet(front) || !!front?.classList.contains('full');
	stack.forEach((d) => {
		d.style.zIndex = String(10 + stack.indexOf(d));
		d.inert = d !== front;
	});
	win.inert = stack.length > 0;
	flow.inert = covers;
	desk.classList.toggle('covered', covers);
	root.classList.toggle('in-app', whole);
	dispatchEvent(new CustomEvent('wall:covered', { detail: { by: 'app', on: whole } }));
	dock.inert = covers || held;
	widgets.inert = held;
	// Com um widget em grande, um modal ou um projeto aberto (e com qualquer app no telemóvel), a página espera.
	const wait = whole || isSheet(front) || modals.size > 0 || held;
	if (wait && !paused) lenis.stop();
	else if (!wait && paused) lenis.start();
	paused = wait;
};
phone.addEventListener('change', arrange);
/** Um projeto ocupa a secretária: a página não rola e os widgets e a Dock ficam fora de alcance. */
export const holdPage = (on: boolean) => {
	held = on;
	arrange();
};

/** No Terminal escreve-se logo; com o dedo não, para o teclado do telemóvel não saltar sozinho. */
const focusIn = (dialog: HTMLElement) => {
	const field = matchMedia('(pointer: fine)').matches ? dialog.querySelector<HTMLElement>('#term-in') : null;
	(field ?? dialog).focus({ preventScroll: true });
};
const giveBack = (dialog: HTMLDialogElement, modal = false) => {
	const active = document.activeElement;
	if (!modal && active && active !== document.body && !dialog.contains(active)) return;
	const from = opener.get(dialog);
	const next = from?.isConnected && !from.closest('[inert]') && from.checkVisibility({ visibilityProperty: true } as CheckVisibilityOptions) ? from : icons[dialog.id] ? dockIcon(icons[dialog.id]) : null;
	next?.focus({ preventScroll: true });
};
/** O widget de onde o painel (ou a Música) cresce. */
const widgetOf = (dialog: HTMLElement) => widgets.querySelector(`[data-sheet="${dialog.id.replace('sheet-', '')}"], [data-app="${dialog.id.replace('app-', '')}"]`)?.closest<HTMLElement>('.widget') ?? null;
/** Um widget que passa a painel, e volta. O mapa trata do seu próprio movimento (map.ts). */
const panel = (dialog: HTMLElement, way: 'open' | 'close') => {
	const tile = widgetOf(dialog);
	if (phone.matches && dialog.id !== 'sheet-map') return spread(dialog, tile, way);
	return unfold(dialog, tile && box(tile), way);
};
/** De onde a janela sai: o ícone na Dock ou, na Música, o widget. */
const sourceOf = (dialog: HTMLElement) => (icons[dialog.id] ? dockIcon(icons[dialog.id]) : widgetOf(dialog)!);
/** O movimento de uma janela da secretária, entre o seu lugar e o sítio de onde saiu. */
const fly = (dialog: HTMLElement, way: 'open' | 'close', from?: Rect) => {
	if (isSheet(dialog)) return panel(dialog, way);
	const source = sourceOf(dialog);
	if (phone.matches) return zoom(dialog, source, way, from);
	return icons[dialog.id] ? genie(dialog, source, way === 'open' ? 'out' : 'in') : lift(dialog, source, way);
};

export function openApp(id: string, from?: HTMLElement | null) {
	const dialog = document.getElementById(id) as HTMLDialogElement | null;
	if (!dialog) return;
	const back = leaving.get(dialog);
	if (dialog.open && !leaving.has(dialog)) {
		// Já está aberta: passa para a frente.
		const i = stack.indexOf(dialog);
		if (i >= 0) stack.push(...stack.splice(i, 1));
		arrange();
		return focusIn(dialog);
	}
	leaving.delete(dialog);
	// Ainda ia a caminho do ícone: volta para trás a partir de onde está.
	const at = back && phone.matches && !isSheet(dialog) ? midway(dialog, sourceOf(dialog)) : undefined;
	back?.cancel();
	opener.set(dialog, from ?? (document.activeElement as HTMLElement));
	if (onDesk(dialog)) {
		if (!dialog.open) dialog.show();
		stack.push(dialog);
		arrange();
		if (!steps.has(dialog)) steps.set(dialog, backStep(() => void closeApp(dialog)));
		steps.get(dialog)!.wait();
		if (!calm()) void fly(dialog, 'open', at).finished.then((a) => a.cancel(), () => {});
	} else {
		if (!dialog.open) dialog.showModal();
		dispatchEvent(new Event('toplayer'));
		modals.add(dialog);
		arrange();
	}
	focusIn(dialog);
	tell(id, 'open');
}

/** `from`: onde a app foi largada, quando se fecha puxando a barra de baixo. */
export async function closeApp(dialog: HTMLDialogElement, state: AppState = 'closed', from?: Rect) {
	if (!dialog.open || leaving.has(dialog)) return;
	const floating = stack.includes(dialog);
	if (floating) stack.splice(stack.indexOf(dialog), 1);
	modals.delete(dialog);
	steps.get(dialog)?.rest();
	arrange();
	let move: Move | null = null;
	if (!calm()) {
		dialog.getAnimations().forEach((a) => a.cancel());
		if (!floating) move = exits.get(dialog.id)?.(dialog) ?? dialog.animate({ opacity: 0, transform: 'translateY(10px) scale(.96)' }, { duration: 200, easing: 'ease-in', fill: 'forwards' });
		else move = fly(dialog, 'close', from);
	}
	leaving.set(dialog, move);
	dialog.classList.add('closing');
	tell(dialog.id, state);
	if (floating) giveBack(dialog);
	await move?.finished.catch(() => {});
	dialog.classList.remove('closing');
	// Voltou a abrir-se a meio do caminho.
	if (!leaving.has(dialog) || leaving.get(dialog) !== move) return;
	leaving.delete(dialog);
	setFull(dialog, false);
	dialog.close();
	move?.cancel();
	if (floating && !isSheet(dialog)) settle(dialog, !stack.length);
	// Com um modal aberto, o resto da página não pode receber o foco: só depois de fechar.
	if (!floating) giveBack(dialog, true);
}
export const closeAll = (state: AppState = 'closed') => $$<HTMLDialogElement>('dialog[open]').forEach((d) => void closeApp(d, state));
export const appOpen = () => stack.length > 0;

/** Botão verde: a janela ocupa o ecrã todo, e volta. */
function setFull(dialog: HTMLElement, on: boolean) {
	dialog.classList.toggle('full', on);
	$('[data-light="full"]', dialog)?.setAttribute('aria-pressed', String(on));
}
function toggleFull(dialog: HTMLDialogElement) {
	const from = box(dialog);
	setFull(dialog, !dialog.classList.contains('full'));
	arrange();
	if (!calm()) resize(dialog, from);
}

export function initDialogs() {
	/** Recua um passo dentro da janela; se não houver para onde, fecha-a. */
	const leave = (dialog: HTMLDialogElement) => {
		if (dialog.dataset.back && !dialog.dispatchEvent(new CustomEvent('back', { cancelable: true }))) return;
		void closeApp(dialog);
	};
	$$<HTMLDialogElement>('dialog').forEach((dialog) => {
		// O navegador pede para fechar um modal (o gesto de voltar do Android, por exemplo).
		dialog.addEventListener('cancel', (e) => {
			if (e.target !== dialog) return;
			e.preventDefault();
			leave(dialog);
		});
		// Também o pode fechar sem perguntar, se a página já o travou algumas vezes.
		dialog.addEventListener('close', () => {
			if (!live.has(dialog.id)) return;
			modals.delete(dialog);
			arrange();
			tell(dialog.id, 'closed');
		});
		// Clicar fora de um modal fecha-o.
		dialog.addEventListener('pointerdown', (e) => {
			if (e.target !== dialog || !dialog.matches(':modal')) return;
			const r = box(dialog);
			if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) void closeApp(dialog);
		});
		dialog.addEventListener('click', (e) => {
			const button = (e.target as Element).closest<HTMLElement>('[data-close], [data-light]');
			if (!button) return;
			if (button.dataset.light === 'full') toggleFull(dialog);
			else void closeApp(dialog, button.dataset.light === 'min' ? 'min' : 'closed');
		});
		$('[data-bar]', dialog)?.addEventListener('dblclick', (e) => {
			if (!(e.target as Element).closest('button, a, input')) toggleFull(dialog);
		});
	});
	// Esc trata-se aqui e não no navegador, que só deixa travar um modal duas vezes.
	document.addEventListener('keydown', (e) => {
		if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('#cc:popover-open, .island.open')) return;
		const front = [...modals].at(-1) ?? stack.at(-1);
		if (!front) return;
		e.preventDefault();
		leave(front);
	});
	initHomeBars((app, from) => void closeApp(app, 'closed', from));
}

/* ---------- Notas ---------- */
export function initNotes() {
	const app = $('#app-notes');
	const today = $('[data-today]', app);
	const list = $('[data-notes]', app);
	const body = $('.notes-body', app);
	const colors = ['pink', 'blue', 'yellow', 'green'];
	onAppChange((id, state) => {
		if (id === 'app-notes' && state === 'open') today.textContent = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(new Date());
	});
	$('[data-note-add]', app).addEventListener('click', () => {
		const note = document.createElement('li');
		note.className = `sticky fresh c-${colors[list.children.length % 4]}`;
		note.setAttribute('contenteditable', 'plaintext-only');
		if (!note.isContentEditable) note.setAttribute('contenteditable', 'true');
		note.setAttribute('role', 'textbox');
		note.setAttribute('aria-multiline', 'true');
		note.setAttribute('aria-label', list.dataset.placeholder!);
		note.dataset.placeholder = list.dataset.placeholder!;
		list.append(note);
		note.focus({ preventScroll: true });
		body.scrollTo({ top: body.scrollHeight, behavior: calm() ? 'auto' : 'smooth' });
	});
}

/** Deslizar com o dedo para o lado: passa ao anterior ou ao seguinte. */
export function swipe(el: HTMLElement, step: (d: number) => void) {
	let x = 0;
	let y = 0;
	el.addEventListener(
		'touchstart',
		(e) => {
			x = e.touches[0].clientX;
			y = e.touches[0].clientY;
		},
		{ passive: true }
	);
	el.addEventListener('touchend', (e) => {
		const dx = e.changedTouches[0].clientX - x;
		const dy = e.changedTouches[0].clientY - y;
		if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
	});
}
