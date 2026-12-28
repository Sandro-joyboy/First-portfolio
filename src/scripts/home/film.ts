// A paisagem em movimento: um vídeo curto, sem som e em ciclo, por cima da imagem fixa (que é o seu primeiro quadro).
// Descarrega-se só depois de a página estar pronta, e nunca com pouca rede, poupança de dados ou movimento reduzido.
import { calm } from '../shared/prefs';
import tall from '../../assets/wallpaper/ciclo-alto.mp4';
import tallAv1 from '../../assets/wallpaper/ciclo-alto.av1.mp4';
import wide from '../../assets/wallpaper/ciclo-largo.mp4';
import wideAv1 from '../../assets/wallpaper/ciclo-largo.av1.mp4';

export type Film = {
	/** Começa daqui a `wait` milissegundos, se entretanto ninguém a parar. */
	play: (wait?: number) => void;
	pause: () => void;
	/** Acaba de vez e liberta o vídeo. */
	end: () => void;
};

const upright = matchMedia('(max-width: 767px) and (orientation: portrait)');
type Net = { saveData?: boolean; effectiveType?: string };
const allowed = () => {
	const net = (navigator as Navigator & { connection?: Net }).connection;
	return !calm() && !net?.saveData && !/2g|3g/.test(net?.effectiveType ?? '');
};

/** AV1 pesa metade, mas só vale a pena onde o aparelho o descodifica sem gastar bateria. */
async function source() {
	const small = upright.matches;
	const size = small ? { width: 720, height: 1560 } : { width: 1920, height: 1200 };
	try {
		const { powerEfficient } = await navigator.mediaCapabilities.decodingInfo({
			type: 'file',
			video: { contentType: 'video/mp4; codecs="av01.0.09M.08"', bitrate: 135_000, framerate: 24, ...size },
		});
		if (powerEfficient) return small ? tallAv1 : wideAv1;
	} catch {}
	return small ? tall : wide;
}
const loaded = new Promise<void>((done) => {
	if (document.readyState === 'complete') done();
	else addEventListener('load', () => done(), { once: true });
});

/** Põe o filme por cima da paisagem que está dentro de `host`. */
export function film(host: HTMLElement): Film {
	let video: HTMLVideoElement | null = null;
	let wanted = false;
	let timer = 0;
	const drop = () => {
		video?.remove();
		video = null;
	};
	const roll = async () => {
		await loaded;
		if (!wanted || !allowed()) return;
		if (!video) {
			const src = await source();
			if (!wanted || video) return;
			const v = document.createElement('video');
			v.className = 'wallpaper film';
			v.muted = v.loop = v.playsInline = v.disablePictureInPicture = true;
			v.tabIndex = -1;
			// A imagem fixa só dá lugar ao filme quando ele já está a andar.
			v.addEventListener('playing', () => v.classList.add('on'), { once: true });
			v.src = src;
			host.querySelector('.wallpaper')!.after(v);
			video = v;
		}
		// Em poupança de energia o navegador pode recusar: fica a imagem fixa.
		video.play().catch(() => {});
	};
	// Ao rodar o telemóvel, o enquadramento é outro.
	upright.addEventListener('change', () => {
		drop();
		if (wanted) void roll();
	});
	return {
		play(wait = 0) {
			wanted = true;
			clearTimeout(timer);
			timer = window.setTimeout(roll, wait);
		},
		pause() {
			wanted = false;
			clearTimeout(timer);
			video?.pause();
		},
		end() {
			this.pause();
			drop();
		},
	};
}
