// Cores do mapa de dia e de noite.
import { M } from './mesh';

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const flat = (list: string[]) => new Float32Array(list.flatMap(hex));
const table = (o: Record<keyof typeof M, string>) => {
	const out: string[] = [];
	for (const [name, at] of Object.entries(M)) out[at] = o[name as keyof typeof M];
	return flat(out);
};

export interface Paint {
	pal: Float32Array;
	shade: RGB;
	haze: RGB;
	glass: RGB;
	lamp: RGB;
	deep: RGB;
	wave: RGB;
	/** Tronco e dois verdes. */
	tree: Float32Array;
	palm: Float32Array;
	/** Vidro, rodas, tejadilho e as cores dos carros. */
	car: Float32Array;
	van: Float32Array;
	boat: Float32Array;
	night: number;
}
const cols = (...list: string[]) => flat([...list, ...Array(8 - list.length).fill('#ffffff')]);

export const DAY: Paint = {
	pal: table({
		road: '#fbf8f1', slab: '#efe6d9', edge: '#ddd0bf', green: '#c9e3a3', sand: '#f7e8c4', pitch: '#a9d285', plaza: '#f6eee2',
		wallA: '#fbf9f5', wallB: '#f3ebde', wallC: '#eadcc8', wallPink: '#f1c6b4', stone: '#e6d6bd', roof: '#f1e9dc', rim: '#ffffff',
		tileA: '#efd6b8', tileB: '#e5c3a0', box: '#fdfcfa', shoal: '#aedcf6', foam: '#dcf1fb', pier: '#d9c4a5', dash: '#ddd6ca', dome: '#dfe6ea',
		pond: '#9fd2f3', moundA: '#c3de9b', moundB: '#b5d48b',
	}),
	shade: [0.87, 0.85, 0.85],
	haze: hex('#f7f6f3'),
	glass: hex('#bccbd8'),
	lamp: hex('#ffe2ad'),
	deep: hex('#9bd0f3'),
	wave: hex('#f4fbff'),
	tree: cols('#b08a62', '#88c063', '#a9d17f'),
	palm: cols('#c0a07a', '#7fb95c', '#6aa84d'),
	car: cols('#a7bacb', '#9aa1a9', '#ffffff', '#ffffff', '#c9d8e8', '#eceff2', '#efc3af', '#aac3df'),
	van: cols('#a7bacb', '#9aa1a9', '#ffffff', '#6fb4e6', '#6fb4e6', '#6fb4e6', '#6fb4e6', '#6fb4e6'),
	boat: cols('#9fb6c9', '#6d747d', '#ffffff', '#ffffff', '#ffffff'),
	night: 0,
};

export const NIGHT: Paint = {
	pal: table({
		road: '#66718e', slab: '#59637f', edge: '#49526c', green: '#3f5f52', sand: '#767a86', pitch: '#3c6250', plaza: '#68738f',
		wallA: '#737c96', wallB: '#6b748e', wallC: '#646c86', wallPink: '#806f80', stone: '#767688', roof: '#646d87', rim: '#838ca6',
		tileA: '#6a6a7c', tileB: '#616276', box: '#7b849d', shoal: '#40699f', foam: '#5a80b0', pier: '#5d6278', dash: '#8089a3', dome: '#8792ab',
		pond: '#38629a', moundA: '#40604f', moundB: '#385646',
	}),
	shade: [0.62, 0.63, 0.72],
	haze: hex('#2a3350'),
	glass: hex('#46506c'),
	lamp: hex('#ffd796'),
	deep: hex('#355c94'),
	wave: hex('#7ea0cc'),
	tree: cols('#4a4a55', '#2f5a45', '#3f6b52'),
	palm: cols('#5a5865', '#2f5e48', '#295440'),
	car: cols('#2d3550', '#2a3044', '#9aa3ba', '#9aa3ba', '#7d8bab', '#8d95ab', '#8c7780', '#65779c'),
	van: cols('#2d3550', '#2a3044', '#a5aec4', '#4c7fb5', '#4c7fb5', '#4c7fb5', '#4c7fb5', '#4c7fb5'),
	boat: cols('#4a5a7a', '#2a3044', '#aab3c9', '#aab3c9', '#aab3c9'),
	night: 1,
};
