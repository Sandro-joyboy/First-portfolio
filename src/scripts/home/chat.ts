// Conversa final: os botões transformam-se em mensagens, o Sandro responde com ligações ou com o CV,
// e o que o visitante escreve segue para o e-mail dele.
import { $, $$, box, center } from '../shared/dom';
import { calm } from '../shared/prefs';
import { initReactions } from './react';

const root = document.documentElement;
const inStory = () => root.classList.contains('story');

/** Assuntos que a conversa reconhece quando são escritos. */
const topics: [string, RegExp][] = [
	['cv', /\bcv\b|curr[ií]culo|resum[eé]/i],
	['linkedin', /linked\s?in/i],
	['instagram', /\binsta(gram)?\b/i],
	['github', /git\s?hub/i],
	['mail', /\be-?mail\b/i],
];

let talk: HTMLElement;
let held: number | null = null;
let last = -1;
/**
 * A história entra ou sai da conversa: a lista volta ao princípio e as respostas desvanecem.
 * `k` vai de 1 (conversa toda no ecrã) a 0 (já a sair).
 */
export function settleTalk(k: number) {
	if (!talk || k === last) return;
	last = k;
	// Enquanto a cena não está completa, é a página que rola e não a conversa.
	talk.classList.toggle('moving', k < 1);
	if (k >= 1) {
		if (held !== null) talk.scrollTop = held;
		held = null;
		talk.style.removeProperty('--extra');
		return;
	}
	held ??= talk.scrollTop;
	talk.scrollTop = held * k;
	talk.style.setProperty('--extra', k.toFixed(3));
}

