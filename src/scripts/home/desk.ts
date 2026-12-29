// Secretária: categorias e pesquisa da janela, botões da janela, Dock, widgets e cartões que se inclinam.
import { $, $$, box, phone } from '../shared/dom';
import { calm } from '../shared/prefs';
import { closeApp, dockIcon, onAppChange, openApp } from './apps';
import { genie, resize } from './genie';
import * as project from './project';

const root = document.documentElement;
const inStory = () => root.classList.contains('story');
const fine = matchMedia('(hover: hover) and (pointer: fine)');

/** As imagens aparecem por cima da versão desfocada quando acabam de carregar. */
export function initImages() {
	$$<HTMLImageElement>('.card-pic img').forEach((img) => {
		const done = () => img.classList.add('loaded');
		if (img.complete && img.naturalWidth) done();
		else img.addEventListener('load', done, { once: true });
	});
}

/** `rebuild` volta a medir a secretária; `top` diz se a grelha volta ao início. */
type Rebuild = (top: boolean) => void;

export function initFilters(rebuild: Rebuild) {
	const items = $$('[data-grid] .card-item');
	const wrap = $('[data-filters]');
	const buttons = $$<HTMLButtonElement>('[data-filter]', wrap);
	const search = $<HTMLInputElement>('[data-search]');
	const empty = $('[data-empty]');
	const emptyQ = $('[data-empty-q]', empty);
	const soon = $$('[data-soon]');
	let category = 'tudo';

	// A marca azul desliza até à categoria escolhida.
	const mark = () => {
		const b = buttons.find((x) => x.dataset.filter === category)!;
		wrap.style.setProperty('--mx', `${b.offsetLeft}px`);
		wrap.style.setProperty('--my', `${b.offsetTop}px`);
		wrap.style.setProperty('--mw', `${b.offsetWidth}px`);
	};
	const apply = () => {
		const q = search.value.trim().toLowerCase();
		const before = new Map(items.filter((li) => !li.hidden).map((li) => [li, box($('.card', li))]));
		let shown = 0;
		items.forEach((li) => {
			const ok = (category === 'tudo' || li.dataset.cat === category) && (!q || li.dataset.find!.includes(q));
			li.hidden = !ok;
			if (ok) shown++;
		});
		// Uma categoria em atualização mostra o aviso dela. Com texto na pesquisa, conta o que se procura.
		const note = q ? undefined : soon.find((x) => x.dataset.soon === category);
		soon.forEach((x) => (x.hidden = x !== note));
		empty.hidden = shown > 0 || !!note;
		emptyQ.textContent = search.value.trim();
		mark();
		rebuild(true);
		if (calm()) return;
		// Os cartões que ficam deslizam para o lugar novo; os que voltam aparecem.
		items.forEach((li) => {
			if (li.hidden) return;
			const card = $('.card', li);
			const from = before.get(li);
			const to = box(card);
			if (from) card.animate([{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: '0 0' }], { duration: 440, easing: 'cubic-bezier(.3,1.1,.4,1)' });
			else card.animate([{ opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1 }], { duration: 340, easing: 'cubic-bezier(.3,1.2,.5,1)' });
		});
		note?.animate([{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 340, easing: 'cubic-bezier(.3,1.2,.5,1)' });
	};
	buttons.forEach((b) =>
		b.addEventListener('click', () => {
			category = b.dataset.filter!;
			// A marca só desliza quando se escolhe; ao medir a página, vai logo para o lugar.
			wrap.classList.add('slides');
			buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
			const side = $('[data-win-side]');
			if (side.scrollWidth > side.clientWidth) side.scrollTo({ left: b.offsetLeft - side.clientWidth / 2 + b.offsetWidth / 2, behavior: calm() ? 'auto' : 'smooth' });
			apply();
		})
	);
	let timer = 0;
	search.addEventListener('input', () => {
		clearTimeout(timer);
		timer = window.setTimeout(apply, 120);
	});
	search.addEventListener('keydown', (e) => {
		if (e.key !== 'Escape' || !search.value) return;
		e.preventDefault();
		search.value = '';
		apply();
	});
	// Só há medidas depois de a secretária estar montada.
	mark();
	addEventListener('story:built', mark);
	document.fonts?.ready.then(mark);
	addEventListener('resize', () => {
		wrap.classList.remove('slides');
		mark();
	});
}

/** Os cartões inclinam-se um pouco para o rato. */
export function initTilt() {
	const list = $('[data-grid]');
	let last: HTMLElement | null = null;
	const reset = () => {
		last?.style.removeProperty('--rx');
		last?.style.removeProperty('--ry');
		last = null;
	};
	list.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse' || calm()) return;
		const card = (e.target as Element).closest<HTMLElement>('.card');
		if (card !== last) reset();
		if (!card) return;
		last = card;
		const r = box(card);
		card.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 9}deg`);
		card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 11}deg`);
	});
	list.addEventListener('pointerleave', reset);
}

type Actions = { goWork: () => void; goChat: () => void; rebuild: Rebuild };

