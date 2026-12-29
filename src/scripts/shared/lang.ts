// Troca de idioma sem perder o sítio: o texto que está no ecrã transforma-se letra a letra no da
// outra língua e só depois se abre a página verdadeira (que tem o seu próprio endereço).
import { calm } from './prefs';

/** Quanto demora um texto a transformar-se no outro. */
const MORPH = 480;
const pages = new Map<string, Promise<Document>>();
/** Lê uma página do site (uma vez só) sem sair desta. */
export const getPage = (href: string) => {
	if (!pages.has(href))
		pages.set(
			href,
			fetch(href)
				.then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
				.then((html) => new DOMParser().parseFromString(html, 'text/html'))
		);
	const page = pages.get(href)!;
	page.catch(() => pages.delete(href));
	return page;
};
export const warm = (href: string) => void getPage(href).catch(() => {});

/** Relógio curto do menu: "Seg 28 dez  03:30" ou "Mon Dec 28  03:30". */
const names = {
	pt: { days: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], months: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] },
	en: { days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] },
};
export const clockText = (lang: 'pt' | 'en', now = new Date()) => {
	const n = names[lang];
	const day = n.days[now.getDay()];
	const month = n.months[now.getMonth()];
	const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
	return `${day} ${lang === 'pt' ? `${now.getDate()} ${month}` : `${month} ${now.getDate()}`}  ${time}`;
};

const skip = 'script, style, svg, .about-text, .verb, .menu-clock, [data-music-title], [data-music-artist], [data-music-mood], [data-music-note], .strip, .term-out, .extra';

/** O projeto que está a ser lido, na página própria ou dentro da janela da secretária. */
const reading = () => document.querySelector<HTMLElement>('.pj-page.on .project');

/** O mesmo elemento na outra página: as duas têm a mesma estrutura. */
const twin = (el: Element, doc: Document): Element | null => {
	const project = el.closest('.project');
	if (project) {
		// Dentro da janela, os títulos descem um nível: conta-se só a posição.
		const path: number[] = [];
		for (let n = el; n !== project; n = n.parentElement!) path.unshift([...n.parentElement!.children].indexOf(n));
		return path.reduce<Element | null>((at, i) => at?.children[i] ?? null, doc.querySelector('.project'));
	}
	for (const name of ['.win-title', '.tab.on .tab-name', '.case-name']) if (el.matches(name) && doc.querySelector('.project')) return doc.querySelector(name);
	const steps: [string, number][] = [];
	for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
		const same = [...n.parentElement!.children].filter((c) => c.tagName === n!.tagName);
		steps.unshift([n.tagName, same.indexOf(n)]);
	}
	let at: Element | null = doc.body;
	for (const [tag, i] of steps) at = at ? ([...at.children].filter((c) => c.tagName === tag)[i] ?? null) : null;
	return at;
};

