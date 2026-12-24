/*!
 * Scroll-ball — extracted from https://meodai.color.pizza/ (David Aerne)
 * Original WebGL2 ball / rolling physics / easing / trail renderer, decoupled
 * from the source site's HTML, settings UI, reel videos and poline library.
 * No Three.js, no external dependencies. Requires WebGL2.
 */
(function (global) {
  'use strict';
  function createScrollBall(options = {}) {
    const opts = Object.assign({
      container: document.body,
      accentColor: '',            // default: read --color-accent / --color-underline
      paperColor: '#f7f7f7',      // fallback when body background is transparent
      spotlight: false,
      shading: false,
      shadow: false,
      initials: 'DA',             // stamped letters; false to disable
      stamp: 'face',              // 'face' | 'elastiq' | 'parrot' | 'hole'
      stamps: {
        face: './assets/portrait.svg',
        elastiq: './assets/elastiq.svg',
        parrot: './assets/parrot.svg',
      },
      tennis: true,               // Demo: tennis ball surface (seam shader)
      size: 25,                   // original 0..50 stamp/band size parameter
      color: 'theme',             // 'theme' | 'custom' | 'pokeball' | 'poline' | 'gradient' | 'cycle'
      custom: '#0000ee',
      bands: { poline: [], gradient: [] }, // hex or [r,g,b] linear arrays
      diameter: null,             // ball diameter in px (default CSS: 3rem)
      highlightSelector: null,    // e.g. '.highlight' for hover snap
      runoutSelector: null,       // e.g. '.runout' for tail scroll-runout easing
      runoutHeight: 0,
      rightX: null,               // desktop target x in px
      startY: null,               // initial target y in viewport px
      path: null,                 // (ctx) => [x, y] overrides default path
      trail: true,
      followLight: true,
      maxDpr: 2,
      spring: 70,
      damping: 11,
      overscrollThrow: true,      // wheel/touch throw at the bottom of the page
      interactive: true,          // click handle to grab / throw the ball
      mobileQuery: '(max-width: 33.75em)',
    }, options);

var nt = matchMedia(`(prefers-reduced-motion: no-preference)`),
  rt = matchMedia(`(hover: hover) and (pointer: fine)`),
  it = matchMedia(opts.mobileQuery || `(max-width: 33.75em)`),
  at = matchMedia(`(prefers-color-scheme: dark)`),
  ot = opts.spring,
  st = opts.damping,
  ct = 8e3,
  lt = 2600,
  ut = 760,
  dt = 0.4,
  ft = 0.2,
  pt = 0.8,
  mt = 0.1,
  ht = 1523 / 2e3,
  gt = 4,
  _t = 3,
  vt = 1 - Math.log(2) / Math.log(_t),
  yt = 20,
  y = 256,
  bt = 8,
  xt = { ...opts.stamps },
  St = 0.6,
  Ct = [1, 1, 1],
  wt = [0, 0, 0],
  Tt = `#ff4100`,
  Et = 0.07,
  Dt = 0.035,
  Ot = 2e3,
  kt = 2400,
  At = 0.9,
  jt = 2500,
  Mt = 1.6,
  Nt = jn([-0.45, -0.55, -0.7]),
  Pt = 240,
  b = document.createElement(`canvas`),
  x = document.createElement(`canvas`),
  S = document.createElement(`div`),
  C = document.createElement(`button`),
  Ft = document.createElement(`div`),
  layer = document.createElement(`div`),
  container = opts.container || document.body,
  listeners = [],
  destroyed = false;
((b.className = `ball__trail`),
  (x.className = `ball__sphere`),
  (S.className = `ball__shadow`),
  (C.className = `ball__handle`),
  (C.type = `button`),
  C.setAttribute(`aria-label`, `Play with the ball`),
  b.setAttribute(`aria-hidden`, `true`),
  x.setAttribute(`aria-hidden`, `true`),
  S.setAttribute(`aria-hidden`, `true`),
  (Ft.className = `ball__dock`),
  Ft.setAttribute(`aria-hidden`, `true`),
  (layer.className = `ball__layer`),
  layer.setAttribute(`aria-hidden`, `true`),
  opts.diameter != null &&
    container.style.setProperty(`--ball-size`, `${opts.diameter}px`));
var It = x.getContext(`webgl2`, { preserveDrawingBuffer: !0, antialias: !1 }),
  Lt = opts.trail ? b.getContext(`webgl2`, { antialias: !1 }) : null,
  w = (e) => e.toFixed(6),
  Rt = `
  uniform vec2 view;
  uniform float scroll;
  vec4 toClip(vec2 at) {
    return vec4(at.x / view.x * 2.0 - 1.0, 1.0 - (at.y - scroll) / view.y * 2.0, 0.0, 1.0);
  }`,
  zt = `
  uniform float span;
  uniform float shrink;
  uniform bool stamped;
  uniform sampler2D label;
  float crown() {
    return sqrt(1.0 - span * span);
  }
  float letter(vec3 body) {
    if (!stamped || span <= 0.0 || body.z <= crown()) return 0.0;
    vec2 uv = vec2(body.x, -body.y) / span;
    if (abs(uv.x) >= 1.0 || abs(uv.y) >= 1.0) return 0.0;
    return texture(label, (uv + 1.0) / 2.0).a;
  }
  uniform sampler2D initials;
  uniform bool lettered;
  float initial(vec3 body) {
    if (!lettered || body.z >= 0.0) return 0.0;
    vec2 uv = body.xy * shrink / ${w(St)};
    if (abs(uv.x) >= 1.0 || abs(uv.y) >= 1.0) return 0.0;
    return texture(initials, (uv + 1.0) / 2.0).a;
  }`,
  Bt = `#version 300 es
  in vec2 corner;
  out vec2 p;
  void main() {
    p = vec2(corner.x, -corner.y);
    gl_Position = vec4(corner, 0.0, 1.0);
  }`,
  Vt = `#version 300 es
  precision highp float;
  in vec2 p;
  out vec4 color;
  uniform mat3 orient;
  uniform vec3 paint;
  uniform vec3 bands[${bt}];
  uniform int count;
  uniform bool blended;
  uniform bool poke;
  uniform vec3 paper;
  uniform vec3 mark;
  uniform float extent;
  uniform vec3 lamp;
  uniform float spotlight;
  uniform float shading;
  uniform bool tennis;
  ${zt}
  vec3 toGamma(vec3 v) {
    v = clamp(v, 0.0, 1.0);
    return mix(v * 12.92, 1.055 * pow(v, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, v));
  }
  void main() {
    float d = dot(p, p);
    if (d >= 1.0) discard;
    vec3 n = vec3(p, -sqrt(1.0 - d));
    vec3 body = orient * n;
    float t = acos(clamp(-body.z, -1.0, 1.0)) / ${w(Math.PI)};
    float rim = span > 0.0 ? acos(-crown()) / ${w(Math.PI)} : 1.0;
    vec3 tint = paint;
    if (count > 1 && blended) {
      float f = clamp(t / rim, 0.0, 1.0) * float(count - 1);
      int i = min(int(f), count - 2);
      tint = mix(bands[i], bands[i + 1], f - float(i));
    } else if (count > 0) {
      float f = t / rim * float(count);
      int i = min(int(f), count - 1);
      float edge = smoothstep(1.0 - fwidth(f), 1.0, fract(f));
      tint = mix(bands[i], bands[min(i + 1, count - 1)], edge);
    }
    if (poke) {
      float seam = fwidth(body.y);
      tint = mix(vec3(1.0), paint, smoothstep(-seam, seam, body.y));
      tint = mix(tint, vec3(0.0), 1.0 - smoothstep(${w(Et)} - seam, ${w(Et)} + seam, abs(body.y)));
    }
    if (span > 0.0) {
      if (poke) tint = mix(tint, vec3(0.0), smoothstep(rim - ${w(Dt)} - 0.005, rim - ${w(Dt)}, t));
      tint = mix(tint, poke && stamped ? vec3(1.0) : paper, smoothstep(rim - 0.005, rim, t));
    }
    tint = mix(tint, mark, letter(body));
    tint = mix(tint, vec3(1.0), initial(body));
    if (tennis) {
      // classic tennis-ball seam: single closed spherical curve splitting the
      // sphere into two congruent halves; latitude = A * sin(2 * longitude)
      float lon = atan(body.y, body.x);
      float lat = asin(clamp(body.z, -1.0, 1.0));
      float field = lat - 1.02 * sin(2.0 * lon);
      float aa = fwidth(field);
      float seam = 1.0 - smoothstep(0.044 - aa, 0.044 + aa, abs(field));
      float groove = (1.0 - smoothstep(0.044 + aa, 0.18 + aa, abs(field))) * (1.0 - seam);
      // Object-space fuzzy cells follow the original rolling orientation.
      vec3 grain = body * 49.0;
      vec3 cell = floor(grain);
      vec3 f = fract(grain) - 0.5;
      float rand = fract(sin(dot(cell, vec3(17.23, 63.49, 91.57))) * 43758.5453);
      float nap = sin(dot(grain, vec3(2.7, 6.1, 1.9)) + 7.0 * rand) * 0.5 + 0.5;
      float fiber = exp(-11.0 * abs(f.x + 0.34 * f.y + 0.17 * f.z)) * (0.42 + 0.58 * nap);
      float detail = 1.0 - smoothstep(0.6, 2.1, length(fwidth(grain)));
      vec3 fine = body * 137.0;
      float fleck = fract(sin(dot(floor(fine), vec3(41.7, 27.3, 13.9))) * 3571.37);
      float fuzz = detail * smoothstep(0.55, 1.0, fleck) * (0.5 + 0.5 * nap);
      float tone = clamp(0.46 + detail * (0.44 * rand + 0.24 * fiber - 0.3), 0.0, 1.0);
      vec3 felt = mix(vec3(0.2, 0.27, 0.018), vec3(0.7, 0.77, 0.1), tone);
      felt += vec3(0.16, 0.17, 0.05) * fuzz;
      float worn = 0.5 + 0.5 * sin(dot(body, vec3(14.0, 5.1, 9.0)) + 0.8 * sin(body.x * 29.0));
      felt *= 0.88 + 0.14 * worn;
      felt *= 1.0 - 0.22 * groove;
      vec3 seamCol = vec3(0.9, 0.87, 0.73) * (0.92 + 0.08 * (detail * rand + (1.0 - detail) * 0.6));
      tint = mix(felt, seamCol, seam);
    }
    float light, glow;
    if (tennis) {
      float wrap = max(0.0, (dot(n, lamp) + 0.42) / 1.42);
      float rim = sqrt(d);
      vec3 halfDir = normalize(lamp + vec3(0.0, 0.0, -1.0));
      float sheen = pow(max(0.0, dot(n, halfDir)), 20.0);
      float fuzzRim = pow(1.0 + n.z, 2.4);
      light = mix(1.0, (0.36 + 0.9 * wrap) * (1.0 - 0.3 * rim * rim), shading);
      glow = (sheen * 0.22 + fuzzRim * 0.15 + pow(max(0.0, dot(n, lamp)), 3.0) * 0.05) * shading;
    } else {
      light = mix(1.0, 0.4 + 0.75 * max(0.0, dot(n, lamp)), shading);
      glow =
        pow(max(0.0, dot(n, normalize(lamp - vec3(0.0, 0.0, 1.0)))), 12.0) * 0.15 * spotlight +
        pow(1.0 + n.z, 3.0) * 0.15 * shading;
    }
    float alpha = min(1.0, (1.0 - sqrt(d)) * extent * 1.5);
    color = vec4(toGamma(min(tint * light + glow, 1.0)) * alpha, alpha);
  }`,
  Ht = `#version 300 es
  in vec2 corner;
  in vec2 center;
  in float size;
  in vec2 facing;
  in float cut;
  in vec3 tint;
  uniform float ratio;
  out vec2 local;
  flat out float vSize;
  flat out vec2 vFacing;
  flat out float vCut;
  flat out vec3 vTint;
  ${Rt}
  void main() {
    local = corner * (size + 1.0 / ratio);
    vSize = size;
    vFacing = facing;
    vCut = cut;
    vTint = tint;
    gl_Position = toClip(center + local);
  }`,
  Ut = `#version 300 es
  precision highp float;
  in vec2 local;
  flat in float vSize;
  flat in vec2 vFacing;
  flat in float vCut;
  flat in vec3 vTint;
  out vec4 color;
  uniform float ratio;
  void main() {
    float a = clamp((vSize - length(local)) * ratio + 0.5, 0.0, 1.0) *
      clamp((dot(local, vFacing) - vCut) * ratio + 0.5, 0.0, 1.0);
    if (a <= 0.0) discard;
    color = vec4(vTint * a, a);
  }`,
  Wt = `#version 300 es
  in vec2 corner;
  uniform vec4 rect;
  out vec2 uv;
  ${Rt}
  void main() {
    uv = corner * 0.5 + 0.5;
    gl_Position = toClip(rect.xy + corner * rect.zw * 0.5);
  }`,
  Gt = `#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 color;
  uniform sampler2D sprite;
  uniform float alpha;
  void main() {
    color = texture(sprite, uv) * alpha;
  }`,
  Kt = `#version 300 es
  in vec2 corner;
  in vec2 center;
  in vec2 direction;
  in float along;
  in float fade;
  in vec3 axisX;
  in vec3 axisY;
  in vec3 axisZ;
  in vec3 tint;
  uniform float across;
  out vec2 ground;
  flat out float vFade;
  flat out vec3 vX;
  flat out vec3 vY;
  flat out vec3 vZ;
  flat out vec3 vTint;
  ${Rt}
  void main() {
    ground = direction * corner.x * along + vec2(-direction.y, direction.x) * corner.y * across;
    vFade = fade;
    vTint = tint;
    vX = axisX;
    vY = axisY;
    vZ = axisZ;
    gl_Position = toClip(center + ground);
  }`,
  qt = `#version 300 es
  precision highp float;
  in vec2 ground;
  flat in float vFade;
  flat in vec3 vX;
  flat in vec3 vY;
  flat in vec3 vZ;
  flat in vec3 vTint;
  out vec4 color;
  uniform float radius;
  uniform bool cut;
  ${zt}
  void main() {
    vec2 at = ground / radius;
    vec3 body = normalize(vX * at.x + vY * at.y + vZ);
    float a = (cut ? initial(body) : letter(body)) * vFade;
    if (a <= 0.0) discard;
    color = vec4(vTint * a, a);
  }`,
  T = 0,
  E = 0,
  D = 1,
  O = 1,
  Jt = {},
  Yt = null,
  Xt = [0, 0, 1],
  Zt = [0, 0, 1],
  Qt = 0,
  $t = { poline: toBands(opts.bands?.poline), gradient: toBands(opts.bands?.gradient) },
  en = null,
  k = null,
  A = {
    spotlight: !!opts.spotlight,
    shading: !!opts.shading,
    shadow: !!opts.shadow,
    initials: opts.initials !== false,
    stamp: opts.stamp ?? `face`,
    tennis: !!opts.tennis,
    size: opts.size ?? 25,
    color: opts.color ?? `theme`,
    custom: opts.custom ?? `#0000ee`,
  },
  tn = [0, 0, 0],
  nn = [1, 1, 1],
  rn = [0, 0, 0],
  an = [0, 0, 0],
  j = null,
  M = null,
  on = 0,
  N = 0,
  sn = 0,
  P = 0,
  cn = 0,
  ln = 0,
  F = null,
  I = null,
  un = 9,
  dn = 18,
  fn = new Float32Array(un * 4096),
  pn = new Float32Array(dn * 1024),
  L = null,
  R = [0, 0],
  z = 0,
  mn = 0,
  hn = [0, 0, 0],
  B = null,
  V = !0,
  gn = !1,
  _n = null,
  vn = null,
  H = Nt,
  U = [0, 0, 0, 1],
  W = [],
  G = [],
  yn = [],
  bn = 0,
  K = null,
  xn = null,
  Sn = 0,
  Cn = 0,
  q = 0,
  J = 0,
  wn = 0,
  Tn = null,
  En = 0,
  Y = 0,
  X = null,
  Dn = !1,
  On = !1,
  kn = !1,
  An = 0;
function jn([e, t, n]) {
  let r = Math.hypot(e, t, n);
  return [e / r, t / r, n / r];
}
function Mn(e) {
  return e <= 0.04045 ? e / 12.92 : ((e + 0.055) / 1.055) ** 2.4;
}
function Nn(e) {
  return ((e = Math.min(Math.max(e, 0), 1)), e <= 0.0031308 ? e * 12.92 : 1.055 * e ** (1 / 2.4) - 0.055);
}
function Pn(e) {
  let t = document.createElement(`i`);
  ((t.style.color = e), document.body.append(t));
  let n = getComputedStyle(t)
    .color.match(/[\d.]+/g)
    .slice(0, 3)
    .map(Number);
  return (t.remove(), n.map((e) => Mn(e / 255)));
}
function Fn(e) {
  return Object.fromEntries(Object.keys(xt).map((t) => [t, Z(e, Jt[t])]));
}
async function In(e) {
  if (!xt[e] || destroyed) return;
  try {
    let t = new Image(y, y);
    ((t.src = xt[e]), await t.decode());
    let n = document.createElement(`canvas`);
    n.width = n.height = y;
    let r = n.getContext(`2d`);
    (r.beginPath(),
      r.arc(y / 2, y / 2, y / 2, 0, Math.PI * 2),
      r.clip(),
      r.drawImage(t, 0, 0, y, y),
      (Jt[e] = n),
      (F.labels[e] = Z(It, n, F.labels[e])),
      (I && (I.labels[e] = Z(Lt, n, I.labels[e]))),
      (j = null),
      $());
  } catch (_) {}
}
async function Ln() {
  if (!A.initials || destroyed) return;
  let text = String(opts.initials ?? `DA`);
  let e = getComputedStyle(document.body).fontFamily,
    t = y * 0.6;
  await document.fonts?.load?.(`${t}px ${e}`, text);
  if (destroyed) return;
  let n = document.createElement(`canvas`);
  n.width = n.height = y;
  let r = n.getContext(`2d`);
  ((r.font = `${t}px ${e}`), (r.textAlign = `center`));
  let { actualBoundingBoxAscent: i } = r.measureText(text);
  (r.fillText(text, y / 2, (y + i) / 2),
    (Yt = n),
    (F.initials = Z(It, Yt, F.initials)),
    (I && (I.initials = Z(Lt, Yt, I.initials))),
    (j = null),
    $());
}
function Rn() {
  let bg = getComputedStyle(document.body).backgroundColor;
  if (!bg || bg === `rgba(0, 0, 0, 0)` || bg === `transparent`) bg = opts.paperColor || `#f7f7f7`;
  let accent =
    opts.accentColor ||
    getComputedStyle(document.documentElement)
      .getPropertyValue(at.matches ? `--color-underline` : `--color-accent`)
      .trim() ||
    `#00e`;
  ((nn = Pn(bg)), (Zt = Pn(accent)), (Xt = zn()), Jn(), (j = null));
}
function zn() {
  let { color: e, custom: t } = A;
  return e === `theme` || e === `cycle`
    ? Zt
    : e === `pokeball`
      ? Pn(Tt)
      : e in $t
        ? (Bn()[0] ?? Zt)
        : Pn(e === `custom` ? t : e);
}
function Bn() {
  return $t[A.color] ?? [];
}
function Hn() {
  if (A.color === `pokeball`) return Un();
  let e = Math.acos(Math.min(Math.max(er(U, [0, 0, -1])[2], -1), 1)) / Math.PI,
    t = Math.acos(ar()) / Math.PI,
    n = Bn(),
    r = n.length;
  if (A.color === `gradient`) {
    let i = Math.min(Math.max((e / t) * (r - 1), 0), r - 1),
      a = Math.min(Math.floor(i), r - 2);
    return n[a].map((e, t) => e + (n[a + 1][t] - e) * (i - a));
  }
  return n[Math.max(Math.min(Math.floor((e / t) * r), r - 1), 0)];
}
function Un() {
  let [, e, t] = er(tr(U), [0, 0, 1]),
    n = Math.acos(Math.min(Math.max(-t, -1), 1)) / Math.PI,
    r = Math.acos(ar()) / Math.PI;
  return ir() > 0 && n > r
    ? A.stamp === `hole`
      ? nn
      : Ct
    : (ir() > 0 && n > r - Dt) || Math.abs(e) < Et
      ? wt
      : e > 0
        ? tn
        : Ct;
}
function Wn([e, t, n]) {
  let r = Math.cbrt(0.4122214708 * e + 0.5363325363 * t + 0.0514459929 * n),
    i = Math.cbrt(0.2119034982 * e + 0.6806995451 * t + 0.1073969566 * n),
    a = Math.cbrt(0.0883024619 * e + 0.2817188376 * t + 0.6299787005 * n);
  return [
    0.2104542553 * r + 0.793617785 * i - 0.0040720468 * a,
    1.9779984951 * r - 2.428592205 * i + 0.4505937099 * a,
    0.0259040371 * r + 0.7827717662 * i - 0.808675766 * a,
  ];
}
function Gn([e, t, n]) {
  let r = (e + 0.3963377774 * t + 0.2158037573 * n) ** 3,
    i = (e - 0.1055613458 * t - 0.0638541728 * n) ** 3,
    a = (e - 0.0894841775 * t - 1.291485548 * n) ** 3;
  return [
    4.0767416621 * r - 3.3077115913 * i + 0.2309699292 * a,
    -1.2684380046 * r + 2.6097574011 * i - 0.3413193965 * a,
    -0.0041960863 * r - 0.7034186147 * i + 1.707614701 * a,
  ];
}
function Kn(e) {
  if (e <= 0 || A.color !== `cycle`) return;
  Qt += e * 0.0015;
  let [t, n, r] = Wn(Zt),
    i = Math.min(t + 0.15, 0.9),
    a = Math.atan2(r, n) + Qt,
    o = Math.hypot(n, r),
    s = Gn([i, o * Math.cos(a), o * Math.sin(a)]);
  for (; s.some((e) => e < 0 || e > 1) && o > 0.001;) ((o *= 0.95), (s = Gn([i, o * Math.cos(a), o * Math.sin(a)])));
  ((Xt = s.map((e) => Math.min(Math.max(e, 0), 1))), Jn());
}
function qn() {
  let e = ([e, t, n]) => 0.2126 * e + 0.7152 * t + 0.0722 * n;
  return Bn().reduce((t, n) => (e(n) < e(t) ? n : t));
}
function Jn() {
  ((tn = Xt), (an = tn.map(Nn)), (rn = A.color === `pokeball` ? wt : A.color in $t ? qn() : at.matches ? Ct : tn));
}
function Yn(e, t, n, r) {
  let i = e.createProgram();
  for (let [r, a] of [
    [e.VERTEX_SHADER, t],
    [e.FRAGMENT_SHADER, n],
  ]) {
    let t = e.createShader(r);
    if ((e.shaderSource(t, a), e.compileShader(t), !e.getShaderParameter(t, e.COMPILE_STATUS)))
      throw Error(e.getShaderInfoLog(t));
    e.attachShader(i, t);
  }
  if ((e.linkProgram(i), !e.getProgramParameter(i, e.LINK_STATUS))) throw Error(e.getProgramInfoLog(i));
  return { program: i, uniforms: Object.fromEntries(r.map((t) => [t, e.getUniformLocation(i, t)])) };
}
function Xn(e, t, n, r, i) {
  let a = r.reduce((e, [, t]) => e + t, 0) * 4;
  e.bindBuffer(e.ARRAY_BUFFER, n);
  let o = 0;
  for (let [n, s] of r) {
    let r = e.getAttribLocation(t, n);
    (r >= 0 &&
      (e.enableVertexAttribArray(r), e.vertexAttribPointer(r, s, e.FLOAT, !1, a, o), e.vertexAttribDivisor(r, i)),
      (o += s * 4));
  }
}
function Zn(e, { program: t, uniforms: n }, r = null) {
  let i = e.createVertexArray();
  e.bindVertexArray(i);
  let a = e.createBuffer();
  (e.bindBuffer(e.ARRAY_BUFFER, a),
    e.bufferData(e.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), e.STATIC_DRAW),
    Xn(e, t, a, [[`corner`, 2]], 0));
  let o = r && e.createBuffer();
  return (r && Xn(e, t, o, r, 1), e.bindVertexArray(null), { program: t, uniforms: n, vao: i, instances: o });
}
function Z(e, t, n = null) {
  n && e.deleteTexture(n);
  let r = e.createTexture();
  return (
    e.bindTexture(e.TEXTURE_2D, r),
    e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !0),
    e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MIN_FILTER, e.LINEAR),
    e.texParameteri(e.TEXTURE_2D, e.TEXTURE_MAG_FILTER, e.LINEAR),
    e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_S, e.CLAMP_TO_EDGE),
    e.texParameteri(e.TEXTURE_2D, e.TEXTURE_WRAP_T, e.CLAMP_TO_EDGE),
    t
      ? e.texImage2D(e.TEXTURE_2D, 0, e.RGBA, e.RGBA, e.UNSIGNED_BYTE, t)
      : e.texImage2D(e.TEXTURE_2D, 0, e.RGBA, 1, 1, 0, e.RGBA, e.UNSIGNED_BYTE, new Uint8Array(4)),
    r
  );
}
function Qn() {
  let e = It;
  ((F = {
    ...Zn(
      e,
      Yn(e, Bt, Vt, [
        `orient`,
        `paint`,
        `bands`,
        `count`,
        `blended`,
        `poke`,
        `paper`,
        `mark`,
        `extent`,
        `lamp`,
        `spotlight`,
        `shading`,
        `tennis`,
        `span`,
        `shrink`,
        `stamped`,
        `lettered`,
        `label`,
        `initials`,
      ]),
    ),
    labels: Fn(e),
    initials: Z(e, Yt),
  }),
    (j = null));
}
function $n() {
  let e = Lt;
  (e.enable(e.BLEND),
    e.blendFunc(e.ONE, e.ONE_MINUS_SRC_ALPHA),
    (I = {
      strokes: Zn(e, Yn(e, Ht, Ut, [`view`, `scroll`, `ratio`]), [
        [`center`, 2],
        [`size`, 1],
        [`facing`, 2],
        [`cut`, 1],
        [`tint`, 3],
      ]),
      sprites: Zn(e, Yn(e, Wt, Gt, [`view`, `scroll`, `rect`, `sprite`, `alpha`])),
      prints: Zn(
        e,
        Yn(e, Kt, qt, [
          `view`,
          `scroll`,
          `across`,
          `radius`,
          `span`,
          `shrink`,
          `stamped`,
          `lettered`,
          `label`,
          `initials`,
          `cut`,
        ]),
        [
          [`center`, 2],
          [`direction`, 2],
          [`along`, 1],
          [`fade`, 1],
          [`axisX`, 3],
          [`axisY`, 3],
          [`axisZ`, 3],
          [`tint`, 3],
        ],
      ),
      labels: Fn(e),
      initials: Z(e, Yt),
    }),
    (G = G.filter((e) => !e.texture)));
}
function er([e, t, n, r], [i, a, o]) {
  let s = 2 * (t * o - n * a),
    c = 2 * (n * i - e * o),
    l = 2 * (e * a - t * i);
  return [i + r * s + t * l - n * c, a + r * c + n * s - e * l, o + r * l + e * c - t * s];
}
function tr([e, t, n, r]) {
  return [-e, -t, -n, r];
}
function nr(e, [t, n, r], i) {
  let a = Math.hypot(t, n, r) * i;
  if (a < 1e-6) return e;
  let o = Math.sin(a / 2) / (a / i),
    [s, c, l, u] = [t * o, n * o, r * o, Math.cos(a / 2)],
    [d, f, p, m] = e,
    ee = [
      u * d + s * m + c * p - l * f,
      u * f - s * p + c * m + l * d,
      u * p + s * f - c * d + l * m,
      u * m - s * d - c * f - l * p,
    ],
    te = Math.hypot(...ee);
  return ee.map((e) => e / te);
}
function rr() {
  return D ** vt;
}
function ir() {
  let e = 1 - A.size / 50;
  return Math.sqrt(1 - e * e) / rr();
}
function ar() {
  return -Math.sqrt(1 - ir() ** 2);
}
function or(e, t, n) {
  (e.uniform1f(n.span, ir()),
    e.uniform1f(n.shrink, rr()),
    e.uniform1i(n.stamped, A.stamp === `hole` ? 0 : 1),
    e.uniform1i(n.lettered, +!!A.initials),
    e.activeTexture(e.TEXTURE0),
    e.bindTexture(e.TEXTURE_2D, t.labels[A.stamp] ?? t.labels.face),
    e.uniform1i(n.label, 0));
}
function sr() {
  return er(U, [0, 0, -1])[2] > ar() - 0.3;
}
function cr(e, t, n, r, i) {
  let a = Array.from({ length: n }, () => {
      let n = e + (Math.random() - 0.5) * t,
        i = T * 0.5 + E * Math.random() * r,
        a = E * (0.03 + Math.random() ** 2 * 0.14),
        o = Math.random() < 0.25;
      return {
        x: Math.cos(n) * i,
        y: Math.sin(n) * i,
        angle: n,
        size: a,
        stretch: o ? E * (0.3 + Math.random() * 0.6) : a * (1 + Math.random() * 1.5),
        bend: (Math.random() - 0.5) * E * 0.6,
        flick: o,
      };
    }),
    o = Math.max(...a.map((e) => Math.hypot(e.x, e.y) + e.stretch)) + T,
    s = document.createElement(`canvas`);
  s.width = s.height = Math.ceil(o * 2 * O);
  let c = s.getContext(`2d`);
  (c.setTransform(O, 0, 0, O, o * O, o * O),
    (c.fillStyle = c.strokeStyle = `rgb(${an.map((e) => Math.round(e * 255)).join(` `)})`),
    (c.lineCap = `round`));
  for (let e of a) lr(c, e);
  G.push({ x: L[0], y: L[1], texture: Z(Lt, s), size: o * 2, time: i });
}
function lr(e, { x: t, y: n, angle: r, size: i, stretch: a, bend: o, flick: s }) {
  if ((e.beginPath(), s)) {
    let s = Math.cos(r),
      c = Math.sin(r);
    ((e.lineWidth = i),
      e.moveTo(t, n),
      e.quadraticCurveTo(t + s * a * 0.5 - c * o, n + c * a * 0.5 + s * o, t + s * a, n + c * a),
      e.stroke());
  } else (e.ellipse(t, n, a, i, r, 0, Math.PI * 2), e.fill());
}
function fr() {
  ((O = Math.min(devicePixelRatio || 1, opts.maxDpr)),
    (E = x.offsetWidth / 2),
    (T = E * D),
    (sn = Math.max(document.body.offsetHeight, innerHeight)),
    (P = opts.runoutSelector
    ? document.querySelector(opts.runoutSelector)?.offsetHeight ?? 0
    : opts.runoutHeight ?? 0));
  ln = 0;
  let t = document.documentElement.clientWidth,
    n = Math.min(Math.ceil(innerHeight * Mt), sn);
  (opts.trail && (t !== on || n !== N || b.width !== t * O) &&
    ((on = t), (N = n), (b.width = t * O), (b.height = n * O), (b.style.width = `${t}px`), (b.style.height = `${n}px`)),
    (M = null));
  let r = Math.ceil(E * 2 * _t * O);
  x.width !== r && ((x.width = x.height = r), (j = null));
}
function pr(e) {
  return ((e.kept ??= P > 0 && e.y >= sn - P), e.kept && !e.expired);
}
function mr(e) {
  cn = Math.max(cn, L[1]);
  let t = cn - yt * innerHeight;
  for (let n of [W, G, yn]) for (let r of n) r.y >= t || !pr(r) || ((r.expired = !0), (r.time = e));
}
function hr(e, t) {
  return pr(e) ? 1 : 1 - (t - e.time) / ct;
}
function gr() {
  ((D = 1 + 2 * (1 - Math.exp(-Lr() / (innerHeight * 4)))), (T = E * D));
}
function Q() {
  return scrollY + q;
}
function _r() {
  let e = Q(),
    t = Math.max(0, sn - N) + q;
  if (M === null || M > t || e < M || e + innerHeight > M + N) {
    let n = e - (N - innerHeight) / 2;
    M = Math.min(Math.max(n, 0), t);
  }
  b.style.translate = `0 ${M - q}px`;
}
function vr() {
  let e = tr(U);
  return [...er(e, [1, 0, 0]), ...er(e, [0, 1, 0]), ...er(e, [0, 0, 1])];
}
function yr() {
  let e = `${U.join()},${z},${H.join()},${D},${tn.join()},${Bn().join()},${JSON.stringify(A)}`;
  if (e === j || It.isContextLost()) return;
  j = e;
  let t = It,
    { program: n, uniforms: r, vao: i } = F;
  (t.viewport(0, 0, x.width, x.height),
    t.clearColor(0, 0, 0, 0),
    t.clear(t.COLOR_BUFFER_BIT),
    t.useProgram(n),
    t.bindVertexArray(i),
    t.uniformMatrix3fv(r.orient, !1, vr()),
    t.uniform3fv(r.paint, tn));
  let a = Bn().slice(0, bt);
  (t.uniform1i(r.count, a.length),
    t.uniform1i(r.blended, +(A.color === `gradient`)),
    t.uniform1i(r.poke, +(A.color === `pokeball`)),
    a.length && t.uniform3fv(r.bands, a.flat()),
    t.uniform3fv(r.paper, nn),
    t.uniform3fv(r.mark, rn),
    t.uniform1f(r.extent, x.width / 2),
    t.uniform3fv(r.lamp, H),
    t.uniform1f(r.spotlight, +!!A.spotlight),
    t.uniform1f(r.shading, +!!A.shading),
    t.uniform1i(r.tennis, +!!A.tennis),
    or(t, F, r),
    t.activeTexture(t.TEXTURE1),
    t.bindTexture(t.TEXTURE_2D, F.initials),
    t.uniform1i(r.initials, 1),
    t.drawArrays(t.TRIANGLE_STRIP, 0, 4));
}
function br() {
  let e = L[0],
    t = L[1] - Q(),
    n = S.offsetWidth / 2;
  ((x.style.translate = `${e - E}px ${t - E}px`), (x.style.scale = (1 + z / 500) * D));
  let r = Math.min(1.6, Math.hypot(H[0], H[1]) / Math.max(-H[2], 0.01)),
    i = Math.atan2(-H[1], -H[0]),
    a = r * (T * 0.55 + z * 0.7);
  ((S.style.translate = `${e - n + Math.cos(i) * a}px ${t - n + Math.sin(i) * a}px`),
    (S.style.scale = (1 + (z * 0.25) / n) * D),
    (S.style.opacity = 1 / (1 + z / 70)),
    (C.style.translate = `${e - E}px ${t - E}px`),
    (C.style.scale = D));
  let [o, s] = Fr(),
    c = Ft.offsetWidth / 2;
  ((Ft.style.translate = `${o - c}px ${s - c}px`),
    dispatchEvent(new CustomEvent(`ballmove`, { detail: { x: e, y: t } })));
}
function xr(e, t, n, r, [i, a, o], s, c, l) {
  let u = Math.hypot(i, a),
    d = u < 1e-6 ? -Math.sign(o - s) * (1 / 0) : (T * c * (s - o)) / u;
  if (d >= r) return e;
  if (fn.length < (e + 1) * un) {
    let e = new Float32Array(fn.length * 2);
    (e.set(fn), (fn = e));
  }
  let f = d <= -r;
  return (fn.set([t, n, r, f ? 0 : i / u, f ? 0 : a / u, f ? -1e6 : d, ...l], e * un), e + 1);
}
function Sr(e, t) {
  let n = Math.hypot(...t);
  if (!Yt || n < 1) return;
  let r = vr(),
    i = yn.at(-1),
    a = i ? Math.hypot(L[0] - i.x, L[1] - i.y) : 0,
    o = a < T ? a : Math.min(Math.max(1.5, n / 60), 6);
  yn.push({
    x: L[0],
    y: L[1],
    direction: [t[0] / n, t[1] / n],
    along: o / 2 + 0.4,
    orient: r,
    color: (r[8] < 0 ? Ct : rn).map(Nn),
    time: e,
  });
}
function Cr(e, t, n, r) {
  let i = (e, t) => Math.sqrt(Math.hypot(t.x - e.x, t.y - e.y)) || 1e-4,
    a = i(e, t),
    o = a + i(t, n),
    s = o + i(n, r),
    c = (e, t, n, r, i) => e + ((t - e) * (i - n)) / (r - n),
    l = (e, t, n, r, i) => {
      let l = c(e, t, 0, a, i),
        u = c(t, n, a, o, i),
        d = c(n, r, o, s, i);
      return c(c(l, u, 0, o, i), c(u, d, a, s, i), a, o, i);
    };
  return (i) => {
    let s = a + (o - a) * i;
    return [l(e.x, t.x, n.x, r.x, s), l(e.y, t.y, n.y, r.y, s)];
  };
}
function wr(e) {
  let t = Lt;
  if (t.isContextLost()) return;
  (_r(), t.viewport(0, 0, b.width, b.height), t.clearColor(0, 0, 0, 0), t.clear(t.COLOR_BUFFER_BIT));
  let n = M - T * 2,
    r = M + N + T * 2,
    i = 0;
  for (let t = 0; t < W.length; t++) {
    let a = W[t - 1],
      o = W[t],
      s = a && !o.gap ? a : o;
    if (Math.max(s.y, o.y) < n || Math.min(s.y, o.y) > r) continue;
    let c = Math.sqrt(hr(o, e)),
      l = Math.max(1.5, Math.min(s.width, o.width) * c * 0.25),
      u = Math.max(1, Math.ceil(Math.hypot(o.x - s.x, o.y - s.y) / l)),
      d = W[t + 1],
      f = Cr((!s.gap && W[t - 2]) || s, s, o, d && !d.gap ? d : o);
    for (let e = 1; e <= u; e++) {
      let t = e / u,
        n = (e, n) => e + (n - e) * t,
        [r, a] = f(t);
      i = xr(
        i,
        r,
        a,
        (n(s.width, o.width) / 2) * c,
        [n(s.pole[0], o.pole[0]), n(s.pole[1], o.pole[1]), n(s.pole[2], o.pole[2])],
        n(s.edge, o.edge),
        c,
        o.color,
      );
    }
  }
  if (i) {
    let { program: e, uniforms: n, vao: r, instances: a } = I.strokes;
    (t.useProgram(e),
      t.bindVertexArray(r),
      t.bindBuffer(t.ARRAY_BUFFER, a),
      t.bufferData(t.ARRAY_BUFFER, fn.subarray(0, i * un), t.STREAM_DRAW),
      t.uniform2f(n.view, on, N),
      t.uniform1f(n.scroll, M),
      t.uniform1f(n.ratio, O),
      t.drawArraysInstanced(t.TRIANGLE_STRIP, 0, 4, i));
  }
  let a = G.filter(({ y: e, size: t }) => e + t / 2 >= n && e - t / 2 <= r);
  if (a.length) {
    let { program: n, uniforms: r, vao: i } = I.sprites;
    (t.useProgram(n),
      t.bindVertexArray(i),
      t.uniform2f(r.view, on, N),
      t.uniform1f(r.scroll, M),
      t.uniform1i(r.sprite, 0),
      t.activeTexture(t.TEXTURE0));
    for (let n of a) {
      let { x: i, y: a, texture: o, size: s } = n;
      (t.bindTexture(t.TEXTURE_2D, o),
        t.uniform4f(r.rect, i, a, s, s),
        t.uniform1f(r.alpha, hr(n, e)),
        t.drawArrays(t.TRIANGLE_STRIP, 0, 4));
    }
  }
  let o = yn.filter(({ y: e }) => e >= n && e <= r);
  if (o.length) {
    (pn.length < o.length * dn && (pn = new Float32Array(o.length * dn * 2)),
      o.forEach((t, n) => {
        let { x: r, y: i, direction: a, along: o, orient: s, color: c } = t;
        pn.set([r, i, ...a, o, hr(t, e), ...s, ...c], n * dn);
      }));
    let { program: n, uniforms: r, vao: i, instances: a } = I.prints;
    (t.useProgram(n),
      t.bindVertexArray(i),
      t.bindBuffer(t.ARRAY_BUFFER, a),
      t.bufferData(t.ARRAY_BUFFER, pn.subarray(0, o.length * dn), t.STREAM_DRAW),
      t.uniform2f(r.view, on, N),
      t.uniform1f(r.scroll, M),
      t.uniform1f(r.across, T * 0.9),
      t.uniform1f(r.radius, T),
      or(t, I, r),
      t.activeTexture(t.TEXTURE1),
      t.bindTexture(t.TEXTURE_2D, I.initials),
      t.uniform1i(r.initials, 1),
      t.uniform1i(r.cut, 0),
      t.drawArraysInstanced(t.TRIANGLE_STRIP, 0, 4, o.length),
      t.blendFunc(t.ZERO, t.ONE_MINUS_SRC_ALPHA),
      t.uniform1i(r.cut, 1),
      t.drawArraysInstanced(t.TRIANGLE_STRIP, 0, 4, o.length),
      t.blendFunc(t.ONE, t.ONE_MINUS_SRC_ALPHA));
  }
}
function Tr(e) {
  let t = Math.min((e - Sn) / 1e3, 1 / 30);
  ((Sn = e), Kr(t));
  let n = J < q;
  ((kn &&= Y > 0), (q = kn || Math.abs(J - q) < 0.5 ? J : q + (J - q) * (1 - Math.exp(-t / 0.12))), gr());
  let r = Q() - Cn;
  Cn = Q();
  let i = V && Math.abs(r) > innerHeight / 2,
    a = V && !i && t > 0 ? r / t : 0;
  (V && (L = [L[0], L[1] + r]), V ? (B = Fr(Nr())) : zr());
  let [o, s] = B ? [B[0], B[1] + Q()] : L,
    c = z === 0;
  if (c) {
    let n = K ? kt * K[0] - At * R[0] : ot * (o - L[0]) - st * R[0],
      r = K ? kt * K[1] - At * R[1] : ot * (s - L[1]) - st * R[1];
    ((R = [R[0] + n * t, R[1] + r * t]), Dr(n, r, e), (hn = [(R[1] + a) / T, -R[0] / T, 0]));
  } else ((mn -= lt * t), (z += mn * t), z <= 0 && kr(e));
  let l = Math.hypot(...R) / jt;
  (l > 1 && (R = R.map((e) => e / l)), (L = [L[0] + R[0] * t, L[1] + R[1] * t]), K && Or(e), (U = nr(U, hn, t)));
  let u = [R[0], R[1] + a],
    d = Math.hypot(...u);
  (z === 0 && Kn(d * t), (A.color in $t || A.color === `pokeball`) && (an = Hn().map(Nn)));
  let f = W.at(-1);
  if (opts.trail && z === 0) {
    let r = i || !c || !f || f.lifted,
      a = n && wn ? d / wn : d,
      o = T * (ft + 0.9000000000000001 * Math.exp(-a / 200));
    r && (bn = T * ft);
    let s = o > bn ? pt : mt;
    bn += (o - bn) * (1 - Math.exp(-t / s));
    let l = bn;
    if (r || Math.hypot(L[0] - f.x, L[1] - f.y) > 1.5) {
      let t = er(U, [0, 0, -1]);
      (W.push({ x: L[0], y: L[1], width: l, pole: t, edge: ar(), gap: r, color: an, time: e }), Sr(e, u));
    } else ((f.width = l), (f.time = e));
  } else f && (f.lifted = !0);
  mr(e);
  let p = !1;
  ((W = W.filter((t) => (hr(t, e) <= 0 ? !(p = !0) : (p && (t.gap = !0), (p = !1), !0)))),
    (G = G.filter((t) => {
      let n = hr(t, e) > 0;
      return (n || Lt.deleteTexture(t.texture), n);
    })),
    (yn = yn.filter((t) => hr(t, e) > 0)));
  let m = Er(t);
  (opts.trail && wr(e),
    yr(),
    br(),
    (An =
      !Y &&
      q === J &&
      m &&
      z === 0 &&
      d < 0.5 &&
      Math.hypot(o - L[0], s - L[1]) < 0.5 &&
      [W, G, yn].every((e) => e.every(pr))
        ? 0
        : requestAnimationFrame(Tr)));
}
function Er(e) {
  let t = vn ? jn([(vn[0] - L[0]) / Pt, (vn[1] - L[1] + Q()) / Pt, -1]) : Nt;
  return Math.hypot(...t.map((e, t) => e - H[t])) < 0.002
    ? ((H = t), !0)
    : ((H = jn(H.map((n, r) => n + (t[r] - n) * (1 - Math.exp(-e / 0.08))))), !1);
}
function Dr(e, t, n) {
  let r = Math.hypot(...R);
  if (!opts.trail || r < 80 || !sr()) return;
  let i = (e * R[0] + t * R[1]) / r,
    a = e - (i * R[0]) / r,
    o = t - (i * R[1]) / r,
    s = Math.hypot(a, o);
  if (s < Ot || Math.random() > (s - Ot) / (Ot * 3)) return;
  let c = Math.atan2(-o, -a),
    l = Math.atan2(R[1], R[0]);
  cr(c + Math.atan2(Math.sin(l - c), Math.cos(l - c)) / 3, 0.9, 1 + Math.floor(Math.random() * 3), 0.5 + r / 700, n);
}
function Or(e) {
  let t = [
    [0, T, innerWidth - T],
    [1, Q() + T, Q() + innerHeight - T],
  ];
  for (let [n, r, i] of t) {
    let t = L[n] < r ? -1 : +(L[n] > i);
    if (!t) continue;
    L[n] = t < 0 ? r : i;
    let a = Math.abs(R[n]);
    ((R[n] = a > 60 ? -R[n] * 0.45 : 0),
      z === 0 &&
        a > 250 &&
        sr() &&
        cr(
          n ? (t > 0 ? Math.PI / 2 : -Math.PI / 2) : t > 0 ? 0 : Math.PI,
          2,
          Math.min(16, Math.round(a / 60)),
          0.3 + a / 900,
          e,
        ));
  }
}
function kr(e) {
  z = 0;
  let t = -mn;
  if (sr() && t > 450) {
    let n = Math.min(28, Math.round(t / 35));
    cr(0, Math.PI * 2, n, 0.4 + t / 450, e);
  }
  ((mn = t * dt > 120 ? t * dt : 0), mn && (z = 0.01));
  let n = [-hn[1] * T, hn[0] * T];
  R = R.map((e, t) => (5 * e + 2 * n[t]) / 7);
}
function Ar(e) {
  V || e.pointerType !== `mouse` || e.button !== 0 || Mr();
}
function jr() {
  let e = Math.hypot(...R),
    t = 1.2 + Math.random() * 0.8,
    n = (Math.random() < 0.5 ? -1 : 1) * (e * 0.6 + mn * 0.4);
  hn = [(R[1] / T) * t, (-R[0] / T) * t, n / T];
}
function Mr(e = 1) {
  !L || z > 0 || ((mn = ut * e), (z = 0.01), jr(), $());
}
function $() {
  An ||= ((Sn = performance.now()), requestAnimationFrame(Tr));
}
function Nr() {
  if (it.matches || !opts.highlightSelector) return null;
  if (rt.matches)
    return _n
      ? document
          .elementsFromPoint(..._n)
          .map((e) => e.closest(opts.highlightSelector))
          .find(Boolean)
      : null;
  let e = document.documentElement.clientHeight / 2;
  return [...document.querySelectorAll(opts.highlightSelector)].find((t) => {
    let { top: n, bottom: r } = t.getBoundingClientRect();
    return n <= e && r > e;
  });
}
function Fr(e = null) {
  if (typeof opts.path === `function`)
    return opts.path({
      E,
      T,
      D,
      scrollY,
      sn,
      P,
      innerWidth,
      innerHeight: document.documentElement.clientHeight,
    });
  let t = E * 2.5,
    n = document.documentElement.clientHeight - T * 2.5,
    r = opts.rightX ?? null,
    i = it.matches ? E * 1.5 : (r ?? document.documentElement.clientWidth - t);
  if (e) {
    let { top: r, bottom: a } = e.getBoundingClientRect();
    return [i, Math.min(Math.max((r + a) / 2, t), n)];
  }
  let a = opts.startY != null ? opts.startY : null,
    o = Math.max(1, sn - P - innerHeight),
    s = Math.min(Math.max(scrollY / o, 0), 1),
    c = a != null ? a : n,
    l = c + (n - c) * s;
  return [Rr(i), l + (innerHeight / 2 - l) * Ir(innerHeight * 8)];
}
function Ir(e = P + innerHeight) {
  let t = Math.min(Lr() / e, 1);
  return t * t * (3 - 2 * t);
}
function Lr() {
  return P ? Math.max(0, scrollY - (sn - P - innerHeight)) + q : 0;
}
function Rr(e) {
  let t = Lr();
  if (!t) return e;
  let n = document.documentElement.clientWidth,
    r = Ir(),
    i = Math.sin(t / 310) * 0.5 + Math.sin(t / 170 + 1.7) * 0.3 + Math.sin(t / 530 + 4.1) * 0.2,
    a = e + (n / 2 - e) * r + i * n * 0.3 * r;
  return Math.min(Math.max(a, T * 1.5), n - T * 1.5);
}
function zr() {
  let [e, t] = Fr(),
    n = Math.hypot(L[0] - e, L[1] - Q() - t);
  (n > T * 3 && (gn = !0), gn && z === 0 && n < T * 0.5 && Br());
}
function Br() {
  ((V = !0), (gn = !1), (K = null), Ft.classList.remove(`ball__dock--visible`), document.body.append(C));
}
function Vr() {
  ((V = !1),
    C.remove(),
    Ft.classList.add(`ball__dock--visible`),
    (B = null),
    typeof window.DeviceOrientationEvent?.requestPermission == `function`
      ? DeviceOrientationEvent.requestPermission()
          .then((e) => e === `granted` && Qr())
          .catch(() => {})
      : Qr(),
    Mr());
}
function Hr(e) {
  e.pointerType === `mouse` &&
    ((vn = [e.clientX, e.clientY]), V ? ((_n = [e.clientX, e.clientY]), $()) : ((B = [e.clientX, e.clientY]), $()));
}
function Ur() {
  return scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
}
function Wr(e) {
  (e > 0 ? (wn = 0) : (wn ||= Math.max(gt, J / (2 * innerHeight))), (J = Math.max(0, J + (e < 0 ? e * wn : e))));
}
function Gr(e, t) {
  return !Ur() || (e <= 0 && !q) ? !1 : (t.cancelable && t.preventDefault(), Wr(e), $(), !0);
}
function Kr(e) {
  Y && (Wr(Y * e), (Y *= Math.exp(-e / 0.5)), (Math.abs(Y) < 20 || (Y < 0 && !J)) && (Y = 0));
}
function qr() {
  let e = performance.now(),
    t = X ? (e - X.time) / 1e3 : 0,
    n = t > 0 && t < 0.1 ? X.speed * 0.2 + ((scrollY - X.y) / t) * 0.8 : 0,
    r = Ur() && X && !X.bottomed,
    i = r ? Math.max(X.speed, n) : 0;
  ((X = { y: scrollY, time: e, speed: n, bottomed: Ur() }),
    J && P && scrollY <= sn - P - innerHeight && ((J = 0), (Y = 0), (wn = 0)));
  let a = Lr() > 0 ? `none` : ``;
  (document.documentElement.style.overscrollBehaviorY !== a && (document.documentElement.style.overscrollBehaviorY = a),
    !(!r || Dn || On || i <= 0 || q) && ((Y = i), (kn = !0), $()));
}
function Jr(e) {
  ((On = !0), Gr(e.deltaY * (e.deltaMode === 1 ? 16 : 1), e));
}
function Yr(e) {
  if (((Dn = e.type !== `touchend`), (On = !1), e.type === `touchend`)) {
    ((Y = Tn && performance.now() - Tn.time < 100 ? En : 0), Y && $());
    return;
  }
  let t = e.touches[0].clientY,
    n = performance.now();
  if (e.type === `touchstart`) ((Y = 0), (En = 0));
  else if (Tn) {
    let r = Gr(Tn.y - t, e),
      i = Math.max(n - Tn.time, 1) / 1e3;
    En = r ? En * 0.2 + ((Tn.y - t) / i) * 0.8 : 0;
  }
  Tn = { y: t, time: n };
}
function Xr(e) {
  if (V) return;
  if (K) {
    e.type === `touchstart` && Mr();
    return;
  }
  let { clientX: t, clientY: n } = e.touches[0];
  ((B = [t, n]), $());
}
function Zr({ beta: e, gamma: t }) {
  if (V || e == null || t == null) return;
  xn ??= e;
  let n = Math.sin((t * Math.PI) / 180),
    r = Math.sin(((e - xn) * Math.PI) / 180),
    i = ((screen.orientation?.angle ?? 0) * Math.PI) / 180,
    a = Math.cos(i),
    o = Math.sin(i);
  ((K = [n * a + r * o, r * a - n * o].map((e) => (Math.abs(e) < 0.03 ? 0 : e))), (B = null), $());
}
function Qr() {
  addEventListener(`deviceorientation`, Zr);
}
function $r() {
  ((S.hidden = !A.shadow), (Qt = 0), (Xt = zn()), Jn(), (j = null), $());
}
function addListener(target, type, fn, capture) {
  target.addEventListener(type, fn, capture);
  listeners.push(() => target.removeEventListener(type, fn, capture));
}

