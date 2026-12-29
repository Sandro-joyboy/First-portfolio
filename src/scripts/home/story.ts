// A história conduzida pela rolagem: apresentação → sobre → pedido → pasta → secretária → conversa final.
// Cada unidade do tempo da linha corresponde a um ecrã de rolagem.
import { $, $$, box, center, phone, upright } from '../shared/dom';
import { setActiveNav } from '../shared/menu';
import { gsap, lenis, ScrollTrigger } from '../shared/smooth';
import { settleTalk } from './chat';

/** Momentos da segunda metade. O fim depende do número de projetos (ver `buildStory`). */
const T = { folder: 3.32, open: 3.45, wall: 3.78, grow: 4.08, land: 4.2, widgets: 4.29, dock: 4.36, desk: 4.68 } as const;
export type Mark = 'about' | 'work' | 'chat';
const marks: Record<Mark, number> = { about: 2.66, work: T.desk, chat: 6 };
let leave = 5.2;
let total = 6;

const el = {
	track: $('[data-track]'),
	menu: $('[data-menu]'),
	hero: $('[data-hero]'),
	heroFace: $('[data-hero-face]'),
	heroPhoto: $('[data-hero-face] img'),
	heroWords: $$('.hero-text .w'),
	keys: $$('.hero-text .key'),
	status: $('.hero .status'),
	cta: $('.hero .cta'),
	sub: $('.hero-sub'),
	stickers: $$('.sticker'),
	about: $('[data-about]'),
	aboutText: $('[data-about-text]'),
	chars: $$('.about-text .ch'),
	wx: $('[data-wx]'),
	wxCard: $('[data-wx-card]'),
	wxTint: $('[data-wx-tint]'),
	wxTintEnd: $('[data-wx-tint-end]'),
	wxSkyA: $('[data-wx-sky-a]'),
	wxSkyB: $('[data-wx-sky-b]'),
	wxCondA: $('[data-wx-cond-a]'),
	wxCondB: $('[data-wx-cond-b]'),
	wxRoll: $('[data-wx-roll]'),
	wxPill: $('[data-wx-pill]'),
	wxHours: $$('[data-wx-hour]'),
	slot: $('[data-tools-slot]'),
	plate: $('.tools-plate'),
	cells: $$('[data-cell]'),
	tools: $$('.tool'),
	toggle: $('[data-toggle]'),
	wavy: $('.about-text .wavy'),
	ask: $('[data-ask]'),
	askTyping: $('[data-ask-typing]'),
	askBubble: $('[data-ask-bubble]'),
	desk: $('[data-desk]'),
	wall: $('[data-wall]'),
	flow: $('[data-flow]'),
	folderSlot: $('[data-folder-slot]'),
	folderBack: $('[data-folder-back]'),
	folderTab: $('[data-folder-tab]'),
	folderName: $('[data-folder-name]'),
	morph: $('[data-morph]'),
	morphSkin: $('[data-morph-skin]'),
	morphBlue: $('.morph-blue'),
	morphGray: $('.morph-gray'),
	morphText: $('[data-morph-text]'),
	fliers: $$('[data-flier]'),
	win: $('[data-win]'),
	winSide: $('[data-win-side]'),
	winBar: $('[data-win-bar]'),
	grid: $('[data-grid]'),
	viewport: $('[data-grid-viewport]'),
	cards: $$('[data-grid] .card-item'),
	widgets: $$('.widget'),
	historyDot: $('.history-dot'),
	historyLine: $('.history-line'),
	historyNow: $('.history-now'),
	historyPast: $$('.history-past li'),
	awards: $$('.award-row'),
	dock: $('[data-dock]'),
	dockIcons: $$('.dock-icon'),
	dockSep: $('.dock-sep'),
	closing: $('[data-closing]'),
	closingHead: $('[data-closing-head]'),
	c1: $('[data-c1]'),
	c2: $('[data-c2]'),
	chips: $$('[data-chips] > *'),
	composer: $('[data-composer]'),
};
const heroParts = [...el.heroWords, ...el.keys, el.status, el.cta, el.sub, ...el.stickers];
/** Palavras e peças do "sobre", pela ordem em que se leem (sem o widget do tempo). */
const aboutItems = ([...el.aboutText.children] as HTMLElement[]).filter((n) => n !== el.wx);

let tl: gsap.core.Timeline | null = null;
let heroTl: gsap.core.Timeline | null = null;
let heroStale = false;
let toggleAt = 2.2;
let shift = 0;

const scrubTo = (time: number) => {
	const st = tl?.scrollTrigger;
	if (!st) return 0;
	return st.start + (time / total) * (st.end - st.start);
};

/** Voltou-se atrás até à conversa ou ao ecrã de bloqueio (intro.ts): a história espera no princípio. */
const inOpening = () => document.documentElement.dataset.scene === 'opening';
let onDesk = false;
let building = false;
const states = (time: number) => {
	el.toggle.classList.toggle('on', time >= toggleAt);
	el.menu.classList.toggle('on-wall', time >= T.wall + 0.04 && time < leave + 0.17);
	el.desk.classList.toggle('on-wall', time >= T.wall + 0.05);
	el.desk.classList.toggle('under', phone.matches && time > T.desk + 0.02 && time < leave + 0.1);
	el.viewport.classList.toggle('free', time >= leave);
	el.desk.classList.toggle('live', time >= T.land && time < leave + 0.06);
	const scene = time < 0.3 ? 'hero' : time < 3.02 ? 'about' : time < T.folder ? 'ask' : time < leave + 0.4 ? 'desk' : 'closing';
	if (!inOpening()) document.documentElement.dataset.scene = scene;
	setActiveNav(time < 0.16 ? null : time < 2.9 ? 'about' : time < leave + 0.08 ? 'work' : 'chat');
	// As apps só vivem na secretária: fecham-se quando a história sai dela.
	const here = time >= T.widgets && time < leave + 0.02;
	if (here !== onDesk && !building) {
		onDesk = here;
		dispatchEvent(new CustomEvent('desk:active', { detail: here }));
	}
	settleTalk(gsap.utils.clamp(0, 1, (time - (total - 0.2)) / 0.18));
	if (heroStale && time <= 0.001) refreshHero();
};

