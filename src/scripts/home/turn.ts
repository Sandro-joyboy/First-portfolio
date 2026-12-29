// As teclas da apresentação transformam a própria página. Com a azul, o ecrã encolhe até ser um telemóvel e as
// peças do título voam para os ícones; com a escura, a página passa a ser um site aberto num navegador.
import { $, $$, backStep, box, center, phone, upright } from '../shared/dom';
import { along, clamp, mix, play, spring } from '../shared/motion';
import { calm } from '../shared/prefs';
import { gsap, lenis } from '../shared/smooth';
import { closeApp, onExit, openApp, returnTo, type Move } from './apps';
import { peelIn, stickersInOrder } from './hero';
import { rewind } from './story';

const root = document.documentElement;
const inStory = () => root.classList.contains('story') && !calm();
const hero = $('[data-hero]');
const stage = $('[data-stage]');
const menu = $('[data-menu]');
const keys = $$<HTMLButtonElement>('[data-key]');
const heroText = $('.hero-text', hero);
const heroFoot = $('.hero-foot', hero);
const stickerBox = $('[data-stickers]', hero);

type Rect = { left: number; top: number; width: number; height: number };
const mixRect = (a: Rect, b: Rect, t: number): Rect => ({ left: mix(a.left, b.left, t), top: mix(a.top, b.top, t), width: mix(a.width, b.width, t), height: mix(a.height, b.height, t) });
const px = (n: number) => `${n.toFixed(2)}px`;
const place = (el: HTMLElement, r: Rect, from: { left: number; top: number } = { left: 0, top: 0 }) =>
	Object.assign(el.style, { inset: 'auto', left: px(r.left - from.left), top: px(r.top - from.top), width: px(r.width), height: px(r.height) });

// Molas ajustadas a olho nu e a números: a ida passa ligeiramente do sítio, a volta não.
const go = spring(9, 0.83);
/** As horas contam-se a partir do toque; a primeira imagem só chega uns milissegundos depois (mais tarde com o dedo). */
let lag = 42;
const late = (ms: number) => (lag = ms);
const back = spring(9.2, 0.92);
const clock = (total: number, frame: (t: number) => void) => {
	const from = lag;
	return play(total - from, (ms) => frame(ms + from));
};
/** A volta tem hora marcada: nos últimos instantes a mola é levada ao fim, para não ficar nada por fechar. */
const home = (t: number, total: number) => mix(back(t - 30), 1, clamp((t - total + 160) / 160) ** 2);

/** Animações do CSS que ficam presas ao último estado até se largarem. */
const held: Animation[] = [];
const hold = (el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, options: KeyframeAnimationOptions) => {
	const a = el.animate(frames, { fill: 'both', easing: 'linear', ...options, delay: (options.delay ?? lag) - lag });
	held.push(a);
	return a;
};
const release = () => held.splice(0).forEach((a) => a.cancel());
const appear = (el: Element, delay: number, duration = 170) => el.animate({ opacity: [0, 1] }, { delay: delay - lag, duration, fill: 'backwards' });

/* ---------- Telemóvel ---------- */
const device = $<HTMLDialogElement>('#app-phone');
const gray = $('[data-device-back]', device);
const sim = $('[data-phone]', device);
const shell = $('[data-phone-shell]', device);
const wall = $('.phone-wall', shell);
const screen = $('[data-phone-screen]', device);
const bezel = $('.phone-frame', device);
const shut = $('.device-close', device);
const INK = '11 11 13';

/** Uma peça do título (o rosto, uma tecla ou uma palavra) que voa entre a apresentação e o seu ícone. */
interface Piece {
	el: HTMLElement;
	from: { x: number; y: number; k: number };
	to: { x: number; y: number; k: number };
	word: boolean;
	/** Inclinação no título, em graus. */
	lean: number;
	order: number;
	/** Onde está: 0 no título, 1 no ícone. */
	at: number;
}
let pieces: Piece[] = [];
let flight: ReturnType<typeof play> | null = null;
/** O que se vê neste momento, para uma volta a meio da ida partir daqui. */
const now = { r: { left: 0, top: 0, width: 0, height: 0 } as Rect, line: 0, ink: 1, round: 0, wall: 0, zoom: 1, tone: 0 };

