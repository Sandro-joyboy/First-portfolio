// Página própria de um projeto: a conversa, o teclado e a saída, que continua na secretária.
import { takeSpot } from './shared/lang';
import { setActiveNav } from './shared/menu';
import { calm } from './shared/prefs';
import { openTalk } from './shared/talk';

const page = document.querySelector<HTMLElement>('.project')!;
const talk = openTalk(page);
// Vem de uma troca de idioma: abre no mesmo ponto.
const spot = takeSpot();
if (spot) page.scrollTop = spot.at * (page.scrollHeight - page.clientHeight);
talk.start(spot?.said);
setActiveNav('work');
addEventListener('motionchange', () => {
	talk.stop();
	talk.start();
});

let keys = false;
addEventListener('keydown', () => (keys = true), true);
addEventListener('pointerdown', () => (keys = false), true);
/** A página inicial lê isto ao abrir e continua o movimento da janela (scripts/home/project.ts). */
const note = (keep: boolean) => {
	if (calm()) return;
	try {
		sessionStorage.setItem('projeto', JSON.stringify({ slug: page.dataset.project, keep, keys }));
		sessionStorage.setItem('visto', '1');
	} catch {}
};
document.querySelectorAll<HTMLAnchorElement>('[data-leave]').forEach((a) =>
	a.addEventListener('click', (e) => {
		if (!e.metaKey && !e.ctrlKey && !e.shiftKey) note(a.dataset.leave === 'keep');
	})
);

// Depois de recarregar, "Voltar" pode trazer o endereço da página inicial sem a carregar: nesse caso, carrega-se.
const here = location.pathname;
addEventListener('popstate', () => {
	if (location.pathname === here) return;
	note(false);
	location.reload();
});

const scrollKeys = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '];
document.addEventListener('keydown', (e) => {
	if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
	// As setas rolam o projeto mesmo antes de se carregar nele.
	if (scrollKeys.includes(e.key) && document.activeElement === document.body) page.focus({ preventScroll: true });
	if (e.key === 'Escape' && !document.querySelector('#cc:popover-open, .island.open')) document.querySelector<HTMLElement>('[data-leave-main]')!.click();
});