/** Tira tudo o que a linha do tempo pôs em cada elemento. */
const clear = (nodes: Element[]) => gsap.set(nodes, { clearProps: 'transform,opacity,visibility,filter,clipPath,borderColor,borderRadius,left,top,width,height,zIndex,--wave,--sh,--tail,--r,--rb,--open,--lift,--tx,--tw' });

function measure() {
	const vw = document.documentElement.clientWidth;
	const vh = innerHeight;
	const small = phone.matches;
	const cards = el.cards.filter((c) => !c.hidden);
	// Capas que voam: cada uma termina exatamente sobre a capa do cartão correspondente.
	const covers = cards.map((c) => box($('.card-cover', c)));
	const flights: { f: HTMLElement; i: number }[] = [];
	el.fliers.forEach((f, k) => {
		const i = cards.findIndex((c) => c.dataset.slug === f.dataset.slug);
		if (i < 0 || k >= (small ? 4 : 6)) return gsap.set(f, { display: 'none' });
		const r = covers[i];
		gsap.set(f, { display: 'block', left: r.left, top: r.top, width: r.width, height: r.height });
		flights.push({ f, i });
	});
	const flow = box(el.flow);
	shift = Math.max(0, small ? flow.height - vh : el.grid.scrollHeight - el.viewport.clientHeight);
	const g = {
		vw,
		vh,
		small,
		face: box(el.heroFace),
		wx: box(el.wx),
		askTyping: box(el.askTyping),
		cells: el.cells.map(box),
		icons: el.tools.map((t) => box($('.tool-icon', t))),
		slot: box(el.folderSlot),
		win: box(el.win),
		view: box(el.viewport),
		cards,
		covers,
		flights,
		widgets: el.widgets.map(box),
		name: box(el.folderName),
		c2: box(el.c2),
		radius: parseFloat(getComputedStyle(el.c2).borderTopLeftRadius),
		pad: parseFloat(getComputedStyle(el.c2).paddingLeft),
	};
	// Linhas que estão visíveis na janela quando a grelha chega ao fim.
	const top = small ? 0 : g.view.top;
	const bottom = small ? vh : g.view.bottom;
	cards.forEach((c, i) => c.classList.toggle('off', covers[i].bottom - shift < top + 8 || covers[i].top - shift > bottom - 8));
	return g;
}
type Geometry = ReturnType<typeof measure>;

/* ---------- 1. A apresentação é sugada para dentro do rosto ---------- */
function heroExit() {
	const t = gsap.timeline({ defaults: { ease: 'none' } });
	const c = center(box(el.heroFace));
	const parts = heroParts
		.filter((node) => node.offsetWidth)
		.map((node) => {
			const p = center(box(node));
			const far = Math.hypot(p.x - c.x, p.y - c.y);
			// Os autocolantes partem cedo, mesmo os que estão longe.
			return { node, p, order: node.classList.contains('sticker') ? far * 0.4 : far };
		})
		.sort((a, b) => a.order - b.order);
	parts.forEach(({ node, p }, i) => {
		const at = 0.03 + 0.165 * (i / (parts.length - 1));
		const side = p.x < c.x ? -1 : 1;
		t.to(node, { x: c.x - p.x, duration: 0.17, ease: 'power2.in' }, at)
			.to(node, { y: c.y - p.y, duration: 0.17, ease: 'power1.in' }, at)
			.to(node, { scale: 0.1, rotation: side * (16 + ((i * 37) % 30)), duration: 0.17, ease: 'power1.in' }, at)
			.to(node, { opacity: 0, duration: 0.045 }, at + 0.125);
	});
	t.to(el.heroPhoto, { opacity: 0, duration: 0.05 }, 0.035);
	return t;
}
function refreshHero() {
	if (!tl || !heroTl) return;
	// A meio da história, na abertura ou dentro da janela do navegador (turn.ts), as medidas não serviriam: fica para depois.
	if (tl.time() > 0.001 || inOpening() || document.documentElement.classList.contains('web-on')) {
		heroStale = true;
		return;
	}
	heroStale = false;
	tl.remove(heroTl);
	heroTl.kill();
	gsap.set(heroParts, { clearProps: 'transform,opacity' });
	heroTl = heroExit();
	tl.add(heroTl, 0);
}
addEventListener('hero:change', refreshHero);

