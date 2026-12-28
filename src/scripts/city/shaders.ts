// Programas da placa gráfica: cidade, água, peças repetidas (árvores, carros, barcos) e mapa de sombras.
const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

/** Luz e neblina, iguais para tudo o que se vê. */
const LIGHT = `
uniform vec3 u_sun, u_shade, u_haze, u_eye;
uniform vec2 u_fog;
uniform highp sampler2DShadow u_map;
uniform float u_texel;
float shadow(vec4 s) {
	vec3 p = s.xyz * .5 + .5;
	if (p.z > 1. || min(p.x, p.y) < 0. || max(p.x, p.y) > 1.) return 1.;
	float t = u_texel * 1.1;
	float a = texture(u_map, p) * 2.;
	a += texture(u_map, p + vec3(t, t * .4, 0)) + texture(u_map, p + vec3(-t, -t * .4, 0));
	a += texture(u_map, p + vec3(-t * .4, t, 0)) + texture(u_map, p + vec3(t * .4, -t, 0));
	vec2 e = smoothstep(vec2(1.), vec2(.86), abs(s.xy));
	return mix(1., a / 6., e.x * e.y);
}
vec3 lit(vec3 c, vec3 n, float sh) {
	float k = clamp(dot(n, u_sun) / u_sun.z, 0., 1.08);
	return c * mix(u_shade, vec3(1.), k * sh);
}
vec3 haze(vec3 c, vec3 p) {
	float d = distance(p, u_eye);
	return mix(c, u_haze, smoothstep(u_fog.x, u_fog.y, d) * .97);
}`;

export const cityVS = `${HEAD}
layout(location=0) in vec4 a_pos;
layout(location=1) in vec3 a_nrm;
layout(location=2) in float a_mat;
layout(location=3) in vec4 a_face;
uniform mat4 u_vp, u_light;
out vec3 v_pos;
out vec3 v_nrm;
out float v_u;
out vec4 v_sh;
flat out int v_mat;
flat out vec4 v_face;
void main() {
	vec3 p = a_pos.xyz * vec3(.25, .25, .05);
	v_pos = p;
	v_nrm = a_nrm;
	v_u = a_pos.w * .1;
	v_mat = int(a_mat + .5);
	v_face = a_face;
	v_sh = u_light * vec4(p + a_nrm * .7, 1.);
	gl_Position = u_vp * vec4(p, 1.);
}`;

export const cityFS = `${HEAD}${LIGHT}
in vec3 v_pos;
in vec3 v_nrm;
in float v_u;
in vec4 v_sh;
flat in int v_mat;
flat in vec4 v_face;
uniform vec3 u_pal[25];
uniform vec3 u_glass, u_lamp;
uniform float u_night;
out vec4 o;
float band(float x, float a, float b, float w) {
	return clamp((x - a) / w + .5, 0., 1.) * clamp((b - x) / w + .5, 0., 1.);
}
float hash(vec3 p) {
	p = fract(p * vec3(.1031, .1030, .0973));
	p += dot(p, p.yzx + 33.33);
	return fract((p.x + p.y) * p.z);
}
void main() {
	vec3 n = normalize(v_nrm);
	vec3 c = u_pal[v_mat];
	float glow = 0.;
	int style = int(v_face.z + .5);
	if (style > 0 && abs(n.z) < .1) {
		float len = v_face.x * .5, tall = v_face.y * .5;
		float seed = v_face.w;
		// Pisos e colunas de janelas, sempre certos com o tamanho da parede.
		float floors = max(1., floor((tall - .6) / 3.3));
		float step1 = (tall - .9) / floors;
		float cw = style == 2 ? len : style == 3 ? 2.2 : 3.1;
		float cols = max(1., floor((len - .7) / cw));
		float z = v_pos.z - .3;
		vec2 cell = vec2(v_u / len * cols, z / step1);
		vec2 f = fract(cell);
		vec2 w = max(fwidth(cell), 1e-4);
		vec4 r = style == 1 ? vec4(.25, .75, .3, .8) : style == 2 ? vec4(.0, 1., .36, .78) : style == 3 ? vec4(.06, .94, .1, .92) : vec4(.24, .76, .14, .84);
		float mx = style == 2 ? band(v_u, .8, len - .8, max(fwidth(v_u), 1e-4)) : band(f.x, r.x, r.y, w.x);
		float my = band(f.y, r.z, r.w, w.y);
		float inside = step(z, tall - .9) * step(.1, z);
		float avg = (r.y - r.x) * (r.w - r.z);
		float far = smoothstep(.35, .9, max(w.x * (style == 2 ? 0. : 1.), w.y));
		float m = mix(mx * my, avg, far) * inside;
		c = mix(c, u_glass, m * (style == 3 ? .72 : style == 2 ? .5 : .8));
		if (u_night > 0.) {
			vec2 id = style == 2 ? vec2(floor(v_u / 3.4), floor(cell.y)) : floor(cell);
			float on = step(style == 3 ? .66 : .56, hash(vec3(id, seed + n.x * 7. + n.y * 13.)));
			glow = mix(mx * my * on, avg * .3, far) * inside * u_night;
		}
	}
	float sh = shadow(v_sh);
	vec3 col = lit(c, n, sh);
	// Encontro das paredes com o chão um pouco mais escuro.
	if (abs(n.z) < .1 && v_mat >= 7 && v_mat <= 11) col *= mix(.93, 1., smoothstep(0., 7., v_pos.z));
	col = mix(col, u_lamp, glow);
	o = vec4(haze(col, v_pos), 1.);
}`;