const full = (): Rect => ({ left: 0, top: 0, width: device.offsetWidth, height: device.offsetHeight });
/** O telemóvel no fim: as medidas são as da folha de estilos. */
const parked = () => {
	const cs = getComputedStyle(shell);
	const { left, top, width, height } = box(shell);
	return { r: { left, top, width, height }, line: parseFloat(cs.borderTopWidth), round: parseFloat(cs.borderTopLeftRadius) };
};
/** O fundo cinzento tem um buraco do tamanho do ecrã, por onde se vê a página. */
const hole = (r: Rect, round: number) => {
	const W = device.offsetWidth;
	const H = device.offsetHeight;
	const q = clamp(round, 0, Math.min(r.width, r.height) / 2);
	const [l, t, x, y] = [r.left, r.top, r.left + r.width, r.top + r.height].map((n) => +n.toFixed(2));
	const c = (a: number, b: number) => `A${q} ${q} 0 0 1 ${a} ${b}`;
	return `path(evenodd, "M0 0H${W}V${H}H0Z M${l + q} ${t}H${x - q}${c(x, t + q)}V${y - q}${c(x - q, y)}H${l + q}${c(l, y - q)}V${t + q}${c(l + q, t)}Z")`;
};
const paint = () => {
	const { r, line, ink, round, zoom } = now;
	place(shell, r, simAt);
	shell.style.borderWidth = px(line);
	shell.style.borderColor = `rgb(${INK} / ${ink.toFixed(3)})`;
	shell.style.borderRadius = px(round);
	wall.style.opacity = now.wall.toFixed(3);
	gray.style.clipPath = hole(r, round);
	const W = device.offsetWidth / 2;
	const H = device.offsetHeight / 2;
	if (phone.matches) {
		screen.style.scale = String(zoom);
		stage.style.scale = String(zoom);
	}
	for (const p of pieces) {
		const x = W + (mix(p.from.x, p.to.x, p.at) - W) * zoom;
		const y = H + (mix(p.from.y, p.to.y, p.at) - H) * zoom;
		const k = mix(p.from.k, p.to.k, p.at) * zoom;
		p.el.style.transform = `translate(${px(x)}, ${px(y)}) translate(-50%, -50%) scale(${k.toFixed(4)}) rotate(${(p.lean * clamp(1 - p.at)).toFixed(2)}deg)`;
		p.el.style.setProperty('--p', clamp(1 - p.at).toFixed(3));
		if (p.word) p.el.style.setProperty('--tone', `${(now.tone * 100).toFixed(1)}%`);
	}
};
let simAt = { left: 0, top: 0 };