/* ---------- 2. "Sobre": o texto acende e as peças entram em cena ---------- */
function aboutScene(t: gsap.core.Timeline, g: Geometry) {
	const em = parseFloat(getComputedStyle(el.aboutText).fontSize);
	const W = g.wx.width;
	const H = g.wx.height;
	const radius = parseFloat(getComputedStyle(el.wxCard).borderTopLeftRadius);
	const clip = (top: number, right: number, bottom: number, left: number, r: number) => `inset(${top}px ${right}px ${bottom}px ${left}px round ${r}px)`;
	const square = clip(0, W - H, 0, 0, radius);
	const wide = clip(0, 0, 0, 0, radius);

	gsap.set(el.wx, { transformOrigin: `${H / 2}px 50%`, autoAlpha: 0 });
	gsap.set(el.wxCard, { clipPath: square });
	gsap.set(el.wxTint, { opacity: 1 });
	gsap.set(el.wxTintEnd, { opacity: 0 });
	gsap.set(el.wxSkyB, { opacity: 0 });
	gsap.set(el.wxCondA, { opacity: 1 });
	gsap.set(el.wxCondB, { opacity: 0 });
	gsap.set(el.wxRoll, { '--k': 0 });
	gsap.set(el.wxPill, { xPercent: 0, opacity: 0 });
	gsap.set(el.wxHours, { opacity: 0, scale: 0.6 });
	gsap.set(aboutItems, { opacity: 0 });
	gsap.set(el.chars, { opacity: 0.2 });
	gsap.set(el.cells, { opacity: 0 });

	// O rosto, já sem o Memoji, passa a quadrado do tempo.
	const face = center(g.face);
	t.set(el.about, { autoAlpha: 1 }, 0.3)
		.set(el.wx, { autoAlpha: 1 }, 0.3)
		.set(el.hero, { autoAlpha: 0 }, 0.375)
		.to(el.heroFace, { opacity: 0, duration: 0.03 }, 0.3)
		.fromTo(
			el.wx,
			{ x: face.x - (g.wx.left + H / 2), y: face.y - center(g.wx).y, scale: el.heroFace.offsetWidth / H, rotation: 5 },
			{ x: 0, y: 0, scale: 1, rotation: 0, duration: 0.12, ease: 'power2.inOut', immediateRender: false },
			0.3
		)
		.to(el.wxTint, { opacity: 0, duration: 0.1 }, 0.35);

	// As palavras aparecem uma a uma, ainda apagadas.
	aboutItems.forEach((node, i) => {
		t.fromTo(node, { opacity: 0, y: em * 0.26 }, { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out', immediateRender: false }, 0.35 + i * 0.0145);
	});

	// Tempo de cada letra: há uma pequena espera no nome da cidade e nas ferramentas.
	const first = (node: Element | null | undefined) => el.chars.indexOf(node?.querySelector('.ch') as HTMLElement);
	const city = el.wx.nextElementSibling as HTMLElement;
	const iCity = first(city);
	const iWavy = first(el.wavy);
	const iToggle = first(el.toggle.nextElementSibling);
	const each = 1.6 / el.chars.length;
	const lit = (i: number) => 0.68 + i * each + (i >= iCity ? 0.1 : 0) + (i >= iWavy ? 0.08 : 0);
	el.chars.forEach((ch, i) => {
		t.to(ch, { opacity: 1, duration: 0.09 }, lit(i)).to(ch, { keyframes: { y: [0, -em * 0.075, 0] }, duration: 0.13, ease: 'sine.inOut' }, lit(i) - 0.01);
	});
	toggleAt = lit(iToggle) + 0.03;

	// O tempo alarga-se quando chega a vez da cidade: as horas passam e o céu muda.
	const tCity = lit(iCity) - 0.13;
	const line = center(g.wx).y;
	const push = aboutItems.filter((n) => el.wx.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING && Math.abs(center(box(n)).y - line) < em * 0.6);
	gsap.set(push, { x: H - W });
	const shown = el.wxHours.filter((h) => h.offsetWidth);
	const skip = el.wxHours.length - shown.length;
	const steps = shown.length - 1;
	gsap.set(el.wxRoll, { '--k': skip });
	t.to(el.wxCard, { clipPath: wide, duration: 0.17, ease: 'power2.inOut' }, tCity)
		.to(push, { x: 0, duration: 0.17, ease: 'power2.inOut' }, tCity)
		.to(el.wxPill, { opacity: 1, duration: 0.05 }, tCity + 0.06)
		.to(shown, { opacity: 1, scale: 1, duration: 0.08, stagger: 0.022, ease: 'back.out(1.6)' }, tCity + 0.06)
		.to(el.wxPill, { xPercent: steps * 100, duration: 0.24, ease: `steps(${steps})` }, tCity + 0.14)
		.to(el.wxRoll, { '--k': skip + steps, duration: 0.24, ease: 'power1.inOut' }, tCity + 0.14)
		.to(el.wxSkyB, { opacity: 1, duration: 0.2 }, tCity + 0.12)
		.to(el.wxCondA, { opacity: 0, duration: 0.05 }, tCity + 0.2)
		.to(el.wxCondB, { opacity: 1, duration: 0.05 }, tCity + 0.24);

	// As ferramentas: primeiro os nomes, depois os ícones viram-se para a frente.
	const rank = ['figma', 'claude', 'vscode', 'github'];
	const tWavy = lit(iWavy);
	el.tools.forEach((tool, i) => {
		const k = rank.indexOf(tool.dataset.tool!);
		const icon = tool.querySelector('.tool-icon svg')!;
		const label = tool.querySelector('small')!;
		const from = center(g.icons[i]);
		const to = center(g.cells[i]);
		gsap.set(tool, { autoAlpha: 1 });
		gsap.set(label, { opacity: 0 });
		gsap.set(icon, { opacity: 0 });
		t.fromTo(label, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.09, ease: 'power2.out', immediateRender: false }, 0.5 + k * 0.03);
		t.fromTo(icon, { opacity: 0 }, { opacity: 1, duration: 0.03, immediateRender: false }, 0.72 + k * 0.09);
		t.fromTo(icon, { rotationY: -150, scale: 0.45 }, { rotationY: 0, scale: 1, duration: 0.14, ease: 'back.out(1.5)', immediateRender: false }, 0.72 + k * 0.09);
		// Voam, uma a uma, para o seu lugar no meio da frase.
		const at = tWavy - 0.1 + k * 0.045;
		t.to(label, { opacity: 0, duration: 0.04 }, at)
			.to(tool, { x: to.x - from.x, duration: 0.2, ease: 'power1.in' }, at)
			.to(tool, { y: to.y - from.y, duration: 0.2, ease: 'power2.inOut' }, at)
			.to(tool, { scale: g.cells[i].width / (tool.querySelector('.tool-icon') as HTMLElement).offsetWidth, rotation: 0, duration: 0.2, ease: 'power1.inOut' }, at)
			.set(el.cells[i], { opacity: 1 }, at + 0.2)
			.set(tool, { autoAlpha: 0 }, at + 0.2);
	});
	t.to(el.plate, { scale: 1.1, duration: 0.08, ease: 'power2.out' }, tWavy + 0.02)
		.to(el.plate, { scale: 1, duration: 0.12, ease: 'power2.inOut' }, tWavy + 0.2)
		.fromTo(el.wavy, { '--wave': 1 }, { '--wave': 0, duration: 0.13, ease: 'power2.inOut', immediateRender: false }, tWavy - 0.04);

	/* ---------- 3. As letras são sugadas pelo tempo, que se torna a bolha de reticências ---------- */
	const out = 2.74;
	const c = center(g.wx);
	const movers = [...el.chars, el.slot, el.toggle]
		.map((node) => {
			const p = center(box(node));
			// As palavras empurradas pelo quadrado compacto são medidas no seu lugar final.
			if (push.some((n) => n.contains(node))) p.x += W - H;
			return { node, p, far: Math.hypot(p.x - c.x, (p.y - c.y) * 1.3) };
		})
		.sort((a, b) => a.far - b.far);
	movers.forEach(({ node, p }, i) => {
		const at = out + 0.15 * (i / (movers.length - 1));
		const side = p.x < c.x ? 1 : -1;
		t.to(node, { x: c.x - p.x, duration: 0.19, ease: 'power2.in' }, at)
			.to(node, { y: c.y + H * 0.2 - p.y, duration: 0.19, ease: 'power3.in' }, at)
			.to(node, { scale: 0.22, rotation: side * (30 + ((i * 53) % 60)), duration: 0.19, ease: 'power2.in' }, at)
			.to(node, { opacity: 0, duration: 0.02 }, at + 0.172);
	});
	const b = g.askTyping;
	const bubble = clip((H - b.height) / 2, (W - b.width) / 2, (H - b.height) / 2, (W - b.width) / 2, Math.min(b.height / 2, parseFloat(getComputedStyle(el.askTyping).borderTopLeftRadius)));
	t.to(el.wxTintEnd, { opacity: 1, duration: 0.09 }, out + 0.29)
		.to(el.wxCard, { clipPath: bubble, duration: 0.17, ease: 'power2.inOut' }, out + 0.3)
		.to(el.wx, { x: center(b).x - c.x, y: center(b).y - c.y, '--sh': 0, duration: 0.17, ease: 'power2.inOut' }, out + 0.3)
		.set(el.ask, { autoAlpha: 1 }, out + 0.3)
		.set(el.askTyping, { opacity: 1 }, out + 0.47)
		.fromTo(el.askTyping, { '--tail': 0 }, { '--tail': 1, duration: 0.03, immediateRender: false }, out + 0.47)
		.set(el.about, { autoAlpha: 0 }, out + 0.475)
		// Ao mesmo tempo, o visitante pergunta pelo trabalho.
		.fromTo(el.askBubble, { opacity: 0, scale: 0.55, transformOrigin: '100% 100%' }, { opacity: 1, scale: 1, duration: 0.15, ease: 'back.out(1.5)', immediateRender: false }, out + 0.32)
		.to(el.askBubble, { y: -0.16 * g.vh, duration: 0.11, ease: 'power1.in' }, T.folder - 0.015)
		.to(el.askBubble, { opacity: 0, duration: 0.05 }, T.folder + 0.02);
}

/* ---------- 4. A pasta, a janela e a secretária ---------- */
/** Lugar das capas no ar: centro (em frações do ecrã) e rotação. */
const arcs = [
	[0.22, 0.268, -17],
	[0.408, 0.208, 5],
	[0.583, 0.296, -5],
	[0.7625, 0.2, 17],
	[0.845, 0.448, -8],
	[0.175, 0.528, 10],
];
const arcsPhone = [
	[0.233, 0.249, -17],
	[0.679, 0.174, 10],
	[0.754, 0.386, -8],
	[0.2, 0.462, 14],
];
/** Como as três primeiras capas espreitam da pasta (em frações da frente). */
const peeks = [
	[-0.31, -0.507, -7],
	[0.01, -0.578, 2],
	[0.27, -0.489, 5],
];

function deskScene(t: gsap.core.Timeline, g: Geometry) {
	const { slot: S, win: W, vw, vh, small } = g;
	const mid = center(S);
	const gap = S.width * 0.047;
	const still = { immediateRender: false };

	// Peças da pasta, à volta da frente (que é a mesma peça que depois vira janela).
	gsap.set(el.morph, { left: S.left, top: S.top, width: S.width, height: S.height, '--r': `${S.width * 0.052}px` });
	gsap.set(el.morphSkin, { transformPerspective: S.height * 4.48, rotationX: 0, transformOrigin: '50% 100%' });
	gsap.set(el.folderBack, { left: S.left, top: S.top - gap, width: S.width, height: S.height + gap });
	gsap.set(el.folderTab, { left: S.left, top: S.top - gap - S.width * 0.057, width: S.width * 0.358, height: S.height * 0.4 });
	gsap.set(el.folderName, { left: mid.x - g.name.width / 2, top: S.bottom + S.width * 0.038 });
	gsap.set(el.morphBlue, { opacity: 1, '--open': 0 });
	gsap.set(el.morphText, { '--tx': `${g.pad}px`, '--tw': `${Math.ceil(g.c2.width - g.pad * 2) + 1}px`, opacity: 0 });
	const kit = [el.folderBack, el.folderTab, el.folderName, el.morph];
	const origin = (node: HTMLElement) => `${mid.x - parseFloat(node.style.left)}px ${mid.y - parseFloat(node.style.top)}px`;
	const lift = gap * 0.5;

	// A bolha das reticências desfaz-se e dela cresce a pasta.
	const B = center(g.askTyping);
	const s0 = (g.askTyping.width * 1.1) / S.width;
	const far = { x: B.x - mid.x, y: B.y - mid.y };
	t.set(el.desk, { autoAlpha: 1 }, T.folder)
		.to(el.askTyping, { x: -far.x * 0.12, y: -far.y * 0.12, scale: 1.12, duration: 0.06 }, T.folder)
		.to(el.askTyping, { opacity: 0, duration: 0.045 }, T.folder + 0.012)
		.set(el.ask, { autoAlpha: 0 }, T.folder + 0.13);
	kit.forEach((node) => {
		gsap.set(node, { opacity: 0, transformOrigin: origin(node) });
		const up = node === el.morph ? lift : 0;
		t.fromTo(node, { opacity: 0 }, { opacity: 1, duration: 0.065, ...still }, T.folder)
			.fromTo(node, { x: far.x, scale: s0 }, { x: 0, scale: 1, duration: 0.2, ease: 'sine.out', ...still }, T.folder)
			.fromTo(node, { y: far.y - up * s0 }, { y: -up, duration: 0.2, ease: 'sine.out', ...still }, T.folder);
	});

	// A pasta abre-se: a frente inclina-se e três capas espreitam.
	const openAt = small ? T.wall - 0.02 : T.open;
	t.fromTo(el.morph, { y: -lift }, { y: 0, duration: 0.05, ...still }, Math.max(openAt, T.folder + 0.2))
		.fromTo(el.morphBlue, { '--open': 0 }, { '--open': 1, duration: 0.07, ...still }, small ? T.folder + 0.1 : T.open - 0.02);
	if (!small) t.fromTo(el.morphSkin, { rotationX: 0 }, { rotationX: -25.5, duration: 0.12, ease: 'power1.out', ...still }, openAt);
	const inside = S.width * 0.367;
	g.flights.forEach(({ f, i }, n) => {
		const r = g.covers[i];
		const c = center(r);
		const k = inside / r.width;
		const peek = small ? null : peeks[n];
		const at = (fx: number, fy: number) => ({ x: mid.x + fx * S.width - c.x, y: mid.y + fy * S.height - c.y });
		gsap.set(f, { ...at(peek ? peek[0] : 0, -0.1), scale: k, rotation: peek ? peek[2] : 0, zIndex: 3, opacity: 0 });
		t.set(f, { opacity: 1 }, T.folder + 0.12);
		if (peek) t.fromTo(f, at(peek[0], -0.1), { ...at(peek[0], peek[1]), duration: 0.09, ease: 'back.out(2.2)', ...still }, T.open + 0.035 + n * 0.022);
	});

	// A paisagem acende e as capas saltam da pasta, uma a uma.
	t.fromTo(el.wall, { opacity: 0 }, { opacity: 1, duration: 0.17, ...still }, T.wall)
		.fromTo(el.morphSkin, { rotationX: small ? 0 : -25.5 }, { rotationX: -38, duration: 0.12, ...still }, T.wall);
	const spots = small ? arcsPhone : arcs;
	const flyW = small ? Math.min(vw * 0.333, vh * 0.48) : Math.max(150, vw * 0.1625);
	const out = 0.15;
	const every = 0.024;
	g.flights.forEach(({ f, i }, n) => {
		const c = center(g.covers[i]);
		const [ax, ay, rot] = spots[n];
		const from = peeks[n] && !small ? peeks[n] : [0, -0.1, 0];
		const k = inside / g.covers[i].width;
		const at = T.wall + 0.01 + n * every;
		const start = { x: mid.x + from[0] * S.width - c.x, y: mid.y + from[1] * S.height - c.y };
		const end = { x: ax * vw - c.x, y: ay * vh - c.y };
		// Sobe primeiro acima da frente da pasta; só depois passa para a frente de tudo.
		t.fromTo(f, { y: start.y }, { y: end.y, duration: out, ease: 'power2.out', ...still }, at)
			.fromTo(f, { x: start.x }, { x: end.x, duration: out, ease: 'power1.inOut', ...still }, at)
			.fromTo(f, { scale: k, rotation: from[2] }, { scale: flyW / g.covers[i].width, rotation: rot, duration: out, ease: 'power1.inOut', ...still }, at)
			.set(f, { zIndex: 7 }, at + out * 0.42);
	});

	// A frente da pasta cresce até ser a janela.
	const grow = 0.17;
	const same = { duration: grow, ease: 'power2.inOut', ...still };
	const tall = small ? vh - W.top + 40 : W.height;
	const to = { x: W.left - S.left, y: W.top - S.top, width: W.width, height: tall };
	t.fromTo(el.morph, { x: 0, y: 0, width: S.width, height: S.height, '--r': `${S.width * 0.052}px` }, { ...to, '--r': '28px', ...same }, T.grow)
		.fromTo(el.morphSkin, { rotationX: -38 }, { rotationX: 0, duration: grow * 0.8, ease: 'power1.inOut', ...still }, T.grow)
		.fromTo(el.morphBlue, { opacity: 1 }, { opacity: 0, duration: grow * 0.86, ...still }, T.grow + grow * 0.1)
		.set(el.folderTab, { opacity: 0 }, T.grow + grow * 0.3)
		.fromTo(el.folderBack, { x: 0, y: 0, width: S.width, height: S.height + gap }, { x: to.x, y: to.y + 14, width: to.width, height: tall, borderRadius: 28, ...same }, T.grow)
		.fromTo(el.folderBack, { opacity: 1 }, { opacity: 0, duration: grow * 0.45, ...still }, T.grow + grow * 0.45)
		.fromTo(el.folderName, { y: 0 }, { y: W.top + Math.min(tall, vh * 0.9 - W.top) - S.bottom, ...same }, T.grow)
		.fromTo(el.folderName, { opacity: 1 }, { opacity: 0, duration: grow * 0.4, ...still }, T.grow + grow * 0.35);
	gsap.set(el.win, { transformOrigin: '0 0', autoAlpha: 0 });
	t.fromTo(el.win, { x: S.left - W.left, y: S.top - W.top, scaleX: S.width / W.width, scaleY: S.height / tall }, { x: 0, y: 0, scaleX: 1, scaleY: 1, ...same }, T.grow)
		.fromTo(el.win, { autoAlpha: 0 }, { autoAlpha: 1, duration: grow * 0.42, ...still }, T.grow + grow * 0.52)
		.set(el.morph, { opacity: 0 }, T.grow + grow + 0.005);

	// As capas pousam uma a uma e o texto de cada cartão aparece por baixo.
	const texts = g.cards.map((c) => $('.card-text', c));
	const covers = g.cards.map((c) => $('.card-cover', c));
	gsap.set([...texts, ...covers], { opacity: 0 });
	const fly = 0.13;
	const landed = (n: number) => T.land + n * 0.036 + fly;
	g.flights.forEach(({ f, i }, n) => {
		const c = center(g.covers[i]);
		const [ax, ay, rot] = spots[n];
		const at = T.land + n * 0.036;
		t.fromTo(f, { x: ax * vw - c.x }, { x: 0, duration: fly, ease: 'power2.inOut', ...still }, at)
			.fromTo(f, { y: ay * vh - c.y }, { y: 0, duration: fly, ease: 'power1.inOut', ...still }, at)
			.fromTo(f, { scale: flyW / g.covers[i].width, rotation: rot }, { scale: 1, rotation: 0, duration: fly, ease: 'power2.inOut', ...still }, at)
			.fromTo($$('.card-edge, .card-shade', f), { opacity: 1 }, { opacity: 0, duration: 0.04, ...still }, at + fly - 0.03)
			.set(covers[i], { opacity: 1 }, landed(n))
			.set(f, { opacity: 0 }, landed(n) + 0.012);
	});
	texts.forEach((text, i) => {
		const n = g.flights.findIndex((x) => x.i === i);
		const at = n >= 0 ? landed(n) - 0.05 : T.land + 0.07 + (i % 4) * 0.02;
		t.fromTo(text, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.07, ease: 'power1.out', ...still }, at);
	});
	// As restantes sobem de baixo da janela.
	const flown = new Set(g.flights.map((x) => x.i));
	g.cards.forEach((card, i) => {
		if (flown.has(i)) return;
		const at = T.land + (i % 4) * 0.02;
		t.set(covers[i], { opacity: 1 }, at).fromTo(card, { y: 90, scale: 0.72, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.11, ease: 'power2.out', ...still }, at);
	});

	// Os widgets saem de trás da janela e enchem-se aos poucos.
	el.widgets.forEach((node, i) => {
		const r = g.widgets[i];
		if (!r.width) return;
		const left = node.dataset.side === 'left';
		const row = node.matches('.w-awards, .w-map') ? 1 : 0;
		const column = W.top > r.bottom - 4;
		const from = column ? { x: 0, y: W.top + 14 - r.top, rotation: left ? 5 : -5 } : { x: left ? W.left + 12 - r.left : W.right - 12 - r.right, y: 0, rotation: left ? 4 : -4 };
		const at = T.widgets + row * 0.018 + (left ? 0 : 0.012);
		gsap.set(node, { autoAlpha: 0 });
		t.set(node, { autoAlpha: 1 }, at).fromTo(node, from, { x: 0, y: 0, rotation: 0, duration: 0.13, ease: 'power2.out', ...still }, at);
	});
	const w = T.widgets + 0.05;
	t.fromTo(el.historyNow, { opacity: 0 }, { opacity: 1, duration: 0.07, ...still }, w)
		.fromTo(el.historyDot, { scale: 0 }, { scale: 1, duration: 0.05, ease: 'back.out(2)', ...still }, w + 0.03)
		.fromTo(el.historyLine, { scaleY: 0 }, { scaleY: 1, duration: 0.2, ease: 'power1.inOut', ...still }, w + 0.05);
	el.historyPast.forEach((li, i) => t.fromTo(li, { opacity: 0 }, { opacity: +li.style.getPropertyValue('--o') || 1, duration: 0.07, ...still }, w + 0.1 + i * 0.032));
	el.awards.forEach((li, i) => t.fromTo(li, { y: 90, opacity: 0 }, { y: 0, opacity: 1, duration: 0.11, ease: 'power2.out', ...still }, w + i * 0.03));

	// A Dock sobe e os ícones saltam um a um.
	gsap.set(el.dock, { y: 130, autoAlpha: 0 });
	t.set(el.dock, { autoAlpha: 1 }, T.dock).fromTo(el.dock, { y: 130 }, { y: 0, duration: 0.09, ease: 'power2.out', ...still }, T.dock).fromTo(el.dockSep, { opacity: 0 }, { opacity: 1, duration: 0.05, ...still }, T.dock + 0.08);
	el.dockIcons.forEach((icon, i) => {
		t.fromTo(icon, { y: 110 }, { y: 0, duration: 0.09, ease: 'back.out(1.5)', ...still }, T.dock + 0.035 + i * 0.022);
	});

	/* ---------- 5. A rolagem percorre os projetos; depois tudo se recolhe para a conversa ---------- */
	const glide = shift / vh;
	const mover = small ? el.flow : el.grid;
	if (glide > 0) t.fromTo(mover, { y: 0 }, { y: -shift, duration: glide, ...still }, T.desk);

	const L = leave;
	el.widgets.forEach((node, i) => {
		const r = g.widgets[i];
		if (!r.width) return;
		if (small) return void t.to(node, { opacity: 0, duration: 0.08 }, L);
		const left = node.dataset.side === 'left';
		const column = W.top > r.bottom - 4;
		const end = column ? { x: 0, y: W.top + 14 - r.top, rotation: left ? 5 : -5 } : { x: left ? W.left + 12 - r.left : W.right - 12 - r.right, y: 0, rotation: left ? -4 : 4 };
		t.fromTo(node, { x: 0, y: 0, rotation: 0 }, { ...end, duration: 0.12, ease: 'power1.in', ...still }, L).set(node, { autoAlpha: 0 }, L + 0.12);
	});
	t.fromTo(el.dock, { y: 0 }, { y: 130, duration: 0.1, ease: 'power2.in', ...still }, L).set(el.dock, { autoAlpha: 0 }, L + 0.1);

	const W2 = small ? { left: 0, top: Math.max(-40, W.top - shift), width: W.width, height: 0 } : { left: W.left, top: W.top, width: W.width, height: W.height };
	if (small) W2.height = vh + 40 - W2.top;
	const goal = { x: W2.left + W2.width / 2, y: W2.top + W2.height * 0.46 };
	const seen = g.cards.map((card, i) => ({ card, i })).filter(({ card }) => !card.classList.contains('off'));
	seen.forEach(({ card, i }, k) => {
		const c = center(g.covers[i]);
		const cover = covers[i];
		const at = L + 0.012 * (seen.length - 1 - k);
		const li = box(card);
		const spin = [9, -7, 14, -12, 6, -10][i % 6];
		gsap.set(card, { transformOrigin: `${c.x - li.left}px ${c.y - li.top}px` });
		t.fromTo(texts[i], { opacity: 1 }, { opacity: 0, duration: 0.05, ...still }, L)
			.fromTo($$('.card-edge, .card-shade', cover), { opacity: 0 }, { opacity: 1, duration: 0.05, ...still }, at)
			.fromTo(card, { x: 0, rotation: 0 }, { x: (goal.x - c.x) * 0.98, rotation: spin, duration: 0.25, ease: 'power2.in', ...still }, at)
			.fromTo(card, { y: 0 }, { y: goal.y - (c.y - shift), duration: 0.25, ease: 'power2.inOut', ...still }, at)
			.fromTo(card, { scale: 1 }, { scale: 0.12, duration: 0.25, ease: 'power1.in', ...still }, at)
			.fromTo(card, { opacity: 1 }, { opacity: 0, duration: 0.03, ...still }, at + 0.225);
	});
	t.fromTo(el.wall, { opacity: 1 }, { opacity: 0, duration: 0.16, ...still }, L + 0.08)
		.fromTo([el.winSide, el.winBar], { opacity: 1 }, { opacity: 0, duration: 0.09, ...still }, L + 0.15);

	// A janela vazia encolhe até ser a bolha "queres falar sobre alguma coisa?".
	const base = small ? shift : 0;
	const fromWin = { x: W2.left - S.left, y: W2.top + base - S.top, width: W2.width, height: W2.height };
	const toChat = { x: g.c2.left - S.left, y: g.c2.top + base - S.top, width: g.c2.width, height: g.c2.height };
	const S2 = L + 0.27;
	t.set(el.morph, { opacity: 1, ...fromWin, '--r': '28px' }, S2)
		.set(el.win, { autoAlpha: 0 }, S2 + 0.002)
		.fromTo(el.morph, fromWin, { ...toChat, duration: 0.24, ease: 'power2.inOut', ...still }, S2 + 0.004)
		.fromTo(el.morph, { '--r': '28px', '--rb': '28px' }, { '--r': `${g.radius}px`, '--rb': `${g.radius * 0.3}px`, duration: 0.24, ...still }, S2 + 0.004)
		.fromTo(el.morphGray, { opacity: 0 }, { opacity: 1, duration: 0.13, ...still }, S2 + 0.03)
		.fromTo(el.morphSkin, { '--lift': 1 }, { '--lift': 0, duration: 0.16, ...still }, S2 + 0.08)
		.fromTo(el.morphText, { opacity: 0 }, { opacity: 1, duration: 0.09, ...still }, S2 + 0.1)
		.set(el.desk, { autoAlpha: 0 }, S2 + 0.25);
}