export function initDesk({ goWork, goChat, rebuild }: Actions) {
	const desk = $('[data-desk]');
	const win = $('[data-win]');
	const dock = $('[data-dock]');
	const work = dockIcon('work');
	const full = $('[data-light="full"]', win);
	const dot = (app: string, on: boolean) => dockIcon(app)?.classList.toggle('open', on);
	dot('work', true);

	/* ---------- Janela "Trabalho" ---------- */
	let move: Animation | null = null;
	const setFull = (on: boolean) => {
		if (desk.classList.contains('full') === on) return;
		const from = box(win);
		desk.classList.toggle('full', on);
		full.setAttribute('aria-pressed', String(on));
		if (!inStory()) return;
		rebuild(false);
		if (!calm()) resize(win, from);
	};
	const hide = async (min: boolean) => {
		if (win.classList.contains('away')) return;
		dot('work', min);
		if (inStory() && !calm()) {
			move?.cancel();
			// Com um projeto aberto, os widgets e a Dock voltam enquanto a janela desce para ela.
			const spot = project.dockSpot(work);
			project.tuck();
			work.focus({ preventScroll: true });
			const mine = (move = genie(win, spot, 'in'));
			await mine.finished.catch(() => {});
			if (move !== mine) return;
			win.classList.add('away');
			mine.cancel();
			move = null;
		} else {
			work.focus({ preventScroll: true });
			win.classList.add('away');
		}
	};
	const show = (animate = true) => {
		dot('work', true);
		if (!win.classList.contains('away') && !move) return;
		move?.cancel();
		win.classList.remove('away');
		const spot = project.dockSpot(work);
		project.untuck();
		if (!animate || !inStory() || calm()) return void (move = null);
		const mine = (move = genie(win, spot, 'out'));
		mine.finished.then(
			() => {
				mine.cancel();
				if (move === mine) move = null;
			},
			() => {}
		);
	};
	const toggle = () => (project.isOpen() ? project.toWork({ focus: false }) : setFull(!desk.classList.contains('full')));
	$('[data-light="close"]', win).addEventListener('click', () => (project.isOpen() ? project.shutAll() : void hide(false)));
	$('[data-light="min"]', win).addEventListener('click', () => void hide(true));
	full.addEventListener('click', toggle);
	$('[data-win-bar]', win).addEventListener('dblclick', (e) => {
		if (!(e.target as Element).closest('button, a, label')) toggle();
	});
	// Ao rolar, a janela guardada volta à secretária.
	let y0 = 0;
	addEventListener('scroll', () => {
		if (!win.classList.contains('away')) return void (y0 = scrollY);
		if (!inStory() || Math.abs(scrollY - y0) <= 90) return;
		if (project.isTucked()) project.reset();
		show();
	}, { passive: true });

	/* ---------- Dock ---------- */
	const apps: Record<string, string> = { notes: 'app-notes', photos: 'app-photos', music: 'app-music', terminal: 'app-terminal' };
	const openedApps = () => $$<HTMLDialogElement>(':scope > dialog[open]', desk);
	let launch = 0;
	addEventListener('desk:active', () => clearTimeout(launch));
	dock.addEventListener('click', (e) => {
		const b = (e.target as Element).closest<HTMLElement>('button[data-app]');
		if (!b) return;
		const app = b.dataset.app!;
		const fresh = !b.classList.contains('open');
		clearTimeout(launch);
		if (fresh && !calm()) {
			b.classList.remove('bounce');
			void b.offsetWidth;
			b.classList.add('bounce');
		}
		if (app === 'work') {
			const over = openedApps();
			// Com a janela à vista na secretária, o ícone guarda-a; de resto, trá-la para a frente.
			if (!over.length && !phone.matches && inStory() && !calm() && !win.classList.contains('away') && !move) return void hide(true);
			over.forEach((d) => void closeApp(d, 'min'));
			show();
			if (!over.length) goWork();
		} else if (app === 'chat') goChat();
		// No telemóvel o ícone dá primeiro o salto, e a app sai dele quando pousa.
		else if (fresh && phone.matches && inStory() && !calm()) launch = window.setTimeout(() => !openedApps().length && !project.isOpen() && openApp(apps[app], b), 460);
		else openApp(apps[app], b);
	});
	onAppChange((id, state) => {
		const app = Object.keys(apps).find((k) => apps[k] === id);
		if (app) dot(app, state !== 'closed');
	});

	// Os ícones crescem com a aproximação do rato, como numa lente.
	const icons = $$('.dock-item', dock);
	const now = icons.map(() => 0);
	let goal = icons.map(() => 0);
	let rest: number[] = [];
	let frame = 0;
	const grow = () => {
		let moving = false;
		icons.forEach((icon, i) => {
			now[i] += (goal[i] - now[i]) * 0.3;
			if (Math.abs(goal[i] - now[i]) < 0.004) now[i] = goal[i];
			else moving = true;
			icon.style.setProperty('--m', now[i].toFixed(3));
		});
		frame = moving ? requestAnimationFrame(grow) : 0;
	};
	dock.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'mouse' || !fine.matches || calm()) return;
		if (now.every((v) => v === 0)) rest = icons.map((icon) => box(icon).left + box(icon).width / 2);
		const reach = 210;
		goal = rest.map((x) => {
			const d = Math.min(1, Math.abs(e.clientX - x) / reach);
			return Math.cos((d * Math.PI) / 2) ** 2;
		});
		frame ||= requestAnimationFrame(grow);
	});
	dock.addEventListener('pointerleave', () => {
		goal = icons.map(() => 0);
		frame ||= requestAnimationFrame(grow);
	});

	/* ---------- Widgets ---------- */
	$$('[data-widgets] :is([data-sheet], [data-app])').forEach((b) =>
		b.addEventListener('click', () => {
			if (b.dataset.pick) dispatchEvent(new CustomEvent('award:pick', { detail: +b.dataset.pick }));
			openApp(b.dataset.sheet ? `sheet-${b.dataset.sheet}` : apps[b.dataset.app!], b);
		})
	);
	return { show };
}