/** Cópias do rosto, das teclas e das três palavras, por cima dos originais. */
function lift(landed: boolean) {
	const layer = document.createElement('div');
	layer.className = 'fliers';
	layer.inert = true;
	sim.after(layer);
	const list = ['me', 'design', 'code'].map((id) => ({ id, art: id === 'me' ? $('[data-hero-face]', hero) : keys.find((k) => k.dataset.key === id)!, word: $(`[data-fly="${id}"]`, hero), slot: $(`[data-ph-slot="${id}"]`, device) }));
	const make = (source: HTMLElement, el: HTMLElement, target: Element, word: boolean, order: number): Piece => {
		el.removeAttribute('style');
		['data-key', 'data-hero-face', 'data-fly', 'aria-label'].forEach((name) => el.removeAttribute(name));
		layer.append(el);
		const goal = box(target);
		return { el, from: { ...center(box(source)), k: 1 }, to: { ...center(goal), k: goal.width / el.offsetWidth }, word, lean: el.classList.contains('hero-face') ? 5 : 0, order, at: landed ? 1 : 0 };
	};
	// As palavras ficam por baixo das teclas.
	const words = list.map(({ word, slot }, i) => {
		const el = document.createElement('span');
		el.className = 'flier-word';
		el.textContent = word.textContent;
		return make(word, el, $('.ph-name', slot), true, i);
	});
	const arts = list.map(({ art, slot }, i) => make(art, art.cloneNode(true) as HTMLElement, $('.ph-ico', slot), false, i));
	pieces = [...words, ...arts];
	device.classList.add('flying');
	root.classList.add('flying');
}
const drop = () => {
	$('.fliers', device)?.remove();
	pieces = [];
	device.classList.remove('flying');
	root.classList.remove('flying');
};
/** Tira o que os voos puseram nos elementos: a partir daqui manda a folha de estilos. */
const tidy = () => {
	shell.removeAttribute('style');
	wall.style.opacity = '';
	gray.style.clipPath = '';
	screen.style.scale = '';
	stage.style.scale = '';
	bezel.style.opacity = '';
};
const pops: Animation[] = [];
const pop = (el: Element, delay: number, from = '0.35', duration = 320) => pops.push(el.animate({ opacity: [0, 1], scale: [from, '1'] }, { delay: delay - lag, duration, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'backwards' }));

/** O telemóvel pousou: os ícones verdadeiros tomam o lugar das peças. */
function land() {
	flight = null;
	tidy();
	drop();
	root.classList.add('on-phone');
}

/** Ida: a página encolhe até ser o ecrã do telemóvel. */
function takeOff() {
	const small = phone.matches;
	simAt = box(sim);
	const whole = full();
	const end = parked();
	lift(false);
	Object.assign(now, { r: whole, line: 0, ink: 1, round: 0, wall: 0, zoom: 1, tone: 0 });
	late(small ? 90 : 42);

	// O que não voa desaparece.
	const wait = small ? 350 : 0;
	hold(heroText, { opacity: [1, 0] }, { delay: wait + 20, duration: 150 });
	hold(heroFoot, { opacity: [1, 0] }, { delay: wait + 20, duration: 150 });
	hold(stickerBox, { opacity: [1, 0] }, { delay: 30, duration: small ? 170 : 230 });
	hold(menu, { opacity: [1, 0], translate: ['0 0', '0 -100%'] }, { delay: 20, duration: 200, easing: 'cubic-bezier(.4,0,.8,.6)' });

	// O ecrã principal enche-se, de cima para baixo.
	pops.splice(0);
	const icons = $$('.ph-apps button', device);
	const dock = $('.ph-dock', device);
	pops.push(appear($('.ph-status', device), wait + 340, 220), appear($('.ph-bar', device), wait + 360, 220));
	$$('.ph-widget', device).forEach((w, i) => pop(w, wait + 360 + i * 70, '0.35', 360));
	icons.slice(3).forEach((icon, i) => pop(icon, wait + (i ? 560 + ((i - 1) % 4) * 45 + Math.floor((i - 1) / 4) * 200 : 490)));
	pop(dock, wait + 920, '0.4 0.62', 300);
	[...dock.children].forEach((icon, i) => pop(icon, wait + 1040 + i * 45));
	pops.push(appear(shut, 1000, 300));

	const page = along([[60, 1], [122, 0.94], [205, 0.85], [287, 0.787], [353, 0.76], [435, 0.79], [520, 0.845], [603, 0.914], [705, 0.97], [805, 0.995], [905, 1]]);
	const edge = along([[60, 0], [100, 1.4], [205, 3.6], [353, 7], [520, 7]]);
	const corner = along([[60, 0], [122, 14], [205, 32], [353, 47], [603, 40], [905, 0]]);
	const picture = small ? along([[360, 0], [435, 0.5], [520, 0.9], [603, 1]]) : along([[40, 0], [90, 0.3], [143, 0.55], [207, 0.82], [273, 1]]);
	const start = small ? 365 : 60;
	const frame = (t: number) => {
		if (small) {
			const zoom = page(t);
			now.zoom = zoom;
			now.r = { left: (whole.width * (1 - zoom)) / 2, top: (whole.height * (1 - zoom)) / 2, width: whole.width * zoom, height: whole.height * zoom };
			now.ink = 1 - clamp((t - 380) / 140);
			now.line = edge(t) * now.ink;
			now.round = corner(t);
			now.tone = clamp((t - 450) / 150);
		} else {
			const q = go(t - 40);
			now.r = mixRect(whole, end.r, q);
			now.line = end.line * clamp(q) ** 1.6;
			now.round = end.round * q;
			now.tone = clamp((t - 180) / 90);
			bezel.style.opacity = String(clamp((t - 460) / 260));
		}
		now.wall = picture(t);
		for (const p of pieces) p.at = go(t - start - p.order * 45);
		paint();
	};
	frame(lag);
	flight = clock(small ? 1380 : 1100, frame);
	void flight.finished.then((done) => done && land());
}

