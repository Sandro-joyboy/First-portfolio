// Projetos dentro da janela "Trabalho": cada um abre num separador, com a capa a voar do cartão para a página.
// O conteúdo vem do endereço próprio do projeto (/trabalho/<slug>/), que também funciona sozinho.
import { $, $$, box, phone } from '../shared/dom';
import { getPage } from '../shared/lang';
import { calm } from '../shared/prefs';
import { gsap } from '../shared/smooth';
import { openTalk, type Talk } from '../shared/talk';
import { closeAll, holdPage } from './apps';
import { flat, initSwipe, lead, lift, others, place, put, type Leaf } from './deck';
import { hold, revealCard } from './story';

type Tab = {
	slug: string;
	href: string;
	card: HTMLElement;
	chip: HTMLElement;
	/** A vista inteira (com a barra de cima do telemóvel) e, lá dentro, o artigo que rola. */
	page: HTMLElement;
	view: HTMLElement;
	talk: Talk | null;
	/** O cartão deste projeto na pilha do telemóvel. */
	leaf: Leaf;
	/** Título da página, quando ela chega. */
	title: string;
};
type Rect = { left: number; top: number; width: number; height: number };

const root = document.documentElement;
const stage = $('.stage');
const desk = $('[data-desk]');
const flow = $('[data-flow]');
const win = $('[data-win]');
const list = $('[data-grid-viewport]');
const layer = $('[data-case]');
const strip = $('[data-tabs]');
const all = $<HTMLButtonElement>('[data-tab-all]');
const dock = $('[data-dock]');
const menu = $('[data-menu]');
const widgets = $$('[data-widgets] .widget');
const cards = $$('[data-grid] .card-item');
const folio = $('[data-leaf]');
const pageTpl = $<HTMLTemplateElement>('[data-page-tpl]');
const tabTpl = $<HTMLTemplateElement>('[data-tab-tpl]');
const langs = $$<HTMLAnchorElement>('.lang a, .cc a[hreflang]');

const homePath = new URL($<HTMLAnchorElement>('[data-home]').href).pathname;
const homeTitle = document.title;
const homeLangs = langs.map((a) => a.getAttribute('href')!);

const tabs: Tab[] = [];
/** O projeto que está à vista (null quando se vê a lista). */
let current: Tab | null = null;
/** A janela está guardada na Dock com o projeto lá dentro. */
let tucked = false;
/** No telemóvel: a lista e os projetos estão à vista como uma pilha de cartões. */
let deck = false;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hrefOf = (li: HTMLElement) => $<HTMLAnchorElement>('.card', li).pathname;
const cardFor = (path: string) => cards.find((li) => hrefOf(li) === path) ?? null;
export const cardOf = (slug: string) => cards.find((li) => li.dataset.slug === slug) ?? null;
export const isOpen = () => !!current;
export const isTucked = () => tucked;
/** Os projetos só abrem aqui com a secretária já montada; de resto, a ligação segue para a página. */
export const canOpen = () => root.classList.contains('story') && desk.classList.contains('live') && !calm();

/* ---------- Medidas: a janela na secretária e em grande ---------- */
// win: tamanho da janela; out: widgets e Dock fora do ecrã; fly: capa no cartão (0) ou na página (1).
const s = { win: 0, out: 0, fly: 1 };
let home: Rect;
let large: Rect;
let drop = 0;
let rows: DOMRect[] = [];
let above = false;

