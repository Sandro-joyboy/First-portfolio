// Geometria da cidade: transforma as plantas (OpenStreetMap) em prédios, passeios, estradas e jardins.
import earcut from 'earcut';

/** Anéis em quartos de metro, cada ponto escrito como diferença para o anterior. */
type Rings = number[][];
export interface CityData {
	shoal: Rings[];
	foam: Rings[];
	land: Rings[];
	block: Rings[];
	green: Rings[];
	sand: Rings[];
	pitch: Rings[];
	pond: Rings[];
	plaza: Rings[];
	/** Socalcos do morro da Fortaleza: altura e contorno. */
	mound: [number, ...Rings][];
	pier: number[][];
	/** Meia altura em metros, tipo, base e contornos. */
	build: [number, number, number, ...Rings][];
	/** x, y (diferenças, em meios metros), largura, fundo, ângulo (centésimos), altura em meios metros * 2 + telhado. */
	rect: number[];
	/** x, y (diferenças, em meios metros), socalco * 100 + tamanho * 2 + palmeira. */
	tree: number[];
	/** Primeiro número: largura * 2 + sentido único. */
	road: number[][];
	lane: number[][];
	lot: Rings[];
	/** Carros estacionados: x, y (diferenças, em meios metros), ângulo * 20. */
	park: number[];
	/** x, y (meios metros), ângulo (centésimos), tipo. */
	boat: number[];
}

/** Posição de cada cor na paleta. */
export const M = {
	road: 0,
	slab: 1,
	edge: 2,
	green: 3,
	sand: 4,
	pitch: 5,
	plaza: 6,
	wallA: 7,
	wallB: 8,
	wallC: 9,
	wallPink: 10,
	stone: 11,
	roof: 12,
	rim: 13,
	tileA: 14,
	tileB: 15,
	box: 16,
	shoal: 17,
	foam: 18,
	pier: 19,
	dash: 20,
	dome: 21,
	pond: 22,
	moundA: 23,
	moundB: 24,
} as const;

/** Desenho das fachadas. */
const F = { plain: 0, grid: 1, bands: 2, glass: 3, arches: 4 } as const;
export const WATER = -1.7;
const BYTES = 16;

