// Abertura: rostos (criança → hoje), ecrã de bloqueio, desbloqueio e a conversa até à apresentação.
import { $, $$, box } from '../shared/dom';
import { lang } from '../shared/prefs';
import { gsap } from '../shared/smooth';
import { film } from './film';
import { peelIn, stickersInOrder } from './hero';

/** Valores para um elemento, no seu lugar final, parecer estar no retângulo `from`. */
export const flip = (el: Element, from: DOMRect) => {
	const to = box(el);
	return {
		x: from.left + from.width / 2 - (to.left + to.width / 2),
		y: from.top + from.height / 2 - (to.top + to.height / 2),
		scaleX: from.width / (to.width || 1),
		scaleY: from.height / (to.height || 1),
	};
};

const locale = lang === 'pt' ? 'pt-PT' : 'en-US';
const strips = $$('[data-strip]');
const lockDate = $('[data-lock-date]');

const paintDate = () => {
	const text = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
	lockDate.textContent = text.charAt(0).toUpperCase() + text.slice(1);
};

/** Os números do relógio rolam até à hora certa, como num ecrã de bloqueio. */
export const rollClock = (animate: boolean) => {
	const now = new Date();
	const digits = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`.split('').map(Number);
	strips.forEach((strip, i) => {
		const to = -(10 + digits[i]) * 5;
		if (!animate) return gsap.set(strip, { yPercent: to });
		gsap.fromTo(strip, { yPercent: -Math.floor(Math.random() * 10) * 5 }, { yPercent: to, duration: 1.05 + i * 0.14, ease: 'power3.out' });
	});
};

const waitForUnlock = (lock: HTMLElement) =>
	new Promise<void>((resolve) => {
		let startY = 0;
		const done = () => {
			removeEventListener('wheel', onWheel);
			removeEventListener('touchstart', onStart);
			removeEventListener('touchmove', onMove);
			removeEventListener('keydown', onKey);
			lock.removeEventListener('click', done);
			resolve();
		};
		const onWheel = (e: WheelEvent) => e.deltaY > 2 && done();
		const onStart = (e: TouchEvent) => (startY = e.touches[0].clientY);
		const onMove = (e: TouchEvent) => startY - e.touches[0].clientY > 24 && done();
		const onKey = (e: KeyboardEvent) => {
			if (['ArrowDown', 'PageDown', ' ', 'Enter', 'Spacebar'].includes(e.key) && !(e.target instanceof HTMLInputElement)) {
				e.preventDefault();
				done();
			}
		};
		addEventListener('wheel', onWheel, { passive: true });
		addEventListener('touchstart', onStart, { passive: true });
		addEventListener('touchmove', onMove, { passive: true });
		addEventListener('keydown', onKey);
		lock.addEventListener('click', done);
	});

/** Estado final da abertura, sem animação (visita repetida ou link direto). */
export function skipIntro() {
	$('[data-loader]').style.display = 'none';
	gsap.set('[data-lock]', { autoAlpha: 0, display: 'none' });
	gsap.set('[data-opening]', { autoAlpha: 0 });
	gsap.set('[data-hero]', { autoAlpha: 1 });
	$('[data-menu]').classList.remove('menu-wait');
}

/** A abertura completa. Termina com a apresentação no ecrã. */
export async function runIntro() {
	const loader = $('[data-loader]');
	const faces = $('[data-faces]');
	const faceImgs = $$('img', faces);
	const lock = $('[data-lock]');
	const lockFace = $('[data-lock-face]');
	const note = $('[data-note]');
	const noteAvatar = $('.note-face .avatar', note);
	const noteFace = $('[data-note-face]');
	const hint = $('[data-lock-hint]');
	const opening = $('[data-opening]');
	const chatFace = $('[data-chat-face]');
	const chatWho = $('.chat-who', opening);
	const b1 = $('[data-b1]');
	const b2 = $('[data-b2]');
	const typing = $('[data-typing]');
	const hero = $('[data-hero]');
	const heroFace = $('[data-hero-face]');
	const menu = $('[data-menu]');

	paintDate();

	// 1. Rostos: de criança a hoje. A passagem é só CSS e já vai a meio; aqui espera-se que acabe.
	document.documentElement.classList.remove('quick');
	const growing = [faces, ...faceImgs].flatMap((el) => el.getAnimations());
	await Promise.all(growing.map((a) => a.finished.catch(() => {})));
	faces.classList.add('grown');

	// 2. Ecrã de bloqueio: o rosto voa para a notificação e as nuvens começam a andar.
	const sky = film($('[data-lock-wall]'));
	sky.play();
	const target = box(noteFace);
	gsap.set(noteAvatar, { opacity: 0 });
	const t2 = gsap.timeline();
	const fr = box(faces);
	t2.to(loader, { backgroundColor: 'rgba(0,0,0,0)', duration: 0.55, ease: 'power2.inOut' }, 0)
		.to(
			faces,
			{
				x: target.left + target.width / 2 - (fr.left + fr.width / 2),
				y: target.top + target.height / 2 - (fr.top + fr.height / 2),
				scale: target.width / (fr.width / (gsap.getProperty(faces, 'scale') as number)),
				borderRadius: '50%',
				duration: 0.85,
				ease: 'power3.inOut',
			},
			0.05
		)
		.to($('.faces-badge', faces), { opacity: 0, duration: 0.2 }, 0.05)
		.fromTo(lockFace, { y: -24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }, 0.15)
		.call(() => rollClock(true), [], 0.15)
		.fromTo(note, { y: 46, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.3)' }, 0.45)
		.set(noteAvatar, { opacity: 1 }, 0.9)
		.set(loader, { display: 'none' }, 0.92)
		.to(hint, { opacity: 1, duration: 0.6 }, 1.6);
	const minute = setInterval(() => {
		paintDate();
		rollClock(false);
	}, 30000);

	// 3. Espera que o visitante entre (rola, desliza, carrega ou toca).
	await waitForUnlock(lock);
	clearInterval(minute);
	t2.progress(1);

	// 4. Desbloqueio: o ecrã sobe e a notificação torna-se a primeira mensagem.
	gsap.set(opening, { autoAlpha: 1 });
	const nb = box(note);
	const nf = box(noteFace);
	const t3 = gsap.timeline();
	t3.to(lock, { yPercent: -104, borderBottomLeftRadius: 44, borderBottomRightRadius: 44, duration: 0.95, ease: 'power3.inOut' }, 0)
		.set(note, { opacity: 0 }, 0)
		.fromTo(b1, { ...flip(b1, nb), opacity: 1, transformOrigin: '50% 50%' }, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.95, ease: 'power3.inOut' }, 0)
		.fromTo(chatFace, { ...flip(chatFace, nf), opacity: 1 }, { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.95, ease: 'power3.inOut' }, 0)
		.fromTo(chatWho, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, 0.6)
		.fromTo(b1, { '--tail': 0 }, { '--tail': 1, duration: 0.2 }, 0.78)
		.set(lock, { display: 'none' }, 1)
		.fromTo(b2, { opacity: 0, scale: 0.4, transformOrigin: '100% 100%' }, { opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.7)' }, 1.45)
		// A bolha das reticências desprende-se da primeira mensagem.
		.set(typing, { opacity: 1 }, 2.05)
		.fromTo(
			typing,
			{ y: box(b1).bottom - box(typing).top - box(typing).height * 0.92, scale: 0.86, transformOrigin: '0% 100%' },
			{ y: 0, scale: 1, duration: 0.62, ease: 'power3.out' },
			2.05
		)
		.fromTo(typing, { '--tail': 0 }, { '--tail': 1, duration: 0.15 }, 2.4)
		.fromTo($('.dots', typing), { opacity: 0 }, { opacity: 1, duration: 0.25 }, 2.3);
	await t3.then();
	sky.end();
	await new Promise((r) => setTimeout(r, 1000));

	// 5. As reticências transformam-se no rosto, e o rosto traz a apresentação.
	gsap.set(hero, { autoAlpha: 1 });
	const t4 = heroIn(hero, heroFace, typing);
	t4.to([chatFace, chatWho, b1, b2], { opacity: 0, duration: 0.28 }, 0)
		.set(typing, { opacity: 0 }, 0)
		.call(() => menu.classList.remove('menu-wait'), [], 0.95)
		.set(opening, { autoAlpha: 0 }, 0.6);
	await t4.then();
}

/** Entrada da apresentação a partir da bolha `from`. */
function heroIn(hero: HTMLElement, face: HTMLElement, from: HTMLElement) {
	const photo = $('img', face);
	const tint = $('.hero-face-tint', face);
	const keys = $$('.key', hero);
	const pill = $('.status', hero);
	const cta = $('.cta', hero);
	const sub = $('.hero-sub', hero);
	const stickers = stickersInOrder();
	const lines = $$('.line', hero).map((line) => $$('.w', line));
	const f = box(face);
	const b = box(from);
	const cx = f.left + f.width / 2;
	const em = parseFloat(getComputedStyle(face).fontSize);

	const tl = gsap.timeline();
	tl.set([...lines.flat(), ...keys, pill, cta, sub], { opacity: 0 }, 0);
	// A bolha torna-se o rosto.
	tl.fromTo(
		face,
		{ x: b.left + b.width / 2 - cx, y: b.top + b.height / 2 - (f.top + f.height / 2), scaleX: b.width / face.offsetWidth, scaleY: b.height / face.offsetHeight, rotation: 0, borderColor: 'rgba(255,255,255,0)' },
		{ x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 5, borderColor: 'rgba(255,255,255,1)', duration: 0.5, ease: 'power3.out' },
		0
	)
		.fromTo(tint, { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0.02)
		.fromTo(photo, { opacity: 0 }, { opacity: 1, duration: 0.26 }, 0.1);
	// Primeira linha: as palavras saem de trás do rosto.
	lines[0].forEach((w) => {
		const r = box(w);
		const beside = r.top < f.bottom && r.bottom > f.top;
		tl.fromTo(w, { x: beside ? (cx - (r.left + r.width / 2)) * 0.86 : 0, y: beside ? 0 : -em * 0.7 }, { x: 0, y: 0, duration: 0.55, ease: 'power3.out' }, 0.1).to(w, { opacity: 1, duration: 0.24 }, 0.1);
	});
	// As outras linhas sobem desfocadas.
	lines.slice(1).forEach((line, i) =>
		line.forEach((w, j) =>
			tl.fromTo(w, { opacity: 0, y: em * 0.3, filter: 'blur(16px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.5, ease: 'power2.out', clearProps: 'filter' }, 0.28 + i * 0.13 + j * 0.05)
		)
	);
	// As teclas caem do topo a rodar, batem e assentam.
	keys.forEach((key, i) => {
		const at = 0.62 + i * 0.4;
		const side = i ? -1 : 1;
		tl.set(key, { opacity: 1 }, at)
			.fromTo(key, { x: em * 0.5 * side, y: -(box(key).bottom + em * 0.4) }, { x: 0, y: 0, duration: 0.3, ease: 'power1.in' }, at)
			.fromTo(key, { '--rx': '-190deg', '--ry': `${40 * side}deg`, '--rz': `${-62 * side}deg` }, { '--rx': '0deg', '--ry': '0deg', '--rz': '0deg', duration: 0.42, ease: 'power2.out' }, at)
			.fromTo($('.key-shadow', key), { opacity: 0.15 }, { opacity: 1, duration: 0.1, clearProps: 'opacity' }, at + 0.24)
			.to(key, { y: -em * 0.075, duration: 0.11, ease: 'power2.out' }, at + 0.3)
			.to(key, { y: 0, duration: 0.15, ease: 'power2.in' }, at + 0.41);
	});
	tl.to(pill, { opacity: 1, duration: 0.3 }, 1.1).to(cta, { opacity: 1, duration: 0.35 }, 1.12).to(sub, { opacity: 1, duration: 0.35 }, 1.2);
	peelIn(tl, stickers, 1.18);
	return tl;
}
