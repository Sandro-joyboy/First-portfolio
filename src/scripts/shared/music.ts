// Leitor de música. O som (um ficheiro do site ou o leitor do Spotify) só é pedido quando alguém carrega em tocar.
import { backStep, box, phone, swallow } from './dom';
import { spotify } from './spotify';

const root = document.documentElement;
const island = document.querySelector<HTMLElement>('[data-island]')!;
interface Song {
	title: string;
	artist: string;
	mood: string;
	src?: string;
	spotify?: string;
	seconds: number;
	cover: string;
}
export const songs: Song[] = JSON.parse(island.dataset.tracks!);
const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
const read = () => {
	try {
		return +(sessionStorage.getItem('faixa') ?? 0) % songs.length || 0;
	} catch {
		return 0;
	}
};
let index = read();
let audio: HTMLAudioElement | null = null;

/** As músicas do Spotify tocam no leitor oficial, que se abre dentro da ilha. */
const spot = spotify(island.querySelector<HTMLElement>('[data-spot]')!, () => {
	// Já se passou a outra música enquanto o Spotify abria.
	if (live() !== spot) return void (spot.on && spot.pause());
	if (sign() === seen) return paintTime();
	paint();
	dispatchEvent(new Event('music:player'));
});
/** O estado do leitor que já está à vista: a cada segundo que passa só se muda o tempo. */
let seen = '';
const sign = () => [spot.state, spot.on, spot.total].join();
const idle = { state: 'off', on: false, at: 0, total: 0 };
/** O leitor do Spotify, se for esta a música que ele tem. */
const live = () => (spot.id === songs[index].spotify ? spot : idle);
const notes: Record<string, string> = JSON.parse(island.dataset.notes!);
const note = island.querySelector<HTMLElement>('.island-note')!;
let said = note.querySelector('[data-music-note]')!.textContent;
/** A ilha aberta cresce com as linhas que a nota ocupar. */
const fitNote = () => island.style.setProperty('--note', `${note.offsetHeight}px`);

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const playing = () => (songs[index].spotify ? live().on : !!audio && !audio.paused);
const length = () => {
	const song = songs[index];
	if (song.spotify) return live().total || song.seconds;
	return audio && Number.isFinite(audio.duration) ? audio.duration : song.seconds;
};

const paintTime = () => {
	const now = songs[index].spotify ? live().at : (audio?.currentTime ?? 0);
	const total = length();
	$$('[data-music-time]').forEach((el) => (el.textContent = clock(now)));
	$$('[data-music-left]').forEach((el) => (el.textContent = clock(Math.round(total))));
	$$<HTMLInputElement>('[data-music-seek]').forEach((el) => {
		if (!el.matches(':active')) el.value = String(Math.round((now / total) * 1000));
		el.style.setProperty('--v', String(+el.value / 1000));
		el.setAttribute('aria-valuetext', `${clock(now)} / ${clock(total)}`);
	});
};
const paint = () => {
	seen = sign();
	const song = songs[index];
	const on = playing();
	root.dataset.music = on ? 'on' : 'off';
	const state = song.spotify ? live().state : 'none';
	island.dataset.source = state;
	const says = song.spotify ? (notes[state] ?? notes.spotify) : notes.own;
	$$<HTMLAnchorElement>('[data-music-link]').forEach((el) => {
		el.hidden = !song.spotify;
		if (song.spotify) el.href = `https://open.spotify.com/track/${song.spotify}`;
	});
	if (says !== said) {
		said = says;
		$$('[data-music-note]').forEach((el) => (el.textContent = says));
		fitNote();
	}
	// Antes de o leitor do Spotify abrir, ainda não há posição para mudar.
	$$<HTMLInputElement>('[data-music-seek]').forEach((el) => (el.disabled = !!song.spotify && !live().total));
	$$('[data-music-title]').forEach((el) => (el.textContent = song.title));
	$$('[data-music-artist]').forEach((el) => (el.textContent = song.artist));
	$$('[data-music-mood]').forEach((el) => (el.textContent = song.mood));
	$$('[data-music-length]').forEach((el) => (el.textContent = clock(song.seconds)));
	$$<HTMLImageElement>('[data-music-cover]').forEach((el) => el.getAttribute('src') !== song.cover && (el.src = song.cover));
	$$('[data-music-toggle]').forEach((el) => el.setAttribute('aria-label', on ? el.dataset.pause! : el.dataset.play!));
	$$('[data-music-row]').forEach((el) => el.setAttribute('aria-current', String(+el.dataset.musicRow! === index)));
	$$('[data-music-disc]').forEach((el) => el.classList.toggle('current', +el.dataset.musicDisc! === index));
	$$('[data-island-tap]').forEach((el) => el.setAttribute('aria-label', `${el.dataset.label}: ${song.title}`));
	paintTime();
};
const load = () => {
	if (!audio) {
		audio = new Audio();
		audio.preload = 'none';
		audio.addEventListener('play', paint);
		audio.addEventListener('pause', paint);
		audio.addEventListener('timeupdate', paintTime);
		audio.addEventListener('loadedmetadata', paintTime);
		// No fim passa ao som seguinte do site: uma música do Spotify só toca quando alguém a escolhe.
		audio.addEventListener('ended', () => {
			let next = index + 1;
			while (songs[next % songs.length].spotify) next++;
			pick(next, true);
		});
	}
	const src = songs[index].src!;
	if (!audio.src.endsWith(src)) audio.src = src;
	return audio;
};
const start = () => {
	const { spotify: id } = songs[index];
	if (!id) return void load().play().catch(() => paint());
	// O leitor do Spotify mostra-se antes de começar a tocar.
	const shown = live().state === 'ready';
	spot.play(id);
	if (!shown) showPlayer();
};