export const unpack = (r: number[], from = 0) => {
	const out: number[] = [];
	let x = 0;
	let y = 0;
	for (let i = from; i < r.length; i += 2) out.push((x += r[i]) / 4, (y += r[i + 1]) / 4);
	return out;
};
/** Número sempre igual para a mesma semente, entre 0 e 1. */
export const noise = (n: number) => {
	const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

/** Vértices compactos: posição, distância na parede, normal, material e dados da fachada. */
class Builder {
	private size = 1 << 17;
	private data = new ArrayBuffer(this.size * BYTES);
	private i16 = new Int16Array(this.data);
	private i8 = new Int8Array(this.data);
	private u8 = new Uint8Array(this.data);
	private index = new Uint32Array(1 << 19);
	private n = 0;
	private m = 0;

	vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, mat: number, u = 0, len = 0, h = 0, style = 0, seed = 0) {
		if (this.n === this.size) {
			this.size *= 2;
			const next = new ArrayBuffer(this.size * BYTES);
			new Uint8Array(next).set(this.u8);
			this.data = next;
			this.i16 = new Int16Array(next);
			this.i8 = new Int8Array(next);
			this.u8 = new Uint8Array(next);
		}
		const s = this.n * 8;
		const b = this.n * BYTES;
		this.i16[s] = Math.round(x * 4);
		this.i16[s + 1] = Math.round(y * 4);
		this.i16[s + 2] = Math.round(z * 20);
		this.i16[s + 3] = Math.round(u * 10);
		this.i8[b + 8] = nx * 127;
		this.i8[b + 9] = ny * 127;
		this.i8[b + 10] = nz * 127;
		this.u8[b + 11] = mat;
		this.u8[b + 12] = Math.min(255, len * 2);
		this.u8[b + 13] = Math.min(255, h * 2);
		this.u8[b + 14] = style;
		this.u8[b + 15] = seed;
		return this.n++;
	}
	tri(a: number, b: number, c: number) {
		if (this.m + 3 > this.index.length) {
			const next = new Uint32Array(this.index.length * 2);
			next.set(this.index);
			this.index = next;
		}
		this.index[this.m++] = a;
		this.index[this.m++] = b;
		this.index[this.m++] = c;
	}
	quad(a: number, b: number, c: number, d: number) {
		this.tri(a, b, c);
		this.tri(a, c, d);
	}
	/** Parede de `a` para `b`, com o lado de fora à direita de quem caminha. */
	wall(ax: number, ay: number, bx: number, by: number, z0: number, z1: number, mat: number, style = 0, seed = 0, ground = 0) {
		const len = Math.hypot(bx - ax, by - ay);
		if (len < 0.05) return;
		const nx = (by - ay) / len;
		const ny = (ax - bx) / len;
		const h = z1 - ground;
		const s = len < 3 ? F.plain : style;
		const a = this.vert(ax, ay, z0, nx, ny, 0, mat, 0, len, h, s, seed);
		const b = this.vert(bx, by, z0, nx, ny, 0, mat, len, len, h, s, seed);
		const c = this.vert(bx, by, z1, nx, ny, 0, mat, len, len, h, s, seed);
		const d = this.vert(ax, ay, z1, nx, ny, 0, mat, 0, len, h, s, seed);
		this.quad(a, b, c, d);
	}
	walls(rings: number[][], z0: number, z1: number, mat: number, style = 0, seed = 0) {
		for (const r of rings) for (let i = 0; i < r.length; i += 2) {
			const j = (i + 2) % r.length;
			this.wall(r[i], r[i + 1], r[j], r[j + 1], z0, z1, mat, style, seed, z0);
		}
	}
	/** Superfície horizontal. Devolve o centro do maior triângulo, que fica de certeza lá dentro. */
	cap(rings: number[][], z: number, mat: number) {
		const flat = rings.flat();
		const holes: number[] = [];
		let at = 0;
		for (const r of rings) {
			if (at) holes.push(at);
			at += r.length / 2;
		}
		const tris = earcut(flat, holes.length ? holes : undefined);
		const base = this.n;
		for (let i = 0; i < flat.length; i += 2) this.vert(flat[i], flat[i + 1], z, 0, 0, 1, mat);
		let best = 0;
		let spot: [number, number, number] = [flat[0], flat[1], 0];
		for (let i = 0; i < tris.length; i += 3) {
			const [a, b, c] = [tris[i] * 2, tris[i + 1] * 2, tris[i + 2] * 2];
			const area = (flat[b] - flat[a]) * (flat[c + 1] - flat[a + 1]) - (flat[c] - flat[a]) * (flat[b + 1] - flat[a + 1]);
			if (area > 0) this.tri(base + tris[i], base + tris[i + 1], base + tris[i + 2]);
			else this.tri(base + tris[i], base + tris[i + 2], base + tris[i + 1]);
			if (Math.abs(area) > best) {
				best = Math.abs(area);
				spot = [(flat[a] + flat[b] + flat[c]) / 3, (flat[a + 1] + flat[b + 1] + flat[c + 1]) / 3, best / 2];
			}
		}
		return spot;
	}
	done() {
		return { vertices: new Uint8Array(this.data, 0, this.n * BYTES), indices: this.index.subarray(0, this.m) };
	}
}