/* ---------- 6. A conversa final ---------- */
function closingScene(t: gsap.core.Timeline) {
	const L = leave;
	const still = { immediateRender: false };
	t.set(el.closing, { autoAlpha: 1 }, L + 0.4)
		.set(el.c2, { opacity: 1 }, L + 0.515)
		.fromTo(el.c2, { '--tail': 0 }, { '--tail': 1, duration: 0.03, ...still }, L + 0.515)
		.fromTo(el.closingHead, { y: -70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.14, ease: 'power2.out', ...still }, L + 0.45)
		.fromTo(el.c1, { opacity: 0, scale: 0.55, transformOrigin: '0% 100%' }, { opacity: 1, scale: 1, duration: 0.12, ease: 'back.out(1.5)', ...still }, L + 0.5);
	el.chips.forEach((chip, i) => t.fromTo(chip, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.1, ease: 'back.out(1.6)', ...still }, L + 0.55 + i * 0.028));
	t.fromTo(el.composer, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.14, ease: 'power2.out', ...still }, L + 0.58);
}

/** A história já foi montada. */
export const isBuilt = () => !!tl;
/** Momento da história que está no ecrã. */
export const moment = () => tl?.time() ?? 0;
/** Ao rodar o telemóvel, a rolagem muda antes de a história se medir: até lá, a secretária não se dá por fechada. */
export const freeze = () => void (building = true);
export const thaw = () => {
	building = false;
	if (tl) states(tl.time());
};