/** Volta: o ecrã cresce até encher a janela e as peças regressam ao título. */
function comeBack(): Move {
	const small = phone.matches;
	late(small ? 70 : 42);
	if (flight) flight.stop();
	else {
		simAt = box(sim);
		lift(true);
		Object.assign(now, small ? { r: full(), line: 0, round: 0 } : parked(), { ink: 1, wall: 1, zoom: 1, tone: 1 });
	}
	root.classList.remove('on-phone');
	const from = { ...now };
	const starts = pieces.map((p) => p.at);
	const whole = full();
	lenis.stop();
	// A moldura desenhada cede logo o lugar ao aro que cresce.
	const fades = [screen, bezel, shut].map((el) => el.animate({ opacity: [getComputedStyle(el).opacity, 0] }, { duration: el === bezel ? 30 : 100, fill: 'forwards' }));

	// O texto volta linha a linha, e os pontos finais no fim.
	release();
	$$('.line', heroText).forEach((line, i) => {
		$$('.w', line).forEach((w) => appear(w, $('[data-fly]', w) ? 410 : 180 + i * 65, $('[data-fly]', w) ? 120 : 170));
	});
	appear($('.status', heroText), 360);
	appear(heroFoot, 370, 190);
	hold(stickerBox, { opacity: [0, 0] }, { duration: 1 });
	menu.animate({ opacity: [0, 1], translate: ['0 -100%', '0 0'] }, { delay: 330 - lag, duration: 230, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });

	const picture = along(small ? [[0, 1], [91, 0.75], [141, 0.5], [208, 0.25], [280, 0]] : [[0, 1], [60, 0.85], [143, 0.4], [209, 0]]);
	const T = 540;
	let stuck = false;
	const run = clock(T, (t) => {
		if (t > 490 && !stuck) {
			stuck = true;
			stickAgain();
		}
		const q = home(t, T);
		now.r = mixRect(from.r, whole, q);
		now.round = from.round * (1 - q);
		now.line = from.line * (1 - q * 0.8);
		now.zoom = mix(from.zoom, 1, q);
		now.wall = from.wall * picture(t);
		now.ink = from.ink * picture(t);
		now.tone = from.tone * (1 - clamp(t / 110));
		pieces.forEach((p, i) => (p.at = starts[i] * (1 - q)));
		paint();
	});
	flight = run;
	const finished = run.finished.then((done) => {
		if (!done) return;
		flight = null;
		tidy();
		drop();
		pops.splice(0).forEach((a) => a.cancel());
		lenis.start();
		// O diálogo fecha-se logo a seguir; as cópias transparentes largam-se depois disso.
		setTimeout(() => fades.forEach((a) => a.cancel()), 60);
	});
	return { finished, cancel: () => {} };
}
/** Os autocolantes colam-se outra vez, um a um. */
function stickAgain() {
	const stickers = stickersInOrder();
	const tl = gsap.timeline({ onComplete: () => dispatchEvent(new Event('hero:change')) });
	gsap.set(stickers, { opacity: 0 });
	peelIn(tl, stickers, 0.02, 0.09, 0.4, 'power1.out');
	release();
}
/** Sai do telemóvel para outro sítio da página: a página já lá está quando o telemóvel desaparece. */
function vanish(): Move {
	flight?.stop();
	flight = null;
	tidy();
	drop();
	release();
	root.classList.remove('on-phone');
	const a = device.animate({ opacity: [1, 0] }, { duration: 320, easing: 'ease-in-out', fill: 'forwards' });
	return a;
}