const areaOf = (r: number[]) => {
	let a = 0;
	for (let i = 0; i < r.length; i += 2) {
		const j = (i + 2) % r.length;
		a += r[i] * r[j + 1] - r[j] * r[i + 1];
	}
	return a / 2;
};
/** Encolhe um contorno; devolve `null` quando a forma é estreita demais. */
const inset = (r: number[], by: number) => {
	const n = r.length / 2;
	const out: number[] = [];
	for (let i = 0; i < n; i++) {
		const p = ((i + n - 1) % n) * 2;
		const c = i * 2;
		const q = ((i + 1) % n) * 2;
		const l1 = Math.hypot(r[c] - r[p], r[c + 1] - r[p + 1]);
		const l2 = Math.hypot(r[q] - r[c], r[q + 1] - r[c + 1]);
		if (l1 < 0.2 || l2 < 0.2) return null;
		// Para dentro é a esquerda de quem caminha num contorno direto.
		const n1x = -(r[c + 1] - r[p + 1]) / l1;
		const n1y = (r[c] - r[p]) / l1;
		const n2x = -(r[q + 1] - r[c + 1]) / l2;
		const n2y = (r[q] - r[c]) / l2;
		const k = 1 + n1x * n2x + n1y * n2y;
		if (k < 0.25) return null;
		out.push(r[c] + ((n1x + n2x) / k) * by, r[c + 1] + ((n1y + n2y) / k) * by);
	}
	const a = areaOf(r);
	const b = areaOf(out);
	return a > 0 ? (b > a * 0.42 ? out : null) : b < a ? out : null;
};

/** O ponto está dentro do contorno, a pelo menos `gap` metros da parede? */
const within = (r: number[], x: number, y: number, gap: number) => {
	let odd = false;
	for (let i = 0; i < r.length; i += 2) {
		const j = (i + 2) % r.length;
		const [ax, ay, bx, by] = [r[i], r[i + 1], r[j], r[j + 1]];
		if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
		const l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
		const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l2));
		if (Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t) < gap) return false;
	}
	return odd;
};

const WALLS = [M.wallA, M.wallA, M.wallB, M.wallB, M.wallC];

