// Música do site. A "Coal" é de Dylan Gossett e toca no leitor oficial do Spotify: o site não guarda o ficheiro.
// Os outros três temas foram criados para este portfólio (som sintetizado), e as quatro capas são desenhos originais.
// Uma música do Spotify só precisa do código dela; um ficheiro em public/som só com autorização para o publicar.
import baia from '../assets/discos/baia.webp';
import cacimbo from '../assets/discos/cacimbo.webp';
import coal from '../assets/discos/coal.webp';
import marginal from '../assets/discos/marginal.webp';
import type { Text } from './profile';

interface Base {
	id: string;
	title: string;
	artist: Text;
	mood: Text;
	seconds: number;
	cover: ImageMetadata;
}
/** `src` é um som do próprio site; `spotify` é o fim do endereço da música (open.spotify.com/track/…). */
export type Track = Base & ({ src: string; spotify?: undefined } | { spotify: string; src?: undefined });
const artist: Text = { pt: 'Som original', en: 'Original sound' };

export const tracks: Track[] = [
	{ id: 'coal', title: 'Coal', artist: { pt: 'Dylan Gossett', en: 'Dylan Gossett' }, mood: { pt: 'Country à fogueira', en: 'Campfire country' }, spotify: '4dtIxANFBU6CfhI9c2hf2g', seconds: 194, cover: coal },
	{ id: 'marginal', title: 'Marginal', artist, mood: { pt: 'Fim de tarde', en: 'Late afternoon' }, src: '/som/marginal.m4a', seconds: 41, cover: marginal },
	{ id: 'cacimbo', title: 'Cacimbo', artist, mood: { pt: 'Manhã de nevoeiro', en: 'Foggy morning' }, src: '/som/cacimbo.m4a', seconds: 40, cover: cacimbo },
	{ id: 'baia', title: 'Baía', artist, mood: { pt: 'Passeio à beira-mar', en: 'Walk by the sea' }, src: '/som/baia.m4a', seconds: 36, cover: baia },
];