export const pick = (i: number, play = playing()) => {
	index = (i + songs.length) % songs.length;
	try {
		sessionStorage.setItem('faixa', String(index));
	} catch {}
	audio?.pause();
	spot.pause();
	if (play) start();
	else if (audio && songs[index].src) load();
	paint();
	dispatchEvent(new CustomEvent('music:change', { detail: index }));
};
export const current = () => index;
export const play = () => (playing() ? undefined : start());
export const pause = () => (songs[index].spotify ? spot.pause() : audio?.pause());
export const toggle = () => (playing() ? pause() : start());
const seek = (to: number) => {
	if (songs[index].spotify) return spot.seek(to);
	const a = load();
	if (a.readyState > 0) a.currentTime = to;
	else a.addEventListener('loadedmetadata', () => (a.currentTime = to), { once: true });
};

document.addEventListener('click', (e) => {
	const el = (e.target as Element).closest<HTMLElement>('[data-music-toggle], [data-music-next], [data-music-prev], [data-music-row], [data-music-disc]');
	if (!el) return;
	if (el.matches('[data-music-toggle]')) toggle();
	else if (el.matches('[data-music-next]')) pick(index + 1);
	else if (el.matches('[data-music-prev]')) (songs[index].spotify ? live().at : (audio?.currentTime ?? 0)) > 3 ? seek(0) : pick(index - 1);
	else {
		const i = +(el.dataset.musicRow ?? el.dataset.musicDisc)!;
		if (i === index) toggle();
		else pick(i, true);
	}
});
document.addEventListener('input', (e) => {
	const el = e.target as HTMLInputElement;
	if (!el.matches('[data-music-seek]')) return;
	el.style.setProperty('--v', String(+el.value / 1000));
	seek((+el.value / 1000) * length());
});

/* A pílula do menu abre-se num pequeno leitor. */
const tap = island.querySelector<HTMLButtonElement>('[data-island-tap]')!;
const more = island.querySelector<HTMLElement>('.island-more')!;
const mid = island.parentElement!;
/** Onde fica o leitor aberto: por cima da pílula ou, no telemóvel, ao centro do ecrã. */
const measure = () => {
	const room = mid.parentElement!.offsetWidth;
	const width = Math.min(372, room - 24);
	const left = mid.offsetLeft + island.offsetLeft;
	const at = phone.matches ? (room - width) / 2 : Math.min(room - 12 - width, Math.max(12, left + (108 - width) / 2));
	island.style.setProperty('--w', `${width}px`);
	island.style.setProperty('--open-x', `${at - left}px`);
	fitNote();
	return { left: at, right: at + width };
};
const step = backStep(() => openIsland(false));
const others = [...mid.parentElement!.querySelectorAll<HTMLElement>('a, button')].filter((el) => !island.contains(el));
export const openIsland = (open: boolean) => {
	const card = open ? measure() : null;
	if (open) step.wait();
	else step.rest();
	island.classList.toggle('open', open);
	tap.setAttribute('aria-expanded', String(open));
	more.inert = !open;
	// Os botões do menu que o leitor tapa ficam fora de alcance enquanto ele está aberto.
	others.forEach((el) => {
		const r = box(el);
		const over = card ? Math.min(r.right, card.right) - Math.max(r.left, card.left) : 0;
		el.inert = over > 0 && r.width - over < 32;
	});
};
/** Abre a ilha com o leitor do Spotify. Por cima de uma janela modal não dá: a janela fecha-se primeiro. */
const showPlayer = () => {
	document.querySelectorAll<HTMLDialogElement>('dialog:modal').forEach((d) => {
		d.addEventListener('close', () => island.querySelector<HTMLElement>('.play')!.focus({ preventScroll: true }), { once: true });
		d.querySelector<HTMLElement>('[data-close]')?.click();
	});
	openIsland(true);
};
tap.addEventListener('click', () => openIsland(!island.classList.contains('open')));
document.addEventListener('pointerdown', (e) => {
	if (!island.classList.contains('open') || island.contains(e.target as Node)) return;
	openIsland(false);
	swallow(e);
});
document.addEventListener('keydown', (e) => {
	if (e.key !== 'Escape' || !island.classList.contains('open')) return;
	e.preventDefault();
	if (island.contains(document.activeElement)) tap.focus();
	openIsland(false);
});
// Ao rolar, o leitor recolhe-se sozinho.
let from = 0;
addEventListener('scroll', () => {
	if (!island.classList.contains('open')) return void (from = scrollY);
	if (Math.abs(scrollY - from) > 120) openIsland(false);
}, { passive: true });
addEventListener('resize', () => (island.classList.contains('open') ? openIsland(false) : measure()));
measure();
document.fonts?.ready.then(measure);
paint();