/** O sujeito, que só existe em inglês, abre ou fecha o seu espaço, e os autocolantes vão para o lugar que têm na outra página. */
const settleHero = (doc: Document) => {
	const move = { duration: MORPH, easing: 'ease-in-out', fill: 'forwards' } as const;
	const who = document.querySelector<HTMLElement>('[data-subject]')!;
	const text = doc.querySelector('[data-subject]')?.textContent ?? '';
	if (who.textContent !== text) {
		const opens = !who.textContent;
		if (opens) who.textContent = text;
		const clipPath = 'inset(-1em 0)';
		const steps = [
			{ width: '0px', opacity: 0, clipPath },
			{ width: `${who.offsetWidth}px`, opacity: 1, clipPath },
		];
		who.animate(opens ? steps : steps.reverse(), move);
	}
	document.querySelectorAll<HTMLElement>('.sticker').forEach((sticker) => {
		const { left, top } = getComputedStyle(sticker);
		sticker.style.cssText = doc.querySelector<HTMLElement>(`[data-sticker="${sticker.dataset.sticker}"]`)?.style.cssText ?? '';
		sticker.animate([{ left, top }, {}], move);
	});
};
const verbAt = () => Number(document.querySelector<HTMLElement>('[data-verb]')?.dataset.at ?? 0);
const pairs = (doc: Document, to: 'pt' | 'en') => {
	const list: { node: Text; a: string; b: string }[] = [];
	// Com um projeto aberto, só interessam o projeto, a barra da janela e o menu.
	const open = reading() ? '.pj-page.on, .win-title, .tab.on .tab-name, .menu, .cc' : null;
	const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
	for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
		const parent = n.parentElement!;
		if (!n.data.trim() || parent.closest(skip) || (open && !parent.closest(open))) continue;
		if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true } as CheckVisibilityOptions)) continue;
		const r = parent.getBoundingClientRect();
		if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
		const other = twin(parent, doc);
		if (!other) continue;
		const mine = [...parent.childNodes].filter((c) => c.nodeType === 3 && (c as Text).data.trim());
		const theirs = [...other.childNodes].filter((c) => c.nodeType === 3 && (c as Text).data.trim());
		const b = (theirs[mine.indexOf(n)] as Text | undefined)?.data;
		if (b && b !== n.data) list.push({ node: n, a: n.data, b });
	}
	const clock = document.querySelector('[data-clock]')?.firstChild as Text | null;
	if (clock) list.push({ node: clock, a: clock.data, b: clockText(to) });
	// O verbo da apresentação para onde está, e a palavra que se lê passa à mesma da outra língua.
	const verb = document.querySelector<HTMLElement>('[data-verb]');
	const verbs = doc.querySelector<HTMLElement>('[data-verb]')?.dataset.verbs;
	if (verb?.checkVisibility() && verbs) {
		dispatchEvent(new Event('verb:rest'));
		const node = verb.querySelector('[data-verb-slot]')!.firstChild as Text;
		list.push({ node, a: node.data, b: JSON.parse(verbs)[verbAt()] });
		settleHero(doc);
	}
	return list;
};

export async function switchLang(link: HTMLAnchorElement) {
	const to = link.hreflang as 'pt' | 'en';
	const view = reading() ?? document.documentElement;
	const spot = () => view.scrollTop / Math.max(1, view.scrollHeight - view.clientHeight);
	const leave = () => {
		try {
			sessionStorage.setItem('idioma', JSON.stringify({ at: spot(), said: reading()?.querySelectorAll('.said').length ?? 0, verb: verbAt() }));
		} catch {}
		location.replace(link.href);
	};
	if (calm()) return leave();
	try {
		const doc = await Promise.race([getPage(link.href), new Promise<never>((_, no) => setTimeout(() => no(new Error('lento')), 1500))]);
		const list = pairs(doc, to);
		document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(':is(input, textarea)[placeholder]').forEach((input) => {
			const other = twin(input, doc);
			if (other) input.placeholder = other.getAttribute('placeholder') ?? input.placeholder;
		});
		document.querySelector<HTMLElement>('.about-text')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
		const t0 = performance.now();
		await new Promise<void>((done) => {
			const step = (t: number) => {
				const p = Math.min(1, (t - t0) / MORPH);
				for (const { node, a, b } of list) {
					const k = Math.ceil(p * Math.max(a.length, b.length));
					node.data = p === 1 ? b : b.slice(0, k) + a.slice(k);
				}
				if (p < 1) requestAnimationFrame(step);
				else done();
			};
			requestAnimationFrame(step);
		});
	} catch {}
	leave();
}

/** O que a troca de idioma guardou: a posição (entre 0 e 1) e quantas mensagens do projeto já estavam ditas. O verbo é lido em Story.astro. */
export const takeSpot = () => {
	try {
		const note = sessionStorage.getItem('idioma');
		sessionStorage.removeItem('idioma');
		if (note === null) return null;
		const { at, said } = JSON.parse(note) as { at: number; said: number };
		return { at: Math.min(1, Math.max(0, at)) || 0, said: said || 0 };
	} catch {
		return null;
	}
};