const undress = () => {
	for (const key of ['left', 'top', 'width', 'height', 'borderRadius', 'minHeight'] as const) win.style[key] = '';
	for (const el of [flow, dock, ...widgets]) el.style.translate = '';
	list.removeAttribute('style');
	win.style.removeProperty('--case-w');
	win.style.removeProperty('--case-h');
	win.style.removeProperty('--case-y');
};
const look = () => {
	undress();
	const r = box(win);
	const W = stage.clientWidth;
	const H = stage.clientHeight;
	home = { left: r.left, top: r.top, width: r.width, height: r.height };
	large = phone.matches ? { left: 0, top: Math.min(0, r.top), width: W, height: H } : { left: 12, top: 72, width: W - 24, height: H - 84 };
	rows = widgets.map(box);
	above = rows[0].width > 0 && rows[0].bottom < r.top + 4;
	drop = Math.max(H - box(dock).top + 14, large.top + large.height - r.bottom);
};
/** Põe a janela, os widgets e a Dock no ponto em que a animação vai. */
const dress = () => {
	const { win: p, out: q } = s;
	if (phone.matches) {
		// No telemóvel, os widgets e a janela sobem juntos até a janela tapar o ecrã.
		const r = 28 * (1 - p);
		flow.style.translate = `0 ${-Math.max(0, home.top) * p}px`;
		win.style.borderRadius = `${r}px ${r}px 0 0`;
		win.style.minHeight = '100lvh';
		win.style.setProperty('--case-y', `${Math.max(0, -home.top)}px`);
		win.style.setProperty('--case-h', `${large.height}px`);
		// Na pilha, a lista sai do fluxo: a janela guarda a altura que tinha.
		win.style.height = deck ? `${home.height}px` : '';
	} else {
		win.style.left = `${mix(home.left, large.left, p)}px`;
		win.style.top = `${mix(home.top, large.top, p)}px`;
		win.style.width = `${mix(home.width, large.width, p)}px`;
		win.style.height = `${mix(home.height, large.height, p)}px`;
		win.style.setProperty('--case-w', `${large.width}px`);
		win.style.setProperty('--case-h', `${large.height - 52}px`);
		// A lista mantém o tamanho da secretária, para os cartões não mudarem de fila pelo caminho.
		list.style.cssText = `grid-area:auto;position:absolute;left:205px;top:52px;width:${home.width - 205}px;height:${home.height - 52}px`;
		const dl = (large.left - home.left) * q;
		const dr = (large.left + large.width - home.left - home.width) * q;
		widgets.forEach((el, i) => (el.style.translate = above ? `0 ${-(rows[i].bottom + 24) * q}px` : `${el.dataset.side === 'left' ? dl : dr}px 0`));
	}
	dock.style.translate = `0 ${drop * q}px`;
	flight?.move();
	if (deck) leaves().forEach((leaf) => put(leaf, large.height));
};

/* ---------- O voo da capa ---------- */
type Flight = { tab: Tab; move: () => void; end: () => void };
let flight: Flight | null = null;

/** Canto do artigo no ecrã, com a janela no ponto `p`. */
const origin = (p: number) =>
	phone.matches
		? { x: 0, y: mix(Math.max(0, home.top), 0, p) + 60 }
		: { x: mix(home.left + home.width / 2, large.left + large.width / 2, p) - large.width / 2, y: mix(home.top, large.top, p) + 52 };
/** Lugar da capa do cartão quando a janela está na secretária. */
const seat = (li: HTMLElement): Rect | null => {
	const r = box($('.card-cover', li));
	if (li.hidden || !r.width) return null;
	const now = box(win);
	return { left: r.left + home.left - now.left, top: r.top + home.top - now.top, width: r.width, height: r.height };
};
function plan(tab: Tab, from: Rect): Flight {
	const cover = $('.pj-cover', tab.view);
	const pic = $('.pj-pic', cover);
	const width = cover.offsetWidth;
	const height = cover.offsetHeight;
	// O que a página corta da capa, por cima e por baixo: no cartão vê-se inteira.
	const spare = Math.max(0, pic.offsetHeight - height);
	const over = spare * Number(tab.card.dataset.focus);
	const under = spare - over;
	const k0 = from.width / width;
	const radius = parseFloat(getComputedStyle(cover).borderTopLeftRadius);
	const x0 = cover.offsetLeft;
	const y0 = cover.offsetTop;
	const there = origin(1);
	const scroll = tab.view.scrollTop;
	// Com a página já rolada, a capa parte do topo: vê-se sempre um bocado dela.
	const end = { x: there.x + x0, y: Math.max(there.y + y0 - scroll, there.y + 38 - height) };
	cover.classList.add('fly');
	tab.card.classList.add('lent');
	return {
		tab,
		move() {
			const f = s.fly;
			const o = origin(s.win);
			const k = mix(k0, 1, f);
			const x = mix(from.left, end.x, f) - o.x - x0;
			const y = mix(from.top + over * k0, end.y, f) - o.y - y0 + scroll;
			cover.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
			cover.style.clipPath = `inset(${-over * (1 - f)}px 0 ${-under * (1 - f)}px round ${mix(14 / k0, radius, f)}px)`;
		},
		end() {
			cover.classList.remove('fly');
			cover.style.transform = '';
			cover.style.clipPath = '';
			tab.card.classList.remove('lent');
			if (flight?.tab === tab) flight = null;
		},
	};
}

