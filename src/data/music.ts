// Música do site. Os três temas e as capas foram criados para este portfólio (som sintetizado).
// Para pôr outras músicas (só com autorização para as publicar), troca os ficheiros em public/som
// e as capas em src/assets/discos, e muda aqui os nomes.
import baia from '../assets/discos/baia.webp';
import cacimbo from '../assets/discos/cacimbo.webp';
import marginal from '../assets/discos/marginal.webp';
import type { Text } from './profile';

export interface Track {
	id: string;
	title: string;
	artist: Text;
	mood: Text;
	src: string;
	seconds: number;
	cover: ImageMetadata;
}
const artist: Text = { pt: 'Som original', en: 'Original sound' };

export const tracks: Track[] = [
	{ id: 'marginal', title: 'Marginal', artist, mood: { pt: 'Fim de tarde', en: 'Late afternoon' }, src: '/som/marginal.m4a', seconds: 41, cover: marginal },
	{ id: 'cacimbo', title: 'Cacimbo', artist, mood: { pt: 'Manhã de nevoeiro', en: 'Foggy morning' }, src: '/som/cacimbo.m4a', seconds: 40, cover: cacimbo },
	{ id: 'baia', title: 'Baía', artist, mood: { pt: 'Passeio à beira-mar', en: 'Walk by the sea' }, src: '/som/baia.m4a', seconds: 36, cover: baia },
];