/**
 * Constrói (ou reconstrói) a linha do tempo a partir das posições finais de cada elemento.
 * `top` volta ao início da lista; `at` é o momento a repor (ao mudar o tamanho do ecrã a rolagem já não o diz).
 */
export function buildStory({ top = false, at }: { top?: boolean; at?: number } = {}) {
	const st0 = tl?.scrollTrigger;
	const before = st0 ? { time: at ?? ((scrollY - st0.start) / (st0.end - st0.start)) * total, leave } : null;
	building = true;
	st0?.kill();
	tl?.kill();
	clear([
		...heroParts,
		el.heroFace,
		el.heroPhoto,
		el.about,
		...aboutItems,
		...el.chars,
		el.wx,
		el.wxCard,
		el.wxTint,
		el.wxTintEnd,
		el.wxSkyB,
		el.wxCondA,
		el.wxCondB,
		el.wxPill,
		...el.wxHours,
		el.plate,
		...el.cells,
		...el.tools,
		...el.tools.flatMap((n) => [$('.tool-icon svg', n), $('small', n)]),
		el.ask,
		el.askTyping,
		el.askBubble,
		el.desk,
		el.wall,
		el.flow,
		el.folderBack,
		el.folderTab,
		el.folderName,
		el.morph,
		el.morphSkin,
		el.morphBlue,
		el.morphGray,
		el.morphText,
		...el.fliers,
		...el.fliers.flatMap((f) => $$('.card-edge, .card-shade', f)),
		el.win,
		el.winSide,
		el.winBar,
		el.grid,
		...el.cards,
		...el.cards.flatMap((c) => $$('.card-cover, .card-text, .card-edge, .card-shade', c)),
		...el.widgets,
		el.historyDot,
		el.historyLine,
		el.historyNow,
		...el.historyPast,
		...el.awards,
		el.dock,
		el.dockSep,
		...el.dockIcons,
		el.closing,
		el.closingHead,
		el.c1,
		el.c2,
		...el.chips,
		el.composer,
	]);
	el.desk.classList.add('ready');
	el.desk.style.setProperty('--vh', `${innerHeight}px`);
	// As medidas são tiradas com a conversa no princípio.
	settleTalk(0);
	const g = measure();
	leave = T.desk + shift / g.vh + 0.12;
	total = leave + 0.8;
	// No telemóvel, "Trabalho" mostra logo o topo da janela.
	marks.work = T.desk + (g.small ? Math.min(shift, Math.max(0, g.win.top - 129)) / g.vh : 0);
	marks.chat = total;
	document.documentElement.style.setProperty('--track', `${(total + 1) * innerHeight}px`);
	// O Lenis só mede a página por um ResizeObserver com atraso; sem isto, um salto logo a seguir
	// (link com #trabalho, ou repor a posição depois de reconstruir) ficava preso no topo.
	lenis.resize();

	// Os estados (cena, menu, interruptor) seguem a linha do tempo já suavizada, não a rolagem crua.
	tl = gsap.timeline({
		defaults: { ease: 'none' },
		onUpdate: () => states(tl!.time()),
		scrollTrigger: {
			trigger: el.track,
			start: 'top top',
			end: 'bottom bottom',
			scrub: 0.5,
		},
	});

	// Estado inicial das cenas que ainda não apareceram.
	gsap.set([el.about, el.ask, el.desk, el.closing], { autoAlpha: 0 });
	gsap.set(el.hero, { autoAlpha: inOpening() ? 0 : 1 });
	gsap.set([el.askTyping, el.askBubble, el.wall], { opacity: 0 });
	gsap.set([el.closingHead, el.c1, el.c2, ...el.chips, el.composer], { opacity: 0 });

	heroStale = false;
	heroTl = heroExit();
	tl.add(heroTl, 0);
	aboutScene(tl, g);
	deskScene(tl, g);
	closingScene(tl);
	tl.set({}, {}, total);

	ScrollTrigger.refresh();
	if (before) {
		// Mantém o mesmo momento, mesmo que a história tenha ficado mais curta ou mais comprida.
		const { time } = before;
		if (top) jumpTo(Math.min(marks.work, leave));
		else if (time > before.leave) jumpTo(Math.min(total, time - before.leave + leave));
		else jumpTo(Math.min(time, time > T.desk ? leave - 0.02 : time));
	}
	building = false;
	states(tl.time());
	dispatchEvent(new Event('story:built'));
}

