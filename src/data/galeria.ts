// Fotografias da app Fotos: só o Sandro e as paisagens. Os trabalhos estão nas páginas dos projetos.
// Os ficheiros ficam em src/assets/galeria; a ordem aqui é a ordem na biblioteca.
import type { ImageMetadata } from 'astro';
import type { Lang, Text } from './profile';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/galeria/*.webp', { eager: true });

const albumNames = {
	eu: { pt: 'Eu', en: 'Me' },
	paisagens: { pt: 'Paisagens', en: 'Landscapes' },
} satisfies Record<string, Text>;

const list: { id: string; album: keyof typeof albumNames; text: Text }[] = [
	{ id: 'crianca', album: 'eu', text: { pt: 'Eu em criança', en: 'Me as a child' } },
	{ id: 'casaco', album: 'eu', text: { pt: 'De casaco bege e gravata', en: 'Beige jacket and a tie' } },
	{ id: 'praia', album: 'paisagens', text: { pt: '“I ♥ YOU” escrito na areia', en: '“I ♥ YOU” written in the sand' } },
	{ id: 'cavalo-chapeu', album: 'eu', text: { pt: 'De chapéu, ao lado de um cavalo', en: 'In a hat, next to a horse' } },
	{ id: 'palmeiras', album: 'paisagens', text: { pt: 'Um monte e palmeiras junto à água', en: 'A hill and palm trees by the water' } },
	{ id: 'auscultadores', album: 'eu', text: { pt: 'De óculos e auscultadores ao pescoço', en: 'Glasses on, headphones round my neck' } },
	{ id: 'bandeira', album: 'paisagens', text: { pt: 'A bandeira de Angola por cima da fortaleza', en: 'The Angolan flag above the fortress' } },
	{ id: 'girassois', album: 'paisagens', text: { pt: 'Girassóis', en: 'Sunflowers' } },
	{ id: 'encosta', album: 'paisagens', text: { pt: 'Casas na encosta de um monte', en: 'Houses on a hillside' } },
	{ id: 'fortaleza', album: 'paisagens', text: { pt: 'As muralhas da fortaleza, no cimo da encosta', en: 'The fortress walls at the top of the hill' } },
	{ id: 'varanda', album: 'paisagens', text: { pt: 'Árvores e prédios, vistos de uma varanda', en: 'Trees and buildings, seen from a balcony' } },
];

export type Shot = { image: ImageMetadata; album: string; albumName: string; /** O que se lê por baixo da foto em grande. */ caption: string; alt: string };

export const gallery = (lang: Lang): Shot[] =>
	list.map(({ id, album, text }) => ({ image: files[`../assets/galeria/${id}.webp`].default, album, albumName: albumNames[album][lang], caption: text[lang], alt: text[lang] }));
