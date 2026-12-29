// Fotografias do Sandro para a app Fotos. Os ficheiros ficam em src/assets/galeria;
// a ordem aqui é a ordem na biblioteca. As artes (src/data/arts.ts) vêm a seguir.
import type { ImageMetadata } from 'astro';
import { arts } from './arts';
import type { Lang, Text } from './profile';
import { projects } from './projects';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/galeria/*.webp', { eager: true });

/** Álbuns das fotografias. Os das artes têm o nome de cada marca. */
const albumNames = {
	eu: { pt: 'Eu', en: 'Me' },
	lugares: { pt: 'Por aí', en: 'Out and about' },
	anime: { pt: 'Anime', en: 'Anime' },
} satisfies Record<string, Text>;

const list: { id: string; album: keyof typeof albumNames; text: Text }[] = [
	{ id: 'crianca', album: 'eu', text: { pt: 'Eu em criança', en: 'Me as a child' } },
	{ id: 'casaco', album: 'eu', text: { pt: 'De casaco bege e gravata', en: 'Beige jacket and a tie' } },
	{ id: 'praia', album: 'lugares', text: { pt: '“I ♥ YOU” escrito na areia', en: '“I ♥ YOU” written in the sand' } },
	{ id: 'cavalo-chapeu', album: 'eu', text: { pt: 'De chapéu, ao lado de um cavalo', en: 'In a hat, next to a horse' } },
	{ id: 'palmeiras', album: 'lugares', text: { pt: 'Um monte e palmeiras junto à água', en: 'A hill and palm trees by the water' } },
	{ id: 'auscultadores', album: 'eu', text: { pt: 'De óculos e auscultadores ao pescoço', en: 'Glasses on, headphones round my neck' } },
	{ id: 'bandeira', album: 'lugares', text: { pt: 'A bandeira de Angola por cima da fortaleza', en: 'The Angolan flag above the fortress' } },
	{ id: 'fato-azul', album: 'eu', text: { pt: 'De fato azul, em boa companhia', en: 'In a blue suit, in good company' } },
	{ id: 'girassois', album: 'lugares', text: { pt: 'Girassóis', en: 'Sunflowers' } },
	{ id: 'cavalo', album: 'lugares', text: { pt: 'Um cavalo castanho e branco', en: 'A brown and white horse' } },
	{ id: 'espelho', album: 'eu', text: { pt: 'Selfie ao espelho, a dois', en: 'Mirror selfie for two' } },
	{ id: 'encosta', album: 'lugares', text: { pt: 'Casas na encosta de um monte', en: 'Houses on a hillside' } },
	{ id: 'fortaleza', album: 'lugares', text: { pt: 'As muralhas da fortaleza, no cimo da encosta', en: 'The fortress walls at the top of the hill' } },
	{ id: 'luffy', album: 'anime', text: { pt: 'O Luffy, de One Piece', en: 'Luffy, from One Piece' } },
	{ id: 'varanda', album: 'lugares', text: { pt: 'Árvores e prédios, vistos de uma varanda', en: 'Trees and buildings, seen from a balcony' } },
];

export type Shot = { image: ImageMetadata; album: string; albumName: string; /** O que se lê por baixo da foto em grande. */ caption: string; alt: string };

/** Tudo o que há na biblioteca: primeiro as fotografias, depois as artes. */
export const gallery = (lang: Lang): Shot[] => {
	const brandName = (slug: string) => projects.find((p) => p.slug === slug)?.title ?? slug;
	return [
		...list.map(({ id, album, text }) => ({ image: files[`../assets/galeria/${id}.webp`].default, album, albumName: albumNames[album][lang], caption: text[lang], alt: text[lang] })),
		...arts.map((a) => ({ image: a.image, album: a.brand, albumName: brandName(a.brand), caption: brandName(a.brand), alt: a.alt[lang] })),
	];
};
