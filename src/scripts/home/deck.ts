// A pilha de separadores do telemóvel: a lista e cada projeto aberto são cartões inclinados, uns à frente dos outros.
// Aqui fica só a forma de cada cartão e o gesto de o atirar para o lado; quem abre e fecha é o project.ts.

export type Leaf = {
	el: HTMLElement;
	x: number;
	y: number;
	/** Inclinação para trás, em graus. */
	tilt: number;
	/** Tamanho. */
	k: number;
	o: number;
};

/** Mola com um ressalto pequeno, para um movimento que dura `time` segundos. */
const bounce = (damp: number, speed: number, time: number) => {
	const turn = speed * Math.sqrt(1 - damp * damp);
	const lean = (damp * speed) / turn;
	const at = (t: number) => 1 - Math.exp(-damp * speed * t) * (Math.cos(turn * t) + lean * Math.sin(turn * t));
	const end = at(time);
	return (p: number) => at(p * time) / end;
};
/** O cartão em que se tocou, e os outros, que se arrumam mais depressa. */
export const lead = { duration: 1, ease: bounce(0.8, 8.45, 1) };
export const others = { duration: 0.75, ease: bounce(0.86, 12, 0.75) };

/** Lugar do cartão `i` (0 é a lista) com `n` projetos abertos: com muitos, os degraus apertam para caberem todos. */
export const place = (i: number, n: number, H: number) => ({
	x: 0,
	y: (0.07 + Math.min(0.27, 0.59 / n) * i) * H,
	tilt: Math.max(12, 24 - 2 * n),
	k: 0.9,
	o: 1,
});
export const flat = { x: 0, y: 0, tilt: 0, k: 1, o: 1 };

export const put = ({ el, x, y, tilt, k, o }: Leaf, H: number) => {
	// O ponto de fuga fica no mesmo sítio do ecrã para todos os cartões.
	const eye = H * 0.2;
	el.style.transform = `translate3d(0, ${eye}px, 0) perspective(900px) translate3d(${x}px, ${y - eye}px, 0) rotateX(${-tilt}deg) scale(${k})`;
	el.style.opacity = o < 1 ? String(Math.max(0, o)) : '';
};
export const lift = ({ el }: Leaf) => {
	el.style.transform = '';
	el.style.opacity = '';
};

/** Arrastar um cartão: `find` diz qual é, `move` acompanha o dedo e `end` decide se sai. */
export function initSwipe(
	area: HTMLElement,
	{ find, move, end }: { find: (target: Node) => Leaf | undefined; move: (leaf: Leaf) => void; end: (leaf: Leaf, away: boolean) => void }
) {
	let drag: { leaf: Leaf; id: number; x: number; y: number; on: boolean; at: number; t: number; speed: number } | null = null;
	let swiped = false;
	area.addEventListener('pointerdown', (e) => {
		swiped = false;
		const leaf = e.button || drag ? undefined : find(e.target as Node);
		if (leaf) drag = { leaf, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, at: e.clientX, t: e.timeStamp, speed: 0 };
	});
	area.addEventListener('pointermove', (e) => {
		if (!drag || e.pointerId !== drag.id) return;
		const dx = e.clientX - drag.x;
		if (!drag.on) {
			if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
			drag.on = swiped = true;
			area.setPointerCapture(e.pointerId);
		}
		const dt = e.timeStamp - drag.t;
		if (dt > 0) drag.speed = drag.speed * 0.4 + ((e.clientX - drag.at) / dt) * 0.6;
		drag.at = e.clientX;
		drag.t = e.timeStamp;
		// Para a direita o cartão quase não vai: só se fecha para a esquerda.
		drag.leaf.x = dx > 0 ? dx * 0.2 : dx;
		move(drag.leaf);
	});
	const up = (e: PointerEvent) => {
		if (!drag || e.pointerId !== drag.id) return;
		const { leaf, on, speed, t } = drag;
		drag = null;
		if (!on) return;
		const still = e.timeStamp - t > 120;
		end(leaf, e.type === 'pointerup' && (leaf.x < area.clientWidth * -0.3 || (!still && speed < -0.45 && leaf.x < -30)));
	};
	area.addEventListener('pointerup', up);
	area.addEventListener('pointercancel', up);
	// O clique que vem a seguir a um arrasto não abre o cartão.
	area.addEventListener(
		'click',
		(e) => {
			if (!swiped) return;
			swiped = false;
			e.preventDefault();
			e.stopPropagation();
		},
		true
	);
}