/* ---------- Movimento ---------- */
/** Mola sem ressalto, como a da janela do original. */
const spring = (t: number) => (1 - (1 + 7.4 * t) * Math.exp(-7.4 * t)) / (1 - 8.4 * Math.exp(-7.4));
let motion: gsap.core.Timeline | null = null;
let timers: number[] = [];
const later = (fn: () => void, ms: number) => void timers.push(window.setTimeout(fn, ms));
const halt = () => {
	motion?.kill();
	motion = null;
	timers.forEach(clearTimeout);
	timers = [];
};
const play = (to: { win: number; out: number; fly?: number }, done: () => void, more?: (t: gsap.core.Timeline) => void) => {
	motion?.kill();
	const { fly, ...rest } = to;
	motion = gsap.timeline({ onUpdate: dress, onComplete: done });
	motion.to(s, { ...rest, duration: 0.95, ease: spring }, 0);
	if (fly !== undefined) motion.to(s, { fly, duration: 0.7, ease: spring }, 0);
	more?.(motion);
};

/* ---------- Separadores ---------- */
function build(li: HTMLElement): Tab {
	const title = $('.card-text b', li).textContent!;
	const page = (pageTpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
	const chip = (tabTpl.content.cloneNode(true) as DocumentFragment).firstElementChild as HTMLElement;
	const view = $('.project', page);
	const small = $<HTMLImageElement>('.card-pic img', li);
	view.dataset.project = li.dataset.slug;
	view.setAttribute('aria-label', title);
	$('.case-name', page).textContent = title;
	$('.pj-cover', view).style.setProperty('--focus', li.dataset.focus!);
	// Enquanto a capa grande não chega, vê-se a do cartão.
	$('.pj-pic', view).style.backgroundImage = small.currentSrc ? `url("${small.currentSrc}")` : $('.card-pic', li).style.backgroundImage;
	$('.pj-head h2', view).textContent = title;
	$('.pj-sum', view).textContent = $('.card-sum', li).textContent;
	$('.tags', view).append($('.card .tag', li).cloneNode(true));
	const name = $('.tab-name', chip);
	const close = $('.tab-x', chip);
	name.textContent = title;
	close.setAttribute('aria-label', `${close.getAttribute('aria-label')} ${title}`);
	const tab: Tab = { slug: li.dataset.slug!, href: hrefOf(li), card: li, chip, page, view, talk: null, leaf: { el: page, ...flat }, title };
	name.addEventListener('click', () => void show(tab));
	close.addEventListener('click', () => shut(tab));
	const x = $('.case-x', page);
	x.setAttribute('aria-label', close.getAttribute('aria-label')!);
	x.addEventListener('click', () => (deck ? cut(tab) : shut(tab)));
	const tap = $('[data-leaf-tap]', page);
	tap.setAttribute('aria-label', title);
	tap.addEventListener('click', () => fromDeck(tab));
	$('[data-tab-count]', page).addEventListener('click', toDeck);
	void fill(tab);
	return tab;
}
/** Traz o resto do projeto: imagem grande, etiquetas, conversa e o projeto seguinte. */
async function fill(tab: Tab) {
	try {
		const doc = await getPage(tab.href);
		const real = document.importNode($('.project', doc), true);
		// Dentro da janela, os títulos descem um nível.
		$$('.pj-turn h2', real).forEach((h) => {
			const lower = document.createElement('h3');
			for (const { name, value } of [...h.attributes]) lower.setAttribute(name, value);
			lower.append(...h.childNodes);
			h.replaceWith(lower);
		});
		tab.title = doc.title;
		tab.view.style.cssText = real.style.cssText;
		const picture = $('.pj-pic picture', real);
		const img = $<HTMLImageElement>('img', picture);
		img.classList.add('late');
		const seen = () => img.classList.add('loaded');
		if (img.complete && img.naturalWidth) seen();
		else img.addEventListener('load', seen, { once: true });
		$('.pj-pic', tab.view).append(picture);
		$('.tags', tab.view).replaceChildren(...$('.tags', real).childNodes);
		$('.pj-body', tab.view).append($('.pj-talk', real), $('.pj-next', real));
		tab.talk = openTalk(tab.view);
		if (current === tab) {
			document.title = tab.title;
			if (!motion && !tucked) tab.talk.start();
		}
	} catch {
		if (current === tab) location.href = tab.href;
	}
}

const paint = () => {
	const on = current;
	win.classList.toggle('tabbed', tabs.length > 0);
	win.classList.toggle('cased', !!on);
	desk.classList.toggle('cased', (!!on || deck) && !tucked);
	menu.classList.toggle('tucked', (!!on || deck) && !tucked);
	dispatchEvent(new CustomEvent('wall:covered', { detail: { by: 'project', on: phone.matches && (!!on || deck) && !tucked } }));
	$('[data-tab-work]').classList.toggle('on', !on);
	all.hidden = !tabs.length;
	if (tabs.length) {
		strip.setAttribute('role', 'group');
		strip.setAttribute('aria-label', strip.dataset.label!);
	} else {
		strip.removeAttribute('role');
		strip.removeAttribute('aria-label');
	}
	if (on) all.removeAttribute('aria-current');
	else all.setAttribute('aria-current', 'true');
	tabs.forEach((tab) => {
		tab.chip.classList.toggle('on', tab === on);
		if (tab === on) $('.tab-name', tab.chip).setAttribute('aria-current', 'page');
		else $('.tab-name', tab.chip).removeAttribute('aria-current');
	});
	$$<HTMLButtonElement>('[data-tab-count]').forEach((b) => {
		// Ao fechar o último na pilha, o lugar do botão só desaparece no fim.
		if (!tabs.length && deck) return;
		b.hidden = !tabs.length;
		b.setAttribute('aria-label', `${b.dataset.label}: ${tabs.length}`);
		b.firstElementChild!.textContent = String(tabs.length);
	});
	// Título e ligações de idioma da página que está à vista.
	document.title = on ? on.title : homeTitle;
	langs.forEach((a, i) => (a.href = !on ? homeLangs[i] : a.hreflang === root.lang.slice(0, 2) ? on.href : on.card.dataset.alt!));
};
/** Endereço: abrir um projeto cria uma entrada no histórico; voltar à lista retira-a. */
let undoing = false;
const address = (tab: Tab | null) => {
	// Enquanto o navegador ainda está a voltar atrás, a entrada nova espera por ele (ver "popstate").
	if (undoing) return;
	const inside = !!history.state?.projeto;
	// Ao voltar, a página já está no sítio certo: o navegador não deve repor a rolagem antiga.
	if (tab && !inside) history.scrollRestoration = 'manual';
	if (tab) history[inside ? 'replaceState' : 'pushState']({ projeto: tab.slug }, '', tab.href);
	else if (inside) {
		undoing = true;
		history.back();
	}
};

const grow = (chip: HTMLElement, delay: number) => {
	const width = chip.offsetWidth;
	const move = chip.animate(
		[
			{ width: '0px', opacity: 0, scale: 0.8 },
			{ width: `${width}px`, opacity: 1, scale: 1 },
		],
		{ duration: 240, delay, easing: 'cubic-bezier(.3,.9,.4,1)', fill: 'backwards' }
	);
	chip.classList.add('sizing');
	const done = () => chip.classList.remove('sizing');
	move.finished.then(done, done);
};
const drain = (chip: HTMLElement) => {
	chip.classList.remove('on');
	chip.classList.add('sizing');
	chip.style.pointerEvents = 'none';
	const move = chip.animate([{ width: `${chip.offsetWidth}px`, opacity: 1 }, { opacity: 0, offset: 0.5 }, { width: '0px', marginLeft: '-4px', opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
	const gone = () => chip.remove();
	move.finished.then(gone, gone);
};
const discard = (tab: Tab) => {
	tab.talk?.stop();
	tab.page.remove();
};
/** Tira as páginas de separadores já fechados que uma animação interrompida tenha deixado. */
const sweep = () => $$('.pj-page', layer).forEach((page) => tabs.some((t) => t.page === page) || page.remove());

/** O foco ficou sem lugar: na página, ou num botão da pilha que já não se vê. */
const adrift = () => document.activeElement === document.body || !!document.activeElement?.matches('[data-leaf-tap], .pj-page:not(.on) *');

/** O projeto ocupa a janela, no fim de qualquer animação. */
const settle = () => {
	motion = null;
	flight?.end();
	if (!current) return;
	current.page.classList.remove('enter', 'back');
	// Com um painel a fechar-se por cima, o foco só agora pode entrar no projeto.
	if (adrift()) current.view.focus({ preventScroll: true });
	current.talk?.start();
};
/** A janela voltou à secretária. */
const rest = () => {
	motion = null;
	flight?.end();
	undress();
	layer.hidden = true;
	sweep();
	win.classList.remove('returning');
};

/** Abre um projeto a partir do cartão. */
export function open(li: HTMLElement, { push = true } = {}) {
	if (deck) {
		const there = tabs.find((t) => t.card === li);
		if (there) return fromDeck(there, { push });
		fold();
	}
	if (current) return void next(li, push);
	closeAll('min');
	halt();
	let tab = tabs.find((t) => t.card === li);
	const known = !!tab;
	if (flight && flight.tab !== tab) flight.end();
	if (!tab) {
		tab = build(li);
		tabs.push(tab);
		strip.append(tab.chip);
	}
	// A meio de fechar-se, a capa volta para trás do ponto onde está.
	const midair = flight?.tab === tab;
	if (!midair) {
		hold();
		look();
	}
	const from = midair ? null : seat(li);
	current = tab;
	sweep();
	tabs.forEach((t) => t.page.classList.toggle('on', t === tab));
	tab.page.classList.remove('leave', 'back');
	tab.page.classList.add('enter');
	if (!tab.page.isConnected) layer.append(tab.page);
	layer.hidden = false;
	win.classList.remove('returning');
	paint();
	holdPage(true);
	if (!known) grow(tab.chip, 130);
	dress();
	if (!midair) {
		tab.view.scrollTop = 0;
		tab.talk?.top();
		if (from) {
			s.fly = 0;
			flight = plan(tab, from);
		}
	}
	dress();
	tab.view.focus({ preventScroll: true });
	if (push) address(tab);
	play({ win: 1, out: 1, fly: 1 }, settle);
}

/** Mostra um separador que já existe. */
function show(tab: Tab, push = true) {
	if (current === tab) return;
	if (current) return void slide(tab, push);
	halt();
	flight?.end();
	hold();
	look();
	current = tab;
	sweep();
	tabs.forEach((t) => t.page.classList.toggle('on', t === tab));
	tab.page.classList.remove('leave', 'enter');
	tab.page.classList.add('back');
	layer.hidden = false;
	win.classList.remove('returning');
	paint();
	holdPage(true);
	dress();
	tab.view.focus({ preventScroll: true });
	if (push) address(tab);
	play({ win: 1, out: 1 }, settle);
}

/** Troca de projeto com a janela já em grande: as páginas deslizam lado a lado. */
function slide(to: Tab, push: boolean, way?: number, after = () => {}) {
	const from = current!;
	if (motion) {
		motion.progress(1);
		halt();
	}
	const dir = way ?? (tabs.indexOf(to) > tabs.indexOf(from) ? 1 : -1);
	current = to;
	if (!to.page.isConnected) layer.append(to.page);
	from.talk?.stop();
	to.page.classList.remove('leave', 'enter', 'back');
	to.page.classList.add('on');
	from.page.classList.remove('enter', 'back');
	paint();
	$$('.pj-page', layer).forEach((p) => p.getAnimations().forEach((a) => a.cancel()));
	const timing = { duration: 560, easing: 'cubic-bezier(.25,.9,.3,1)' };
	const rule = (a: string, b: string) => [{ translate: a }, { translate: b }];
	to.page.animate(rule(`${dir * 100}% 0`, '0 0'), timing);
	const gone = () => {
		if (current !== from) from.page.classList.remove('on');
		after();
	};
	from.page.animate(rule('0 0', `${dir * -100}% 0`), timing).finished.then(gone, gone);
	to.view.focus({ preventScroll: true });
	if (push) address(to);
	later(() => current === to && !tucked && to.talk?.start(), 420);
}

/** "Próximo projeto": fica no mesmo separador, a não ser que já esteja aberto noutro. */
function next(li: HTMLElement, push = true) {
	const there = tabs.find((t) => t.card === li);
	if (there) return show(there, push);
	const old = current!;
	const tab = build(li);
	tabs.splice(tabs.indexOf(old), 1, tab);
	old.chip.replaceWith(tab.chip);
	slide(tab, push, 1, () => discard(old));
}

/** Os cartões voltam a aparecer, fila a fila. */
const deal = () => {
	const h = innerHeight;
	cards
		.filter((li) => !li.hidden)
		.filter((li) => {
			const r = box(li);
			return r.bottom > 0 && r.top < h;
		})
		.forEach((li, i) => li.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 300, delay: 110 + i * 34, easing: 'ease-out', fill: 'backwards' }));
};

/** Volta à lista: `fly` leva a capa de volta ao cartão. */
function toList({ fly = false, focus = true, back = true } = {}) {
	if (deck) return fromDeck(null, { push: back });
	const tab = current;
	if (!tab) return;
	if (tucked) return reset();
	halt();
	tab.talk?.stop();
	const li = tab.card;
	const had = document.activeElement as HTMLElement;
	let soft = false;
	if (flight?.tab !== tab) {
		flight?.end();
		// O cartão tem de estar à vista para receber a capa.
		if (!li.hidden) {
			undress();
			revealCard(li, true);
		}
		look();
		dress();
		const from = fly ? seat(li) : null;
		if (from) {
			s.fly = 1;
			flight = plan(tab, from);
		} else soft = true;
	}
	current = null;
	tab.page.classList.remove('enter', 'back');
	tab.page.classList.add('leave');
	tab.page.classList.toggle('soft', soft);
	win.classList.add('returning');
	paint();
	dress();
	deal();
	if (back) address(null);
	const land = () => {
		flight?.end();
		tab.page.classList.remove('on', 'leave', 'soft');
		if (!tabs.includes(tab)) discard(tab);
		layer.hidden = true;
	};
	later(land, soft ? 200 : 690);
	later(() => {
		holdPage(false);
		if (current) return;
		if (focus && !li.hidden) $('.card', li).focus({ preventScroll: true });
		// Ao recuar no histórico, o navegador larga o foco: volta para o botão onde estava.
		else if (document.activeElement === document.body && !layer.contains(had)) had.focus({ preventScroll: true });
	}, 430);
	play({ win: 0, out: 0, fly: 0 }, rest);
}
export const toWork = (options?: { focus?: boolean; back?: boolean }) => toList(options);

/** Fecha um separador. Sem outros abertos, a capa volta para o cartão. */
export function shut(tab: Tab, back = true) {
	const i = tabs.indexOf(tab);
	if (i < 0) return;
	const near = tabs[i + 1] ?? tabs[i - 1];
	if (current === tab && near) {
		const way = tabs[i + 1] ? 1 : -1;
		tabs.splice(i, 1);
		drain(tab.chip);
		return slide(near, true, way, () => discard(tab));
	}
	tabs.splice(i, 1);
	drain(tab.chip);
	if (current === tab) toList({ fly: true, back });
	else {
		discard(tab);
		paint();
	}
}
/** Botão vermelho: fecha todos os projetos e a janela volta à secretária. */
export function shutAll() {
	const keep = current;
	for (const tab of [...tabs]) {
		if (tab === keep) continue;
		tabs.splice(tabs.indexOf(tab), 1);
		drain(tab.chip);
		discard(tab);
	}
	if (keep) shut(keep);
}

/* ---------- A pilha de separadores (telemóvel) ---------- */
/** A lista é o cartão de trás; os projetos vêm à frente dela, por ordem. */
const front: Leaf = { el: folio, ...flat };
const leaves = () => [front, ...tabs.map((t) => t.leaf)];
/** Dá aos separadores a forma de cartões, ou devolve-os à forma normal. */
const shape = (on: boolean) => {
	deck = on;
	win.classList.toggle('decked', on);
	win.classList.toggle('dealt', on);
	win.classList.toggle('deep', on && home.top < 0);
	// De cada cartão só se usam os botões de abrir e de fechar.
	for (const el of [$('[data-win-side]'), $('[data-win-bar]'), list, ...tabs.map((t) => t.view)]) el.inert = on;
	tabs.forEach((t, i) => {
		t.page.classList.remove('enter', 'back', 'leave', 'soft');
		t.page.classList.toggle('on', t === current);
		t.page.style.zIndex = on ? String(i + 1) : '';
	});
	if (on) return void (folio.scrollTop = Math.max(0, -home.top));
	// Com um projeto à frente, a lista desaparece já: vê-la apagar-se por trás dele seria um clarão.
	win.classList.add('snap');
	leaves().forEach(lift);
	win.style.height = '';
	void win.offsetWidth;
	requestAnimationFrame(() => win.classList.remove('snap'));
};
const tapOf = (tab: Tab | null) => $('[data-leaf-tap]', tab?.page ?? folio);

/** Mostra a pilha, a partir de um projeto ou da secretária. */
function toDeck() {
	if (deck || !tabs.length || !phone.matches || !canOpen()) return;
	const from = current;
	if (motion && from) motion.progress(1);
	halt();
	flight?.end();
	from?.talk?.stop();
	if (!from) {
		hold();
		look();
	}
	sweep();
	const active = from ? tabs.indexOf(from) + 1 : 0;
	const n = tabs.length;
	const H = large.height;
	shape(true);
	leaves().forEach((leaf, i) => {
		const at = place(i, n, H);
		if (i === active) Object.assign(leaf, flat);
		else if (i < active) Object.assign(leaf, at, { y: at.y - 0.085 * H, k: 0.845 });
		else Object.assign(leaf, at, { y: 1.12 * H, tilt: 0 });
	});
	layer.hidden = false;
	win.classList.remove('returning');
	paint();
	holdPage(true);
	dress();
	tapOf(from).focus({ preventScroll: true });
	const wait = from ? 0 : 0.05;
	play({ win: 1, out: 1 }, () => (motion = null), (t) => leaves().forEach((leaf, i) => t.to(leaf, { ...place(i, n, H), ...(i === active ? lead : others) }, wait)));
}
/** Sai da pilha para um projeto, ou para a lista (null). */
function fromDeck(to: Tab | null, { push = true } = {}) {
	if (!deck) return;
	const chosen = to ? tabs.indexOf(to) + 1 : 0;
	const H = large.height;
	win.classList.remove('dealt');
	win.classList.toggle('returning', !to);
	current = to;
	paint();
	if (push) address(to);
	const land = () => {
		motion = null;
		const field = $('.win-search', win);
		const x = box(field).left;
		shape(false);
		if (to) return settle();
		rest();
		paint();
		// Sem separadores, o botão que os conta desaparece e a pesquisa desliza para o lugar dele.
		const moved = x - box(field).left;
		if (Math.abs(moved) > 2) field.animate([{ translate: `${moved}px 0` }, { translate: '0 0' }], { duration: 320, easing: 'cubic-bezier(.3,.9,.4,1)' });
		const next = tabs.length ? $('.win-bar [data-tab-count]', win) : win.querySelector<HTMLElement>('.card-item:not([hidden]) .card');
		if (adrift()) next?.focus({ preventScroll: true });
	};
	if (!to) later(() => holdPage(false), 430);
	play(to ? { win: 1, out: 1 } : { win: 0, out: 0 }, land, (t) =>
		leaves().forEach((leaf, i) => {
			if (i === chosen) t.to(leaf, { ...flat, ...lead }, 0);
			else if (i > chosen) t.to(leaf, { x: 0, y: 1.08 * H, ...others }, 0);
			else t.to(leaf, { y: leaf.y - 0.1 * H, ...others }, 0.1).to(leaf, { o: 0, duration: 0.11, ease: 'none' }, 0.13);
		})
	);
}
/** Fecha um cartão da pilha: sai para a esquerda e os outros arrumam-se. */
function cut(tab: Tab) {
	const i = tabs.indexOf(tab);
	if (i < 0) return;
	const { leaf } = tab;
	const H = large.height;
	const last = tabs.length === 1;
	tab.talk?.stop();
	tabs.splice(i, 1);
	tab.chip.remove();
	// O cartão que sai tem o seu próprio movimento: os outros podem ser tocados entretanto.
	gsap.killTweensOf(leaf);
	gsap.timeline({ onUpdate: () => put(leaf, H), onComplete: () => discard(tab) })
		.to(leaf, { ...(last ? { x: 0, y: 1.08 * H } : { x: -1.15 * stage.clientWidth }), ...others }, 0)
		.to(leaf, { o: last ? 1 : 0, duration: 0.14, ease: 'none' }, 0.26);
	if (last) return fromDeck(null);
	if (current === tab) {
		current = null;
		address(null);
	}
	paint();
	tapOf(tabs[i] ?? tabs[i - 1]).focus({ preventScroll: true });
	const n = tabs.length;
	play({ win: 1, out: 1 }, () => (motion = null), (t) => leaves().forEach((each, j) => t.to(each, { ...place(j, n, H), ...others }, 0.13)));
}
/** Desfaz a pilha sem animação. */
const fold = () => {
	if (!deck) return;
	halt();
	shape(false);
	if (!current) {
		s.win = s.out = 0;
		rest();
		holdPage(false);
	}
	paint();
};

/* ---------- Guardar na Dock com um projeto aberto ---------- */
/** Sítio de um ícone da Dock quando ela está no lugar. */
export const dockSpot = (icon: Element) => {
	const r = box(icon);
	return new DOMRect(r.left, r.top - drop * s.out, r.width, r.height);
};
export function tuck() {
	if (!current || tucked) return;
	if (motion) motion.progress(1);
	halt();
	tucked = true;
	current.talk?.stop();
	paint();
	holdPage(false);
	play({ win: 1, out: 0 }, () => (motion = null));
}
export function untuck() {
	if (!current || !tucked) return;
	tucked = false;
	paint();
	holdPage(true);
	play({ win: 1, out: 1 }, settle);
}
/** Volta ao estado normal sem animação (a história saiu da secretária). */
export function reset() {
	fold();
	if (!current) return;
	const tab = current;
	halt();
	flight?.end();
	tucked = false;
	current = null;
	tab.talk?.stop();
	tab.page.classList.remove('on', 'enter', 'back', 'leave');
	s.win = s.out = 0;
	rest();
	paint();
	holdPage(false);
	address(null);
}

/* ---------- Mudança de tamanho do ecrã ---------- */
/** Antes de a história se voltar a medir, a janela tem de estar no seu lugar da secretária. */
export const suspend = () => {
	if (!current && !motion && !deck) return;
	if (motion) motion.progress(1);
	fold();
	undress();
	// A história guarda a opacidade de cada peça: tem de ver a janela como está sem projeto aberto.
	win.classList.add('snap');
	win.classList.remove('cased');
};
export const resume = () => {
	win.classList.toggle('cased', !!current);
	requestAnimationFrame(() => win.classList.remove('snap'));
	if (!current) return;
	look();
	dress();
	// Se a pilha se desfez pelo caminho, o projeto volta a ter o foco e a conversa continua.
	if (!tucked) settle();
};
/** Mudanças pequenas (a barra do navegador a esconder-se): só a janela aberta se ajusta. */
export const fit = () => {
	if (motion) return;
	if (!deck) return void (current && resume());
	large.height = stage.clientHeight;
	leaves().forEach((leaf, i) => Object.assign(leaf, place(i, tabs.length, large.height)));
	dress();
};

/* ---------- Chegada a partir da página própria do projeto ---------- */
export type Arrival = { slug: string; keep: boolean; keys: boolean };
export function arrive({ slug, keep, keys }: Arrival) {
	const li = cardOf(slug);
	if (!li) return;
	revealCard(li, true);
	const tab = build(li);
	tabs.push(tab);
	strip.append(tab.chip);
	layer.append(tab.page);
	look();
	s.win = s.out = 1;
	current = tab;
	layer.hidden = false;
	tab.page.classList.add('on', 'leave', 'soft');
	// A lista começa já escondida, para depois aparecer aos poucos.
	win.classList.add('snap');
	paint();
	document.title = homeTitle;
	holdPage(true);
	dress();
	root.classList.remove('case-boot');
	requestAnimationFrame(() =>
		requestAnimationFrame(() => {
			win.classList.remove('snap');
			if (current !== tab) return;
			if (!keep) {
				tabs.splice(tabs.indexOf(tab), 1);
				drain(tab.chip);
			}
			// Só quem vinha a usar o teclado precisa do foco (e do contorno) no cartão.
			toList({ back: false, focus: keys });
		})
	);
}

export function initProjects({ wake }: { wake: () => void }) {
	const plain = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
	// Qualquer ligação para um projeto abre na janela, se a secretária estiver montada.
	document.addEventListener('click', (e) => {
		if (!plain(e) || e.defaultPrevented || !canOpen()) return;
		const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
		if (!a || a.target === '_blank' || a.origin !== location.origin) return;
		const li = cardFor(a.pathname);
		if (!li) return;
		e.preventDefault();
		if (!current) wake();
		open(li);
	});
	all.addEventListener('click', () => toList({ focus: false }));
	// No telemóvel: o botão com o número de separadores e o primeiro cartão da pilha, que é a lista.
	$('.win-bar [data-tab-count]').addEventListener('click', toDeck);
	tapOf(null).addEventListener('click', () => fromDeck(null));
	initSwipe(layer, {
		find: (target) => (win.classList.contains('dealt') ? tabs.find((t) => t.page.contains(target))?.leaf : undefined),
		move(leaf) {
			gsap.killTweensOf(leaf, 'x');
			put(leaf, large.height);
		},
		end(leaf, away) {
			const tab = tabs.find((t) => t.leaf === leaf);
			if (!deck || !tab) return;
			if (away) cut(tab);
			else gsap.to(leaf, { x: 0, ...others, onUpdate: () => put(leaf, large.height) });
		},
	});
	// O rato (ou o dedo) a chegar a um cartão adianta a página e a capa grande.
	const warmed = new Set<string>();
	const warm = (e: Event) => {
		const li = (e.target as Element).closest<HTMLElement>('.card-item');
		if (!li || !canOpen()) return;
		const path = hrefOf(li);
		const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
		if (saving || warmed.has(path)) return;
		warmed.add(path);
		getPage(path).then(
			(doc) => void document.importNode($('.pj-pic picture', doc), true),
			() => warmed.delete(path)
		);
	};
	['pointerover', 'focusin'].forEach((type) => $('[data-grid]').addEventListener(type, warm));
	$('[data-grid]').addEventListener('touchstart', warm, { passive: true });
	document.addEventListener('keydown', (e) => {
		if (e.key !== 'Escape' || e.defaultPrevented || !(current || deck) || tucked) return;
		if (document.querySelector('dialog[open], #cc:popover-open, .island.open')) return;
		e.preventDefault();
		if (deck) fromDeck(current);
		else shut(current!);
	});
	// Botões Anterior e Seguinte do navegador.
	addEventListener('popstate', () => {
		if (!history.state?.projeto) history.scrollRestoration = 'auto';
		if (undoing) {
			undoing = false;
			if (current) address(current);
			return;
		}
		const slug = history.state?.projeto as string | undefined;
		const li = slug ? cardOf(slug) : null;
		if (li) {
			if (current?.card === li) return;
			if (!canOpen()) return void location.reload();
			wake();
			open(li, { push: false });
		} else if (deck) fromDeck(null, { push: false });
		else if (current) shut(current, false);
	});
	paint();
}

export const homeUrl = homePath;