export function buildCity(data: CityData) {
	const g = new Builder();
	const open = (rings: Rings) => rings.map((r) => unpack(r));

	// Água baixa e espuma, à volta da terra.
	for (const p of data.shoal) g.cap(open(p), WATER + 0.05, M.shoal);
	for (const p of data.foam) g.cap(open(p), WATER + 0.12, M.foam);
	for (const p of data.land) {
		const rings = open(p);
		g.cap(rings, 0, M.road);
		g.walls(rings, WATER, 0, M.edge);
	}
	for (const p of data.sand) g.cap(open(p), 0.22, M.sand);
	for (const p of data.block) {
		const rings = open(p);
		g.cap(rings, 0.3, M.slab);
		g.walls(rings, 0, 0.3, M.edge);
	}
	for (const p of data.lot) g.cap(open(p), 0.34, M.road);
	for (const p of data.plaza) g.cap(open(p), 0.36, M.plaza);
	for (const p of data.green) g.cap(open(p), 0.42, M.green);
	for (const p of data.pitch) g.cap(open(p), 0.5, M.pitch);
	for (const p of data.pond) g.cap(open(p), 0.5, M.pond);
	data.mound.forEach(([z, ...rings], i) => {
		const r = open(rings);
		g.cap(r, z, i % 2 ? M.moundB : M.moundA);
		g.walls(r, z - 7, z, M.moundB);
	});

	/** Caixa pousada num telhado ou no chão. */
	const block = (x: number, y: number, w: number, d: number, cos: number, sin: number, z0: number, z1: number, wall: number, top: number) => {
		const r: number[] = [];
		for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) r.push(x + ((u * w) / 2) * cos - ((v * d) / 2) * sin, y + ((u * w) / 2) * sin + ((v * d) / 2) * cos);
		g.walls([r], z0, z1, wall);
		g.cap([r], z1, top);
	};
	/** Prédio de cobertura plana, com platibanda e casa das máquinas. */
	const flat = (rings: number[][], z0: number, h: number, wall: number, style: number, seed: number) => {
		const z1 = z0 + h;
		g.walls(rings, z0, z1, wall, style, seed);
		const inner = rings.map((r) => inset(r, 0.75));
		if (h < 4 || inner.some((r) => !r)) {
			g.cap(rings, z1, M.roof);
			return;
		}
		const low = z1 - 0.95;
		rings.forEach((r, k) => {
			const q = inner[k]!;
			for (let i = 0; i < r.length; i += 2) {
				const j = (i + 2) % r.length;
				g.quad(g.vert(r[i], r[i + 1], z1, 0, 0, 1, M.rim), g.vert(r[j], r[j + 1], z1, 0, 0, 1, M.rim), g.vert(q[j], q[j + 1], z1, 0, 0, 1, M.rim), g.vert(q[i], q[i + 1], z1, 0, 0, 1, M.rim));
				g.wall(q[j], q[j + 1], q[i], q[i + 1], low, z1, M.rim);
			}
		});
		const [x, y, room] = g.cap(inner as number[][], low, M.roof);
		if (room < 34) return;
		const r = rings[0];
		let long = 0;
		let cos = 1;
		let sin = 0;
		for (let i = 0; i < r.length; i += 2) {
			const j = (i + 2) % r.length;
			const l = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]);
			if (l > long) {
				long = l;
				cos = (r[j] - r[i]) / l;
				sin = (r[j + 1] - r[i + 1]) / l;
			}
		}
		const k = Math.min(1.5, Math.sqrt(room) / 11);
		block(x, y, 5.2 * k, 3.6 * k, cos, sin, low, low + 1.6 + 1.5 * k, M.box, M.rim);
		if (Math.abs(areaOf(r)) > 1700) {
			for (let i = -2; i < 3; i++) for (const j of [-1, 1]) {
				const [px, py] = [x + cos * i * 9 - sin * j * 9, y + sin * i * 9 + cos * j * 9];
				if (i && within(inner[0]!, px, py, 4)) block(px, py, 4.4, 3, cos, sin, low, low + 1.5, M.box, M.rim);
			}
		} else if (room > 110) block(x + cos * 5 * k + sin * 2 * k, y + sin * 5 * k - cos * 2 * k, 2.6 * k, 2.4 * k, cos, sin, low, low + 1.4 * k, M.box, M.rim);
	};
	/** Casa de quatro lados com telhado de duas águas. */
	const gable = (r: number[], z0: number, h: number, wall: number, seed: number) => {
		const s = Math.hypot(r[2] - r[0], r[3] - r[1]) >= Math.hypot(r[4] - r[2], r[5] - r[3]) ? 0 : 2;
		const p = (i: number) => [r[(s + i * 2) % 8], r[(s + i * 2 + 1) % 8]] as const;
		const [a, b, c, d] = [p(0), p(1), p(2), p(3)];
		const z1 = z0 + h;
		const width = Math.hypot(c[0] - b[0], c[1] - b[1]);
		const top = z1 + Math.min(5.5, width * 0.3);
		const e = [(d[0] + a[0]) / 2, (d[1] + a[1]) / 2];
		const f = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
		g.wall(a[0], a[1], b[0], b[1], z0, z1, wall, F.grid, seed, z0);
		g.wall(c[0], c[1], d[0], d[1], z0, z1, wall, F.grid, seed, z0);
		for (const [m, n, o] of [[b, c, f], [d, a, e]] as const) {
			g.wall(m[0], m[1], n[0], n[1], z0, z1, wall, F.grid, seed, z0);
			const l = Math.hypot(n[0] - m[0], n[1] - m[1]);
			const nx = (n[1] - m[1]) / l;
			const ny = (m[0] - n[0]) / l;
			g.tri(g.vert(m[0], m[1], z1, nx, ny, 0, wall), g.vert(n[0], n[1], z1, nx, ny, 0, wall), g.vert(o[0], o[1], top, nx, ny, 0, wall));
		}
		const tile = noise(seed * 3.1) < 0.6 ? M.tileA : M.tileB;
		// As águas saem um pouco para lá das paredes.
		const lx = (f[0] - e[0]) / Math.hypot(f[0] - e[0], f[1] - e[1]);
		const ly = (f[1] - e[1]) / Math.hypot(f[0] - e[0], f[1] - e[1]);
		const over = 0.55;
		const slope = (m: readonly number[], n: readonly number[], ox: number, oy: number) => {
			const rise = top - z1;
			const run = width / 2;
			const k = Math.hypot(rise, run);
			const drop = (rise / run) * over;
			const v = (x: number, y: number, z: number) => g.vert(x, y, z + 0.08, (ox * rise) / k, (oy * rise) / k, run / k, tile);
			const [mx, my, nx, ny] = [m[0] - lx * over * Math.sign((n[0] - m[0]) * lx + (n[1] - m[1]) * ly), m[1] - ly * over * Math.sign((n[0] - m[0]) * lx + (n[1] - m[1]) * ly), n[0], n[1]];
			const dir = Math.sign((n[0] - m[0]) * lx + (n[1] - m[1]) * ly);
			const [m2, n2] = dir > 0 ? [e, f] : [f, e];
			g.quad(
				v(mx + ox * over, my + oy * over, z1 - drop),
				v(nx + lx * over * dir + ox * over, ny + ly * over * dir + oy * over, z1 - drop),
				v(n2[0] + lx * over * dir, n2[1] + ly * over * dir, top),
				v(m2[0] - lx * over * dir, m2[1] - ly * over * dir, top)
			);
		};
		slope(a, b, ly, -lx);
		slope(c, d, -ly, lx);
	};

	data.build.forEach(([half, kind, base, ...raw], i) => {
		const rings = open(raw);
		const h = half / 2;
		const seed = (i * 37) % 251;
		const r = noise(seed);
		const wall = kind === 2 ? M.wallPink : kind === 3 ? M.stone : WALLS[Math.floor(r * WALLS.length)];
		if (kind === 1) return gable(rings[0], base, h, wall, seed);
		const style = kind === 3 ? F.plain : kind === 2 ? F.arches : h > 44 ? (r < 0.55 ? F.glass : F.bands) : r < 0.68 ? F.grid : F.bands;
		flat(rings, base, h, wall, style, seed);
		if (kind !== 2) return;
		// A cúpula do Banco Nacional, no canto virado para a praça e para a baía.
		const p = rings[0];
		let at = 0;
		for (let k = 0; k < p.length; k += 2) if (p[k + 1] - p[k] > p[at + 1] - p[at]) at = k;
		dome(p[at] + 9, p[at + 1] - 9, base + h, 7.5);
	});
	function dome(x: number, y: number, z: number, radius: number) {
		const n = 20;
		const drum: number[] = [];
		for (let i = 0; i < n; i++) drum.push(x + Math.cos((i / n) * Math.PI * 2) * radius, y + Math.sin((i / n) * Math.PI * 2) * radius);
		g.walls([drum], z - 1, z + 3.6, M.wallPink);
		g.cap([drum], z + 3.6, M.rim);
		const rows = 6;
		const at = (i: number, j: number) => {
			const a = (i / n) * Math.PI * 2;
			const b = (j / rows) * (Math.PI / 2);
			const [nx, ny, nz] = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
			return g.vert(x + nx * radius * 0.94, y + ny * radius * 0.94, z + 3.6 + nz * radius, nx, ny, nz, M.dome);
		};
		for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) g.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
		block(x, y, 1.3, 1.3, 1, 0, z + 3.4 + radius, z + 6.4 + radius, M.rim, M.rim);
	}

	let x = 0;
	let y = 0;
	for (let i = 0; i < data.rect.length; i += 6) {
		const [dx, dy, w, d, a, code] = data.rect.slice(i, i + 6);
		x += dx;
		y += dy;
		const h2 = code >> 1;
		const cos = Math.cos(a / 100);
		const sin = Math.sin(a / 100);
		const r: number[] = [];
		for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) r.push(x / 2 + ((u * w) / 4) * cos - ((v * d) / 4) * sin, y / 2 + ((u * w) / 4) * sin + ((v * d) / 4) * cos);
		const seed = ((i / 6) * 91 + 13) % 251;
		const k = noise(seed + 7);
		const wall = WALLS[Math.floor(k * WALLS.length)];
		if (code & 1) gable(r, 0.3, h2 / 2, wall, seed);
		else flat([r], 0.3, h2 / 2, wall, h2 > 88 ? F.glass : k < 0.7 ? F.grid : F.bands, seed);
	}

	for (const p of data.pier) {
		const l = unpack(p);
		for (let i = 0; i + 3 < l.length; i += 2) {
			const [dx, dy] = [l[i + 2] - l[i], l[i + 3] - l[i + 1]];
			const len = Math.hypot(dx, dy);
			if (len > 1) block((l[i] + l[i + 2]) / 2, (l[i + 1] + l[i + 3]) / 2, len, 2.2, dx / len, dy / len, WATER, WATER + 0.9, M.pier, M.pier);
		}
	}

	// Tracejado das estradas.
	for (const p of data.road) {
		if (p[0] < 4) continue;
		const l = unpack(p, 1);
		let left = 4;
		for (let i = 0; i + 3 < l.length; i += 2) {
			const [dx, dy] = [l[i + 2] - l[i], l[i + 3] - l[i + 1]];
			const len = Math.hypot(dx, dy);
			let s = left;
			while (s + 3 < len) {
				const [x, y] = [l[i] + (dx / len) * (s + 1.5), l[i + 1] + (dy / len) * (s + 1.5)];
				if (Math.hypot(x, y) < 1000) {
					const [ux, uy, vx, vy] = [(dx / len) * 1.5, (dy / len) * 1.5, (-dy / len) * 0.2, (dx / len) * 0.2];
					const v = (a: number, b: number) => g.vert(x + ux * a + vx * b, y + uy * a + vy * b, 0.05, 0, 0, 1, M.dash);
					g.quad(v(-1, -1), v(1, -1), v(1, 1), v(-1, 1));
				}
				s += 10;
			}
			left = Math.max(0, s - len);
		}
	}
	return g.done();
}

