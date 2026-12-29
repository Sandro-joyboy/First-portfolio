// Terminal: comandos simples para ver o trabalho, o CV e os contactos.
import { pause, play, songs, current } from '../shared/music';
import { lang } from '../shared/prefs';
import { switchTheme } from '../shared/theme';
import { closeApp, onAppChange, openApp } from './apps';

type Data = {
	projects: { slug: string; title: string; summary: string; href: string }[];
	experience: { company: string; role: string }[];
	education: { school: string; course: string; status: string }[];
	tools: string[];
	about: string;
	role: string;
	email: string;
	links: Record<string, string>;
	cv: string;
	t: {
		hello: string;
		prompt: string;
		unknown: string;
		help: string[][];
		commands: Record<string, string[]>;
		opened: string;
		openHint: string;
		darkOn: string;
		lightOn: string;
		playing: string;
		paused: string;
	};
};

export function initTerminal(goChat: () => void, openProject: (slug: string, href: string) => void) {
	const app = document.getElementById('app-terminal') as HTMLDialogElement;
	const data: Data = JSON.parse(app.querySelector('[data-term-data]')!.textContent!);
	const out = app.querySelector<HTMLElement>('[data-term-out]')!;
	const form = app.querySelector<HTMLFormElement>('[data-term-form]')!;
	const input = form.querySelector('input')!;
	const body = app.querySelector<HTMLElement>('[data-term]')!;
	const t = data.t;
	const history: string[] = [];
	let back = -1;

	const line = (html = '', cls = '') => {
		const p = document.createElement('p');
		if (cls) p.className = cls;
		p.innerHTML = html;
		out.append(p);
		body.scrollTop = body.scrollHeight;
	};
	const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
	/** Duas colunas: o que passa para a linha de baixo fica alinhado com o texto. */
	const pair = (label: string, html: string, cls = '') => line(`<span class="tk">${esc(label)}</span><span>${html}</span>`, `pair ${cls}`.trim());
	const link = (href: string, text: string) => `<a href="${esc(href)}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${esc(text)}</a>`;
	const greet = () => {
		const [day, month, date, , time] = new Date().toString().split(' ');
		line(`Last login: ${day} ${month} ${date} ${time} on ttys001`, 'dim');
		line(esc(t.hello), 'hello');
	};
	const is = (cmd: string, name: string) => t.commands[name].includes(cmd);

	const run = (raw: string) => {
		const text = raw.trim();
		line(`<b>${esc(t.prompt)}</b> <i>~</i> % ${esc(text)}`, 'cmd');
		if (!text) return;
		history.unshift(text);
		back = -1;
		const [cmd, ...rest] = text.toLowerCase().split(/\s+/);
		const arg = rest.join(' ');
		if (is(cmd, 'help')) t.help.forEach(([c, d]) => pair(c, esc(d)));
		else if (is(cmd, 'work')) data.projects.forEach((p, i) => pair(`${i + 1}. ${p.slug}`, esc(p.summary)));
		else if (is(cmd, 'open')) {
			const n = Number(arg);
			const p = data.projects.find((x, i) => x.slug === arg || i + 1 === n);
			if (!p) line(esc(t.openHint), 'dim');
			else {
				line(`${esc(t.opened)} ${esc(p.title)}…`, 'ok');
				setTimeout(() => openProject(p.slug, p.href), 450);
			}
		} else if (is(cmd, 'experience')) {
			data.experience.forEach((e) => pair('●', `${esc(e.company)} · ${esc(e.role)}`, 'bullet'));
			data.education.forEach((e) => pair('○', `${esc(e.school)} · ${esc(e.course)}, ${esc(e.status)}`, 'bullet dim'));
		} else if (is(cmd, 'about')) {
			line(esc(data.role), 'ok');
			line(esc(data.about));
		} else if (is(cmd, 'tools')) line(esc(data.tools.join(' · ')));
		else if (is(cmd, 'cv')) {
			line(link(data.cv, data.cv.split('/').pop()!));
			const a = document.createElement('a');
			a.href = data.cv;
			a.download = '';
			a.click();
		} else if (is(cmd, 'contact')) {
			pair(lang === 'pt' ? 'e-mail' : 'email', link(`mailto:${data.email}`, data.email));
			Object.entries(data.links).forEach(([k, v]) => pair(k, link(v, v.replace(/^https?:\/\/(www\.)?/, ''))));
		} else if (is(cmd, 'chat')) {
			closeApp(app);
			setTimeout(goChat, 250);
		} else if (is(cmd, 'dark')) {
			switchTheme('dark');
			line(esc(t.darkOn), 'ok');
		} else if (is(cmd, 'light')) {
			switchTheme('light');
			line(esc(t.lightOn), 'ok');
		} else if (is(cmd, 'play')) {
			play();
			line(`${esc(t.playing)}: ${esc(songs[current()].title)}`, 'ok');
		} else if (is(cmd, 'pause')) {
			pause();
			line(esc(t.paused), 'ok');
		} else if (is(cmd, 'notes') || is(cmd, 'photos')) {
			openApp(is(cmd, 'notes') ? 'app-notes' : 'app-photos', input);
		} else if (is(cmd, 'credits')) {
			line('<a href="/licencas.txt" target="_blank">licencas.txt</a>');
		} else if (is(cmd, 'clear')) {
			out.textContent = '';
		} else if (is(cmd, 'exit')) closeApp(app);
		else line(`${esc(t.unknown)} ${esc(cmd)}`, 'dim');
	};

	form.addEventListener('submit', (e) => {
		e.preventDefault();
		run(input.value);
		input.value = '';
	});
	input.addEventListener('keydown', (e) => {
		if (e.key === 'ArrowUp' && history.length) {
			back = Math.min(history.length - 1, back + 1);
			input.value = history[back];
			e.preventDefault();
		} else if (e.key === 'ArrowDown') {
			back = Math.max(-1, back - 1);
			input.value = back < 0 ? '' : history[back];
			e.preventDefault();
		}
	});
	app.querySelectorAll<HTMLButtonElement>('[data-cmd]').forEach((b) => b.addEventListener('click', () => run(b.dataset.cmd!)));
	body.addEventListener('click', (e) => {
		if (!(e.target as Element).closest('a, button') && !getSelection()?.toString()) input.focus({ preventScroll: true });
	});
	onAppChange((id, state) => {
		if (id === 'app-terminal' && state === 'open' && !out.childElementCount) greet();
	});
	// Já pronto antes de abrir, para a janela sair da Dock com o texto.
	greet();
}
