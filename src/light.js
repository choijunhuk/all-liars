// 그림에 빛을 다시 비춘다. 등불의 흔들림, 마우스를 따라다니는 등, 창밖의 비와 번개를 셰이더 하나로 그린다
const VERT = `#version 300 es
out vec2 v; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; v = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D A, B; uniform float fade, t, flick, bolt, hush, asp, focA, focB, candle, open, amb, wet, mist; uniform vec3 tone, glow; uniform vec2 lamp, par, res;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
float fb(vec2 p){ return n(p)*.5 + n(p*2.1+3.)*.25 + n(p*4.3+7.)*.13; }
vec2 fit(vec2 p, float foc){ vec2 s = asp > 1.5 ? vec2(1., 1.5 / asp) : vec2(asp / 1.5, 1.); return (p - .5) * s * .95 + .5 + (vec2(foc, .36) - .5) * (1. - s); }
float drops(vec2 p, float k){ p.x += p.y * .1; p *= vec2(130., 3.4) * k; float c = floor(p.x), y = p.y - t * (7. + h(vec2(c, 3.)) * 4.) + h(vec2(c, 9.)) * 20.; float on = step(.8, h(vec2(c, floor(y)))), f = fract(y); return on * smoothstep(.5, .1, abs(fract(p.x) - .5)) * smoothstep(0., .8, f) * smoothstep(1., .9, f); }
vec3 paint(sampler2D T, float foc){
  float near = smoothstep(.3, 1., v.y); vec2 uv = fit(v, foc) + par * (.35 + near * .65); vec2 px = 1. / vec2(textureSize(T, 0));
  vec3 c = texture(T, uv).rgb, m = textureLod(T, uv, 3.).rgb, g = textureLod(T, uv, 5.2).rgb; const vec3 L = vec3(.3, .59, .11);
  float l = dot(c, L), warm = smoothstep(.06, .34, m.r - m.b) * smoothstep(.12, .6, dot(m, L)), cold = smoothstep(.02, .1, m.b - m.r) * smoothstep(.0, .16, dot(m, L));
  float dx = dot(textureLod(T, uv + vec2(px.x * 3., 0.), 1.4).rgb - textureLod(T, uv - vec2(px.x * 3., 0.), 1.4).rgb, L), dy = dot(textureLod(T, uv + vec2(0., px.y * 3.), 1.4).rgb - textureLod(T, uv - vec2(0., px.y * 3.), 1.4).rgb, L);
  vec3 N = normalize(vec3(-dx * 3.2, -dy * 3.2, 1.)); vec2 d = (lamp - v) * vec2(asp, 1.); vec3 to = normalize(vec3(d, .32)); float fall = 1. / (1. + dot(d, d) * 9.);
  vec3 r = c * (candle > 0. ? 1.04 : amb) * tone * (1. - hush * .72); r *= 1. + warm * (flick - 1.) * 1.6; r += max(g - .2, 0.) * vec3(1.1, .72, .4) * warm * flick * .7;
  r += c * glow * max(dot(N, to), 0.) * fall * (1.05 - hush * .15) * (.8 + flick * .2);
  r += (c * .8 + .1) * vec3(.62, .74, 1.) * cold * bolt * 1.5 + c * vec3(.6, .7, 1.) * bolt * .5 * (1. - cold);
  float win = cold * smoothstep(.72, .5, v.y); r += vec3(.55, .68, .9) * (drops(uv, 1.) * .3 + drops(uv + 4., 1.7) * .18) * win * (.6 + bolt) * wet;
  if (candle > 0.) { vec2 q = (uv - vec2(.502, .7)) * vec2(1.5, 1.); float w = sin(t * 7. + q.y * 60.) * .0016 * clamp(-q.y * 60., 0., 1.); float f = smoothstep(.011, .0, length(vec2(q.x + w, (q.y + .012 * flick) * .33))); r += vec3(1.8, 1.1, .5) * f * flick; r += vec3(1., .55, .2) * .085 * flick / (.06 + dot(q, q) * 9.); }
  return r; }
void main(){
  vec3 c = mix(paint(A, focA), paint(B, focB), fade); vec2 p = v * vec2(asp, 1.);
  c += vec3(.5, .56, .7) * pow(fb(p * 2.2 + vec2(t * .035, -t * .012)), 2.4) * smoothstep(.35, 1.1, v.y) * .22 * mist * (1. - hush) * mix(vec3(1.), tone, .7);
  vec2 d = (lamp - v) * vec2(asp, 1.); float near = exp(-dot(d, d) * 7.);
  for (float k = 1.; k < 3.; k++) { vec2 q = p * (7. + k * 5.) + vec2(t * .1 * k, sin(t * .2 + k) * .4 - t * .06), i = floor(q), f = fract(q) - .5; vec2 j = vec2(h(i + k), h(i + k * 7.)) * .7 - .35; c += vec3(1., .8, .52) * smoothstep(.055, 0., length(f - j)) * step(.62, h(i * 1.7 + k)) * (near * .8 + .05) * (.5 + .5 * sin(t * .8 + h(i) * 40.)) * (1. - hush * .6); }
  c *= 1. - smoothstep(.45, 1.15, length((v - .5) * vec2(1.25, 1.1))) * .75; c *= open; c = c / (1. + max(max(c.r, max(c.g, c.b)) - .85, 0.) * .7); c += (h(v * res + fract(t)) - .5) * .02; o = vec4(c, 1.); }`;

