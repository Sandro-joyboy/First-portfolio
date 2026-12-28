// Preferências do visitante: tema, animações e cursor. Ficam guardadas no navegador.
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const save = (key: string, value: string) => {
	try {
		localStorage.setItem(key, value);
	} catch {}
};
const read = (key: string) => {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
};

export const lang = (root.lang.startsWith('en') ? 'en' : 'pt') as 'pt' | 'en';

export const isDark = () => root.dataset.theme === 'dark';
export const setTheme = (theme: 'light' | 'dark') => {
	root.dataset.theme = theme;
	save('tema', theme);
	dispatchEvent(new CustomEvent('prefs'));
};

/** As animações grandes estão desligadas pelo sistema ou pelo Centro de Controlo. */
export const calm = () => reduced.matches || root.dataset.motion === 'off';
export const setMotion = (on: boolean) => {
	if (on) delete root.dataset.motion;
	else root.dataset.motion = 'off';
	save('movimento', on ? 'on' : 'off');
	dispatchEvent(new CustomEvent('prefs'));
	dispatchEvent(new CustomEvent('motionchange'));
};

export const cursorOn = () => root.dataset.cursor !== 'off';
export const setCursor = (on: boolean) => {
	if (on) delete root.dataset.cursor;
	else root.dataset.cursor = 'off';
	save('cursor', on ? 'on' : 'off');
	dispatchEvent(new CustomEvent('prefs'));
};

// Sem escolha guardada, o tema acompanha o sistema.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
	if (read('tema')) return;
	root.dataset.theme = e.matches ? 'dark' : 'light';
	dispatchEvent(new CustomEvent('prefs'));
});
reduced.addEventListener('change', () => dispatchEvent(new CustomEvent('motionchange')));
