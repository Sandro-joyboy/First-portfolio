// Pequenos atalhos para ler a página.
export const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
export const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];
export const box = (el: Element) => el.getBoundingClientRect();
/** Disposição de telemóvel, ao alto ou deitado (os mesmos limites das folhas de estilo). */
export const phone = matchMedia('(max-width: 767px), (max-height: 480px)');
/** Só o telemóvel ao alto. */
export const upright = matchMedia('(max-width: 767px) and (min-height: 481px)');
/** Dá o foco a algo que ainda está a aparecer: enquanto está escondido, o navegador recusa-o. */
export const focusSoon = (el: HTMLElement) => {
	const go = () => el.focus({ preventScroll: true });
	go();
	if (document.activeElement !== el) requestAnimationFrame(() => requestAnimationFrame(go));
};
/**
 * Com o dedo, tocar fora de um painel aberto só o fecha: esse toque não chega ao que está por baixo.
 * Chama-se no `pointerdown`; o menu continua a responder.
 */
export const swallow = (e: PointerEvent) => {
	if (e.pointerType === 'mouse' || (e.target as Element).closest?.('.menu')) return;
	const stop = (c: Event) => {
		c.preventDefault();
		c.stopPropagation();
	};
	addEventListener('click', stop, { capture: true, once: true });
	const drop = () => removeEventListener('click', stop, true);
	addEventListener('pointercancel', drop, { once: true });
	addEventListener('pointerup', () => setTimeout(drop, 350), { once: true });
};
interface Watcher extends EventTarget {
	destroy(): void;
}
/**
 * No Android, o gesto de voltar recua primeiro dentro da página e só depois sai dela.
 * `wait` chama-se quando algo se abre e `rest` quando se fecha; `fn` é o que fazer se a pessoa voltar atrás.
 */
export const backStep = (fn: () => void) => {
	const Maker = (window as { CloseWatcher?: new () => Watcher }).CloseWatcher;
	let watcher: Watcher | null = null;
	const rest = () => {
		watcher?.destroy();
		watcher = null;
	};
	const wait = () => {
		rest();
		if (!Maker) return;
		watcher = new Maker();
		watcher.addEventListener('close', () => {
			watcher = null;
			fn();
		});
	};
	return { wait, rest };
};
export const center = (r: { left: number; top: number; width: number; height: number }) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
