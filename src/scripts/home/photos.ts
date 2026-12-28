// App Fotos: biblioteca, álbuns, pesquisa e cada arte em grande dentro da própria janela.
// A arte voa da grelha para o meio; desliza-se para os lados para ver as outras e para baixo para voltar.
import { $, $$, backStep, box, center, focusSoon, phone } from '../shared/dom';
import { calm } from '../shared/prefs';
import { onAppChange } from './apps';

/** Espaço entre duas artes quando se desliza de uma para a outra. */
const GAP = 45;
const glide = 'cubic-bezier(.22,.9,.28,1)';
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function initPhotos() {
	const app = $<HTMLDialogElement>('#app-photos');
	const head = $('.photos-head', app);
	const title = $('[data-photos-title]', app);
	const count = $('[data-photos-count]', app);
	const grid = $('[data-photos]', app);
	const items = $$<HTMLLIElement>('li', grid);
	const albums = $('[data-albums]', app);
	const none = $('[data-photos-none]', app);
	const search = $<HTMLInputElement>('[data-photos-search]', app);
	const body = $('.photos-body', app);
	const bar = $('.photos-bar', app);
	const back = $<HTMLButtonElement>('[data-photos-back]', app);
	const views = $$<HTMLButtonElement>('[data-photos-view]', app);
	const many = (n: number) => (n === 1 ? head.dataset.one! : head.dataset.many!.replace('#', String(n)));
	let view = 'library';
	let album: HTMLElement | null = null;

	const retreat = backStep(() => up());
	/** Há para onde voltar: de uma arte para a grelha, ou de um álbum para os álbuns. */
	const deeper = () => {
		const deep = at >= 0 || !!album;
		app.classList.toggle('deep', deep);
		back.disabled = !deep;
		if (deep) retreat.wait();
		else retreat.rest();
	};
	const paint = () => {
		const q = search.value.trim().toLowerCase();
		const list = view === 'library' || !!album || !!q;
		let found = 0;
		items.forEach((li) => {
			const ok = (!album || li.dataset.brand === album.dataset.album) && (!q || li.dataset.find!.includes(q));
			li.hidden = !ok;
			if (ok) found++;
		});
		grid.hidden = !list || !found;
		albums.hidden = list;
		none.hidden = !list || found > 0;
		title.textContent = album ? album.dataset.name! : list ? head.dataset.library! : head.dataset.albumsName!;
		count.textContent = list ? many(found) : head.dataset.albumCount!.replace('#', String(albums.children.length));
		views.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.photosView === view)));
		body.scrollTop = 0;
		deeper();
		if (!calm()) (list ? grid : albums).animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
	};
	views.forEach((b) =>
		b.addEventListener('click', () => {
			view = b.dataset.photosView!;
			album = null;
			search.value = '';
			paint();
		})
	);
	$$('[data-album]', albums).forEach((b) =>
		b.addEventListener('click', () => {
			album = b;
			paint();
			focusSoon(back);
		})
	);
	const leaveAlbum = () => {
		const from = album!;
		album = null;
		paint();
		from.focus({ preventScroll: true });
	};
	search.addEventListener('input', paint);
	search.addEventListener('keydown', (e) => {
		if (e.key !== 'Escape' || !search.value) return;
		e.preventDefault();
		search.value = '';
		paint();
	});

	/* ---------- Uma arte em grande ---------- */
	const viewer = $('[data-viewer]', app);
	const track = $('[data-viewer-track]', viewer);
	const name = $('[data-viewer-name]', viewer);
	const nth = $('[data-viewer-nth]', viewer);
	const words = $('[data-viewer-alt]', viewer);
	const [prev, next] = $$<HTMLButtonElement>('[data-viewer-step]', viewer);
	/** As artes da vista em que se está, e o lugar da que está em grande (−1: nenhuma). */
	let list: HTMLButtonElement[] = [];
	let at = -1;
	const slides = new Map<number, HTMLElement>();
	const span = () => viewer.clientWidth + GAP;

	const size = (slide: HTMLElement, i: number) => {
		const w = Number(list[i].dataset.w);
		const h = Number(list[i].dataset.h);
		const k = Math.min(track.clientWidth / w, track.clientHeight / h);
		const pic = $('.viewer-pic', slide);
		pic.style.width = `${Math.round(w * k)}px`;
		pic.style.height = `${Math.round(h * k)}px`;
		slide.style.translate = `${(i - at) * span()}px 0`;
	};
	const make = (i: number) => {
		const button = list[i];
		const thumb = $<HTMLImageElement>('img', button);
		const slide = document.createElement('figure');
		slide.className = 'viewer-slide';
		const pic = document.createElement('span');
		pic.className = 'viewer-pic';
		// Enquanto a arte grande não chega, vê-se a da grelha.
		pic.style.backgroundImage = `url("${thumb.currentSrc || thumb.src}")`;
		slide.append(pic);
		size(slide, i);
		const img = new Image();
		img.alt = button.dataset.alt!;
		img.draggable = false;
		img.decoding = 'async';
		img.sizes = pic.style.width;
		img.onload = () => img.classList.add('loaded');
		img.srcset = button.dataset.srcset!;
		img.src = button.dataset.full!;
		pic.append(img);
		track.append(slide);
		slides.set(i, slide);
	};
	/** Deixa prontas a arte atual e as duas do lado. */
	const lay = (keep = -1) => {
		for (const [i, slide] of slides)
			if (Math.abs(i - at) > 1 && i !== keep) {
				slide.remove();
				slides.delete(i);
			}
		for (const i of [at, at + 1, at - 1]) if (list[i] && !slides.has(i)) make(i);
		slides.forEach((slide, i) => {
			size(slide, i);
			slide.inert = i !== at;
		});
	};
	const caption = () => {
		name.textContent = list[at].dataset.name!;
		nth.textContent = nth.dataset.of!.replace('##', String(list.length)).replace('#', String(at + 1));
		words.textContent = list[at].dataset.alt!;
		prev.disabled = at === 0;
		next.disabled = at === list.length - 1;
	};
	const pic = () => $('.viewer-pic', slides.get(at)!);

	/** A arte, encolhida e cortada, exatamente por cima da sua quadrícula. */
	const onCell = (cell: HTMLElement) => {
		const c = box(cell);
		const el = pic();
		const w = el.offsetWidth;
		const h = el.offsetHeight;
		const p = center(box(slides.get(at)!));
		const k = Math.max(c.width / w, c.height / h);
		const m = center(c);
		return { transform: `translate(${m.x - p.x}px, ${m.y - p.y}px) scale(${k})`, clipPath: `inset(${(h - c.height / k) / 2}px ${(w - c.width / k) / 2}px round 0px)` };
	};
	const large = () => ({ transform: 'translate(0px, 0px) scale(1)', clipPath: `inset(0px 0px round ${phone.matches ? 0 : 12}px)` });
	let flight: Animation | null = null;
	const clean = () => {
		flight = null;
		viewer.hidden = true;
		viewer.classList.remove('leaving');
		track.replaceChildren();
		slides.clear();
		track.style.translate = '';
		items.forEach((li) => (li.style.visibility = ''));
	};

	const open = (button: HTMLButtonElement) => {
		// A anterior ainda ia a caminho da grelha.
		if (flight) {
			flight.cancel();
			clean();
		}
		list = items.filter((li) => !li.hidden).map((li) => $<HTMLButtonElement>('button', li));
		at = list.indexOf(button);
		viewer.hidden = false;
		app.classList.add('viewing');
		body.inert = bar.inert = true;
		lay();
		caption();
		deeper();
		viewer.focus({ preventScroll: true });
		if (calm()) return;
		const cell = button.parentElement!;
		const mine = (flight = pic().animate([onCell(cell), large()], { duration: 480, easing: glide }));
		cell.style.visibility = 'hidden';
		mine.finished.then(
			() => {
				cell.style.visibility = '';
				if (flight === mine) flight = null;
			},
			() => (cell.style.visibility = '')
		);
	};
	/** Volta à grelha, a partir de onde a arte estiver. */
	const shut = () => {
		if (at < 0) return;
		const button = list[at];
		const cell = button.parentElement!;
		const el = pic();
		const { transform, clipPath } = getComputedStyle(el);
		const now = { transform: transform === 'none' ? large().transform : transform, clipPath: clipPath === 'none' ? large().clipPath : clipPath };
		flight?.cancel();
		app.classList.remove('viewing');
		body.inert = bar.inert = false;
		// A quadrícula tem de estar à vista para receber a arte.
		const r = box(cell);
		const view = box(body);
		const top = phone.matches ? view.top + head.offsetHeight : view.top;
		if (r.top < top) body.scrollTop -= top - r.top;
		else if (r.bottom > view.bottom - 96) body.scrollTop += r.bottom - view.bottom + 96;
		const to = onCell(cell);
		const done = () => {
			clean();
			focusSoon(button);
		};
		at = -1;
		deeper();
		if (calm()) return done();
		viewer.classList.add('leaving');
		el.style.transform = '';
		const mine = (flight = el.animate([now, to], { duration: 440, easing: glide, fill: 'forwards' }));
		cell.style.visibility = 'hidden';
		mine.finished.then(() => {
			if (flight !== mine) return;
			clean();
			if (app.contains(document.activeElement) || document.activeElement === document.body) focusSoon(button);
		}, () => {});
	};

	/** Passa à arte do lado; `x` é onde o dedo deixou a fila. */
	let moving: Animation | null = null;
	const shift = () => (moving ? new DOMMatrix(getComputedStyle(track).transform).e : 0);
	const run = (x: number) => {
		moving?.cancel();
		moving = null;
		if (calm() || !x) return lay();
		const mine = (moving = track.animate([{ transform: `translateX(${x}px)` }, { transform: 'translateX(0px)' }], { duration: 460, easing: glide }));
		mine.finished.then(
			() => {
				if (moving !== mine) return;
				moving = null;
				if (at >= 0) lay();
			},
			() => {}
		);
	};
	const step = (d: number, x = shift()) => {
		if (at < 0 || flight) return;
		if (!list[at + d]) return run(x);
		const old = at;
		at += d;
		lay(old);
		caption();
		run(x + d * span());
	};

	$$<HTMLButtonElement>('[data-photo]', grid).forEach((b) => b.addEventListener('click', () => open(b)));
	[prev, next].forEach((b) =>
		b.addEventListener('click', () => {
			step(Number(b.dataset.viewerStep));
			// O botão que se desligou não pode ficar com o foco.
			if (b.disabled) (b === prev ? next : prev).focus({ preventScroll: true });
		})
	);
	const up = () => (at >= 0 ? shut() : leaveAlbum());
	back.addEventListener('click', up);
	app.addEventListener('keydown', (e) => {
		if (at < 0) return;
		if (e.key === 'ArrowLeft') step(-1);
		else if (e.key === 'ArrowRight') step(1);
		else return;
		e.preventDefault();
	});
	// Esc volta um passo atrás antes de fechar a app.
	app.dataset.back = 'true';
	app.addEventListener('back', (e) => {
		if (at < 0 && !album) return;
		e.preventDefault();
		up();
	});

	/* ---------- Com o dedo (ou o rato) ---------- */
	let drag: { id: number; x: number; y: number; from: number; way: '' | 'side' | 'down'; px: number; py: number; t: number; vx: number; vy: number } | null = null;
	const drift = (dx: number, dy: number) => {
		if (drag!.way === 'side') {
			const x = drag!.from + dx;
			// Nas pontas, a fila resiste.
			const end = (x > 0 && !list[at - 1]) || (x < 0 && !list[at + 1]);
			track.style.transform = `translateX(${end ? x * 0.3 : x}px)`;
		} else {
			const k = clamp(1 - Math.max(0, dy) * 0.0014, 0.45, 1);
			pic().style.transform = `translate(${dx}px, ${dy < 0 ? dy * 0.25 : dy}px) scale(${k})`;
		}
	};
	track.addEventListener('pointerdown', (e) => {
		if (e.button || drag || at < 0 || flight) return;
		drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: shift(), way: '', px: e.clientX, py: e.clientY, t: e.timeStamp, vx: 0, vy: 0 };
	});
	track.addEventListener('pointermove', (e) => {
		if (!drag || e.pointerId !== drag.id) return;
		const dx = e.clientX - drag.x;
		const dy = e.clientY - drag.y;
		if (!drag.way) {
			if (Math.hypot(dx, dy) < 7) return;
			drag.way = Math.abs(dx) >= Math.abs(dy) ? 'side' : 'down';
			track.setPointerCapture(e.pointerId);
			if (drag.way === 'side') {
				moving?.cancel();
				moving = null;
			}
		}
		const dt = e.timeStamp - drag.t;
		if (dt > 0) {
			drag.vx = drag.vx * 0.4 + ((e.clientX - drag.px) / dt) * 0.6;
			drag.vy = drag.vy * 0.4 + ((e.clientY - drag.py) / dt) * 0.6;
		}
		Object.assign(drag, { px: e.clientX, py: e.clientY, t: e.timeStamp });
		drift(dx, dy);
	});
	const drop = (e: PointerEvent) => {
		if (!drag || e.pointerId !== drag.id) return;
		const { way, x, y, from, t } = drag;
		let { vx, vy } = drag;
		drag = null;
		if (!way) return;
		if (e.timeStamp - t > 90) vx = vy = 0;
		const dx = e.clientX - x;
		const dy = e.clientY - y;
		if (way === 'side') {
			const now = new DOMMatrix(getComputedStyle(track).transform).e;
			track.style.transform = '';
			const go = e.type === 'pointerup' && (Math.abs(dx) > viewer.clientWidth * 0.32 || (Math.abs(vx) > 0.35 && vx * dx > 0));
			if (go) step(dx < 0 ? 1 : -1, now || from);
			else run(now);
		} else if (e.type === 'pointerup' && (dy > 90 || (vy > 0.5 && dy > 20))) shut();
		else {
			const el = pic();
			const now = el.style.transform;
			el.style.transform = '';
			if (!calm()) el.animate([{ transform: now }, { transform: 'translate(0px, 0px) scale(1)' }], { duration: 320, easing: glide });
		}
	};
	track.addEventListener('pointerup', drop);
	track.addEventListener('pointercancel', drop);

	addEventListener('resize', () => at >= 0 && lay());
	// A app fechada volta a abrir na grelha.
	let closed = true;
	onAppChange((id, state) => {
		if (id !== 'app-photos') return;
		if (state === 'open' && closed && at >= 0) {
			at = -1;
			app.classList.remove('viewing');
			body.inert = bar.inert = false;
			clean();
		}
		closed = state === 'closed';
		if (state === 'open') deeper();
		else retreat.rest();
	});
	deeper();
}