function ri() {
  if (!It || (opts.trail && !Lt)) return;
  if (opts.trail) layer.append(b);
  container.append(layer, Ft, S, x);
  if (opts.interactive !== false) container.append(C);
  fr(), Rn(), Qn();
  if (opts.trail) $n();
  for (let e of Object.keys(xt)) In(e);
  Ln();
  let [e, t] = Fr(Nr());
  ((L = [e, t + Q()]), (Cn = Q()), yr(), br(), $());
  if (opts.interactive !== false) {
    addListener(C, `click`, Vr);
    addListener(C, `pointerenter`, (e) => {
      e.pointerType === `mouse` && Math.hypot(...R) < 150 && Mr(0.55);
    });
  }
  if (opts.followLight || opts.interactive !== false) addListener(window, `pointermove`, Hr, { passive: !0 });
  addListener(document.documentElement, `pointerleave`, () => {
    ((_n = null), (vn = null), $());
  });
  if (opts.interactive !== false) addListener(window, `pointerdown`, Ar, { passive: !0 });
  if (opts.followLight || opts.interactive !== false) {
    addListener(window, `touchstart`, Xr, { passive: !0 });
    addListener(window, `touchmove`, Xr, { passive: !0 });
  }
  if (opts.overscrollThrow !== false) {
    addListener(window, `wheel`, Jr, { passive: !1 });
    addListener(window, `touchstart`, Yr, { passive: !0 });
    addListener(window, `touchmove`, Yr, { passive: !1 });
    addListener(window, `touchend`, Yr, { passive: !0 });
  }
  addListener(
    window,
    `scroll`,
    () => {
      (opts.overscrollThrow !== false && qr(), L && $());
    },
    { passive: !0 },
  );
  addListener(window, `load`, $);
  document.fonts?.ready.then(() => {
    if (!destroyed) (fr(), $());
  });
  let ro = new ResizeObserver(() => {
    if (!destroyed) (fr(), $());
  });
  ro.observe(document.body);
  listeners.push(() => ro.disconnect());
  addListener(window, `resize`, () => {
    if ((fr(), V && z === 0)) {
      let [e, t] = Fr(Nr());
      ((L = [e, t + Q()]), (R = [0, 0]));
    }
    $();
  });
  for (let e of [at, window])
    addListener(e, e === at ? `change` : `themechange`, () => {
      (Rn(), $());
    });
  for (const [e, t] of (opts.trail ? [[x, Qn], [b, $n]] : [[x, Qn]])) {
    addListener(e, `webglcontextlost`, (e) => e.preventDefault());
    addListener(e, `webglcontextrestored`, () => {
      (t(), $());
    });
  }
}

