// Arranque da página inicial: escolhe entre a história animada e a página calma.
import { gsap, lenis, ScrollTrigger } from '../shared/smooth';
import { takeSpot } from '../shared/lang';
import { openIsland } from '../shared/music';
import { calm } from '../shared/prefs';
import { closeAll, initDialogs, initNotes, openApp } from './apps';
import { initChat } from './chat';
import { film } from './film';
import { initDesk, initFilters, initImages, initTilt } from './desk';
import { initStickers } from './hero';
import { backToLock, finish, runIntro, skipIntro } from './intro';
import { initPeek } from './peek';
import { initPhone } from './phone';
import { initPhotos } from './photos';
import { initPlayer } from './player';
import { initMap } from './map';
import * as project from './project';
import { initAwards, initTimeline } from './sheets';
import { buildStory, freeze, goTo, jump, markFromHash, moment, revealCard, thaw, type Mark } from './story';
import { initTerminal } from './terminal';
import { initTurns } from './turn';
import { verbLoop } from './verb';
import { paintWeather } from './weather';

const root = document.documentElement;
const story = root.classList.contains('story-boot') && !calm();
let built = false;
/** Falso quando não há história animada (ou se ela falhou): os links rolam a página normal. */
let live = story;
/** Um link seguido ainda na abertura: vai-se lá assim que a história estiver montada. */
let wanted: Mark | null = null;
// 'manual' só está ligado quando a página recarregou por causa do botão das animações.
// Volta a 'auto' só depois de carregar; antes disso o navegador repunha a posição antiga.
const returning = history.scrollRestoration === 'manual';
// Posição guardada quando se troca de idioma: a outra página abre no mesmo ponto.
const spot = takeSpot()?.at ?? null;
if (returning) {
	const release = () => setTimeout(() => ScrollTrigger.clearScrollMemory('auto'), 300);
	if (document.readyState === 'complete') release();
	else addEventListener('load', release, { once: true });
}

const go = (mark: Mark) => {
	if (live) {
		finish();
		return built ? goTo(mark) : void (wanted = mark);
	}
	const id = { about: 'sobre', work: 'trabalho', chat: 'chat' }[mark];
	document.getElementById(id)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
};

// Tudo o que funciona nos dois modos.
paintWeather();
initDialogs();
initNotes();
initPhotos();
initTerminal(
	() => go('chat'),
	(slug, href) => {
		const li = project.cardOf(slug);
		if (!li || !project.canOpen()) return void (location.href = href);
		desk.show(false);
		project.open(li);
	}
);
initPhone((place) => (built ? goTo(place, true) : go(place)));
initTurns();
initStickers();
initImages();
initPlayer();
initTimeline();
initAwards();
initMap();
initPeek();
initTilt();
/** Volta a medir tudo; um projeto aberto fica aberto. */
const remake = (options?: { top?: boolean; at?: number }) => {
	project.suspend();
	buildStory(options);
	project.resume();
};
const rebuild = (top: boolean) => {
	if (built) remake({ top });
};
const desk = initDesk({ goWork: () => go('work'), goChat: () => go('chat'), rebuild });
initFilters(rebuild);
// As nuvens andam enquanto a secretária está à vista (no telemóvel, um projeto ou uma app aberta tapa-as).
const sky = film(document.querySelector<HTMLElement>('[data-wall]')!);
let atDesk = false;
const covers = new Set<string>();
const clouds = () => (atDesk && !covers.size ? sky.play(900) : sky.pause());
addEventListener('wall:covered', (e) => {
	const { by, on } = (e as CustomEvent<{ by: string; on: boolean }>).detail;
	if (covers.has(by) === on) return;
	if (on) covers.add(by);
	else covers.delete(by);
	clouds();
});
// Quando a história sai da secretária, as apps voltam para a Dock e a janela fica pronta para a cena seguinte.
addEventListener('desk:active', (e) => {
	atDesk = (e as CustomEvent<boolean>).detail;
	clouds();
	if (atDesk) return;
	closeAll();
	project.reset();
	desk.show(false);
});
project.initProjects({ wake: () => desk.show(false) });
initChat();
verbLoop();