export function initChat() {
	const section = $('[data-closing]');
	talk = $('[data-talk]', section);
	const thread = $('[data-thread]', section);
	const chips = $('[data-chips]', section);
	const form = $<HTMLFormElement>('[data-composer]', section);
	const input = $<HTMLTextAreaElement>('textarea', form);
	const strings = JSON.parse($('[data-strings]', section).dataset.strings!);
	const tpl = (name: string) => $<HTMLTemplateElement>(`[data-tpl="${name}"]`, section).content.firstElementChild!.cloneNode(true) as HTMLElement;
	const wait = (ms: number) => new Promise((r) => setTimeout(r, calm() ? Math.min(ms, 150) : ms));
	const reactions = initReactions(section, thread, () => tpl('react'));
	let busy = false;

	/** Mostra sempre a última mensagem. */
	const follow = () => {
		const behavior = calm() ? 'auto' : 'smooth';
		if (inStory()) talk.scrollTo({ top: talk.scrollHeight, behavior });
		else form.scrollIntoView({ block: 'nearest', behavior });
	};
	/** Só a última bolha de cada grupo fica com a ponta. */
	const regroup = () => {
		const list = $$(':scope > .bubble', thread);
		list.forEach((b, i) => {
			const next = list[i + 1];
			b.classList.toggle('tail', !next || next.classList.contains('me') !== b.classList.contains('me'));
		});
	};
	const add = (el: HTMLElement) => {
		thread.append(el);
		regroup();
		if (!el.classList.contains('typing')) reactions.dress(el);
	};
	/** As bolhas do Sandro crescem a partir da ponta. */
	const pop = (el: HTMLElement, from = 0.4) => {
		if (calm()) return;
		const transformOrigin = '0 100%';
		el.animate(
			[
				{ opacity: 0, transform: `scale(${from})`, transformOrigin },
				{ opacity: 1, offset: 0.35 },
				{ opacity: 1, transform: 'none', transformOrigin },
			],
			{ duration: 420, easing: 'cubic-bezier(.24,1.32,.42,1)' }
		);
	};
	const answer = async (build: () => HTMLElement) => {
		const typing = tpl('typing');
		add(typing);
		pop(typing);
		follow();
		await wait(1050);
		const bubble = build();
		typing.remove();
		add(bubble);
		pop(bubble);
		follow();
	};

	/** O botão (ou o texto escrito) voa até ao lado direito e fica uma mensagem azul. */
	const fly = (bubble: HTMLElement, from: { x: number; y: number }, scale: number) => {
		if (calm()) return;
		const to = center(box(bubble));
		const dx = from.x - to.x;
		const dy = from.y - to.y;
		const frames = Array.from({ length: 25 }, (_, i) => {
			const p = i / 24;
			// De lado passa um pouco do sítio e volta; para baixo e no tamanho chega sem passar.
			const x = 1 - (1 - p) ** 2 * Math.cos(p * 5.2) * (1 - p * 0.35);
			const y = 1 - (1 - p) ** 3;
			return { transform: `translate(${dx * (1 - x)}px, ${dy * (1 - y)}px) scale(${1 - (1 - scale) * (1 - y)})` };
		});
		bubble.animate(frames, { duration: 720, easing: 'linear' });
	};
	const say = (text: string) => {
		const bubble = tpl('me');
		$('span', bubble).textContent = text;
		add(bubble);
		return bubble;
	};

	const left = () => $$(':scope > .chip:not([hidden])', chips);
	/** As respostas rápidas saem enquanto se conversa e voltam no fim, sem as que já foram usadas. */
	const clearChips = async (used?: HTMLElement) => {
		const list = left();
		const before = box(chips).top;
		if (used) used.style.visibility = 'hidden';
		await null;
		if (!list.length || calm()) return void (chips.hidden = true);
		chips.style.translate = `0 ${before - box(chips).top}px`;
		chips.inert = true;
		await Promise.all(list.filter((c) => c !== used).map((c) => c.animate({ opacity: [1, 0], scale: [1, 0.6] }, { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {})));
		chips.hidden = true;
		chips.inert = false;
		chips.style.removeProperty('translate');
		list.forEach((c) => c.getAnimations().forEach((a) => a.cancel()));
	};
	const offer = async () => {
		await wait(620);
		const list = left();
		if (!list.length) return;
		chips.hidden = false;
		follow();
		if (calm()) return;
		list.forEach((c, i) => c.animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], { duration: 340, delay: i * 55, easing: 'cubic-bezier(.25,1.35,.45,1)', fill: 'backwards' }));
	};
	/** Responde a um assunto; o botão dele já não volta a aparecer. */
	const reply = async (topic: string) => {
		const chip = $(`[data-chip="${topic}"]`, chips);
		await answer(() => tpl(topic));
		if (chip) chip.hidden = true;
		await offer();
	};

	chips.addEventListener('click', async (e) => {
		const chip = (e.target as Element).closest<HTMLElement>('[data-chip]');
		// Com Ctrl, Cmd ou Shift, a ligação abre como sempre.
		if (!chip || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		if (busy) return;
		busy = true;
		reactions.close();
		const from = center(box(chip));
		const size = parseFloat(getComputedStyle(chip).fontSize);
		const gone = clearChips(chip);
		const bubble = say(chip.textContent!.trim());
		fly(bubble, from, size / parseFloat(getComputedStyle(bubble).fontSize));
		follow();
		await gone;
		chip.style.removeProperty('visibility');
		await wait(900);
		await reply(chip.dataset.chip!);
		busy = false;
	});
	// Com a história ligada, os botões conversam em vez de abrirem logo a página.
	$$('[data-chip]', chips).forEach((chip) => {
		chip.setAttribute('role', 'button');
		chip.addEventListener('keydown', (e) => {
			if (e.key !== ' ') return;
			e.preventDefault();
			chip.click();
		});
	});

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		const text = input.value.trim();
		if (!text || busy) return;
		busy = true;
		reactions.close();
		const from = box(input);
		input.value = '';
		fit();
		const gone = clearChips();
		const bubble = say(text);
		const scale = 17 / parseFloat(getComputedStyle(bubble).fontSize);
		fly(bubble, { x: from.left + (bubble.offsetWidth * scale) / 2, y: from.top + from.height / 2 }, scale);
		follow();
		await gone;
		await wait(900);
		const topic = topics.find(([, words]) => words.test(text))?.[0];
		if (topic) await reply(topic);
		else {
			await answer(() => {
				const b = tpl('them');
				$('span', b).textContent = strings.thanks;
				return b;
			});
			await wait(350);
			const send = tpl('send');
			$<HTMLAnchorElement>('a', send).href = `mailto:${form.dataset.mail}?subject=${encodeURIComponent(form.dataset.subject!)}&body=${encodeURIComponent(text)}`;
			add(send);
			pop(send);
			follow();
			await offer();
		}
		busy = false;
	});
	input.addEventListener('keydown', (e) => {
		if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
		e.preventDefault();
		form.requestSubmit();
	});

	// A caixa cresce com o texto e a lista ganha o mesmo espaço em baixo.
	const grows = CSS.supports('field-sizing', 'content');
	let height = form.offsetHeight;
	const fit = () => {
		if (!grows) {
			input.style.height = 'auto';
			input.style.height = `${input.scrollHeight}px`;
		}
		section.style.setProperty('--field', `${form.offsetHeight}px`);
	};
	input.addEventListener('input', () => {
		fit();
		if (form.offsetHeight !== height) follow();
		height = form.offsetHeight;
	});
	addEventListener('story:built', fit);
	fit();
}