/* ---------- Navegador ---------- */
const web = $('[data-web]');
const win = $('[data-web-win]', web);
const bar = $('[data-web-bar]', web);
const load = $('[data-web-load]', web);
const covers = $('[data-web-covers]', web);
let turned = false;
const step = backStep(() => void closeWeb(true));
let turning: ReturnType<typeof play> | null = null;
let amount = 0;
let scrolled = 0;
const rises: Animation[] = [];
interface Layout {
	page: Rect;
	win: Rect;
	round: number;
	k: number;
	menuY: number;
	heroK: number;
	heroX: number;
	heroY: number;
	stickers: { el: HTMLElement; rest: string; dx: number; dy: number; k: number }[];
}
let layout: Layout;

/** Onde fica cada coisa quando a página está dentro da janela. */
function arrange(): Layout {
	const W = root.clientWidth;
	const H = stage.offsetHeight;
	const tall = upright.matches;
	const low = phone.matches && !tall;
	const w = tall ? W - 20 : W * 0.8;
	const h = tall ? H - 26 : H * 0.8667;
	const at = { left: (W - w) / 2, top: (H - h) / 2, width: w, height: h };
	const k = w / W;
	const barH = phone.matches ? 40 : 48;
	const seen = tall ? Math.min(180, H * 0.213) : H * (low ? 0.172 : 0.191);
	const gap = tall ? 28 : low ? 17 : 26;
	const top = box(heroText);
	const foot = Math.max(box($('.cta', hero)).bottom, box($('.hero-sub', hero)).bottom);
	// O título encolhe com a página, ou mais, se for preciso para caber entre o menu e as capas.
	const shelf = at.top + h - seen;
	const ceiling = at.top + barH + menu.offsetHeight * k + 6;
	const heroK = Math.min(k, (shelf - gap - ceiling) / (foot - top.top));
	const heroX = tall ? at.left + top.left * (k - heroK) : (W * (1 - heroK)) / 2;
	const heroY = Math.min((H * (1 - heroK)) / 2, shelf - gap - foot * heroK);
	win.style.setProperty('--seen', px(seen));
	win.style.setProperty('--bar', px(barH));

	// Os autocolantes que tapariam as capas sobem; no telemóvel ao alto, os de baixo arrumam-se ao lado do botão.
	const button = box($('.cta', hero));
	const moved = $$('.sticker', hero)
		.filter((el) => el.offsetWidth)
		.map((el) => ({ el, r: box($('.sticker-art', el)), rest: el.style.translate }))
		.filter(({ r }) => (tall ? r.bottom > button.top + 12 : heroY + r.bottom * heroK > shelf - 6));
	const free = W - 14 - (button.right + 10);
	const stickers = moved
		.sort((a, b) => a.r.left - b.r.left)
		.map(({ el, r, rest }, i) => {
			const c = center(r);
			if (!tall) return { el, rest, dx: 0, dy: (shelf - 6 - heroY) / heroK - r.bottom, k: 1 };
			const room = free / moved.length;
			const small = Math.min(1, (room - 4) / r.width);
			// Com o GSAP, o autocolante é centrado dentro do próprio `transform`: ao encolher, foge um pouco.
			const slip = rest === 'none' ? (1 - small) / 2 : 0;
			return { el, rest, dx: button.right + 10 + room * (i + 0.5) - c.x - el.offsetWidth * slip, dy: center(button).y - c.y - el.offsetHeight * slip, k: small };
		});
	return { page: { left: 0, top: 0, width: W, height: H }, win: at, round: 18, k, menuY: at.top + barH, heroK, heroX, heroY, stickers };
}
const draw = (q: number) => {
	amount = q;
	const l = layout;
	place(win, mixRect(l.page, l.win, q));
	win.style.borderRadius = px(l.round * clamp(q * 1.4));
	hero.style.scale = String(mix(1, l.heroK, q));
	hero.style.translate = `${px(l.heroX * q)} ${px(l.heroY * q)}`;
	menu.style.scale = String(mix(1, l.k, q));
	menu.style.translate = `0 ${px(l.menuY * q)}`;
	for (const s of l.stickers) {
		const base = s.rest === 'none' ? '0px' : '-50%';
		s.el.style.translate = `calc(${base} + ${px(s.dx * q)}) calc(${base} + ${px(s.dy * q)})`;
		if (s.k < 1) s.el.style.scale = String(mix(1, s.k, q));
	}
};
/** Volta tudo ao normal, sem animação. */
function reset() {
	turning?.stop();
	turning = null;
	turned = false;
	step.rest();
	amount = 0;
	rises.splice(0).forEach((a) => a.cancel());
	win.removeAttribute('style');
	[hero, menu].forEach((el) => ['scale', 'translate'].forEach((name) => el.style.removeProperty(name)));
	layout?.stickers.forEach((s) => {
		s.el.style.translate = s.rest;
		s.el.style.scale = s.rest === 'none' ? 'none' : '';
	});
	web.inert = true;
	root.classList.remove('web-on');
	keys.forEach((k) => k.dataset.key === 'design' && k.setAttribute('aria-expanded', 'false'));
	dispatchEvent(new Event('hero:change'));
}
function openWeb() {
	if (turned) return;
	warm();
	if (turning) {
		// Ainda ia a fechar: volta para trás a partir de onde está.
		turning.stop();
		rises.splice(0).forEach((a) => a.cancel());
	} else {
		rewind();
		layout = arrange();
	}
	turned = true;
	step.wait();
	scrolled = scrollY;
	web.inert = false;
	root.classList.add('web-on');
	keys.forEach((k) => k.dataset.key === 'design' && k.setAttribute('aria-expanded', 'true'));
	const from = amount;
	late(phone.matches ? 90 : 42);
	rises.push(
		appear(bar, 200, 140),
		load.animate({ scale: ['0 1', '1 1'] }, { delay: 360 - lag, duration: 470, easing: 'cubic-bezier(.3,.1,.4,1)', fill: 'backwards' }),
		load.animate({ opacity: [1, 0] }, { delay: 1000 - lag, duration: 200, fill: 'forwards' }),
		...[...covers.children].map((li, i) => li.animate({ translate: ['0 calc(var(--seen) + 30px)', '0 0'] }, { delay: 790 - lag + i * 90, duration: 520, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }))
	);
	draw(from);
	turning = clock(1000, (t) => draw(from + (1 - from) * go(t - 40)));
	void turning.finished.then((done) => {
		if (!done) return;
		turning = null;
		draw(1);
	});
}
/** `focus`: devolve o foco à tecla (a janela fechou-se pelo teclado ou pelos seus botões). */
async function closeWeb(focus = false) {
	if (!turned) return;
	turned = false;
	step.rest();
	turning?.stop();
	const from = amount;
	if (focus || web.contains(document.activeElement)) keys.find((k) => k.dataset.key === 'design')!.focus({ preventScroll: true });
	web.inert = true;
	late(phone.matches ? 70 : 42);
	rises.push(...[bar, covers].map((el) => el.animate({ opacity: [getComputedStyle(el).opacity, 0] }, { duration: 110, fill: 'forwards' })));
	const T = 540;
	turning = clock(T, (t) => draw(from * (1 - home(t, T))));
	if (await turning.finished) reset();
}