/** Salta para um momento da história sem mostrar o caminho. */
function jumpTo(time: number) {
	const st = tl?.scrollTrigger;
	if (!tl || !st) return;
	lenis.scrollTo(scrubTo(time), { immediate: true, force: true });
	ScrollTrigger.update();
	st.getTween()?.progress(1);
	tl.time(time);
	states(time);
}
export const jump = (progress: number) => jumpTo(progress * total);
/** Volta ao princípio num instante, se já se tinha rolado um pouco. */
export const rewind = () => {
	if (tl && tl.time() > 0.0005) jumpTo(0);
};
/** Para a página no ponto que está à vista, mesmo a meio de uma rolagem. */
export function hold() {
	if (tl && Math.abs(scrubTo(tl.time()) - scrollY) > 1) jumpTo(tl.time());
}

/** Vai para uma parte da história (menu, botões e links com #). */
export function goTo(mark: Mark, immediate = false, arrived?: () => void) {
	if (!tl?.scrollTrigger) return;
	if (immediate) return jumpTo(marks[mark]);
	const target = scrubTo(marks[mark]);
	const distance = Math.abs(target - scrollY);
	lenis.scrollTo(target, { duration: Math.min(2.6, Math.max(0.9, distance / 2400)), force: true, onComplete: arrived });
}

