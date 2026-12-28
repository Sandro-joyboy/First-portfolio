// Mapa 3D de Luanda: motor próprio em WebGL2, sem bibliotecas. Só é descarregado quando o mapa é preciso.
import { boat, buildCity, car, noise, palm, treeFar, treeNear, unpack, van, WATER, type CityData } from './mesh';
import { DAY, NIGHT, type Paint } from './paint';
import * as S from './shaders';

/** Câmara: ponto do chão para onde olha, distância, inclinação, rumo e lente (em píxeis). */
export interface View {
	x: number;
	y: number;
	dist: number;
	/** 0 é a pique; em radianos. */
	tilt: number;
	/** Rumo que fica para cima no ecrã; 0 é o norte. */
	turn: number;
	focal: number;
	/** Sítio do ecrã onde fica o ponto do chão, de 0 a 1. */
	cx: number;
	cy: number;
}
export interface Pin {
	x: number;
	y: number;
	/** Achatamento do chão no ecrã. */
	flat: number;
	turn: number;
}
export interface Options {
	dark: boolean;
	calm: boolean;
	small: boolean;
	onView?: (pin: Pin) => void;
}

const DEG = Math.PI / 180;
/** A vista de chegada: a curva da baía, com a Fortaleza ao fundo. */
export const HOME: View = { x: 0, y: 0, dist: 640, tilt: 55 * DEG, turn: -66 * DEG, focal: 1290, cx: 0.5, cy: 0.5 };
/** Perto do ponto azul. */
export const NEAR = { x: 0, y: 0, dist: 330, tilt: 49 * DEG };
/** Como o widget mostra a cidade. */
export const SMALL = { x: 0, y: 0, dist: 640, tilt: 36 * DEG, turn: -42 * DEG };
const LIMIT = { near: 130, far: 900, flat: 14 * DEG, low: 66 * DEG, x: -160, y: -40, reach: 900 };
const SUN = (() => {
	const v = [-0.1, -0.68, 0.86];
	const l = Math.hypot(...(v as [number, number, number]));
	return v.map((n) => n / l) as [number, number, number];
})();
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

type Mesh = { vao: WebGLVertexArrayObject; count: number; type: number; buffer?: WebGLBuffer; n: number };
type Program = { id: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };

export async function createCity(canvas: HTMLCanvasElement, data: CityData, opt: Options) {
	const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
	if (!gl) return null;

	let paint: Paint = opt.dark ? NIGHT : DAY;

	/* ---------- Programas ---------- */
	const program = (vs: string, fs: string): Program => {
		const id = gl.createProgram()!;
		for (const [kind, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
			const sh = gl.createShader(kind)!;
			gl.shaderSource(sh, text);
			gl.compileShader(sh);
			gl.attachShader(id, sh);
		}
		gl.linkProgram(id);
		const seen = new Map<string, WebGLUniformLocation | null>();
		return {
			id,
			at: (name) => {
				if (!seen.has(name)) seen.set(name, gl.getUniformLocation(id, name));
				return seen.get(name)!;
			},
		};
	};
	const city = program(S.cityVS, S.cityFS);
	const parts = program(S.partVS, S.partFS);
	const water = program(S.waterVS, S.waterFS);
	const glow = program(S.glowVS, S.glowFS);
	const depthCity = program(S.depthCityVS, S.depthFS);
	const depthParts = program(S.depthPartVS, S.depthFS);
	const all = [city, parts, water, glow, depthCity, depthParts];
	// Os programas compilam noutro processo: espera-se sem prender a página.
	const side = gl.getExtension('KHR_parallel_shader_compile');
	for (let i = 0; side && i < 240 && !all.every((p) => gl.getProgramParameter(p.id, side.COMPLETION_STATUS_KHR)); i++) await new Promise((done) => setTimeout(done, 12));
	for (const p of all) {
		if (gl.getProgramParameter(p.id, gl.LINK_STATUS)) continue;
		console.warn(gl.getProgramInfoLog(p.id), ...(gl.getAttachedShaders(p.id) ?? []).map((s) => gl.getShaderInfoLog(s)));
		return null;
	}

	/* ---------- Geometria ---------- */
	const buffer = (kind: number, bytes: AllowSharedBufferSource, use: number = gl.STATIC_DRAW) => {
		const b = gl.createBuffer()!;
		gl.bindBuffer(kind, b);
		gl.bufferData(kind, bytes, use);
		return b;
	};
	const solid = buildCity(data);
	await new Promise((done) => setTimeout(done));
	const base: Mesh = { vao: gl.createVertexArray()!, count: solid.indices.length, type: gl.UNSIGNED_INT, n: 1 };
	gl.bindVertexArray(base.vao);
	buffer(gl.ARRAY_BUFFER, solid.vertices);
	buffer(gl.ELEMENT_ARRAY_BUFFER, solid.indices);
	([[0, 4, gl.SHORT, false, 0], [1, 3, gl.BYTE, true, 8], [2, 1, gl.UNSIGNED_BYTE, false, 11], [3, 4, gl.UNSIGNED_BYTE, false, 12]] as const).forEach(([at, size, type, norm, from]) => {
		gl.enableVertexAttribArray(at);
		gl.vertexAttribPointer(at, size, type, norm, 16, from);
	});
	/** Modelo pequeno repetido `max` vezes. */
	const many = (model: { vertices: Float32Array; indices: Uint16Array }, max: number): Mesh => {
		const vao = gl.createVertexArray()!;
		gl.bindVertexArray(vao);
		buffer(gl.ARRAY_BUFFER, model.vertices as Float32Array<ArrayBuffer>);
		buffer(gl.ELEMENT_ARRAY_BUFFER, model.indices as Uint16Array<ArrayBuffer>);
		([[0, 3, 0], [1, 3, 12], [2, 1, 24]] as const).forEach(([at, size, from]) => {
			gl.enableVertexAttribArray(at);
			gl.vertexAttribPointer(at, size, gl.FLOAT, false, 28, from);
		});
		const each = gl.createBuffer()!;
		gl.bindBuffer(gl.ARRAY_BUFFER, each);
		gl.bufferData(gl.ARRAY_BUFFER, Math.max(1, max) * 28, gl.DYNAMIC_DRAW);
		([[3, 4, 0], [4, 3, 16]] as const).forEach(([at, size, from]) => {
			gl.enableVertexAttribArray(at);
			gl.vertexAttribPointer(at, size, gl.FLOAT, false, 28, from);
			gl.vertexAttribDivisor(at, 1);
		});
		return { vao, count: model.indices.length, type: gl.UNSIGNED_SHORT, buffer: each, n: 0 };
	};
	const put = (mesh: Mesh, list: Float32Array, n: number) => {
		gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer!);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, list, 0, n * 7);
		mesh.n = n;
	};

	const crowns: number[][] = [];
	const palms: number[] = [];
	for (let i = 0, x = 0, y = 0; i < data.tree.length; i += 3) {
		x += data.tree[i] / 2;
		y += data.tree[i + 1] / 2;
		const code = data.tree[i + 2] % 100;
		const step = Math.floor(data.tree[i + 2] / 100);
		const size = ((code >> 1) / 20 + 0.5) * 1.33;
		const one = [x, y, step ? step * 7 : 0.3, noise(i) * 6.28, size, noise(i + 5) * 0.999, 0];
		if (code & 1) palms.push(...one);
		else crowns.push(one);
	}
	const near = many(treeNear(), crowns.length);
	const far = many(treeFar(), crowns.length);
	const palmTrees = many(palm(), palms.length / 7);
	put(palmTrees, new Float32Array(palms), palms.length / 7);
	const split = { x: 1e9, y: 0, r: 0 };
	/** Ao perto as árvores têm mais pormenor. */
	const sortTrees = () => {
		const r = opt.small ? view.dist * 0.9 : view.dist * 1.35;
		if (Math.hypot(view.x - split.x, view.y - split.y) < r * 0.12 && Math.abs(r / split.r - 1) < 0.12) return;
		Object.assign(split, { x: view.x, y: view.y, r });
		const [a, b]: [number[], number[]] = [[], []];
		const [hx, hy] = [Math.sin(view.turn) * r * 0.3, Math.cos(view.turn) * r * 0.3];
		for (const t of crowns) (Math.hypot(t[0] - view.x - hx, t[1] - view.y - hy) < r ? a : b).push(...t);
		put(near, new Float32Array(a), a.length / 7);
		put(far, new Float32Array(b), b.length / 7);
		shadeKey = '';
	};

	const boats = many(boat(), data.boat.length / 4);
	{
		const list: number[] = [];
		for (let i = 0; i < data.boat.length; i += 4) list.push(data.boat[i] / 2, data.boat[i + 1] / 2, WATER + 0.1, data.boat[i + 2] / 100, data.boat[i + 3] ? 1.5 : 1.05, 0, 0);
		put(boats, new Float32Array(list), list.length / 7);
	}

	/* ---------- Trânsito ---------- */
	type Lane = { at: number[]; len: number[]; total: number; side: number; back: boolean };
	type Car = { lane: Lane; s: number; speed: number; van: boolean; tint: number };
	const traffic: Car[] = [];
	const parked: number[][] = [];
	data.road.forEach((r, k) => {
		const oneWay = r[0] % 2 === 1;
		const wide = r[0] >> 1;
		const at = unpack(r, 1);
		const len = [0];
		for (let i = 2; i < at.length; i += 2) len.push(len.at(-1)! + Math.hypot(at[i] - at[i - 2], at[i + 1] - at[i - 1]));
		const total = len.at(-1)!;
		if (total < 90 || Math.min(...at.filter((_, i) => i % 2 === 0).map((x, i) => Math.hypot(x, at[i * 2 + 1]))) > 1100) return;
		const gap = wide === 3 ? 58 : wide === 2 ? 72 : 96;
		for (const back of oneWay ? [false] : [false, true]) {
			for (let s = noise(k + (back ? 9 : 0)) * gap; s < total; s += gap * (0.55 + noise(s + k) * 0.9)) {
				const n = noise(s * 3 + k);
				const lane: Lane = { at, len, total, side: oneWay ? (n < 0.5 ? 1.75 : -1.75) : 1.9, back };
				traffic.push({ lane, s, speed: (wide === 3 ? 10 : 6.5) * (0.85 + noise(s) * 0.3), van: n > 0.76, tint: Math.floor(noise(s + 3) * 5) });
			}
		}
	});
	data.lane.forEach((r, k) => {
		const at = unpack(r);
		for (let i = 0; i + 3 < at.length; i += 2) {
			const [dx, dy] = [at[i + 2] - at[i], at[i + 3] - at[i + 1]];
			const l = Math.hypot(dx, dy);
			for (let s = 8; s < l - 6; s += 6.4) {
				const n = noise(s * 7 + i + k * 31);
				if (n > 0.42) continue;
				const side = n < 0.21 ? 3 : -3;
				parked.push([at[i] + (dx / l) * s + (dy / l) * side, at[i + 1] + (dy / l) * s - (dx / l) * side, 0.02, Math.atan2(dy, dx) + (side < 0 ? Math.PI : 0), 1, Math.floor(noise(n * 99) * 5), 0]);
			}
		}
	});
	for (let i = 0, x = 0, y = 0; i < data.park.length; i += 3) {
		x += data.park[i] / 2;
		y += data.park[i + 1] / 2;
		parked.push([x, y, 0.34, data.park[i + 2] / 20, 1.05, Math.floor(noise(i) * 5), 0]);
	}
	const cars = many(car(), traffic.length + parked.length);
	const vans = many(van(), traffic.length);
	const carList = new Float32Array((traffic.length + parked.length) * 7);
	const vanList = new Float32Array(traffic.length * 7);
	carList.set(parked.flat());
	/** Luzes da noite: x, y, z, raio e cor (0 candeeiro, 1 farol, 2 farolim). */
	const points = (max: number) => {
		const vao = gl.createVertexArray()!;
		gl.bindVertexArray(vao);
		const b = gl.createBuffer()!;
		gl.bindBuffer(gl.ARRAY_BUFFER, b);
		gl.bufferData(gl.ARRAY_BUFFER, Math.max(1, max) * 20, gl.DYNAMIC_DRAW);
		gl.enableVertexAttribArray(0);
		gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
		gl.enableVertexAttribArray(1);
		gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
		return { vao, b, n: 0 };
	};
	const lampList: number[] = [];
	data.road.forEach((r, k) => {
		const wide = r[0] >> 1;
		if (wide < 2) return;
		const at = unpack(r, 1);
		let left = noise(k) * 30;
		for (let i = 0; i + 3 < at.length; i += 2) {
			const [dx, dy] = [at[i + 2] - at[i], at[i + 3] - at[i + 1]];
			const l = Math.hypot(dx, dy) || 1;
			let s = left;
			for (; s < l; s += wide === 3 ? 30 : 38) {
				const [x, y] = [at[i] + (dx / l) * s + (dy / l) * 7.5, at[i + 1] + (dy / l) * s - (dx / l) * 7.5];
				if (Math.hypot(x, y) < 1500) lampList.push(x, y, 5, 19, 0);
			}
			left = s - l;
		}
	});
	const lamps = points(lampList.length / 5);
	gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(lampList));
	lamps.n = lampList.length / 5;
	const heads = points(traffic.length * 2);
	const headList = new Float32Array(traffic.length * 10);

	const drive = (dt: number) => {
		let c = parked.length;
		let v = 0;
		let h = 0;
		for (const one of traffic) {
			const { at, len, total, side, back } = one.lane;
			one.s = (one.s + one.speed * dt) % total;
			const s = back ? total - one.s : one.s;
			let i = 1;
			while (i < len.length - 1 && len[i] < s) i++;
			const span = len[i] - len[i - 1] || 1;
			const k = (s - len[i - 1]) / span;
			const [ax, ay, bx, by] = [at[i * 2 - 2], at[i * 2 - 1], at[i * 2], at[i * 2 + 1]];
			const way = back ? -1 : 1;
			const [ux, uy] = [((bx - ax) / span) * way, ((by - ay) / span) * way];
			const [x, y] = [ax + (bx - ax) * k + uy * side, ay + (by - ay) * k - ux * side];
			// Encolhe nas pontas da estrada, para não aparecer nem desaparecer de repente.
			const size = Math.min(1, one.s / 12, (total - one.s) / 12) * 1.08;
			const row = [x, y, 0.02, Math.atan2(uy, ux), size, one.tint, 0];
			if (one.van) vanList.set(row, v++ * 7);
			else carList.set(row, c++ * 7);
			if (!paint.night) continue;
			headList.set([x + ux * 2.6, y + uy * 2.6, 0.8, 7.5 * size, 1, x - ux * 2.3, y - uy * 2.3, 0.9, 4.2 * size, 2], h * 5);
			h += 2;
		}
		if (h) {
			gl.bindBuffer(gl.ARRAY_BUFFER, heads.b);
			gl.bufferSubData(gl.ARRAY_BUFFER, 0, headList, 0, h * 5);
		}
		heads.n = h;
		put(cars, carList, c);
		put(vans, vanList, v);
	};

	const sea: Mesh = { vao: gl.createVertexArray()!, count: 4, type: 0, n: 1 };
	gl.bindVertexArray(sea.vao);
	buffer(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.bindVertexArray(null);

	/* ---------- Sombras ---------- */
	const texels = Math.min(opt.small ? 2048 : 4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
	const depth = gl.createTexture()!;
	gl.bindTexture(gl.TEXTURE_2D, depth);
	gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, texels, texels);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
	const target = gl.createFramebuffer()!;
	gl.bindFramebuffer(gl.FRAMEBUFFER, target);
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
	gl.drawBuffers([gl.NONE]);
	gl.readBuffer(gl.NONE);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);

	/* ---------- Câmara ---------- */
	const view: View = { ...HOME };
	const aim: View = { ...HOME };
	let width = 1;
	let height = 1;
	let ratio = 1;
	const eye = [0, 0, 0];
	const right = [0, 0, 0];
	const up = [0, 0, 0];
	const back = [0, 0, 0];
	const vp = new Float32Array(16);
	const light = new Float32Array(16);
	const frameOf = (v: View) => {
		const [s, c, st, ct] = [Math.sin(v.turn), Math.cos(v.turn), Math.sin(v.tilt), Math.cos(v.tilt)];
		right.splice(0, 3, c, -s, 0);
		up.splice(0, 3, s * ct, c * ct, st);
		back.splice(0, 3, -s * st, -c * st, ct);
		eye.splice(0, 3, v.x + back[0] * v.dist, v.y + back[1] * v.dist, back[2] * v.dist);
	};
	const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const place = () => {
		frameOf(view);
		const [n, f] = [view.dist * 0.18, view.dist * 6 + 3400];
		const [px, py] = [(2 * view.focal) / width, (2 * view.focal) / height];
		const [ox, oy] = [1 - 2 * view.cx, 2 * view.cy - 1];
		const [zz, zw] = [(f + n) / (n - f), (2 * f * n) / (n - f)];
		const t = [-dot(right, eye), -dot(up, eye), -dot(back, eye)];
		for (let i = 0; i < 4; i++) {
			const [r, u, b] = i < 3 ? [right[i], up[i], back[i]] : t;
			vp[i * 4] = px * r + ox * b;
			vp[i * 4 + 1] = py * u + oy * b;
			vp[i * 4 + 2] = zz * b + (i === 3 ? zw : 0);
			vp[i * 4 + 3] = -b;
		}
	};
	/** Ponto do chão por baixo de um sítio do ecrã. */
	const ground = (sx: number, sy: number, v = view): [number, number] => {
		frameOf(v);
		const [a, b] = [(sx - v.cx * width) / v.focal, -(sy - v.cy * height) / v.focal];
		const d = [0, 1, 2].map((i) => right[i] * a + up[i] * b - back[i]);
		// Acima do horizonte não há chão: usa-se um ponto muito longe.
		const k = eye[2] / Math.max(0.12, -d[2]);
		return [eye[0] + d[0] * k, eye[1] + d[1] * k];
	};
	const sunRight = (() => {
		const l = Math.hypot(SUN[0], SUN[1]);
		return [-SUN[1] / l, SUN[0] / l, 0];
	})();
	const sunUp = [SUN[1] * sunRight[2] - SUN[2] * sunRight[1], SUN[2] * sunRight[0] - SUN[0] * sunRight[2], SUN[0] * sunRight[1] - SUN[1] * sunRight[0]];
	let shadeKey = '';
	const shine = () => {
		// A zona com sombra acompanha a câmara, por degraus, para as sombras não tremerem.
		const reach = 2 ** (Math.ceil(Math.log2(clamp(view.dist * (opt.small ? 1.35 : 1.7), 200, 1300)) * 4) / 4);
		const ahead = reach * 0.52 * Math.sin(view.tilt);
		const c = [view.x + Math.sin(view.turn) * ahead, view.y + Math.cos(view.turn) * ahead, 0];
		const grid = ((2 * reach) / texels) * 32;
		const [cu, cv] = [Math.round(dot(c, sunRight) / grid) * grid, Math.round(dot(c, sunUp) / grid) * grid];
		const key = `${reach}:${cu}:${cv}`;
		if (key === shadeKey) return false;
		shadeKey = key;
		const span = reach + 420;
		const mid = dot(c, SUN);
		for (let i = 0; i < 3; i++) {
			light[i * 4] = sunRight[i] / reach;
			light[i * 4 + 1] = sunUp[i] / reach;
			light[i * 4 + 2] = -SUN[i] / span;
			light[i * 4 + 3] = 0;
		}
		light[12] = -cu / reach;
		light[13] = -cv / reach;
		light[14] = mid / span;
		light[15] = 1;
		return true;
	};

	/* ---------- Desenho ---------- */
	let time = 0;
	const show = (m: Mesh) => {
		if (!m.n) return;
		gl.bindVertexArray(m.vao);
		if (m.buffer) gl.drawElementsInstanced(gl.TRIANGLES, m.count, m.type, 0, m.n);
		else gl.drawElements(gl.TRIANGLES, m.count, m.type, 0);
	};
	const common = (p: Program) => {
		gl.useProgram(p.id);
		gl.uniformMatrix4fv(p.at('u_vp'), false, vp);
		gl.uniformMatrix4fv(p.at('u_light'), false, light);
		gl.uniform3fv(p.at('u_sun'), SUN);
		gl.uniform3fv(p.at('u_shade'), paint.shade);
		gl.uniform3fv(p.at('u_haze'), paint.haze);
		gl.uniform3fv(p.at('u_eye'), eye);
		gl.uniform2f(p.at('u_fog'), view.dist * 1.1 + 90, view.dist * 2.5 + 520);
		gl.uniform1f(p.at('u_texel'), 1 / texels);
		gl.uniform1f(p.at('u_time'), time);
		gl.uniform1i(p.at('u_map'), 0);
	};
	const draw = () => {
		if (gl.isContextLost()) return;
		place();
		sortTrees();
		gl.enable(gl.DEPTH_TEST);
		gl.enable(gl.CULL_FACE);
		if (shine()) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, target);
			gl.viewport(0, 0, texels, texels);
			gl.clear(gl.DEPTH_BUFFER_BIT);
			gl.enable(gl.POLYGON_OFFSET_FILL);
			gl.polygonOffset(1.6, 3);
			gl.useProgram(depthCity.id);
			gl.uniformMatrix4fv(depthCity.at('u_light'), false, light);
			show(base);
			gl.useProgram(depthParts.id);
			gl.uniformMatrix4fv(depthParts.at('u_light'), false, light);
			gl.disable(gl.CULL_FACE);
			[near, far, palmTrees].forEach(show);
			gl.enable(gl.CULL_FACE);
			gl.disable(gl.POLYGON_OFFSET_FILL);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		}
		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.clearColor(...paint.haze, 1);
		gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, depth);

		common(city);
		gl.uniform3fv(city.at('u_pal'), paint.pal);
		gl.uniform3fv(city.at('u_glass'), paint.glass);
		gl.uniform3fv(city.at('u_lamp'), paint.lamp);
		gl.uniform1f(city.at('u_night'), paint.night);
		show(base);

		common(parts);
		const kind = (k: number, cols: Float32Array, sway: number, bob: number, ...list: Mesh[]) => {
			gl.uniform1i(parts.at('u_kind'), k);
			gl.uniform3fv(parts.at('u_cols'), cols);
			gl.uniform1f(parts.at('u_sway'), sway);
			gl.uniform1f(parts.at('u_bob'), bob);
			list.forEach(show);
		};
		const wind = opt.calm ? 0 : 1;
		kind(0, paint.tree, wind, 0, near, far);
		kind(0, paint.palm, wind * 0.8, 0, palmTrees);
		kind(1, paint.car, 0, 0, cars);
		kind(1, paint.van, 0, 0, vans);
		kind(2, paint.boat, 0, wind * 0.16, boats);

		common(water);
		gl.uniform3f(water.at('u_at'), view.x, view.y, view.dist * 6 + 3000);
		gl.uniform3fv(water.at('u_deep'), paint.deep);
		gl.uniform3fv(water.at('u_wave'), paint.wave);
		gl.bindVertexArray(sea.vao);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

		if (paint.night) {
			common(glow);
			gl.uniform1f(glow.at('u_lens'), view.focal * (canvas.width / width));
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE);
			gl.depthMask(false);
			for (const p of [lamps, heads]) {
				gl.bindVertexArray(p.vao);
				gl.drawArrays(gl.POINTS, 0, p.n);
			}
			gl.depthMask(true);
			gl.disable(gl.BLEND);
		}
		gl.bindVertexArray(null);

		// O ponto azul é HTML por cima da imagem.
		const w = vp[15];
		opt.onView?.({ x: ((vp[12] / w + 1) / 2) * width, y: ((1 - vp[13] / w) / 2) * height, flat: Math.cos(view.tilt), turn: view.turn });
	};

	/* ---------- Movimento ---------- */
	let on = false;
	let raf = 0;
	let last = 0;
	let shown = 0;
	let slow = 0;
	let drag = false;
	let vx = 0;
	let vy = 0;
	type Flight = { from: View; to: View; t: number; ms: number; ease: (t: number) => number; lens: (k: number) => void; done?: () => void };
	let flight: Flight | null = null;
	const keep = (v: View) => {
		v.dist = clamp(v.dist, LIMIT.near, LIMIT.far);
		v.tilt = clamp(v.tilt, LIMIT.flat, LIMIT.low);
		const [dx, dy] = [v.x - LIMIT.x, v.y - LIMIT.y];
		const d = Math.hypot(dx, dy);
		if (d > LIMIT.reach) {
			v.x = LIMIT.x + (dx / d) * LIMIT.reach;
			v.y = LIMIT.y + (dy / d) * LIMIT.reach;
		}
	};
	const step = (dt: number) => {
		if (flight) {
			const f = flight;
			f.t = Math.min(1, f.t + dt / f.ms);
			const k = f.ease(f.t);
			for (const key of ['x', 'y', 'tilt', 'turn', 'focal', 'cx', 'cy'] as const) view[key] = f.from[key] + (f.to[key] - f.from[key]) * k;
			view.dist = f.from.dist * (f.to.dist / f.from.dist) ** k;
			f.lens(f.t);
			if (f.t >= 1) {
				flight = null;
				f.done?.();
			}
			Object.assign(aim, view, flight ? {} : { cx: 0.5, cy: 0.5 });
			return true;
		}
		if (!drag && Math.hypot(vx, vy) > 0.0004 * view.dist * 0.02) {
			aim.x += vx * dt;
			aim.y += vy * dt;
			const fade = Math.exp(-dt / 260);
			vx *= fade;
			vy *= fade;
		} else if (!drag) vx = vy = 0;
		keep(aim);
		const k = opt.calm ? 1 : 1 - Math.exp(-dt / 62);
		let moved = false;
		for (const key of ['x', 'y', 'dist', 'tilt', 'turn'] as const) {
			const gap = aim[key] - view[key];
			if (!gap) continue;
			const tiny = key === 'tilt' || key === 'turn' ? 2e-4 : 0.02;
			view[key] = Math.abs(gap) < tiny ? aim[key] : view[key] + gap * k;
			moved = true;
		}
		return moved || Math.hypot(vx, vy) > 0;
	};
	const loop = (now: number) => {
		raf = 0;
		if (!on) return;
		const dt = Math.min(50, now - last);
		last = now;
		const moving = step(dt);
		// Parado, chega metade dos quadros para o vento, a água e o trânsito.
		if (moving || drag || dirty || (!opt.calm && now - shown > 30)) {
			const passed = Math.min(0.1, (now - shown) / 1000);
			if (!opt.calm) {
				time += passed;
				drive(passed);
			}
			// Se o aparelho não acompanha, desce a nitidez em vez de perder fluidez.
			if (moving && now - shown > 24) slow++;
			else if (moving) slow = Math.max(0, slow - 1);
			if (slow > 26 && ratio > 1) {
				ratio = Math.max(1, ratio * 0.8);
				slow = 0;
				fit();
			}
			shown = now;
			dirty = false;
			draw();
		}
		if (moving || drag || !opt.calm) wake();
	};
	let dirty = false;
	const wake = () => {
		if (on && !raf) raf = requestAnimationFrame(loop);
	};
	const fit = () => {
		const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
		if (canvas.width === w && canvas.height === h) return;
		canvas.width = w;
		canvas.height = h;
		dirty = true;
	};
	/** Lente que mostra a mesma porção de cidade em ecrãs de alturas diferentes. */
	const lens = () => clamp(height * 1.58, 900, 2300);

	const api = {
		view,
		size(w: number, h: number, sharp = Math.min(devicePixelRatio || 1, 2)) {
			if (Math.abs(w - width) > 1 || Math.abs(h - height) > 1) ratio = sharp;
			width = w;
			height = h;
			fit();
			view.focal = aim.focal = lens();
			dirty = true;
			wake();
		},
		lens,
		/** Desenha já um quadro (para as imagens fixas e para a troca de tema). */
		draw() {
			drive(0);
			draw();
		},
		look(v: Partial<View>) {
			flight = null;
			vx = vy = 0;
			Object.assign(view, v);
			Object.assign(aim, view);
			dirty = true;
			wake();
		},
		fly(to: Partial<View>, ms: number, curve = ease, lens: (t: number) => void = () => {}) {
			vx = vy = 0;
			const end = { ...view, cx: 0.5, cy: 0.5, ...to };
			// Dá a volta pelo lado mais curto.
			end.turn = view.turn + Math.atan2(Math.sin(end.turn - view.turn), Math.cos(end.turn - view.turn));
			if (opt.calm) return Promise.resolve(api.look(end));
			return new Promise<void>((done) => {
				flight = { from: { ...view }, to: end, t: 0, ms, ease: curve, lens, done };
				wake();
			});
		},
		start() {
			if (on) return;
			on = true;
			last = shown = performance.now();
			dirty = true;
			drive(0);
			wake();
		},
		stop() {
			on = false;
			drag = false;
			flight = null;
			cancelAnimationFrame(raf);
			raf = 0;
		},
		theme(dark: boolean) {
			if ((paint === NIGHT) === dark) return;
			paint = dark ? NIGHT : DAY;
			drive(0);
			if (on) draw();
		},
		ground,
		/** Muda a câmara e mantém o mesmo ponto do chão por baixo do dedo (ou do rato). */
		hold(from: [number, number], to: [number, number], change: (v: View) => void, soft = false) {
			flight = null;
			const v = soft ? aim : view;
			if (!soft) Object.assign(aim, view);
			const a = ground(from[0], from[1], v);
			change(v);
			v.dist = clamp(v.dist, LIMIT.near, LIMIT.far);
			v.tilt = clamp(v.tilt, LIMIT.flat, LIMIT.low);
			const b = ground(to[0], to[1], v);
			v.x += a[0] - b[0];
			v.y += a[1] - b[1];
			keep(v);
			if (!soft) Object.assign(aim, view);
			dirty = true;
			wake();
			return [a[0] - b[0], a[1] - b[1]] as const;
		},
		grab(on: boolean, speed: readonly [number, number] = [0, 0]) {
			drag = on;
			[vx, vy] = opt.calm ? [0, 0] : speed;
			wake();
		},
		nudge(dx: number, dy: number) {
			flight = null;
			const k = aim.dist / aim.focal;
			const [s, c] = [Math.sin(aim.turn), Math.cos(aim.turn)];
			aim.x += (dx * c + dy * s) * k;
			aim.y += (-dx * s + dy * c) * k;
			keep(aim);
			wake();
		},
		aim,
		wake,
	};
	return api;
}
export type City = NonNullable<Awaited<ReturnType<typeof createCity>>>;