/** Peças repetidas: cada uma com a sua posição, tamanho, direção e cor. */
export const partVS = `${HEAD}
layout(location=0) in vec3 a_pos;
layout(location=1) in vec3 a_nrm;
layout(location=2) in float a_part;
layout(location=3) in vec4 a_at;
layout(location=4) in vec3 a_more;
uniform mat4 u_vp, u_light;
uniform float u_time, u_sway, u_bob;
out vec3 v_pos;
out vec3 v_nrm;
out vec4 v_sh;
out float v_h;
flat out int v_part;
flat out float v_tint;
void main() {
	float c = cos(a_at.w), s = sin(a_at.w);
	vec3 p = a_pos * a_more.x;
	p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
	// O vento mexe mais em cima do que em baixo.
	float bend = a_pos.z * a_pos.z * .0034 * u_sway * a_more.x;
	float t = u_time * 1.25 + a_at.x * .021 + a_at.y * .017;
	p.xy += vec2(sin(t) + .4 * sin(t * 2.3 + a_at.w), .7 * cos(t * .8 + a_at.w)) * bend;
	p += a_at.xyz;
	p.z += sin(u_time * 1.4 + a_at.x) * u_bob;
	v_pos = p;
	v_nrm = vec3(a_nrm.x * c - a_nrm.y * s, a_nrm.x * s + a_nrm.y * c, a_nrm.z);
	v_h = a_pos.z;
	v_part = int(a_part + .5);
	v_tint = a_more.y;
	v_sh = u_light * vec4(p + v_nrm * 1.1, 1.);
	gl_Position = u_vp * vec4(p, 1.);
}`;

export const partFS = `${HEAD}${LIGHT}
in vec3 v_pos;
in vec3 v_nrm;
in vec4 v_sh;
in float v_h;
flat in int v_part;
flat in float v_tint;
uniform vec3 u_cols[8];
uniform int u_kind;
out vec4 o;
void main() {
	vec3 n = normalize(v_nrm);
	vec3 c;
	float sh = shadow(v_sh);
	if (u_kind == 0) {
		c = v_part == 0 ? u_cols[0] : mix(u_cols[1], u_cols[2], fract(v_tint));
		if (v_part == 2) c *= .95;
		// Luz mais suave nas copas, e sombra por baixo.
		float k = clamp(dot(n, u_sun) * .55 + .55, 0., 1.);
		c = c * mix(u_shade * .92, vec3(1.06), k * mix(.45, 1., sh));
		if (v_part > 0) c *= mix(.86, 1., smoothstep(2.2, 5., v_h));
	} else {
		int id = int(v_tint);
		c = v_part == 0 ? u_cols[0] : v_part == 3 ? u_cols[1] : v_part == 2 ? u_cols[2] : u_cols[3 + id];
		c = lit(c, n, sh);
	}
	o = vec4(haze(c, v_pos), 1.);
}`;

