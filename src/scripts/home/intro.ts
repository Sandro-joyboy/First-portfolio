// Abertura: o Memoji cresce, ecrã de bloqueio, desbloqueio e a conversa até à apresentação.
// Anda nos dois sentidos: no topo da página, rolar para cima volta à conversa, ao ecrã de bloqueio e ao princípio.
import { $, $$, box } from '../shared/dom';
import { lang } from '../shared/prefs';
import { gsap, lenis } from '../shared/smooth';
import { film } from './film';
import { peel, peelIn, stickersInOrder } from './hero';
import { isBuilt, moment } from './story';

type Stage = 'start' | 'lock' | 'chat' | 'hero';
type Timeline = gsap.core.Timeline;

const root = document.documentElement;
const menu = $('[data-menu]');
const loader = $('[data-loader]');
const faces = $('[data-faces]');
const badge = $('.faces-badge', faces);
const lock = $('[data-lock]');
const lockDate = $('[data-lock-date]');
const lockFace = $('[data-lock-face]');
const strips = $$('[data-strip]');
const note = $('[data-note]');
const noteFace = $('[data-note-face]');
const noteAvatar = $('.avatar', noteFace);
const noteLine = $('[data-note-line]', note);
const hint = $('[data-lock-hint]');
const talk = $('[data-opening]');
const chatFace = $('[data-chat-face]');
const chatWho = $('.chat-who', talk);
const b1 = $('[data-b1]');
const b1Text = $('span', b1);
const b2 = $('[data-b2]');
const typing = $('[data-typing]');
const dots = $('.dots', typing);
const hero = $('[data-hero]');
const face = $('[data-hero-face]');
const photo = $('img', face);
const tint = $('.hero-face-tint', face);
const lines = $$('.line', hero).map((line) => $$('.w', line));
const keys = $$('.key', hero);
const pill = $('.status', hero);
const cta = $('.cta', hero);
const sub = $('.hero-sub', hero);
const sky = film($('[data-lock-wall]'));

/** Valores para um elemento, no seu lugar final, parecer estar no retângulo `from`. */
const flip = (el: Element, from: DOMRect) => {
	const to = box(el);
	return {
		x: from.left + from.width / 2 - (to.left + to.width / 2),
		y: from.top + from.height / 2 - (to.top + to.height / 2),
		scaleX: from.width / (to.width || 1),
		scaleY: from.height / (to.height || 1),
	};
};
const home = { x: 0, y: 0, scaleX: 1, scaleY: 1 };
/** A mesma cor (ou sombra), transparente: assim nenhuma passagem escurece a meio. */
const faint = (css: string) => css.replace(/rgba?\((\d+), (\d+), (\d+)(?:, [\d.]+)?\)/g, 'rgba($1, $2, $3, 0)');

