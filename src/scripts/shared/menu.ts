// Barra de menus: progresso, relógio, tema, idioma, música e Centro de Controlo.
import { phone, swallow, upright } from './dom';
import { clockText, switchLang, warm } from './lang';
import './music';
import { calm, cursorOn, isDark, lang, setCursor, setMotion } from './prefs';
import { switchTheme } from './theme';

const root = document.documentElement;
const menu = document.querySelector<HTMLElement>('[data-menu]')!;
setTimeout(() => root.classList.remove('lang-swap'), 1400);

// O contorno do foco é para quem anda com o teclado: um clique ou um toque esconde-o e a primeira tecla trá-lo de volta.
addEventListener('pointerdown', () => root.classList.add('by-hand'), { capture: true, passive: true });
addEventListener('keydown', (e) => e.metaKey || e.ctrlKey || e.altKey || e.key === 'Shift' || root.classList.remove('by-hand'), true);

// Linha fina no topo com o progresso da página.
const bar = document.querySelector<HTMLElement>('[data-progress]')!;
let frame = 0;
const progress = () => {
	frame = 0;
	const max = root.scrollHeight - innerHeight;
	bar.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0})`;
};
addEventListener('scroll', () => (frame ||= requestAnimationFrame(progress)), { passive: true });
addEventListener('resize', () => (frame ||= requestAnimationFrame(progress)));
progress();

// Relógio: dia da semana, data e hora do visitante.
const clock = menu.querySelector<HTMLTimeElement>('[data-clock]')!;
const tick = () => {
	const now = new Date();
	clock.textContent = clockText(lang, now);
	clock.dateTime = now.toISOString();
};
tick();
setInterval(tick, 15000);

// Tema.
const sky = menu.querySelector<HTMLButtonElement>('[data-theme-toggle]')!;
const cc = document.getElementById('cc')!;
const paint = () => {
	const dark = isDark();
	sky.setAttribute('aria-label', dark ? sky.dataset.labelLight! : sky.dataset.labelDark!);
	sky.title = sky.getAttribute('aria-label')!;
	cc.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.setTheme === 'dark') === dark)));
	cc.querySelectorAll<HTMLButtonElement>('[data-toggle-motion]').forEach((motion) => {
		motion.setAttribute('aria-pressed', String(!calm()));
		const state = motion.querySelector('[data-state]');
		if (state) state.textContent = calm() ? motion.dataset.off! : motion.dataset.on!;
	});
	const cur = cc.querySelector<HTMLButtonElement>('[data-toggle-cursor]')!;
	cur.setAttribute('aria-pressed', String(cursorOn()));
	cur.querySelector('[data-state]')!.textContent = cursorOn() ? cur.dataset.on! : cur.dataset.off!;
	document.querySelector('meta[name="theme-color"]')!.setAttribute('content', dark ? '#131315' : '#fbfbfd');
	document.querySelector('meta[name="color-scheme"]')!.setAttribute('content', dark ? 'dark' : 'light');
};
[sky, cc.querySelector<HTMLButtonElement>('[data-theme-flip]')!].forEach((b) => b.addEventListener('click', () => switchTheme(isDark() ? 'light' : 'dark', b.querySelector('.sky-face'))));
cc.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((b) => b.addEventListener('click', () => switchTheme(b.dataset.setTheme as 'light' | 'dark', b.querySelector('svg'))));
cc.querySelectorAll('[data-toggle-motion]').forEach((b) => b.addEventListener('click', () => setMotion(calm())));
cc.querySelector('[data-toggle-cursor]')!.addEventListener('click', () => setCursor(!cursorOn()));
addEventListener('prefs', paint);
addEventListener('motionchange', paint);
paint();

document.addEventListener('pointerdown', (e) => cc.matches(':popover-open') && !cc.contains(e.target as Node) && swallow(e), true);

// O painel abre por baixo do botão.
const ccButtons = [...menu.querySelectorAll<HTMLButtonElement>('[popovertarget="cc"]')];
cc.addEventListener('beforetoggle', (e) => {
	if ((e as ToggleEvent).newState !== 'open') return;
	const r = (ccButtons.find((b) => b.offsetWidth) ?? ccButtons[0]).getBoundingClientRect();
	const width = phone.matches ? 216 : Math.min(340, innerWidth - 16);
	const edge = phone.matches ? 12 : 8;
	const at = r.left + r.width / 2;
	const left = Math.max(edge, Math.min(innerWidth - width - edge, at - width / 2));
	cc.style.left = `${left}px`;
	cc.style.top = `${r.bottom + 10}px`;
	cc.style.width = `${width}px`;
	// No telemóvel, o painel cresce a partir do ícone.
	cc.style.setProperty('--ox', `${at - left}px`);
});

// Ao rodar o ecrã, o botão muda de sítio: o painel fecha-se.
let across = innerWidth;
addEventListener('resize', () => {
	if (innerWidth === across) return;
	across = innerWidth;
	if (cc.matches(':popover-open')) cc.hidePopover();
});

// Idioma: o botão desliza, o texto transforma-se e a página muda no mesmo sítio.
document.querySelectorAll<HTMLAnchorElement>('.lang a, .cc a[hreflang]').forEach((a) => {
	const current = a.getAttribute('aria-current') === 'true';
	if (!current) ['pointerenter', 'focus', 'touchstart'].forEach((type) => a.addEventListener(type, () => warm(a.href), { passive: true }));
	a.addEventListener('click', (e) => {
		if (e.metaKey || e.ctrlKey || e.shiftKey) return;
		e.preventDefault();
		if (current) return;
		document.querySelectorAll('[data-lang-knob]').forEach((el) => el.setAttribute('data-to', a.hreflang));
		switchLang(a);
	});
});

// As secções: em palavras ou, com o menu encolhido, em ícones. Uma marca fica por trás da secção atual.
const mark = menu.querySelector<HTMLElement>('[data-menu-mark]')!;
const items = [...menu.querySelectorAll<HTMLAnchorElement>('[data-nav]')];
let widths: number[] = [];
let active = -1;
const place = () => {
	if (active < 0) return;
	const icon = upright.matches ? 46 : 48;
	const now = menu.classList.contains('compact') ? items.map(() => icon) : widths;
	mark.style.setProperty('--mx', `${now.slice(0, active).reduce((sum, w) => sum + w, 2)}px`);
	mark.style.setProperty('--mw', `${now[active] - 4}px`);
};
/** Destaca uma secção no menu. */
export const setActiveNav = (id: string | null) => {
	const i = items.findIndex((a) => a.dataset.nav === id);
	if (i === active) return;
	const fresh = active < 0;
	active = i;
	items.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
	// A marca aparece já no lugar; depois disso, desliza de secção em secção.
	if (fresh) mark.style.transition = 'none';
	place();
	if (fresh) {
		void mark.offsetWidth;
		mark.style.transition = '';
	}
	mark.style.opacity = i < 0 ? '0' : '1';
};
// As larguras são medidas para o menu encolher com uma transição.
const size = () => {
	menu.classList.add('sized');
	widths = items.map((a) => Math.ceil(a.querySelector('span')!.scrollWidth + (phone.matches ? 19 : 36)));
	items.forEach((a, i) => a.style.setProperty('--w', `${widths[i]}px`));
	place();
};
size();
document.fonts?.ready.then(size);
addEventListener('resize', size);
// Na história, o menu encolhe para ícones ao descer e volta às palavras ao subir. Nos telemóveis mais
// estreitos as palavras não cabem: ficam sempre os ícones.
const narrow = matchMedia('(max-width: 350px)');
const compact = (small: boolean) => {
	if (menu.classList.contains('compact') === small) return;
	menu.classList.toggle('compact', small);
	place();
};
narrow.addEventListener('change', () => compact(narrow.matches));
compact(narrow.matches);
let last = scrollY;
addEventListener(
	'scroll',
	() => {
		const y = scrollY;
		if (Math.abs(y - last) < 6 || !root.classList.contains('story')) return;
		compact(narrow.matches || (y > last && y > 60));
		last = y;
	},
	{ passive: true }
);
