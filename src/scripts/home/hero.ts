// Apresentação: o verbo que se reescreve, as teclas 3D e os autocolantes que se colam e arrastam.
import { calm } from '../shared/prefs';
import { gsap } from '../shared/smooth';

const root = document.documentElement;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Avisa a história de que a composição do título mudou (o verbo tem outra largura, um autocolante saiu do sítio). */
const changed = () => dispatchEvent(new Event('hero:change'));
/** Dentro da janela do navegador (turn.ts) a apresentação está mais pequena: as distâncias do ecrã valem mais. */
const shrunk = () => {
	const hero = document.querySelector<HTMLElement>('[data-hero]')!;
	return hero.getBoundingClientRect().width / hero.offsetWidth || 1;
};

/* ---------- Verbo ---------- */
// Um cursor seleciona a palavra, a caixa fecha-se sobre ela e a seguinte é escrita:
// umas numa caixa de texto, outra como etiqueta de código que se transforma em título.
export function verbLoop() {
	const wrap = document.querySelector<HTMLElement>('[data-verb]');
	if (!wrap || calm()) return;
	const slot = wrap.querySelector<HTMLElement>('[data-verb-slot]')!;
	const verbs: string[] = JSON.parse(wrap.dataset.verbs!);
	const code = wrap.dataset.code;
	const live = document.createElement('span');
	live.className = 'verb-live';
	live.innerHTML =
		'<span class="verb-cut"><span class="verb-word"></span></span>' +
		'<span class="verb-code"><span>&lt;</span><b></b><span>/&gt;</span></span>' +
		'<span class="verb-box"><i></i><i></i><i></i><i></i></span>' +
		'<i class="verb-caret"></i>' +
		'<svg class="verb-arrow" viewBox="0 0 16 16"><path d="M1.5 1.5 13.8 7 8.6 8.8 6.2 13.8Z"/></svg>';
	const q = <T extends Element = HTMLElement>(s: string) => live.querySelector<T>(s)!;
	const word = q('.verb-word');
	const box = q('.verb-box');
	const knobs = [...box.children];
	const caret = q('.verb-caret');
	const arrow = q<SVGElement>('.verb-arrow');
	const tag = q('.verb-code');
	const tagWord = tag.querySelector('b')!;
	const em = () => parseFloat(getComputedStyle(slot).fontSize);
	const letters = (text: string) => [...text].map((c) => `<i>${c}</i>`).join('');
	const setCut = (px: number) => live.style.setProperty('--cut', `${px}px`);
	const pad = () => em() * 0.1;

	/** Troca o texto que ocupa espaço e faz deslizar o que vem a seguir, sem mexer no layout duas vezes. */
	const swapSlot = (text: string, duration: number) => {
		const line = wrap.closest('.line')!;
		const after = [...line.children].filter((c) => wrap.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING && c.tagName !== 'BR') as HTMLElement[];
		const before = after.map((c) => c.getBoundingClientRect().left);
		slot.textContent = text;
		const k = shrunk();
		after.forEach((c, i) => {
			const dx = (before[i] - c.getBoundingClientRect().left) / k;
			if (Math.abs(dx) > 1) c.animate([{ translate: `${dx}px 0` }, { translate: '0 0' }], { duration, easing: 'cubic-bezier(.45,.05,.2,1)' });
		});
	};

	const step = async (next: string) => {
		const size = em();
		const from = slot.offsetWidth;
		word.innerHTML = letters(slot.textContent!);
		setCut(from + pad());
		if (!live.isConnected) wrap.append(live);
		wrap.classList.add('live');

		// 1. O cursor chega e seleciona a palavra.
		caret.classList.remove('blink');
		gsap.set(caret, { opacity: 0 });
		gsap.set(knobs, { scale: 0 });
		await gsap
			.timeline()
			.fromTo(arrow, { x: from * 0.95 + size * 0.5, y: size * 1.9, opacity: 0 }, { x: from * 0.72, y: size * 0.72, opacity: 1, duration: 0.55, ease: 'power3.out' })
			.to(arrow, { scale: 0.82, duration: 0.08, yoyo: true, repeat: 1 }, '+=0.12')
			.fromTo(box, { opacity: 0, scale: 1.07 }, { opacity: 1, scale: 1, duration: 0.22, ease: 'power3.out' }, '-=0.08')
			.to(knobs, { scale: 1, duration: 0.18, ease: 'back.out(2.4)' }, '-=0.1')
			.to(arrow, { x: from + size * 0.35, y: size * 1.7, opacity: 0, duration: 0.45, ease: 'power2.in' }, '+=0.1');
		await wait(1100);

		// 2. A caixa fecha-se sobre a palavra.
		swapSlot(next, 460);
		await gsap
			.timeline()
			.to(knobs, { scale: 0, duration: 0.1 })
			.to(live, { '--cut': '0px', duration: 0.42, ease: 'power2.inOut' }, 0)
			.set(box, { opacity: 0 })
			.set(caret, { opacity: 1, x: 0, scaleY: 1 });

		// 3. A palavra seguinte é escrita.
		word.innerHTML = letters(next);
		const to = slot.offsetWidth;
		const ends = [...word.children].map((c) => (c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth);
		if (next === code) {
			tagWord.innerHTML = '';
			const lead = (tag.firstElementChild as HTMLElement).offsetWidth;
			gsap.set(tag, { opacity: 1 });
			gsap.set(tag.children, { opacity: 1 });
			gsap.to(caret, { x: lead, scaleY: 0.62, duration: 0.14 });
			await wait(320);
			for (const c of next.toLowerCase()) {
				const i = document.createElement('i');
				i.textContent = c;
				tagWord.append(i);
				gsap.from(i, { opacity: 0, duration: 0.12 });
				gsap.set(caret, { x: lead + tagWord.offsetWidth });
				await wait(68 + Math.random() * 40);
			}
			await wait(260);
			// A etiqueta passa a título, letra a letra.
			setCut(to + pad());
			const big = [...word.children];
			const small = [...tagWord.children];
			gsap.set(big, { opacity: 0 });
			const color = getComputedStyle(tag).color;
			const final = getComputedStyle(slot.closest('.hero-text')!).color;
			await gsap
				.timeline()
				.to([tag.firstElementChild, tag.lastElementChild], { opacity: 0, duration: 0.16 }, 0)
				.to(small, { opacity: 0, scale: 1.5, duration: 0.2, stagger: 0.03 }, 0)
				.fromTo(big, { opacity: 0, scale: 0.72, color }, { opacity: 1, scale: 1, duration: 0.24, ease: 'power2.out', stagger: 0.03 }, 0.02)
				.to(big, { color: final, duration: 0.24, stagger: 0.03 }, 0.16)
				.to(caret, { x: to + size * 0.03, scaleY: 1, duration: 0.3, ease: 'power2.out' }, 0.04);
			gsap.set(big, { clearProps: 'all' });
			gsap.set(tag, { opacity: 0 });
		} else {
			gsap.set(box, { opacity: 1 });
			await wait(160);
			for (const end of ends) {
				gsap.to(live, { '--cut': `${end + pad()}px`, duration: 0.07, ease: 'none' });
				gsap.to(caret, { x: end + size * 0.03, duration: 0.07, ease: 'none' });
				await wait(62 + Math.random() * 46);
			}
			await gsap
				.timeline()
				.to(knobs, { scale: 1, duration: 0.18, ease: 'back.out(2.4)' })
				.to(box, { opacity: 0, duration: 0.25 }, '+=0.45');
		}
		caret.classList.add('blink');
		changed();
		await wait(2100);
		caret.classList.remove('blink');
		gsap.to(caret, { opacity: 0, duration: 0.2 });
	};

	const run = async () => {
		let i = 0;
		await wait(900);
		for (;;) {
			// Só trabalha com a apresentação no ecrã.
			while (root.dataset.scene !== 'hero' || document.visibilityState !== 'visible' || calm() || document.querySelector('dialog[open]')) await wait(400);
			i = (i + 1) % verbs.length;
			await step(verbs[i]);
			await wait(500);
		}
	};
	run();
	// Ao mudar o tamanho da janela, o recorte volta à medida da palavra.
	addEventListener('resize', () => live.isConnected && !gsap.isTweening(live) && setCut(slot.offsetWidth + pad()));
}

/* ---------- Autocolantes ---------- */
/** Cola um autocolante: a dobra percorre-o e o verso branco vai desaparecendo. */
export function peel(sticker: HTMLElement) {
	const svg = sticker.querySelector('svg')!;
	const id = sticker.dataset.sticker!;
	const face = svg.querySelector('[data-face]')!;
	const flap = svg.querySelector<SVGGElement>('[data-flap]')!;
	const front = svg.querySelector('[data-front]')!;
	const back = svg.querySelector('[data-back]')!;
	const grad = svg.querySelector('linearGradient')!;
	const [bx, by, bw, bh] = svg.getAttribute('viewBox')!.split(' ').map(Number);
	const cx = bx + bw / 2;
	const cy = by + bh / 2;
	const a = (+sticker.dataset.fold! * Math.PI) / 180;
	const dx = Math.cos(a);
	const dy = Math.sin(a);
	const reach = (Math.abs(dx) * bw + Math.abs(dy) * bh) / 2;
	const far = 900;
	const pts = (list: number[][]) => list.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ');
	const set = (q: number) => {
		const px = cx + dx * q;
		const py = cy + dy * q;
		const edge = [
			[px - dy * far, py + dx * far],
			[px + dy * far, py - dx * far],
		];
		front.setAttribute('points', pts([...edge, [edge[1][0] - dx * far, edge[1][1] - dy * far], [edge[0][0] - dx * far, edge[0][1] - dy * far]]));
		back.setAttribute('points', pts([...edge, [edge[1][0] + dx * far, edge[1][1] + dy * far], [edge[0][0] + dx * far, edge[0][1] + dy * far]]));
		// Reflexão pela linha da dobra.
		const p = px * dx + py * dy;
		flap.setAttribute('transform', `matrix(${1 - 2 * dx * dx} ${-2 * dx * dy} ${-2 * dx * dy} ${1 - 2 * dy * dy} ${2 * p * dx} ${2 * p * dy})`);
		grad.setAttribute('x1', String(px));
		grad.setAttribute('y1', String(py));
		grad.setAttribute('x2', String(cx + dx * reach));
		grad.setAttribute('y2', String(cy + dy * reach));
	};
	return {
		start() {
			face.setAttribute('clip-path', `url(#st-a-${id})`);
			flap.style.display = '';
			set(-reach * 0.3);
		},
		set: (t: number) => set(reach * (-0.3 + 1.32 * t)),
		done() {
			face.removeAttribute('clip-path');
			flap.style.display = 'none';
		},
	};
}

/** Os autocolantes que estão à vista, pela ordem em que se colam. */
export const stickersInOrder = () =>
	['designer', 'nib', 'mug', 'smile', 'megaphone', 'click'].map((id) => document.querySelector<HTMLElement>(`[data-sticker='${id}']`)!).filter((st) => st.offsetWidth);

/** Todos os autocolantes, um a um, dentro de uma linha do tempo. */
export function peelIn(tl: gsap.core.Timeline, stickers: HTMLElement[], at: number, each = 0.1, duration = 0.62, ease = 'power2.inOut') {
	stickers.forEach((st, i) => {
		const fold = peel(st);
		const state = { t: 0 };
		const start = at + i * each;
		tl.set(st, { opacity: 0 }, 0)
			.call(fold.start, [], start)
			.to(st, { opacity: 1, duration: 0.14 }, start)
			.to(state, { t: 1, duration, ease, onUpdate: () => fold.set(state.t), onComplete: fold.done }, start)
			.fromTo(st, { scale: 1.12 }, { scale: 1, duration: duration * 0.97, ease: 'power2.out' }, start);
	});
}

// Arrastam-se com o rato ou o dedo e inclinam-se com a velocidade.
export function initStickers() {
	document.querySelectorAll<HTMLElement>('[data-drag]').forEach((st) => {
		let x = 0;
		let y = 0;
		let start: { px: number; py: number; x: number; y: number; k: number } | null = null;
		let lastX = 0;
		let tilt = 0;
		st.addEventListener('pointerdown', (e) => {
			if (e.button !== 0) return;
			start = { px: e.clientX, py: e.clientY, x, y, k: shrunk() };
			lastX = e.clientX;
			st.setPointerCapture(e.pointerId);
			st.classList.add('dragging');
		});
		st.addEventListener('pointermove', (e) => {
			if (!start) return;
			x = start.x + (e.clientX - start.px) / start.k;
			y = start.y + (e.clientY - start.py) / start.k;
			tilt += ((calm() ? 0 : Math.max(-18, Math.min(18, (e.clientX - lastX) * 1.6))) - tilt) * 0.35;
			lastX = e.clientX;
			st.style.translate = `${x}px ${y}px`;
			st.style.rotate = `calc(var(--tilt) + ${tilt.toFixed(2)}deg)`;
		});
		const end = () => {
			if (!start) return;
			start = null;
			tilt = 0;
			st.classList.remove('dragging');
			st.style.rotate = '';
			changed();
		};
		st.addEventListener('pointerup', end);
		st.addEventListener('pointercancel', end);
	});
}
