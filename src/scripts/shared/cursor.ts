// O cursor "tu": seta azul e etiqueta, como os cursores de colaboração.
// Só aparece com rato; a ponta da seta é sempre o ponto do clique.
import { calm, cursorOn } from './prefs';

const root = document.documentElement;
const el = document.querySelector<HTMLElement>('[data-you]')!;
const arrow = el.querySelector<SVGElement>('.you-arrow')!;
const tag = el.querySelector<HTMLElement>('.you-tag')!;
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const forced = matchMedia('(forced-colors: active)');
let x = -100;
let y = -100;
let tx = -100;
let ty = -100;
let frame = 0;

const draw = () => {
	// A etiqueta segue com um pequeno atraso, como num quadro partilhado.
	const ease = calm() ? 1 : 0.32;
	const gx = x + 14 + tag.offsetWidth > innerWidth - 4 ? x - tag.offsetWidth - 4 : x + 14;
	const gy = y + 18 + tag.offsetHeight > innerHeight - 4 ? y - tag.offsetHeight - 6 : y + 18;
	tx += (gx - tx) * ease;
	ty += (gy - ty) * ease;
	const far = Math.abs(gx - tx) + Math.abs(gy - ty) > 0.3;
	if (!far) {
		tx = gx;
		ty = gy;
	}
	arrow.style.translate = `${x - 1.5}px ${y - 1.5}px`;
	tag.style.translate = `${tx}px ${ty}px`;
	frame = far ? requestAnimationFrame(draw) : 0;
};
const hide = () => root.classList.remove('has-you');
/** Passa para a frente de tudo o que também está na camada de cima. */
const raise = () => {
	if (!el.showPopover) return;
	if (el.matches(':popover-open')) el.hidePopover();
	el.showPopover();
};
const over = (target: EventTarget | null) => {
	// Dentro do leitor do Spotify a página não vê o rato: fica o cursor normal.
	if (target instanceof HTMLIFrameElement) return hide();
	el.classList.toggle('over', target instanceof Element && !!target.closest('a, button, [role="button"], [data-drag], input, label'));
};

addEventListener(
	'pointermove',
	(e) => {
		if (e.pointerType !== 'mouse' || !fine.matches || forced.matches || !cursorOn()) return hide();
		x = e.clientX;
		y = e.clientY;
		over(e.target);
		if (!root.classList.contains('has-you')) {
			tx = x + 14;
			ty = y + 18;
			if (el.showPopover && !el.matches(':popover-open')) raise();
			draw();
			root.classList.add('has-you');
		}
		frame ||= requestAnimationFrame(draw);
	},
	{ passive: true }
);
addEventListener('pointerover', (e) => root.classList.contains('has-you') && over(e.target), { passive: true });
addEventListener('music:player', () => root.classList.contains('has-you') && over(document.elementFromPoint(x, y)));
addEventListener('pointerdown', (e) => {
	if (e.pointerType !== 'mouse') return hide();
	el.classList.add('down');
});
const up = () => el.classList.remove('down');
addEventListener('pointerup', up);
addEventListener('pointercancel', up);
addEventListener('blur', hide);
root.addEventListener('pointerleave', hide);
addEventListener('scroll', () => root.classList.contains('has-you') && over(document.elementFromPoint(x, y)), { passive: true });
addEventListener('prefs', () => !cursorOn() && hide());
// Um modal ou um popover que se abre fica por cima: o cursor volta para a frente.
const lift = () => root.classList.contains('has-you') && raise();
addEventListener('toplayer', lift);
document.addEventListener('toggle', (e) => e.target !== el && (e as ToggleEvent).newState === 'open' && lift(), true);
