// Autocolantes da apresentação, desenhados de propósito para este site (traço de marcador).
// "sil" é a silhueta (faz a margem branca e o verso do autocolante); "ink" é o desenho a preto.
// x/y/w estão em "em" do título, a partir do centro do texto, para a composição ficar igual em
// qualquer ecrã. No telemóvel ao alto contam-se a partir do canto do título: x e w em vw, y em medidas do CSS,
// onde 100% é o fundo do botão (o título tem 5,8 em de altura e o estado fica logo por baixo).
import type { Lang } from './profile';

interface Place {
	x: number;
	y: number;
}
export interface Sticker {
	id: string;
	sil: string;
	ink: string;
	/** Área de desenho: x y largura altura. */
	box: [number, number, number, number];
	at: Place | Record<Lang, Place>;
	w: number;
	r: number;
	/** Ângulo da dobra quando o autocolante é colado, em graus. */
	fold: number;
	mobile?: { x: number; y: string; w: number };
	/** Lugar com o telemóvel deitado, também em "em" a partir do centro. */
	low?: Place | Record<Lang, Place>;
}

const pen = (width = 5.6) => `stroke="#161617" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;

export const stickers: Sticker[] = [
	{
		id: 'designer',
		box: [-14, -10, 278, 108],
		at: { pt: { x: 4.72, y: -2.14 }, en: { x: 4.72, y: -1.92 } },
		w: 2.2,
		r: 5,
		fold: 24,
		mobile: { x: 76.5, y: '6.16em + 18px', w: 34 },
		low: { pt: { x: 4.95, y: -0.35 }, en: { x: 5.4, y: -0.3 } },
		sil: '',
		ink: '',
	},
	{
		// Bico de caneta com a curva de Bézier a sair da ponta.
		id: 'nib',
		box: [-10, -10, 120, 120],
		at: { x: -4.1, y: -2.76 },
		w: 0.98,
		r: -11,
		fold: 128,
		mobile: { x: 80, y: '2.95em', w: 17 },
		low: { pt: { x: 5.3, y: -1.5 }, en: { x: 4.65, y: -1.5 } },
		sil: '<path d="M59 6 94 30 86 43C87 57 82 70 71 77 57 85 42 86 30 95 32 80 27 64 33 50 38 38 46 29 57 24Z"/><path d="M30 95C20 84 12 85 7 74M7 74l0 0M30 95C42 98 52 92 63 96"/><circle cx="7" cy="73" r="4"/><circle cx="64" cy="96" r="4"/>',
		ink: `<path d="M59 6 94 30 85 44 50 20Z" fill="#161617" ${pen()}/><path d="M56 24 84 43C86 57 81 69 70 76 56 84 42 85 30 95 32 80 27 64 33 51 38 39 46 29 56 24Z" fill="#fff" ${pen()}/><path d="M84 43C86 57 81 69 70 76 56 84 42 85 30 95 44 78 62 74 68 60 71 53 71 43 68 32Z" fill="#161617"/><path d="M31 94 52 63" fill="none" ${pen()}/><circle cx="55" cy="58" r="6" fill="#fff" ${pen()}/><path d="M30 95C20 90 13 84 8 75M30 95C41 99 51 94 62 96" fill="none" stroke="#161617" stroke-width="4" stroke-linecap="round"/><rect x="2" y="68" width="10" height="10" rx="1.5" transform="rotate(-18 7 73)" fill="#fff" stroke="#161617" stroke-width="4"/><rect x="59" y="91" width="10" height="10" rx="1.5" transform="rotate(8 64 96)" fill="#fff" stroke="#161617" stroke-width="4"/>`,
	},
	{
		// Megafone com raios: publicidade e redes sociais.
		id: 'megaphone',
		box: [-10, -8, 124, 116],
		at: { x: -5.42, y: -0.79 },
		w: 1.08,
		r: 7,
		fold: 150,
		sil: '<path d="M8 50C6 42 9 38 15 36L30 32C46 30 60 22 70 9 76 9 79 12 80 17L87 60C88 66 86 69 81 71 66 63 51 61 36 65L34 65 42 87C43 91 41 94 37 95L30 97C26 98 24 96 23 92L16 68C11 66 9 60 8 50Z"/><path d="M92 14 100 6M95 34 107 31M96 53 106 58"/>',
		ink: `<path d="M34 64 42 87C43 91 41 94 37 95L30 97C26 98 24 96 23 92L16 67Z" fill="#fff" ${pen()}/><path d="M30 32C46 30 60 22 70 9 76 9 79 12 80 17L87 60C88 66 86 69 81 71 66 63 51 61 36 65Z" fill="#fff" ${pen()}/><path d="M30 32 36 65 17 68C11 66 9 60 8 50 6 42 9 38 15 36Z" fill="#161617" ${pen()}/><path d="M70 9C76 9 79 12 80 17L87 60C88 66 86 69 81 71 76 52 73 30 70 9Z" fill="#161617" ${pen()}/><path d="M45 40 48 52M57 34 61 53" fill="none" ${pen(4.6)}/><path d="M92 14 100 6M95 34 107 31M96 53 106 58" fill="none" ${pen()}/>`,
	},
	{
		// :) No telemóvel fica ao lado do "Olá".
		id: 'smile',
		box: [-10, -10, 120, 120],
		at: { x: -5.33, y: 2.62 },
		w: 0.94,
		r: -9,
		fold: 40,
		mobile: { x: 87, y: '0.62em', w: 15.5 },
		low: { pt: { x: -6.15, y: 1.95 }, en: { x: -5.6, y: 1.95 } },
		sil: '<path d="M52 5C78 6 95 25 95 50 94 77 76 95 49 95 23 94 5 76 5 50 6 23 25 5 52 5Z"/>',
		ink: `<path d="M52 5C78 6 95 25 95 50 94 77 76 95 49 95 23 94 5 76 5 50 6 23 25 5 52 5Z" fill="#fff" ${pen(6.4)}/><path d="M34 24C39 24 41 29 41 36 41 43 38 47 34 47 30 47 27 43 27 36 27 29 30 24 34 24ZM66 23C71 23 73 28 73 35 73 42 70 46 66 46 62 46 59 42 59 35 59 28 62 23 66 23Z" fill="#161617"/><path d="M22 56C39 63 61 62 79 54 78 71 66 82 51 82 36 83 24 73 22 56Z" fill="#161617" ${pen(4.4)}/><path d="M38 78C43 70 58 69 64 76 60 80 56 82 51 82 46 82 42 81 38 78Z" fill="#fff"/>`,
	},
	{
		// Caneca com um grão de café (e vapor).
		id: 'mug',
		box: [-8, -12, 120, 122],
		at: { x: 4.5, y: 2.72 },
		w: 0.98,
		r: 8,
		fold: 200,
		mobile: { x: 83, y: '100% - 17px', w: 17 },
		low: { pt: { x: 6.35, y: 1.35 }, en: { x: 6.1, y: 1.7 } },
		sil: '<path d="M10 40C10 33 24 30 40 30 57 30 71 33 71 40L71 45C88 39 100 48 98 61 96 75 83 82 68 78L66 88C65 95 55 98 40 98 26 98 17 95 16 88Z"/><path d="M29 20C23 14 33 9 27 1M50 20C44 14 54 9 48 1"/>',
		ink: `<path d="M69 47C84 42 93 49 91 60 90 70 80 76 67 73" fill="none" stroke="#161617" stroke-width="8.6" stroke-linecap="round"/><path d="M10 41 16 88C17 95 26 98 40 98 55 98 65 95 66 88L71 41Z" fill="#fff" ${pen()}/><ellipse cx="40.5" cy="40.5" rx="30.5" ry="9.5" fill="#fff" ${pen()}/><path d="M17 42C24 37 57 37 64 42 57 47 24 47 17 42Z" fill="#161617"/><path d="M14 80C26 87 55 87 67 80L66 88C65 95 55 98 40 98 26 98 17 95 16 88Z" fill="#161617" ${pen()}/><path d="M47 55C54 58 54 68 47 73 40 78 31 76 29 70 27 63 33 57 39 55 42 54 45 54 47 55Z" fill="#161617"/><path d="M49 57C44 60 44 65 39 67 35 69 33 71 32 74" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M29 20C23 14 33 9 27 1M50 20C44 14 54 9 48 1" fill="none" ${pen(6)}/>`,
	},
	{
		// Seta com raios de clique.
		id: 'click',
		box: [-10, -10, 120, 120],
		at: { pt: { x: 4.7, y: 0.3 }, en: { x: 5.2, y: 0.3 } },
		w: 0.8,
		r: -4,
		fold: 65,
		sil: '<path d="M36 32 92 60 69 68 85 88 74 97 58 76 47 95Z"/><path d="M27 20 22 5M12 32 1 24M18 46 5 50"/>',
		ink: `<path d="M36 32 92 60 69 68 85 88 74 97 58 76 47 95Z" fill="#fff" ${pen(6.4)}/><path d="M80 57 92 60 69 68 85 88 74 97 70 92 74 88 58 67Z" fill="#161617"/><path d="M27 20 22 5M12 32 1 24M18 46 5 50" fill="none" ${pen(6.4)}/>`,
	},
];

export const placeOf = (at: Sticker['at'], lang: Lang): Place => ('x' in at ? at : at[lang]);