// Links internos (#sobre, #trabalho, #chat) e o menu.
document.addEventListener('click', (e) => {
	const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"], [data-goto]');
	if (!a) return;
	const mark = (a.dataset.goto as Mark | undefined) ?? markFromHash(new URL(a.href, location.href).hash);
	// Com um projeto aberto, o endereço é o do projeto: compara-se com o da página inicial.
	const samePage = !a.href || new URL(a.href, location.href).pathname === project.homeUrl;
	if (!mark || !samePage) return;
	e.preventDefault();
	closeAll();
	project.toWork({ focus: false, back: false });
	desk.show();
	go(mark);
	history.replaceState(null, '', project.homeUrl + (a.dataset.goto ? '' : a.hash));
});
// O leitor da ilha amplia-se para a app Música. Ela vive na secretária: se for preciso, vai-se lá primeiro.
document.querySelector('[data-island-big]')?.addEventListener('click', () => {
	const launch = () => openApp('app-music', document.querySelector<HTMLElement>('[data-island-tap]'));
	openIsland(false);
	if (!built || root.dataset.scene === 'desk') return launch();
	goTo('work', false, () => {
		const until = performance.now() + 1500;
		const wait = () => (root.dataset.scene === 'desk' ? launch() : performance.now() < until && requestAnimationFrame(wait));
		wait();
	});
});
// O logótipo volta ao início da história; já no início, volta ao ecrã de bloqueio.
document.querySelector('[data-home]')?.addEventListener('click', (e) => {
	if (!built) return;
	e.preventDefault();
	project.toWork({ focus: false, back: false });
	if (!backToLock()) lenis.scrollTo(0, { duration: 1.6, force: true });
	history.replaceState(null, '', project.homeUrl);
});
document.querySelector('[data-grid]')!.addEventListener('focusin', (e) => {
	const target = e.target as Element;
	const card = target.closest<HTMLElement>('.card-item');
	// Só o teclado leva a lista atrás do foco: um toque num cartão não a mexe.
	if (card && built && target.matches(':focus-visible')) revealCard(card);
});
/** Secção que está no ecrã, para voltar ao mesmo sítio depois de recarregar. */
const currentHash = () => {
	const scene = root.dataset.scene;
	if (scene) return ({ about: '#sobre', ask: '#trabalho', desk: '#trabalho', closing: '#chat' } as Record<string, string>)[scene] ?? '';
	const here = ['chat', 'trabalho', 'sobre'].find((id) => document.getElementById(id)!.getBoundingClientRect().top < innerHeight / 2);
	return here ? `#${here}` : '';
};
// Mudar as animações no Centro de Controlo recarrega no mesmo sítio.
addEventListener('motionchange', () => {
	try {
		sessionStorage.setItem('salta', '1');
	} catch {}
	// Só mudar o # não recarrega a página, por isso o endereço muda primeiro e depois recarrega-se.
	history.scrollRestoration = 'manual';
	history.replaceState(null, '', project.isOpen() ? location.pathname : project.homeUrl + currentHash());
	location.reload();
});

async function startStory() {
	ScrollTrigger.config({ ignoreMobileResize: true });
	// Ao recarregar ou voltar atrás, o navegador já repôs a posição (ver .quick .track em home.css).
	const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
	const kept = visit && visit.type !== 'navigate' ? scrollY : 0;
	// O script no início da página já decidiu se a abertura começa do zero (ver Base.astro).
	const quick = root.classList.contains('quick');
	root.classList.add('story');
	root.classList.remove('story-boot', 'quick');
	lenis.stop();
	scrollTo(0, 0);
	const mark = quick ? markFromHash(location.hash) : null;
	if (quick) skipIntro();
	else {
		// Um # antigo no endereço já não diz onde se está.
		if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
		await runIntro();
	}
	try {
		sessionStorage.setItem('visto', '1');
	} catch {}
	await document.fonts.ready;
	buildStory();
	built = true;
	lenis.start();
	if (spot !== null) jump(spot);
	else if (kept) jump(Math.min(1, kept / (root.scrollHeight - innerHeight)));
	else if (mark || wanted) goTo((mark ?? wanted)!, true);
	// Vem da página própria de um projeto: a janela aparece em grande e volta à secretária.
	const from = arriving();
	if (from && mark === 'work') project.arrive(from);
	root.classList.remove('case-boot');
	let width = innerWidth;
	let height = innerHeight;
	let timer = 0;
	let at: number | null = null;
	addEventListener('resize', () => {
		// O momento guarda-se logo: depois, a rolagem já se refere ao tamanho novo.
		at ??= moment();
		freeze();
		clearTimeout(timer);
		timer = window.setTimeout(() => {
			const time = at!;
			at = null;
			if (Math.abs(innerWidth - width) < 2 && Math.abs(innerHeight - height) < 120) {
				thaw();
				return project.fit();
			}
			width = innerWidth;
			height = innerHeight;
			remake({ at: time });
		}, 220);
	});
}
/** O projeto de onde se vem (ver scripts/case.ts). */
function arriving() {
	try {
		const note = sessionStorage.getItem('projeto');
		sessionStorage.removeItem('projeto');
		return note ? (JSON.parse(note) as project.Arrival) : null;
	} catch {
		return null;
	}
}

if (story) {
	startStory().catch((err) => {
		// Se algo falhar, mostra a página normal em vez de um ecrã vazio.
		console.error(err);
		live = false;
		root.classList.remove('story', 'story-boot', 'case-boot');
		gsap.globalTimeline.clear();
		lenis.start();
	});
} else {
	root.classList.remove('story-boot');
	const mark = markFromHash(location.hash);
	if (spot !== null) scrollTo(0, spot * (root.scrollHeight - innerHeight));
	else if (mark && returning) go(mark);
}
