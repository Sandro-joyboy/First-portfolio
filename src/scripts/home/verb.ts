// O verbo da apresentação. Cada palavra chega à maneira da ferramenta de que fala: a primeira é selecionada e
// redimensionada, a segunda escreve-se em código, a terceira salta com uma bola (que fica a ser o ponto do "i") e a
// quarta é cortada como um clipe de vídeo. As medidas são todas em "em" do título, a contar da linha de base: a
// composição é a mesma em qualquer ecrã e nas duas línguas.
import { calm } from '../shared/prefs';
import { gsap } from '../shared/smooth';
import { changed, shrunk } from './hero';

const root = document.documentElement;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Caixa de seleção: folga até à tinta das letras, e os lados de cima e de baixo. */
const BOX = { left: 0.07, right: 0.06, top: -0.83, bottom: 0.28 };
/** Moldura do corte: largura das pegas e folga entre elas e a palavra. */
const TRIM = { bar: 0.14, left: 0.085, right: 0.04 };
/** Com a moldura, a palavra chega-se para o lado, para a pega da esquerda não sair da margem. */
const NUDGE = 0.125;
const CARET = { gap: 0.045, top: -0.8, bottom: 0.22 };
const NEEDLE = { top: -0.87, length: 1.19 };
/** Altura das letras esmagadas e tamanho da palavra no ponto mais pequeno. */
const FLAT = 0.07;
const SMALL = 0.48;

interface Word {
	text: string;
	/** Largura que ocupa na frase. */
	w: number;
	/** Onde começa e acaba a tinta. */
	l: number;
	r: number;
	/** Onde começa cada letra. */
	x: number[];
}