/* ---------- Ligação às teclas ---------- */
let warmed = false;
/** Pede já as imagens do telemóvel e da janela, para estarem prontas no primeiro toque. */
function warm() {
	if (warmed) return;
	warmed = true;
	[...$$<HTMLImageElement>('.phone-wall, .phone-frame, .ph-map img', device), ...$$<HTMLImageElement>('img', covers)].forEach((img) => (img.loading = 'eager'));
}

export type Place = 'about' | 'work' | 'chat';
let leaving = false;
export const phoneTo = (place: Place, jump: (p: Place) => void) => {
	// A tecla fica para trás: o foco segue para essa parte da página, no menu.
	returnTo('app-phone', $(`[data-nav="${place}"]`, menu));
	if (!inStory()) {
		void closeApp(device);
		return void setTimeout(() => jump(place), 250);
	}
	leaving = true;
	void closeApp(device);
	leaving = false;
	jump(place);
};
/** Do telemóvel para o navegador: o título volta ao sítio e a janela fecha-se à volta dele. */
export async function phoneToWeb() {
	await closeApp(device);
	if (inStory()) openWeb();
	else openApp('app-brands', keys.find((k) => k.dataset.key === 'design'));
}

export function initTurns() {
	onExit('app-phone', () => (leaving ? vanish() : inStory() ? comeBack() : device.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' })));
	// Se o navegador fechar o telemóvel sem perguntar, a página volta logo ao normal.
	device.addEventListener('close', () => {
		if (device.classList.contains('closing') || !(flight || root.classList.contains('on-phone'))) return;
		flight?.stop();
		flight = null;
		pops.splice(0).forEach((a) => a.cancel());
		tidy();
		drop();
		release();
		root.classList.remove('on-phone');
	});
	keys.forEach((key) => {
		const code = key.dataset.key === 'code';
		['pointerenter', 'touchstart', 'focus'].forEach((type) => key.addEventListener(type, warm, { once: true, passive: true }));
		key.setAttribute('aria-haspopup', 'dialog');
		if (!code && inStoryLater()) {
			key.removeAttribute('aria-haspopup');
			key.setAttribute('aria-controls', web.id);
			key.setAttribute('aria-expanded', 'false');
		}
		key.addEventListener('click', async () => {
			if (!inStory()) return openApp(code ? 'app-phone' : 'app-brands', key);
			if (!code) return turned ? closeWeb(true) : openWeb();
			if (flight || device.open) return;
			await closeWeb();
			rewind();
			warm();
			openApp('app-phone', key);
			takeOff();
		});
	});
	$$('[data-web-close]', web).forEach((b) => b.addEventListener('click', () => closeWeb(true)));
	addEventListener('keydown', (e) => {
		if (e.key !== 'Escape' || e.defaultPrevented || !turned) return;
		if (document.querySelector('dialog[open], #cc:popover-open, .island.open')) return;
		e.preventDefault();
		void closeWeb(true);
	});
	// Rolar a página também fecha a janela: a história continua.
	addEventListener('scroll', () => turned && Math.abs(scrollY - scrolled) > 8 && void closeWeb(), { passive: true });
	let width = innerWidth;
	let height = innerHeight;
	addEventListener('resize', () => {
		if (Math.abs(innerWidth - width) < 2 && Math.abs(innerHeight - height) < 120) return;
		width = innerWidth;
		height = innerHeight;
		if (turned || turning) reset();
		if (flight && device.open && !device.classList.contains('closing')) {
			flight.stop();
			land();
		}
	});
	addEventListener(
		'story:built',
		() => {
			const lazy = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
			if (!lazy) (window.requestIdleCallback ?? ((fn: () => void) => setTimeout(fn, 2500)))(() => setTimeout(warm, 1200));
		},
		{ once: true }
	);
}
/** Antes de a história começar, a classe ainda é a do arranque. */
const inStoryLater = () => (root.classList.contains('story') || root.classList.contains('story-boot')) && !calm();