/** Mostra um cartão da janela que recebeu foco pelo teclado (`now`: sem a rolagem suave). */
export function revealCard(card: HTMLElement, now = false) {
	if (!tl?.scrollTrigger || tl.time() < T.widgets || tl.time() > leave) return;
	const at = tl.time() < T.desk ? 0 : (Math.min(tl.time(), leave - 0.12) - T.desk) * innerHeight;
	const [top, bottom] = upright.matches ? [96, innerHeight - 110] : phone.matches ? [72, innerHeight - 90] : [box(el.viewport).top + 12, box(el.viewport).bottom - 14];
	const whole = box(card);
	// Num ecrã baixo, o cartão inteiro pode não caber: conta a capa.
	const r = whole.height > bottom - top ? box($('.card-cover', card)) : whole;
	const need = r.top < top ? r.top - top : r.bottom > bottom ? r.bottom - bottom : 0;
	if (Math.abs(need) < 2 && tl.time() >= T.desk - 0.02) return;
	const y = Math.min(shift, Math.max(0, at + need));
	if (now) jumpTo(T.desk + y / innerHeight);
	else lenis.scrollTo(scrubTo(T.desk + y / innerHeight), { duration: 0.6, force: true });
}

export const markFromHash = (hash: string): Mark | null =>
	({ '#sobre': 'about', '#trabalho': 'work', '#chat': 'chat' } as Record<string, Mark>)[hash] ?? null;