/* ---------- Peças repetidas ---------- */
type Part = { pos: number[]; index: number[] };
const v3 = (x: number, y: number, z: number) => [x, y, z];

/** Bola facetada: um icosaedro, dividido `split` vezes. */
function ball(cx: number, cy: number, cz: number, r: number, split: number, squash = 1): Part {
	const t = (1 + Math.sqrt(5)) / 2;
	let pts = [v3(-1, t, 0), v3(1, t, 0), v3(-1, -t, 0), v3(1, -t, 0), v3(0, -1, t), v3(0, 1, t), v3(0, -1, -t), v3(0, 1, -t), v3(t, 0, -1), v3(t, 0, 1), v3(-t, 0, -1), v3(-t, 0, 1)];
	let tris = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
	const unit = (p: number[]) => {
		const l = Math.hypot(p[0], p[1], p[2]);
		return [p[0] / l, p[1] / l, p[2] / l];
	};
	pts = pts.map(unit);
	for (let s = 0; s < split; s++) {
		const seen = new Map<number, number>();
		const mid = (a: number, b: number) => {
			const key = Math.min(a, b) * 4096 + Math.max(a, b);
			let at = seen.get(key);
			if (at === undefined) {
				at = pts.push(unit([pts[a][0] + pts[b][0], pts[a][1] + pts[b][1], pts[a][2] + pts[b][2]])) - 1;
				seen.set(key, at);
			}
			return at;
		};
		const next: number[] = [];
		for (let i = 0; i < tris.length; i += 3) {
			const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]];
			const [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)];
			next.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
		}
		tris = next;
	}
	const pos: number[] = [];
	pts.forEach((p, i) => {
		// Ligeiramente irregular, para não parecer um balão.
		const k = r * (0.93 + noise(i * 1.7 + cx * 9 + cz * 3) * 0.14);
		pos.push(cx + p[0] * k, cy + p[1] * k, cz + p[2] * k * squash);
	});
	return { pos, index: tris };
}
/** Tronco ou cone, com `sides` faces, a seguir uma linha de pontos [x, y, z, raio]. */
function tube(path: number[][], sides: number): Part {
	const pos: number[] = [];
	const index: number[] = [];
	path.forEach(([x, y, z, r], k) => {
		for (let i = 0; i < sides; i++) pos.push(x + Math.cos((i / sides) * Math.PI * 2) * r, y + Math.sin((i / sides) * Math.PI * 2) * r, z);
		if (!k) return;
		for (let i = 0; i < sides; i++) {
			const [a, b] = [(k - 1) * sides + i, (k - 1) * sides + ((i + 1) % sides)];
			index.push(a, b, b + sides, a, b + sides, a + sides);
		}
	});
	return { pos, index };
}
/** Junta peças num só modelo: posição, normal e parte (0 a 3), 7 números por vértice. */
function join(parts: [Part, number, boolean?][]) {
	const data: number[] = [];
	const index: number[] = [];
	for (const [{ pos, index: tris }, part, sharp] of parts) {
		const base = data.length / 7;
		if (sharp) {
			for (let i = 0; i < tris.length; i += 3) {
				const [a, b, c] = [tris[i] * 3, tris[i + 1] * 3, tris[i + 2] * 3];
				const n = cross(pos, a, b, c);
				for (const p of [a, b, c]) data.push(pos[p], pos[p + 1], pos[p + 2], ...n, part);
				index.push(base + i, base + i + 1, base + i + 2);
			}
			continue;
		}
		const sum = new Float32Array(pos.length);
		for (let i = 0; i < tris.length; i += 3) {
			const [a, b, c] = [tris[i] * 3, tris[i + 1] * 3, tris[i + 2] * 3];
			const n = cross(pos, a, b, c);
			for (const p of [a, b, c]) for (let k = 0; k < 3; k++) sum[p + k] += n[k];
			index.push(base + tris[i], base + tris[i + 1], base + tris[i + 2]);
		}
		for (let i = 0; i < pos.length; i += 3) {
			const l = Math.hypot(sum[i], sum[i + 1], sum[i + 2]) || 1;
			data.push(pos[i], pos[i + 1], pos[i + 2], sum[i] / l, sum[i + 1] / l, sum[i + 2] / l, part);
		}
	}
	return { vertices: new Float32Array(data), indices: new Uint16Array(index) };
}
const cross = (p: number[], a: number, b: number, c: number) => {
	const [ux, uy, uz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]];
	const [vx, vy, vz] = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
	const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
	const l = Math.hypot(...(n as [number, number, number])) || 1;
	return [n[0] / l, n[1] / l, n[2] / l];
};
/** Caixa com o topo mais estreito que a base (serve para carros e barcos). */
function wedge(x0: number, x1: number, w0: number, z0: number, tx0: number, tx1: number, w1: number, z1: number): Part {
	const pos = [x0, -w0, z0, x1, -w0, z0, x1, w0, z0, x0, w0, z0, tx0, -w1, z1, tx1, -w1, z1, tx1, w1, z1, tx0, w1, z1];
	return { pos, index: [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7] };
}