const paintDate = () => {
	const text = new Intl.DateTimeFormat(lang === 'pt' ? 'pt-PT' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
	lockDate.textContent = text.charAt(0).toUpperCase() + text.slice(1);
};
/** Os números do relógio rolam até à hora certa, como num ecrã de bloqueio. */
const rollClock = (animate: boolean) => {
	const now = new Date();
	const digits = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`.split('').map(Number);
	strips.forEach((strip, i) => {
		const to = -(10 + digits[i]) * 5;
		if (!animate) return gsap.set(strip, { yPercent: to, overwrite: true });
		gsap.fromTo(strip, { yPercent: -Math.floor(Math.random() * 10) * 5 }, { yPercent: to, duration: 1.05 + i * 0.14, ease: 'power3.out' });
	});
};

/* ---------- As passagens: cada uma serve para a ida e, ao contrário, para a volta ---------- */

/** O rosto voa para a notificação e o ecrã de bloqueio acende à volta dele. */
function landing() {
	const from = box(faces);
	const to = box(noteFace);
	const k = to.width / from.width;
	const fly = { duration: 0.85, ease: 'power3.inOut' };
	const spot = { x: to.left + to.width / 2 - (from.left + from.width / 2), y: to.top + to.height / 2 - (from.top + from.height / 2) };
	const ring = `rgba(255, 255, 255, 0.9) 0px 0px 0px ${(2 / k).toFixed(1)}px, rgba(12, 16, 32, 0) 0px 0px 0px 0px`;
	return (
		gsap
			.timeline()
			.set(noteFace, { opacity: 0 }, 0)
			.to(loader, { backgroundColor: faint(getComputedStyle(loader).backgroundColor), duration: 0.55, ease: 'power2.inOut' }, 0)
			.to(faces, { ...spot, scale: k, borderRadius: '50%', boxShadow: faint(getComputedStyle(faces).boxShadow), ...fly }, 0.05)
			// O ícone das Mensagens vai agarrado ao rosto e chega com as medidas do da notificação.
			.fromTo(badge, { width: '24%', right: '-3%', bottom: '-3%' }, { width: '40%', right: '-6%', bottom: '-6%', borderRadius: '30%', boxShadow: ring, ...fly }, 0.05)
			.fromTo(lockFace, { y: -24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }, 0.15)
			// A notificação já está quieta quando o rosto pousa: a troca não se nota.
			.fromTo(note, { y: 46, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.3)' }, 0.35)
			.set(noteFace, { opacity: 1 }, 0.9)
			.set(loader, { display: 'none' }, 0.92)
	);
}

/** O ecrã sobe e a notificação torna-se a primeira mensagem: a placa, a frase e o rosto voam por cima dele. */
function unlocking() {
	const plate = box(note);
	const line = box(noteLine);
	const head = box(noteAvatar);
	const first = box(b1);
	const said = box(b1Text);
	const wait = box(typing);
	const go = { duration: 0.95, ease: 'power3.inOut' };
	const from = flip(b1, plate);
	const mid = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2];
	// A frase vai dentro da bolha, que também encolhe: parte do sítio e do tamanho que tem na notificação.
	const small = line.width / said.width;
	const words = {
		x: (mid(line)[0] - mid(plate)[0]) / from.scaleX - (mid(said)[0] - mid(first)[0]),
		y: (mid(line)[1] - mid(plate)[1]) / from.scaleY - (mid(said)[1] - mid(first)[1]),
		scaleX: small / from.scaleX,
		scaleY: small / from.scaleY,
	};
	// Os cantos começam como os da notificação e acabam como os da bolha.
	const css = getComputedStyle(b1);
	const corner = parseFloat(getComputedStyle(note).borderTopLeftRadius);
	const corners = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'] as const;
	const plateCorners = Object.fromEntries(corners.map((c) => [c, `${corner / from.scaleX}px ${corner / from.scaleY}px`]));
	const bubbleCorners = Object.fromEntries(corners.map((c) => [c, `${parseFloat(css[c])}px ${parseFloat(css[c])}px`]));
	const t = gsap
		.timeline()
		.set([typing, dots], { opacity: 0 }, 0)
		.fromTo(lock, { yPercent: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }, { yPercent: -104, borderBottomLeftRadius: 44, borderBottomRightRadius: 44, ...go }, 0)
		.fromTo(b1, { ...from, ...plateCorners }, { ...home, ...bubbleCorners, ...go }, 0)
		.fromTo(b1Text, words, { ...home, ...go }, 0)
		.fromTo(b1, { opacity: 0 }, { opacity: 1, duration: 0.22 }, 0)
		.fromTo(note, { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0.1)
		.fromTo(b1, { '--tail': 0 }, { '--tail': 1, duration: 0.2 }, 0.78)
		.fromTo(chatWho, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, 0.6)
		.fromTo(b2, { opacity: 0, scale: 0.4, transformOrigin: '100% 100%' }, { opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.7)' }, 1.45)
		// A bolha das reticências desprende-se da primeira mensagem.
		.set(typing, { opacity: 1 }, 2.05)
		.fromTo(typing, { y: first.bottom - wait.top - wait.height * 0.96, scale: 0.86, transformOrigin: '0% 100%' }, { y: 0, scale: 1, duration: 0.62, ease: 'power3.out' }, 2.05)
		.fromTo(typing, { '--tail': 0 }, { '--tail': 1, duration: 0.15 }, 2.4)
		.fromTo(dots, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 2.3);
	// Com o telemóvel deitado, a conversa não tem o rosto: o da notificação sai com ela.
	if (chatFace.offsetWidth) {
		const { x, ...rest } = flip(chatFace, head);
		// Sobe um pouco antes de ir para o meio, para não passar à frente da frase.
		t.set(noteAvatar, { opacity: 0 }, 0)
			.fromTo(chatFace, { x }, { x: 0, ...go }, 0)
			.fromTo(chatFace, rest, { y: 0, scaleX: 1, scaleY: 1, duration: 0.95, ease: 'power2.inOut' }, 0);
	}
	return t;
}

/** As reticências transformam-se no rosto, e o rosto traz a apresentação. */
function greeting() {
	const f = box(face);
	const b = box(typing);
	const cx = f.left + f.width / 2;
	const em = parseFloat(getComputedStyle(face).fontSize);
	const shadow = getComputedStyle(face).boxShadow;

	const t = gsap.timeline();
	t.fromTo([chatFace, chatWho, b1, b2], { opacity: 1 }, { opacity: 0, duration: 0.28 }, 0)
		.set(typing, { opacity: 0 }, 0)
		.set(talk, { autoAlpha: 0 }, 0.6)
		.set([...lines.flat(), ...keys, pill, cta, sub], { opacity: 0 }, 0);
	// A bolha torna-se o rosto.
	t.fromTo(
		face,
		{ x: b.left + b.width / 2 - cx, y: b.top + b.height / 2 - (f.top + f.height / 2), scaleX: b.width / face.offsetWidth, scaleY: b.height / face.offsetHeight, rotation: 0, borderColor: 'rgba(255,255,255,0)' },
		{ ...home, rotation: 5, borderColor: 'rgba(255,255,255,1)', duration: 0.5, ease: 'power3.out' },
		0
	)
		.fromTo(face, { boxShadow: faint(shadow) }, { boxShadow: shadow, duration: 0.3 }, 0.04)
		.fromTo(tint, { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0.02)
		.fromTo(photo, { opacity: 0 }, { opacity: 1, duration: 0.26 }, 0.1);
	// Primeira linha: as palavras saem de trás do rosto.
	lines[0].forEach((w) => {
		const r = box(w);
		const beside = r.top < f.bottom && r.bottom > f.top;
		t.fromTo(w, { x: beside ? (cx - (r.left + r.width / 2)) * 0.86 : 0, y: beside ? 0 : -em * 0.7 }, { x: 0, y: 0, duration: 0.55, ease: 'power3.out' }, 0.1).to(w, { opacity: 1, duration: 0.24 }, 0.1);
	});
	// As outras linhas sobem desfocadas.
	lines.slice(1).forEach((line, i) =>
		line.forEach((w, j) =>
			t.fromTo(w, { opacity: 0, y: em * 0.3, filter: 'blur(16px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5, ease: 'power2.out', clearProps: 'filter' }, 0.28 + i * 0.13 + j * 0.05)
		)
	);
	// As teclas caem do topo a rodar, batem e assentam.
	keys.forEach((key, i) => {
		const at = 0.62 + i * 0.4;
		const side = i ? -1 : 1;
		t.set(key, { opacity: 1 }, at)
			.fromTo(key, { x: em * 0.5 * side, y: -(box(key).bottom + em * 0.4) }, { x: 0, y: 0, duration: 0.3, ease: 'power1.in' }, at)
			.fromTo(key, { '--rx': '-190deg', '--ry': `${40 * side}deg`, '--rz': `${-62 * side}deg` }, { '--rx': '0deg', '--ry': '0deg', '--rz': '0deg', duration: 0.42, ease: 'power2.out' }, at)
			.fromTo($('.key-shadow', key), { opacity: 0.15 }, { opacity: 1, duration: 0.1, clearProps: 'opacity' }, at + 0.24)
			.to(key, { y: -em * 0.075, duration: 0.11, ease: 'power2.out' }, at + 0.3)
			.to(key, { y: 0, duration: 0.15, ease: 'power2.in' }, at + 0.41);
	});
	t.to(pill, { opacity: 1, duration: 0.3 }, 1.1).to(cta, { opacity: 1, duration: 0.35 }, 1.12).to(sub, { opacity: 1, duration: 0.35 }, 1.2);
	peelIn(t, stickersInOrder(), 1.18);
	return t;
}

/* ---------- Em que cena se está ---------- */
const kit = [loader, faces, badge, lock, lockFace, note, noteFace, noteAvatar, hint, talk, chatFace, chatWho, b1, b1Text, b2, typing, dots];
/** Arruma uma cena: cada peça no seu lugar, sem movimento. */
const settle = (at: Stage) => {
	gsap.killTweensOf(kit);
	gsap.set(kit, { clearProps: 'all' });
	gsap.set(loader, { display: at === 'start' ? 'block' : 'none' });
	gsap.set(lock, { display: at === 'start' || at === 'lock' ? 'block' : 'none' });
	gsap.set([lockFace, note, hint], { opacity: at === 'lock' ? 1 : 0 });
	gsap.set(talk, { autoAlpha: at === 'chat' ? 1 : 0 });
	gsap.set(hero, { autoAlpha: at === 'hero' ? 1 : 0 });
};
/** Tira da apresentação tudo o que a abertura (ou a história, que também mexe nela) lhe pôs. */
const tidy = () => {
	const stickers = stickersInOrder();
	const parts = [face, photo, tint, ...lines.flat(), ...keys, ...keys.map((key) => $('.key-shadow', key)), pill, cta, sub, ...stickers];
	gsap.set(parts, { clearProps: 'transform,opacity,filter,borderColor,boxShadow,--rx,--ry,--rz' });
	stickers.forEach((st) => peel(st)(1));
};

let stage: Stage = 'start';
let busy = true;
/** O movimento em curso. */
let run: Timeline | null = null;
/** Um gesto feito a meio de um movimento: acelera-o e cumpre-se quando ele acabar. */
let wish = 0;
/** Muda quando a abertura é cortada: o que estava a meio já não continua. */
let turn = 0;
/** Já se chegou à apresentação: a partir daí pode voltar-se até ao princípio. */
let been = false;
let pause = 0;
let minute = 0;
let first: (() => void) | null = null;
/** O último passo veio do teclado ou do logótipo. */
let byKey = false;

/** Corre uma passagem até ao fim. */
const play = (t: Timeline) =>
	new Promise<void>((done) => {
		const mine = turn;
		run = t;
		t.eventCallback('onComplete', () => {
			if (mine === turn) done();
		});
	});
/** A mesma passagem ao contrário: monta-se já no fim, e `back` leva-a para trás. */
const rewind = async (scene: Timeline, back: (t: Timeline) => void) => {
	scene.progress(1, true).pause();
	const t = gsap.timeline();
	back(t);
	await play(t);
	scene.kill();
};
/** Chegou-se a uma cena. Devolve o gesto que ficou à espera. */
const reach = (at: Stage) => {
	const next = wish;
	stage = at;
	busy = false;
	run = null;
	wish = 0;
	return next;
};

/** Do princípio até ao ecrã de bloqueio. O crescimento do Memoji é só CSS: na primeira vez já vai a meio. */
async function begin() {
	const mine = turn;
	busy = true;
	stage = 'start';
	run = null;
	faces.classList.remove('grown');
	await Promise.all(faces.getAnimations().map((a) => a.finished.catch(() => {})));
	if (mine !== turn) return;
	faces.classList.add('grown');
	paintDate();
	sky.play();
	await play(landing().call(() => rollClock(true), [], 0.15));
	settle('lock');
	gsap.fromTo(hint, { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.6 });
	atLock();
}
function atLock() {
	minute = window.setInterval(() => {
		paintDate();
		rollClock(false);
	}, 30000);
	if (reach('lock') > 0) step(1);
}
async function unlock() {
	busy = true;
	clearInterval(minute);
	gsap.killTweensOf(hint);
	gsap.set(talk, { autoAlpha: 1, zIndex: 35 });
	await play(unlocking());
	settle('chat');
	sky.end();
	const next = reach('chat');
	if (next) step(next);
	else pause = window.setTimeout(() => step(1), 1000);
}
async function toHero() {
	busy = true;
	settle('chat');
	tidy();
	gsap.set(hero, { autoAlpha: 1 });
	await play(greeting().call(() => menu.classList.remove('menu-wait'), [], 0.95));
	arrive();
}
/** A apresentação está no ecrã: a página volta a rolar. */
function arrive() {
	clearTimeout(pause);
	clearInterval(minute);
	sky.end();
	settle('hero');
	tidy();
	menu.classList.remove('menu-wait');
	const next = reach('hero');
	been = true;
	first?.();
	first = null;
	if (!isBuilt()) return;
	root.dataset.scene = 'hero';
	dispatchEvent(new Event('hero:change'));
	lenis.start();
	if (next < 0) step(next, byKey);
}

/* As voltas */
async function toChat() {
	busy = true;
	stage = 'chat';
	root.dataset.scene = 'opening';
	lenis.stop();
	menu.classList.add('menu-wait');
	settle('chat');
	tidy();
	gsap.set(hero, { autoAlpha: 1 });
	const scene = greeting();
	await rewind(scene, (t) => t.to(scene, { time: 0, duration: 0.9, ease: 'power2.out' }));
	settle('chat');
	tidy();
	gsap.fromTo(dots, { opacity: 0 }, { opacity: 1, duration: 0.25 });
	gsap.fromTo(typing, { '--tail': 0 }, { '--tail': 1, duration: 0.15 });
	const next = reach('chat');
	if (next) step(next, byKey);
}
async function toLock() {
	busy = true;
	settle('chat');
	gsap.set(talk, { zIndex: 35 });
	gsap.set(lock, { display: 'block' });
	gsap.set([lockFace, note, hint], { opacity: 1 });
	paintDate();
	rollClock(false);
	sky.play();
	const scene = unlocking();
	await rewind(scene, (t) => t.to(scene, { time: 1, duration: 0.34, ease: 'power1.in' }).to(scene, { time: 0, duration: 0.9, ease: 'none' }));
	settle('lock');
	if (byKey) note.focus({ preventScroll: true });
	atLock();
}
async function fromZero() {
	busy = true;
	clearInterval(minute);
	gsap.killTweensOf(hint);
	faces.classList.add('grown');
	gsap.set(loader, { display: 'block' });
	const scene = landing();
	await rewind(scene, (t) =>
		t
			.to(hint, { opacity: 0, duration: 0.2 }, 0)
			.to(scene, { time: 0, duration: 0.85, ease: 'none' }, 0)
			.to(faces, { scale: 0.43, opacity: 0, duration: 0.28, ease: 'power2.in' }, 0.82)
	);
	settle('start');
	await begin();
}

/* ---------- Gestos ---------- */
let rolled = 0;
/** Parado no topo, sem nada aberto por cima: só aí um gesto para cima sai da página. */
const atTop = () =>
	isBuilt() &&
	scrollY <= 1 &&
	moment() <= 0.001 &&
	performance.now() - rolled > 300 &&
	!['web-on', 'flying', 'on-phone', 'in-app'].some((c) => root.classList.contains(c)) &&
	!document.querySelector('dialog[open], #cc:popover-open, .island.open');

const safely = (scene: Promise<void>) =>
	scene.catch((err) => {
		console.error(err);
		finish();
	});
/** Um passo: 1 para a frente, -1 para trás. */
function step(way: number, key = false) {
	byKey = key;
	if (busy) {
		// Enquanto o Memoji cresce, uma rolagem que já vinha de trás não conta.
		if (!run) return;
		wish = way;
		run.timeScale(2.2);
	} else if (way > 0) {
		clearTimeout(pause);
		if (stage === 'lock') safely(unlock());
		else if (stage === 'chat') safely(toHero());
	} else {
		clearTimeout(pause);
		if (stage === 'hero' && atTop()) safely(toChat());
		else if (stage === 'chat') safely(toLock());
		else if (stage === 'lock' && been) safely(fromZero());
	}
}

// Roda do rato e trackpad. O embalo que sobra de um gesto (ou de subir a página) não conta: cada passo pede um gesto novo.
let sum = 0;
let last = 0;
let lastAt = 0;
let since = 0;
let spent = false;
addEventListener(
	'wheel',
	(e) => {
		const d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
		if (e.ctrlKey || !d) return;
		const now = performance.now();
		const gap = now - lastAt;
		const fresh = gap > 160 || d * last < 0 || Math.abs(d) > Math.abs(last) * 1.8 + 10;
		last = d;
		lastAt = now;
		if (stage === 'hero' && !busy && (d > 0 || !atTop())) {
			spent = true;
			sum = since = 0;
			return;
		}
		since ||= now;
		if (fresh) spent = false;
		// Quem continua a rolar com força, e não por embalo, quer mesmo seguir.
		if (spent && (Math.abs(d) < 40 || now - since < 500)) return;
		if (gap > 600 || d * sum < 0) sum = 0;
		sum += d;
		if (sum > -130 && sum < (stage === 'lock' ? 3 : 20)) return;
		step(Math.sign(sum));
		spent = true;
		sum = since = 0;
	},
	{ passive: true }
);

// Dedo: um passo por toque.
let touch: { x: number; y: number } | null = null;
addEventListener(
	'touchstart',
	(e) => {
		const free = e.touches.length === 1 && (stage !== 'hero' || busy || atTop()) && !(e.target as Element).closest('[data-drag], .menu, dialog, #cc');
		touch = free ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
	},
	{ passive: true }
);
addEventListener(
	'touchmove',
	(e) => {
		if (!touch) return;
		const dy = e.touches[0].clientY - touch.y;
		if (Math.abs(dy) < Math.abs(e.touches[0].clientX - touch.x)) return;
		if (dy > 56) step(-1);
		else if (dy < -24 && stage !== 'hero') step(1);
		else return;
		touch = null;
	},
	{ passive: true }
);

addEventListener('keydown', (e) => {
	const on = e.target as Element;
	if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || on.closest?.('input, textarea, select')) return;
	const press = e.key === ' ' || e.key === 'Enter';
	const up = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
	if (!up && !press && !['ArrowDown', 'PageDown', 'End'].includes(e.key)) return;
	// Num botão ou num link, o espaço e o Enter são dele.
	if (press && on.closest?.('a, button')) return;
	if (stage === 'hero' && !busy && !(up && !e.repeat && atTop())) return;
	e.preventDefault();
	if (!e.repeat) step(up ? -1 : 1, true);
});

lock.addEventListener('click', () => step(1));
talk.addEventListener('click', () => step(1));
addEventListener('scroll', () => (rolled = performance.now()), { passive: true });
// Se o ecrã mudar de tamanho a meio de uma passagem, ela acaba já: as medidas eram as do tamanho antigo.
let width = innerWidth;
addEventListener('resize', () => {
	if (innerWidth === width) return;
	width = innerWidth;
	if (busy) run?.progress(1);
});

/* ---------- O que o resto da página usa ---------- */

/** A abertura completa. Termina com a apresentação no ecrã. */
export const runIntro = () =>
	new Promise<void>((done, fail) => {
		first = done;
		begin().catch(fail);
	});

/** Estado final da abertura, sem animação (visita repetida ou link direto). */
export function skipIntro() {
	settle('hero');
	menu.classList.remove('menu-wait');
	reach('hero');
	been = true;
}

/** Acaba já com a abertura, em qualquer ponto: quem segue um link não fica à espera dela. */
export function finish() {
	if (stage === 'hero' && !busy) return;
	turn++;
	wish = 0;
	run?.kill();
	arrive();
}

/** No topo da página, volta ao ecrã de bloqueio. Devolve `false` se não for o caso. */
export function backToLock() {
	if (busy || stage !== 'hero' || !atTop()) return false;
	step(-1, true);
	wish = -1;
	return true;
}
