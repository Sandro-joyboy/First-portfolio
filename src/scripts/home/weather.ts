// Tempo típico em Luanda (médias do mês): um dia inteiro no widget do "sobre", a hora atual no telemóvel.
// Não é uma previsão: é o clima habitual da cidade.
import { lang } from '../shared/prefs';

const climate = [
	[30, 24],
	[31, 24],
	[31, 24],
	[30, 24],
	[28, 23],
	[26, 21],
	[24, 19],
	[24, 19],
	[25, 20],
	[27, 22],
	[29, 23],
	[29, 24],
];
type Kind = 'sun' | 'moon' | 'cloud';

const hourIn = (date: Date) => +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Africa/Luanda' }).format(date) % 24;
const monthIn = (date: Date) => +new Intl.DateTimeFormat('en-GB', { month: 'numeric', timeZone: 'Africa/Luanda' }).format(date) - 1;

// Mínima às 5h, máxima às 14h.
const curve = (h: number) => {
	const x = ((h % 24) + 24) % 24;
	if (x >= 5 && x <= 14) return (1 - Math.cos((Math.PI * (x - 5)) / 9)) / 2;
	const after = x > 14 ? x - 14 : x + 10;
	return (1 + Math.cos((Math.PI * after) / 15)) / 2;
};

export function luandaWeather(date = new Date()) {
	const month = monthIn(date);
	const [hi, lo] = climate[month];
	const hour = hourIn(date);
	const cacimbo = month >= 5 && month <= 8;
	const kindAt = (h: number): Kind => {
		const x = ((h % 24) + 24) % 24;
		if (x < 6 || x >= 19) return 'moon';
		return cacimbo || x < 9 ? 'cloud' : 'sun';
	};
	const temp = (h: number) => Math.round(lo + (hi - lo) * curve(h));
	return {
		month,
		hi,
		lo,
		now: temp(hour),
		kind: kindAt(hour),
		/** Um dia típico deste mês: da manhã encoberta à tarde de sol. */
		hours: [6, 8, 10, 12, 14].map((h) => ({ hour: h, temp: temp(h), kind: (h < (cacimbo ? 13 : 9) ? 'cloud' : 'sun') as Kind })),
	};
}

export function paintWeather(root: ParentNode = document) {
	const w = luandaWeather();
	const $ = (s: string) => root.querySelector<HTMLElement>(s);
	const condA = $('[data-wx-cond-a]');
	const condB = $('[data-wx-cond-b]');
	const label = (kind: Kind) => condB?.dataset[kind] ?? '';
	const hl = $('[data-wx-hl]');
	const hiLo = hl ? `${hl.dataset.hi}${w.hi}° ${hl.dataset.lo}${w.lo}°` : '';
	// No "sobre", a temperatura rola pelas horas da régua: da manhã até ao pico da tarde.
	const roll = $('[data-wx-roll]');
	if (roll) {
		roll.innerHTML = w.hours.map((h) => `<b>${h.temp}°</b>`).join('');
		roll.style.setProperty('--k', String(w.hours.length - 1));
	}
	const first = w.hours[0].kind;
	const last = w.hours.at(-1)!.kind;
	const cond = (el: HTMLElement | null, kind: Kind) => {
		if (!el) return;
		el.querySelector<HTMLElement>('.wx-ico')!.dataset.kind = kind;
		el.lastElementChild!.textContent = label(kind);
	};
	cond(condA, first);
	cond(condB, last);
	const skyA = $('[data-wx-sky-a]');
	const skyB = $('[data-wx-sky-b]');
	if (skyA) skyA.dataset.sky = first;
	if (skyB) skyB.dataset.sky = last;
	if (hl) hl.textContent = hiLo;
	root.querySelectorAll<HTMLElement>('[data-wx-hour]').forEach((el, i) => {
		const h = w.hours[i];
		el.querySelector('small')!.textContent = String(h.hour).padStart(2, '0');
		el.querySelector('b')!.textContent = `${h.temp}°`;
		el.querySelector<HTMLElement>('.wx-ico')!.dataset.kind = h.kind;
	});
	// Widget no telemóvel.
	const phTemp = $('[data-ph-wx-temp]');
	const phCond = $('[data-ph-wx-cond]');
	const phHl = $('[data-ph-wx-hl]');
	if (phTemp) phTemp.textContent = `${w.now}°`;
	if (phCond) phCond.textContent = label(w.kind);
	if (phHl) phHl.textContent = hiLo;
	const note = $('[data-ph-wx-note]');
	if (note) note.textContent = note.dataset.phWxNote!.replace('#', new Intl.DateTimeFormat(lang === 'pt' ? 'pt-PT' : 'en-GB', { month: 'long', timeZone: 'Africa/Luanda' }).format(new Date()));
	root.querySelectorAll<HTMLElement>('[data-ph-wx-hour]').forEach((el, i) => {
		const h = w.hours[i];
		el.querySelector('small')!.textContent = `${String(h.hour).padStart(2, '0')}h`;
		el.querySelector('b')!.textContent = `${h.temp}°`;
		el.querySelector<HTMLElement>('.wx-ico')!.dataset.kind = h.kind;
	});
}