export function verbLoop() {
	const wrap = document.querySelector<HTMLElement>('[data-verb]');
	if (!wrap || calm()) return;
	const slot = wrap.querySelector<HTMLElement>('[data-verb-slot]')!;
	const verbs: string[] = JSON.parse(wrap.dataset.verbs!);
	const live = document.createElement('span');
	live.className = 'verb-live';
	live.innerHTML =
		'<span class="verb-word"></span><span class="verb-word"></span><span class="verb-word verb-ghost"></span>' +
		'<span class="verb-o">' +
		'<span class="verb-box"><i></i><i></i><i></i><i></i></span>' +
		'<span class="verb-trim"><i></i><i></i></span>' +
		'<i class="verb-needle"></i><i class="verb-ball"></i><i class="verb-caret"></i>' +
		'<span class="verb-size"><b></b></span>' +
		'<svg class="verb-arrow" viewBox="0 0 16 16"><path d="M1.5 1.5 13.8 7 8.6 8.8 6.2 13.8Z"/></svg>' +
		'</span>' +
		'<span class="verb-code"><span>&lt;</span><b></b><span>/&gt;</span></span>';
	const q = <T extends Element = HTMLElement>(name: string) => live.querySelector<T>(name)!;
	/** A palavra que está, a que vem e uma escondida, só para medir. */
	const [now, next, ghost] = live.querySelectorAll<HTMLElement>('.verb-word');
	const origin = q('.verb-o');
	const box = q('.verb-box');
	const knobs = [...box.children] as HTMLElement[];
	const trim = q('.verb-trim');
	const needle = q('.verb-needle');
	const ball = q('.verb-ball');
	const caret = q('.verb-caret');
	const label = q('.verb-size');
	const arrow = q<SVGElement>('.verb-arrow');
	const tag = q('.verb-code');

	/* ---------- Medidas ---------- */
	const em = (n: number) => `${n.toFixed(4)}em`;
	const px = () => parseFloat(getComputedStyle(slot).fontSize);
	const spell = (el: HTMLElement, text: string) => {
		el.innerHTML = [...text].map((c) => `<i>${c}</i>`).join('');
		return [...el.children] as HTMLElement[];
	};
	const Q = 200;
	const pen = Object.assign(document.createElement('canvas'), { width: Q, height: Q * 1.5 }).getContext('2d', { willReadFrequently: true })!;
	/** O ponto do "i": o meio, a contar do início da letra e da linha de base, e o tamanho. */
	let dot = { x: 0.113, y: -0.66, size: 0.135 };
	/** Do cimo da linha até à linha de base. */
	let base = 0.97;
	const readDot = () => {
		// Desenha-se a letra e lê-se de cima para baixo, até ao fim da primeira mancha.
		pen.clearRect(0, 0, Q, Q * 1.5);
		pen.fillText('i', Q / 4, Q);
		const ink = pen.getImageData(0, 0, Q, Q).data;
		const row = (y: number) => {
			const on: number[] = [];
			for (let x = 0; x < Q; x++) if (ink[(y * Q + x) * 4 + 3] > 127) on.push(x);
			return on;
		};
		let top = 0;
		while (top < Q && !row(top).length) top++;
		let end = top;
		while (end < Q && row(end).length) end++;
		const mid = row((top + end) >> 1);
		const size = (end - top) / Q;
		// Há navegadores que baralham a leitura do desenho: nesse caso ficam as medidas de origem.
		if (size > 0.07 && size < 0.2) dot = { x: ((mid[0] + mid.at(-1)! + 1) / 2 - Q / 4) / Q, y: (top + end) / 2 / Q - 1, size };
	};
	const measure = (text: string): Word => {
		const size = px() * shrunk();
		const cells = spell(ghost, text);
		const from = ghost.getBoundingClientRect();
		const x = cells.map((c) => (c.getBoundingClientRect().left - from.left) / size);
		return { text, w: from.width / size, l: -pen.measureText(text[0]).actualBoundingBoxLeft / Q, r: x.at(-1)! + pen.measureText(text.at(-1)!).actualBoundingBoxRight / Q, x };
	};
	let size = 0;
	let words: Word[] = [];
	/** O que a última palavra era antes do corte. */
	let clip: Word;
	const survey = () => {
		size = px();
		const css = getComputedStyle(slot);
		pen.font = `${css.fontWeight} ${Q}px ${css.fontFamily}`;
		readDot();
		base = (origin.getBoundingClientRect().top - live.getBoundingClientRect().top) / shrunk() / size;
		live.style.setProperty('--base', em(base));
		live.style.setProperty('--dot', em(dot.size));
		words = verbs.map(measure);
		clip = measure(wrap.dataset.clip!);
	};
	const dotOf = (w: Word) => w.x[w.text.indexOf('i')] + dot.x;
	const boxOf = (w: Word) => ({ bl: w.l - BOX.left, br: w.r + BOX.right, bt: BOX.top, bb: BOX.bottom });
	const trimOf = (w: Word) => ({ tl: w.l + NUDGE - TRIM.left - TRIM.bar, tr: w.r + NUDGE + TRIM.right + TRIM.bar, x: NUDGE, space: w.r + NUDGE + TRIM.right + TRIM.bar - 0.035 });

	/* ---------- O que se vê ---------- */
	const blank = {
		/** Largura que a palavra ocupa na frase: a tecla e o que vem a seguir andam com ela. */
		space: 0,
		x: 0,
		/** Tamanho da palavra, a partir do canto da caixa. */
		sx: 1,
		sy: 1,
		/** Opacidade da palavra que está e da que vem, e o que se vê de cada uma. */
		out: 1,
		in: 0,
		left: -1,
		right: 9,
		reveal: 9,
		// Caixa de seleção: os quatro lados, a opacidade e o tamanho das pegas.
		bl: 0,
		br: 0,
		bt: 0,
		bb: 0,
		box: 0,
		knob: 0,
		// Moldura do corte.
		tl: 0,
		tr: 0,
		trim: 0,
		// Cursor de texto: lugar, cimo e fundo.
		cx: 0,
		ct: CARET.top,
		cb: CARET.bottom,
		caret: 0,
		// A bola e a agulha que sai dela.
		dx: 0,
		dy: 0,
		ball: 0,
		needle: 0,
		// A seta do rato e a etiqueta com o tamanho.
		ax: 0,
		ay: 0,
		arrow: 0,
		press: 1,
		label: 0,
	};
	const s = { ...blank };
	const cut = (el: HTMLElement, from: number, to: number) => (el.style.clipPath = from <= -1 && to >= 9 ? '' : `inset(-0.5em calc(100% - ${em(to)}) -0.5em ${em(from)})`);
	const paint = () => {
		wrap.style.width = em(s.space);
		const body = s.x || s.sx !== 1 || s.sy !== 1 ? `translateX(${em(s.x)}) scale(${s.sx.toFixed(4)},${s.sy.toFixed(4)})` : '';
		now.style.transform = body;
		next.style.transform = body;
		now.style.opacity = String(s.out);
		next.style.opacity = String(s.in);
		cut(now, s.left, s.right);
		cut(next, -1, s.reveal);
		box.style.cssText = `transform:translate(${em(s.bl)},${em(s.bt)});width:${em(s.br - s.bl)};height:${em(s.bb - s.bt)};opacity:${s.box}`;
		knobs.forEach((k) => (k.style.scale = String(s.knob)));
		trim.style.cssText = `transform:translateX(${em(s.tl)});width:${em(s.tr - s.tl)};opacity:${s.trim}`;
		caret.style.cssText = `transform:translate(${em(s.cx)},${em(s.ct)});height:${em(s.cb - s.ct)};opacity:${s.caret}`;
		ball.style.cssText = `transform:translate(${em(s.dx)},${em(s.dy)}) translate(-50%,-50%) scale(${s.ball.toFixed(4)})`;
		needle.style.cssText = `transform:translate(${em(s.dx)},${em(s.dy)});height:${em(s.needle)}`;
		arrow.style.cssText = `transform:translate(${em(s.ax)},${em(s.ay)}) scale(${s.press});opacity:${s.arrow}`;
		label.style.cssText = `transform:translate(${em(s.ax + 0.17)},${em(s.ay + 0.25)});opacity:${s.label}`;
	};
	/** A palavra parada, com o que a acompanha: a caixa, o cursor de texto, o ponto azul ou a moldura. */
	const rest = (i: number) => {
		const w = words[i];
		gsap.killTweensOf([...now.children, ...next.children, ...tag.children]);
		spell(now, i === 2 ? w.text.replace('i', 'ı') : w.text);
		next.textContent = '';
		tag.classList.remove('on');
		Object.assign(s, blank, { space: w.w, cx: w.r + CARET.gap }, boxOf(w));
		if (i === 0) s.box = s.knob = 1;
		else if (i === 1) s.caret = 1;
		else if (i === 2) Object.assign(s, { dx: dotOf(w), dy: dot.y, ball: 1 });
		else Object.assign(s, trimOf(w), { trim: 1 });
		caret.classList.toggle('blink', i === 1);
		slot.textContent = w.text;
		wrap.dataset.at = String(i);
		paint();
	};
	const film = () => gsap.timeline({ onUpdate: paint });

	/* ---------- A primeira palavra ganha companhia ---------- */
	const enter: ((w: Word) => gsap.core.Timeline)[] = [
		// A seta chega e seleciona-a.
		(w) => {
			const to = boxOf(w);
			const out = 0.07;
			Object.assign(s, { bl: to.bl - out, br: to.br + out, bt: to.bt - out, bb: to.bb + out, box: 0, knob: 0, ax: w.r + 0.45, ay: 0.8 });
			return film()
				.to(s, { ax: w.r * 0.74, ay: -0.2, duration: 0.55, ease: 'power3.out' }, 0)
				.to(s, { arrow: 1, duration: 0.25 }, 0)
				.to(s, { press: 0.84, duration: 0.08, yoyo: true, repeat: 1 }, 0.65)
				.to(s, { ...to, duration: 0.24, ease: 'power3.out' }, 0.72)
				.to(s, { box: 1, duration: 0.12 }, 0.72)
				.to(s, { knob: 1, duration: 0.2, ease: 'back.out(2.4)' }, 0.86)
				.to(s, { ax: w.r + 0.4, ay: 0.7, duration: 0.42, ease: 'power2.in' }, 1.1)
				.to(s, { arrow: 0, duration: 0.2 }, 1.32);
		},
		() => {
			caret.classList.remove('blink');
			s.caret = 0;
			return film().to(s, { caret: 1, duration: 0.15 });
		},
		() => {
			s.ball = 0.5;
			return film().to(s, { ball: 1, duration: 0.45, ease: 'back.out(3)' });
		},
		(w) => {
			const { tl, tr, ...rest } = trimOf(w);
			Object.assign(s, { trim: 0, x: 0, space: w.w, tl: tl - 0.12, tr: tr + 0.12 });
			return film().to(s, { trim: 1, duration: 0.15 }, 0).to(s, { tl, tr, ...rest, duration: 0.4, ease: 'power3.out' }, 0);
		},
	];

	/* ---------- As passagens, de uma palavra para a seguinte ---------- */
	const change: ((a: Word, b: Word) => gsap.core.Timeline)[] = [
		// Redimensionar: a moldura dá lugar à seleção, a seta puxa o canto e a palavra encolhe, troca e volta a crescer.
		(a, b) => {
			const from = boxOf(a);
			const to = boxOf(b);
			const tall = BOX.bottom - BOX.top;
			const first = from.br - from.bl;
			const last = to.br - to.bl;
			let wide = first;
			spell(next, b.text);
			now.style.transformOrigin = `${em(from.bl)} ${em(base + BOX.top)}`;
			next.style.transformOrigin = `${em(to.bl)} ${em(base + BOX.top)}`;
			/** O canto da caixa acompanha a palavra, e a seta e a etiqueta acompanham o canto. */
			const corner = () => {
				s.br = s.bl + wide * s.sx;
				s.bb = s.bt + tall * s.sy;
				s.ax = s.br - 0.015;
				s.ay = s.bb - 0.015;
				label.firstElementChild!.textContent = `${Math.round(wide * s.sx * size)} × ${Math.round(tall * s.sy * size)}`;
			};
			Object.assign(s, { bl: s.tl, br: s.tr, bt: BOX.top, bb: BOX.bottom, ax: from.br + 0.55, ay: from.bb + 0.6 });
			return film()
				.to(s, { box: 1, duration: 0.14 }, 0)
				.to(s, { trim: 0, duration: 0.2 }, 0.06)
				.to(s, { ...from, x: 0, duration: 0.34, ease: 'power3.out' }, 0.08)
				.to(s, { space: a.w, duration: 0.36, ease: 'power2.inOut' }, 0.12)
				.to(s, { knob: 1, duration: 0.2, ease: 'back.out(2.4)' }, 0.26)
				.to(s, { arrow: 1, duration: 0.2 }, 0.26)
				.to(s, { ax: from.br - 0.015, ay: from.bb - 0.015, duration: 0.44, ease: 'power3.out' }, 0.26)
				.to(s, { press: 0.86, duration: 0.1 }, 0.76)
				.to(s, { label: 1, duration: 0.12 }, 0.86)
				.to(s, { sx: SMALL, sy: SMALL, duration: 0.4, ease: 'power2.inOut', onUpdate: corner }, 0.86)
				.call(
					() => {
						// A caixa é a mesma na troca: a palavra nova começa apertada na largura da antiga.
						Object.assign(s, { out: 0, in: 1, sx: (SMALL * first) / last });
						wide = last;
					},
					[],
					1.27
				)
				.to(s, { sx: 1, sy: 1, bl: to.bl, duration: 0.56, ease: 'power3.out', onUpdate: corner }, 1.28)
				.to(s, { space: b.w, duration: 0.5, ease: 'power2.inOut' }, 1.14)
				.to(s, { label: 0, duration: 0.16 }, 1.96)
				.to(s, { press: 1, duration: 0.1 }, 1.96)
				.to(s, { ax: to.br + 0.4, ay: to.bb + 0.5, duration: 0.42, ease: 'power2.in' }, 2.08)
				.to(s, { arrow: 0, duration: 0.2 }, 2.3);
		},
		// Código: a caixa fecha-se sobre a palavra e a seguinte escreve-se como uma etiqueta, que passa a título letra a letra.
		(a, b) => {
			const shut = a.l - BOX.left + 0.03;
			const big = spell(next, b.text);
			const [open, word, close] = [...tag.children] as HTMLElement[];
			const small = spell(word, b.text.toLowerCase());
			// O tamanho da etiqueta é o que a faz caber no lugar da palavra: nada à volta precisa de se mexer.
			gsap.set([open, close], { opacity: 0 });
			gsap.set(small, { visibility: 'hidden' });
			tag.classList.add('on');
			tag.style.fontSize = '1em';
			const k = size * shrunk();
			const each = small[1].getBoundingClientRect().left - small[0].getBoundingClientRect().left;
			const fs = gsap.utils.clamp(0.42, 0.56, ((b.w + 0.06) * k) / tag.getBoundingClientRect().width);
			tag.style.fontSize = em(fs);
			const step = (each / k) * fs;
			const type = 0.76;
			const done = type + small.length * 0.085 + 0.26;
			const ink = getComputedStyle(word).color;
			const text = getComputedStyle(now).color;
			gsap.set(small, { display: 'none' });
			gsap.set(big, { opacity: 0 });
			s.right = s.br;
			const t = film()
				.to(s, { knob: 0, duration: 0.1 }, 0)
				.to(s, { br: shut, right: shut, duration: 0.42, ease: 'power2.inOut' }, 0.04)
				.to(s, { space: b.w, duration: 0.42, ease: 'power2.inOut' }, 0.04)
				.set(s, { out: 0, in: 1, box: 0, caret: 1, cx: shut - 0.015, ct: BOX.top, cb: BOX.bottom }, 0.46)
				.to([open, close], { opacity: 1, duration: 0.12 }, 0.48)
				.to(s, { cx: step, ct: -0.84 * fs, cb: 0.23 * fs, duration: 0.18, ease: 'power2.out' }, 0.48)
				.to([open, close], { opacity: 0, duration: 0.14 }, done)
				.to(s, { cx: b.r + CARET.gap, ct: CARET.top, cb: CARET.bottom, duration: 0.34, ease: 'power3.out' }, done + 0.02);
			small.forEach((el, i) => {
				const at = type + i * 0.085;
				t.set(el, { display: 'inline-block', visibility: 'visible', opacity: 0.2 }, at)
					.set(s, { cx: step * (i + 2) }, at)
					.to(el, { opacity: 1, duration: 0.1 }, at)
					.to(el, { opacity: 0, duration: 0.12 }, done + i * 0.035);
			});
			big.forEach((el, i) => {
				const at = done + i * 0.035;
				t.fromTo(el, { x: (step * (i + 1) - b.x[i]) * size, scale: fs * 1.1, color: ink }, { x: 0, scale: 1, duration: 0.32, ease: 'power3.out', immediateRender: false }, at)
					.to(el, { opacity: 1, duration: 0.14 }, at)
					.to(el, { color: text, duration: 0.24 }, at + 0.12);
			});
			return t;
		},
		// Animação: o cursor encolhe até ser uma bola, que esmaga a palavra. A nova salta e a bola pousa no "i".
		(a, b) => {
			const hit = (a.l + a.r) / 2;
			const old = [...now.children] as HTMLElement[];
			const big = spell(next, b.text.replace('i', 'ı'));
			const stem = big[b.text.indexOf('i')];
			const middle = (w: Word, i: number) => (w.x[i] + (w.x[i + 1] ?? w.w)) / 2;
			/** Quanto mais longe do sítio onde a bola bate, mais tarde uma letra dá por isso. */
			const far = (w: Word, i: number) => Math.abs(middle(w, i) - hit);
			/** Esmagada, a palavra espalha-se até à largura da seguinte e empurra a tecla. */
			const spread = b.w / a.w;
			caret.classList.remove('blink');
			gsap.set(big, { scaleY: FLAT });
			Object.assign(s, { dx: s.cx + 0.013, dy: -0.3 });
			const t = film()
				.to(s, { ct: -0.35, cb: -0.25, duration: 0.18, ease: 'power2.in' }, 0)
				.to(s, { ball: 1, duration: 0.16 }, 0.1)
				.to(s, { caret: 0, duration: 0.06 }, 0.2)
				.to(s, { dx: hit, duration: 0.56, ease: 'sine.inOut' }, 0.16)
				.to(s, { dy: -1.06, duration: 0.3, ease: 'power2.out' }, 0.16)
				.to(s, { dy: -dot.size / 2, duration: 0.26, ease: 'power2.in' }, 0.46)
				.to(s, { space: b.w, duration: 0.24, ease: 'power2.inOut' }, 0.6)
				.set(s, { out: 0, in: 1 }, 0.82)
				.to(s, { dx: dotOf(b), duration: 0.6, ease: 'sine.inOut' }, 0.82)
				.to(s, { dy: -1.13, duration: 0.33, ease: 'power2.out' }, 0.82)
				.to(s, { dy: dot.y, duration: 0.27, ease: 'power2.in' }, 1.15)
				// Pousa: o "i" cede um pouco e a bola ainda dá um salto pequeno.
				.to(stem, { scaleY: 0.93, duration: 0.06 }, 1.42)
				.to(stem, { scaleY: 1, duration: 0.26, ease: 'back.out(3)' }, 1.48)
				.to(s, { dy: dot.y - 0.085, duration: 0.11, ease: 'power1.out' }, 1.44)
				.to(s, { dy: dot.y, duration: 0.13, ease: 'power1.in' }, 1.55);
			old.forEach((el, i) => t.to(el, { scaleY: FLAT, scaleX: spread, x: middle(a, i) * (spread - 1) * size, duration: 0.15, ease: 'power2.in' }, 0.6 + far(a, i) * 0.05));
			big.forEach((el, i) => t.to(el, { scaleY: 1, duration: 0.44, ease: 'back.out(1.9)' }, 0.82 + far(b, i) * 0.05));
			return t;
		},
		// Vídeo: a bola larga uma agulha que percorre a palavra e a troca, e a moldura corta o que está a mais.
		(a, b) => {
			const stem = now.children[a.text.indexOf('i')];
			const start = Math.min(a.l, clip.l) - 0.05;
			const end = Math.max(a.r, clip.r) + 0.04;
			const whole = trimOf(clip);
			const { tr, space } = trimOf(b);
			spell(next, clip.text);
			return film()
				.to(s, { dy: dot.y + 0.035, duration: 0.1, ease: 'sine.out' }, 0)
				.to(stem, { scaleY: 0.94, duration: 0.1 }, 0)
				.to(stem, { scaleY: 1, duration: 0.24, ease: 'back.out(3)' }, 0.1)
				.to(s, { dx: start, duration: 0.42, ease: 'sine.inOut' }, 0.1)
				.to(s, { dy: -1.1, duration: 0.21, ease: 'power2.out' }, 0.1)
				.to(s, { dy: NEEDLE.top, duration: 0.21, ease: 'power2.in' }, 0.31)
				.to(s, { needle: NEEDLE.length, duration: 0.2, ease: 'power2.out' }, 0.48)
				.set(s, { in: 1, left: start, reveal: start }, 0.66)
				.to(s, { dx: end, left: end, reveal: end, duration: 0.6, ease: 'sine.inOut' }, 0.68)
				.to(s, { space: Math.max(a.w, whole.space), duration: 0.3, ease: 'power2.inOut' }, 0.98)
				// A agulha torna-se a pega da direita, e a da esquerda, encostada a ela, abre a moldura.
				.set(s, { out: 0, left: -1, reveal: 9, tl: end - TRIM.bar * 2, tr: end }, 1.28)
				.to(s, { trim: 1, duration: 0.1 }, 1.28)
				.to(s, { needle: 0, ball: 0, duration: 0.14 }, 1.3)
				.to(s, { ...whole, duration: 0.4, ease: 'power3.out' }, 1.32)
				.set(s, { reveal: clip.r + TRIM.right }, 1.9)
				.to(s, { tr, space, reveal: b.r + TRIM.right, duration: 0.48, ease: 'power2.inOut' }, 1.9);
		},
	];

	/* ---------- Andamento ---------- */
	let at = Number(wrap.dataset.at ?? 0);
	let run: gsap.core.Timeline | null = null;
	let off = false;
	/** Só trabalha com a apresentação no ecrã. */
	const ready = async () => {
		while (root.dataset.scene !== 'hero' || document.visibilityState !== 'visible' || calm() || document.querySelector('dialog[open]')) await wait(400);
	};
	const play = async (t: gsap.core.Timeline) => {
		run = t;
		await t;
		run = null;
		rest(at);
	};
	(async () => {
		await document.fonts.ready;
		await wait(900);
		await ready();
		if (off) return;
		wrap.append(live);
		survey();
		rest(at);
		wrap.classList.add('live');
		await play(enter[at](words[at]));
		for (;;) {
			changed();
			await wait(2100);
			await ready();
			if (off) return;
			const from = words[at];
			at = (at + 1) % verbs.length;
			await play(change[at](from, words[at]));
		}
	})();
	// Se o título mudar de tamanho, a passagem que estiver a meio acaba já e volta-se a medir tudo.
	addEventListener('resize', () => {
		if (off || !live.isConnected || px() === size) return;
		survey();
		if (run) run.progress(1);
		else rest(at);
	});
	// A página vai mudar de língua (lang.ts): fica só a palavra, e a largura passa a ser a das letras que lá estiverem.
	addEventListener('verb:rest', () => {
		if (off) return;
		off = true;
		if (!live.isConnected) return;
		run?.kill();
		// A meio de uma passagem, fica a palavra que se está a ver.
		if (s.out) at = Number(wrap.dataset.at);
		const spare = s.space - words[at].w;
		slot.textContent = verbs[at];
		wrap.dataset.at = String(at);
		wrap.classList.remove('live');
		wrap.style.width = '';
		wrap.animate([{ marginRight: em(spare) }, { marginRight: '0em' }], { duration: 260, easing: 'ease-out' });
		[now, next, tag].forEach((n) => n.remove());
		origin.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
	});
}
