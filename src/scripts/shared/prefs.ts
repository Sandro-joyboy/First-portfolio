// Preferências do visitante. As animações e o cursor ficam guardados no navegador; o tema só enquanto se anda pelo site,
// que abre sempre em branco (ver o script no início de Base.astro).
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const save = (key: string, value: string, where: 'localStorage' | 'sessionStorage' = 'localStorage') => {
	try {
		window[where].setItem(key, value);
	} catch {}
};

export const lang = (root.lang.startsWith('en') ? 'en' : 'pt') as 'pt' | 'en';

export const isDark = () => root.dataset.theme === 'dark';
export const setTheme = (theme: 'light' | 'dark') => {
	root.dataset.theme = theme;
	save('tema', theme, 'sessionStorage');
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

reduced.addEventListener('change', () => dispatchEvent(new CustomEvent('motionchange')));
