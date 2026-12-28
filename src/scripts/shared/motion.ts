// Movimento calculado imagem a imagem: molas, curvas por pontos e um relógio que se pode interromper.
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Mola de 0 a 1 (tempo em milissegundos): `speed` é a pressa, `damp` abaixo de 1 passa um pouco do sítio e volta. */
export const spring = (speed: number, damp: number) => {
	const wave = speed * Math.sqrt(1 - damp * damp);
	return (ms: number) => {
		if (ms <= 0) return 0;
		const t = ms / 1000;
		return 1 - Math.exp(-damp * speed * t) * (Math.cos(wave * t) + ((damp * speed) / wave) * Math.sin(wave * t));
	};
};

/** Curva que passa pelos pontos [tempo, valor] sem nunca os ultrapassar. */
export const along = (points: [number, number][]) => {
	const n = points.length;
	const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
	const bend = points.map((_, i) => {
		if (i === 0) return slope[0];
		if (i === n - 1) return slope[n - 2];
		const [a, b] = [slope[i - 1], slope[i]];
		return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
	});
	return (x: number) => {
		if (x <= points[0][0]) return points[0][1];
		if (x >= points[n - 1][0]) return points[n - 1][1];
		let i = 0;
		while (x > points[i + 1][0]) i++;
		const [x0, y0] = points[i];
		const [x1, y1] = points[i + 1];
		const h = x1 - x0;
		const t = (x - x0) / h;
		return y0 * (1 + 2 * t) * (1 - t) ** 2 + bend[i] * h * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + bend[i + 1] * h * t * t * (t - 1);
	};
};

/**
 * Chama `frame` a cada imagem com o tempo desde a primeira, até `ms`.
 * A promessa diz se chegou ao fim; `stop` interrompe-a a meio.
 */
export function play(ms: number, frame: (t: number) => void) {
	let id = 0;
	let end: (done: boolean) => void;
	const finished = new Promise<boolean>((r) => (end = r));
	let from: number | null = null;
	const tick = (now: number) => {
		from ??= now;
		const t = Math.min(ms, now - from);
		frame(t);
		if (t < ms) id = requestAnimationFrame(tick);
		else end(true);
	};
	id = requestAnimationFrame(tick);
	const stop = () => {
		cancelAnimationFrame(id);
		end(false);
	};
	return { finished, stop };
}