/** 방의 빛. 이름은 주석, amb 어둠, wet 비, mist 안개, bolt 번개 간격(초), css는 인물에 드리우는 빛 */
export const MOODS = [
  { amb: .74, tone: [1, 1, 1], glow: [1.25, .86, .52], wet: 1, mist: 1, bolt: 13, css: ["#ffd9a0", "#ff9d4a80", .8, "#0d0a1200"] }, // 비 오는 저녁, 촛불
  { amb: .66, tone: [.62, .82, 1.28], glow: [1.1, .92, .72], wet: 0, mist: .7, bolt: 0, css: ["#fff0d6", "#7fa6e080", .76, "#1c3a7a4d"] }, // 갠 밤의 달빛
  { amb: .7, tone: [1.24, .8, .58], glow: [1.55, .66, .26], wet: .3, mist: .5, bolt: 0, css: ["#ffb469", "#ff5a1f80", .8, "#7a1f0a3d"] }, // 난롯불
  { amb: .5, tone: [.74, .86, 1.04], glow: [1.12, .84, .6], wet: 2.4, mist: 1, bolt: 5, css: ["#ffe2b8", "#8a9cc080", .68, "#14244a47"] }, // 폭풍
  { amb: 1, tone: [.94, 1.04, .9], glow: [.75, .72, .56], wet: 0, mist: 2.6, bolt: 0, css: ["#f3f6d8", "#b6c89a66", .9, "#5c7a4a30"] }, // 안개 낀 새벽
  { amb: .3, tone: [.86, .7, .86], glow: [1.9, 1.2, .62], wet: .8, mist: .6, bolt: 16, css: ["#ffd392", "#c0603080", .56, "#1a07224d"] }, // 불 꺼진 밤, 등불 하나
];
/** 그릴 수 없는 기기에서는 null. 그때는 뒤에 깔린 그림이 그대로 보인다 */
export function makeLight(canvas, src) {
  const g = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" }); if (!g) return null;
  const sh = (type, code) => { const s = g.createShader(type); g.shaderSource(s, code); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; }, p = g.createProgram();
  try { g.attachShader(p, sh(g.VERTEX_SHADER, VERT)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); } catch (e) { console.warn("빛 셰이더를 쓰지 못합니다.", e); return null; }
  g.useProgram(p); g.bindVertexArray(g.createVertexArray()); const at = {}, u = (n) => (at[n] ??= g.getUniformLocation(p, n)), tex = {}, wait = {};
  const load = (name) => (wait[name] ??= new Promise((ok) => { const i = new Image(); i.onerror = () => ok(false); i.onload = () => { const x = tex[name] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.MIRRORED_REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.MIRRORED_REPEAT); ok(true); }; i.src = src(name); }));
  let a = null, b = null, focA = .5, focB = .5, fade = 1, scale = Math.min(devicePixelRatio || 1, 1.5), n = 0, spent = 0, lost = false, ask = 0; const cur = { amb: .74, wet: 1, mist: 1, tone: [1, 1, 1], glow: [1.25, .86, .52] };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; canvas.hidden = true; });
  const size = () => { canvas.width = Math.max(1, canvas.clientWidth * scale); canvas.height = Math.max(1, canvas.clientHeight * scale); g.viewport(0, 0, canvas.width, canvas.height); };
  return {
    size, load,
    async show(name, foc = .5, still = false) { const mine = ++ask; if (!(await load(name)) || mine !== ask) return; // 늦게 받은 그림이 새 장면을 덮지 않게
      if (b) { a = b; focA = focB; } b = name; focB = foc; fade = a && !still ? 0 : 1; a ??= b; },
    draw(dt, s) {
      const m = s.mood ?? MOODS[0], e = Math.min(1, dt * 1.6), near = (x, y) => x + (y - x) * e; for (const q of ["amb", "wet", "mist"]) cur[q] = near(cur[q], m[q]); for (const q of ["tone", "glow"]) cur[q] = cur[q].map((x, i) => near(x, m[q][i]));
      if (lost || !b) return; spent += dt; if (++n === 50) { if (spent / n > .03 && scale > .55) { scale *= .75; size(); } n = spent = 0; } // 느린 기기에서는 해상도를 낮춘다
      fade = Math.min(1, fade + dt / 1.1); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex[a]); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, tex[b]); g.uniform1i(u("A"), 0); g.uniform1i(u("B"), 1);
      for (const [k, x] of Object.entries({ fade: fade * fade * (3 - 2 * fade), t: s.t, flick: s.flick, bolt: s.bolt, hush: s.hush, open: s.open, asp: canvas.width / canvas.height, focA, focB, amb: cur.amb, wet: cur.wet, mist: cur.mist, candle: b === "title" ? 1 : 0 })) g.uniform1f(u(k), x);
      g.uniform3f(u("tone"), ...cur.tone); g.uniform3f(u("glow"), ...cur.glow); g.uniform2f(u("lamp"), s.lamp[0], s.lamp[1]); g.uniform2f(u("par"), s.par[0], s.par[1]); g.uniform2f(u("res"), canvas.width, canvas.height); g.drawArrays(g.TRIANGLES, 0, 3);
    },
    stop() { g.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