export const waterVS = `${HEAD}
layout(location=0) in vec2 a_pos;
uniform mat4 u_vp, u_light;
uniform vec3 u_at;
out vec3 v_pos;
out vec4 v_sh;
void main() {
	v_pos = vec3(a_pos * u_at.z + u_at.xy, -1.7);
	v_sh = u_light * vec4(v_pos, 1.);
	gl_Position = u_vp * vec4(v_pos, 1.);
}`;

export const waterFS = `${HEAD}${LIGHT}
in vec3 v_pos;
in vec4 v_sh;
uniform vec3 u_deep, u_wave;
uniform float u_time;
out vec4 o;
float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * .1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}
/** Riscos claros e finos, afilados nas pontas, que andam devagar com o vento. */
float streak(vec2 p, vec2 size, float speed, float seed) {
	float row = floor(p.y / size.y);
	p.x += u_time * speed * (.7 + hash(vec2(row, seed)) * .6) + hash(vec2(row, seed + 4.)) * size.x;
	vec2 id = floor(p / size);
	vec2 f = fract(p / size) - .5;
	float r = hash(id + seed);
	f.y += (hash(id + seed + 9.) - .5) * .5;
	float len = mix(.2, .46, hash(id + seed + 3.));
	float x = f.x / len;
	float thin = max(0., 1. - x * x) * mix(.025, .05, r);
	float w = max(fwidth(p.y / size.y), 1e-4);
	float a = clamp((thin - abs(f.y)) / w + .5, 0., 1.) * step(abs(x), 1.);
	return a * step(.52, r) * clamp(thin * 2. / w, 0., 1.);
}
void main() {
	vec2 p = mat2(.96, .28, -.28, .96) * v_pos.xy;
	float a = max(streak(p, vec2(46., 11.), 1.5, 1.), streak(p + 17., vec2(30., 8.), 2.1, 7.) * .7);
	float sh = shadow(v_sh);
	vec3 c = u_deep * mix(u_shade, vec3(1.), sh);
	c = mix(c, u_wave, a * .75);
	o = vec4(haze(c, v_pos), 1.);
}`;

/** Só profundidade, vista do sol. */
export const depthCityVS = `${HEAD}
layout(location=0) in vec4 a_pos;
uniform mat4 u_light;
void main() { gl_Position = u_light * vec4(a_pos.xyz * vec3(.25, .25, .05), 1.); }`;
export const depthPartVS = `${HEAD}
layout(location=0) in vec3 a_pos;
layout(location=3) in vec4 a_at;
layout(location=4) in vec3 a_more;
uniform mat4 u_light;
void main() {
	float c = cos(a_at.w), s = sin(a_at.w);
	vec3 p = a_pos * a_more.x;
	gl_Position = u_light * vec4(p.x * c - p.y * s + a_at.x, p.x * s + p.y * c + a_at.y, p.z + a_at.z, 1.);
}`;
export const depthFS = `${HEAD}void main() {}`;

/** Candeeiros e faróis: só de noite, somados à imagem. */
export const glowVS = `${HEAD}
layout(location=0) in vec3 a_pos;
layout(location=1) in vec2 a_look;
uniform mat4 u_vp;
uniform vec3 u_eye;
uniform vec2 u_fog;
uniform float u_lens;
flat out vec4 v_color;
void main() {
	gl_Position = u_vp * vec4(a_pos, 1.);
	gl_PointSize = clamp(a_look.x * u_lens / gl_Position.w, 2., 160.);
	vec3 c = a_look.y < .5 ? vec3(1., .74, .4) : a_look.y < 1.5 ? vec3(1., .93, .78) : vec3(1., .2, .16);
	float clear = 1. - smoothstep(u_fog.x, u_fog.y, distance(a_pos, u_eye));
	v_color = vec4(c, clear * (a_look.y < .5 ? .62 : .8));
}`;
export const glowFS = `${HEAD}
flat in vec4 v_color;
out vec4 o;
void main() {
	float d = max(0., 1. - length(gl_PointCoord - .5) * 2.);
	o = vec4(v_color.rgb * v_color.a * (pow(d, 2.4) * .5 + pow(d, 9.)), 0.);
}`;