/** Partes: 0 tronco, 1 copa clara, 2 copa escura. */
export const treeNear = () =>
	join([
		[tube([[0, 0, 0, 0.32], [0.08, 0, 2.4, 0.22]], 5), 0],
		[ball(0, 0, 4.5, 2.35, 1, 1.02), 1],
		[ball(1.25, 0.55, 3.75, 1.45, 1, 0.92), 2],
		[ball(-1.1, -0.8, 3.6, 1.3, 1, 0.92), 2],
	]);
export const treeFar = () => join([[ball(0, 0, 4.1, 2.7, 0, 1), 1], [tube([[0, 0, 0, 0.4], [0, 0, 2.2, 0.3]], 3), 0]]);
export const palm = () => {
	const leaves: [Part, number, boolean][] = [];
	const n = 9;
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 + (i % 2) * 0.12;
		const [c, s] = [Math.cos(a), Math.sin(a)];
		const up = i % 2 ? 0.55 : 1.05;
		const pos: number[] = [];
		const index: number[] = [];
		// Cada folha é uma tira dobrada ao meio que sobe e depois cai.
		const steps = [[0, 0, 0.12], [1.3, up, 0.55], [2.6, up * 0.7, 0.62], [3.8, -0.75, 0.12]];
		steps.forEach(([d, z, w], k) => {
			const [x, y] = [0.5 + c * d, s * d];
			pos.push(x - s * w, y + c * w, 7.3 + z - w * 0.45, x, y, 7.3 + z + w * 0.15, x + s * w, y - c * w, 7.3 + z - w * 0.45);
			if (!k) return;
			const b = (k - 1) * 3;
			index.push(b, b + 1, b + 4, b, b + 4, b + 3, b + 1, b + 2, b + 5, b + 1, b + 5, b + 4);
			// Verso da folha.
			index.push(b, b + 4, b + 1, b, b + 3, b + 4, b + 1, b + 5, b + 2, b + 1, b + 4, b + 5);
		});
		leaves.push([{ pos, index }, i % 2 ? 2 : 1, true]);
	}
	return join([[tube([[0, 0, 0, 0.3], [0.12, 0, 2.6, 0.22], [0.32, 0, 5.2, 0.19], [0.5, 0, 7.4, 0.2]], 5), 0], ...leaves]);
};
/** Partes: 0 vidros, 1 carroçaria, 2 tejadilho, 3 rodas. */
export const car = () =>
	join([
		[wedge(-2.1, 2.1, 0.9, 0.35, -2.05, 1.98, 0.86, 0.98), 1, true],
		[wedge(-1.75, 1.0, 0.8, 0.98, -1.35, 0.35, 0.66, 1.5), 0, true],
		[wedge(-1.36, 0.36, 0.67, 1.48, -1.34, 0.34, 0.66, 1.54), 2, true],
		[wedge(-1.6, -0.9, 0.93, 0, -1.6, -0.9, 0.93, 0.6), 3, true],
		[wedge(0.9, 1.6, 0.93, 0, 0.9, 1.6, 0.93, 0.6), 3, true],
	]);
