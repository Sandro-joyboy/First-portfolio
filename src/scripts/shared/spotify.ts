// Leitor oficial do Spotify. Só entra na página quando alguém carrega em tocar: até lá, nada é pedido ao Spotify.
// Fica como o Spotify o entrega, sem nada por cima; os botões do site mandam nele pela API que o Spotify oferece.
// https://developer.spotify.com/documentation/embeds/references/iframe-api
interface Update {
	isPaused: boolean;
	isBuffering: boolean;
	duration: number;
	position: number;
}
interface Player {
	addListener(name: 'ready', fn: () => void): void;
	addListener(name: 'playback_update', fn: (e: { data: Update }) => void): void;
	loadUri(uri: string): void;
	play(): void;
	resume(): void;
	restart(): void;
	pause(): void;
	seek(seconds: number): void;
	destroy(): void;
}
interface Api {
	createController(el: HTMLElement, options: { uri: string; width: string; height: string }, done: (player: Player) => void): void;
}
interface Page extends Window {
	onSpotifyIframeApiReady?: (api: Api) => void;
	SpotifyIframeConfig?: unknown;
}
/** `tap`: o navegador (o Safari, sobretudo) não deixou começar com o primeiro toque; o segundo já serve. */
export type SpotState = 'off' | 'loading' | 'ready' | 'tap' | 'failed';

const page = window as Page;
let api: Api | null = null;
const loadApi = () =>
	new Promise<Api>((done, fail) => {
		if (api) return done(api);
		// Uma tentativa anterior pode ter ficado a meio: começa-se do princípio.
		delete page.SpotifyIframeConfig;
		page.onSpotifyIframeApiReady = (made) => done((api = made));
		const script = document.createElement('script');
		script.src = 'https://open.spotify.com/embed/iframe-api/v1';
		script.onload = () => script.remove();
		script.onerror = () => {
			script.remove();
			fail(new Error('Spotify'));
		};
		document.head.append(script);
	});
const uri = (id: string) => `spotify:track:${id}`;

/** `host`: onde o leitor aparece. `changed`: chamado sempre que muda alguma coisa. */
export function spotify(host: HTMLElement, changed: () => void) {
	let player: Player | null = null;
	/** Começa do princípio: da primeira vez, ou quando se voltou ao início em pausa. Se não, retoma. */
	let fresh = true;
	/** Alguém carregou em tocar e ainda não se ouve nada. */
	let want = false;
	/** A recomeçar do princípio: até se ouvir outra vez, à vista não muda nada. */
	let back = false;
	let turn = 0;
	let timer = 0;
	const after = (ms: number, fn: () => void) => {
		clearTimeout(timer);
		timer = window.setTimeout(fn, ms);
	};
	const set = (state: SpotState) => {
		me.state = state;
		changed();
	};
	/** Sem rede ou bloqueado. A próxima vez volta a tentar do princípio. */
	const giveUp = () => {
		clearTimeout(timer);
		turn++;
		want = false;
		player?.destroy();
		player = null;
		host.replaceChildren();
		set('failed');
	};
	/** Se daqui a pouco ainda não se ouvir nada, é preciso carregar outra vez. */
	const listen = () =>
		after(2500, () => {
			if (!want && !back) return;
			back = me.on = false;
			set('tap');
		});
	const go = () => {
		if (fresh) player!.play();
		else player!.resume();
		listen();
	};
	const create = async () => {
		const mine = ++turn;
		const { createController } = await loadApi();
		if (mine !== turn) return;
		const slot = document.createElement('div');
		host.replaceChildren(slot);
		createController(slot, { uri: uri(me.id), width: '100%', height: '152' }, (made) => {
			if (mine !== turn) return made.destroy();
			player = made;
			host.querySelector('iframe')!.title = 'Spotify';
			made.addListener('ready', () => {
				clearTimeout(timer);
				set('ready');
				if (want) go();
			});
			made.addListener('playback_update', ({ data }) => {
				// Ainda é a música anterior.
				if (me.state === 'loading') return;
				// Enquanto carrega ainda não se ouve nada. No fim, o Spotify chega à última posição mas não diz que parou.
				const over = data.duration > 0 && data.position >= data.duration;
				const on = !data.isPaused && !data.isBuffering && !over;
				if (back && !(on && data.position)) return;
				back = false;
				me.on = on;
				me.at = over ? 0 : data.position / 1000;
				me.total = data.duration / 1000;
				if (me.on) {
					fresh = want = false;
					me.state = 'ready';
				}
				changed();
			});
		});
	};
	const me = {
		/** A música que está no leitor. */
		id: '',
		state: 'off' as SpotState,
		on: false,
		at: 0,
		total: 0,
		play(track: string) {
			const other = track !== me.id;
			want = true;
			me.id = track;
			if (me.state === 'loading' && !other) return;
			if (player && !other) return go();
			fresh = true;
			back = me.on = false;
			me.at = me.total = 0;
			set('loading');
			// Numa rede lenta o leitor pode demorar.
			after(20000, giveUp);
			if (player) player.loadUri(uri(me.id));
			else create().catch(giveUp);
		},
		pause() {
			want = back = false;
			player?.pause();
		},
		seek(seconds: number) {
			// O Spotify ignora saltos para menos de um segundo: para o início, recomeça-se.
			fresh = seconds < 1 && !me.on;
			if (seconds >= 1) player?.seek(seconds);
			else if (me.on) {
				back = true;
				player?.restart();
				listen();
			}
			// Em pausa, o leitor não avisa que mudou de sítio.
			me.at = seconds;
			changed();
		},
	};
	return me;
}