function toBands(list) {
  return (list ?? []).map((c) => (Array.isArray(c) ? c.map(Mn) : Pn(c)));
}

function setOptions(next = {}) {
  Object.assign(opts, next);
  if (`spotlight` in next) A.spotlight = !!next.spotlight;
  if (`shading` in next) A.shading = !!next.shading;
  if (`shadow` in next) A.shadow = !!next.shadow;
  if (`initials` in next) {
    A.initials = next.initials !== false;
    if (A.initials) Ln();
  }
  if (`stamp` in next) A.stamp = next.stamp;
  if (`size` in next) A.size = next.size;
  if (`color` in next) A.color = next.color;
  if (`custom` in next) A.custom = next.custom;
  if (`tennis` in next) A.tennis = !!next.tennis;
  if (`bands` in next) {
    $t.poline = toBands(next.bands?.poline);
    $t.gradient = toBands(next.bands?.gradient);
  }
  if (`stamps` in next) {
    Object.assign(xt, next.stamps);
    for (let e of Object.keys(next.stamps)) In(e);
  }
  if (`diameter` in next && next.diameter != null)
    container.style.setProperty(`--ball-size`, `${next.diameter}px`);
  $r();
}

function destroy() {
  destroyed = true;
  An && cancelAnimationFrame(An);
  for (let off of listeners) off();
  listeners.length = 0;
  for (let el of [layer, Ft, S, x, C]) el.remove();
  It?.getExtension('WEBGL_lose_context')?.loseContext();
  Lt?.getExtension('WEBGL_lose_context')?.loseContext();
}

ri();

return {
  destroy,
  refresh: () => (fr(), $()),
  setOptions,
  playWithBall: () => Mr(),
  get state() {
    return { x: L?.[0], y: L?.[1], velocity: R.slice(), quaternion: U.slice() };
  },
};
  }
  global.ScrollBall = createScrollBall;
})(window);