/** A carrinha azul e branca dos táxis de Luanda. */
export const van = () =>
	join([
		[wedge(-2.35, 2.35, 0.95, 0.35, -2.35, 2.3, 0.95, 1.12), 1, true],
		[wedge(-2.33, 2.2, 0.94, 1.12, -2.28, 1.7, 0.84, 1.75), 0, true],
		[wedge(-2.3, 1.72, 0.86, 1.72, -2.24, 1.6, 0.8, 2.02), 2, true],
		[wedge(-1.8, -1.1, 0.97, 0, -1.8, -1.1, 0.97, 0.62), 3, true],
		[wedge(1.05, 1.75, 0.97, 0, 1.05, 1.75, 0.97, 0.62), 3, true],
	]);
export const boat = () =>
	join([
		[{ pos: [-4.6, -1.2, -0.3, 2.2, -1.2, -0.3, 5.4, 0, -0.1, 2.2, 1.2, -0.3, -4.6, 1.2, -0.3, -4.8, -1.6, 1.1, 2.4, -1.6, 1.2, 6.2, 0, 1.6, 2.4, 1.6, 1.2, -4.8, 1.6, 1.1], index: [0, 1, 6, 0, 6, 5, 1, 2, 7, 1, 7, 6, 2, 3, 8, 2, 8, 7, 3, 4, 9, 3, 9, 8, 4, 0, 5, 4, 5, 9, 5, 6, 9, 6, 8, 9, 6, 7, 8] }, 2, true],
		[wedge(-2.6, 1.6, 1.15, 1.1, -2.4, 0.6, 1.0, 2.2), 0, true],
		[wedge(-2.7, 0.8, 1.1, 2.15, -2.6, 0.7, 1.05, 2.4), 2, true],
	]);
