// Daylight globe: a particle Earth lit where the sun is right now and dark where it is night.
// Reverse-engineered from Littera Mundi's home-page field (lib/runtime.js, Three.js) and rebuilt on plain WebGL 1:
// no library, one draw call, all lighting in the vertex shader. Coastlines: Natural Earth (public domain).
//
//   import { mountDaylightGlobe } from './daylight-globe.js';
//   const globe = mountDaylightGlobe(canvas, { land, markers });   // null when WebGL is not available: keep the CSS fallback
//   globe?.destroy();
//
// Load it after the page is usable (dynamic import on idle), never in the critical path. See SKILL.md.

const RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const sph = (lon, lat) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];

/** Where the sun is overhead now: declination from the day of the year, longitude from UTC time with the equation of time. About ±1°. */
export function subsolarPoint(now = new Date()) {
  const doy = (now - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5;
  const B = (2 * Math.PI * (doy - 81)) / 364;
  const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B); // minutes
  const h = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
  const lon = ((-15 * (h - 12 + eot / 60) + 540) % 360) - 180;
  return { lon, lat: -23.44 * Math.cos((2 * Math.PI * (doy + 10)) / 365) };
}

/** True while a market (or anything with local opening hours) is open. hours: [[startMin, endMin], ...] local time; days: 0 = Sunday. */
const DTF = {};
export function isOpen({ tz, hours, days = [1, 2, 3, 4, 5] }, now = new Date()) {
  const f = (DTF[tz] ||= new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }));
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  const min = (+p.hour % 24) * 60 + +p.minute;
  return days.includes(dow) && hours.some(([a, b]) => min >= a && min < b);
}

const VERT = `
attribute vec3 aN; attribute float aKind; attribute float aOpen; attribute float aSeed;
uniform vec3 uSun, uNight, uDawn, uDay, uOn, uOff;
uniform float uRot, uTilt, uAspect, uFocal, uCamZ, uScale, uTime, uMove;
varying vec3 vC; varying float vA;
void main(){
  float c=cos(uRot), s=sin(uRot), ct=cos(uTilt), st=sin(uTilt);
  vec3 q=vec3(c*aN.x+s*aN.z, aN.y, -s*aN.x+c*aN.z);
  q=vec3(q.x, ct*q.y-st*q.z, st*q.y+ct*q.z);
  float w=uCamZ-q.z;
  gl_Position=vec4(q.x*uFocal/uAspect, q.y*uFocal, 0., w);
  // light from the sun's real position: night, then first light, then day
  float L=dot(aN,uSun);
  vec3 land=mix(mix(uNight,uDawn,smoothstep(-.17,-.03,L)),uDay,smoothstep(-.01,.2,L));
  vC=aKind<.5?land:mix(uOff,uOn,aOpen);
  float tw=1.+uMove*.15*sin(uTime*2.2+aSeed*80.);
  float beat=aKind>.5?1.+uMove*aOpen*.3*sin(uTime*3.2+aSeed*20.):1.;
  gl_PointSize=(aKind>.5?3.2:1.)*uScale*tw*beat/w;
  vA=mix(.08,1.,smoothstep(-.25,.35,q.z));   // the far side fades instead of disappearing
}`;
const FRAG = `precision mediump float; varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-.5); float a=(smoothstep(.34,.22,r)+smoothstep(.5,.1,r)*.38)*vA; if(a<.01) discard; gl_FragColor=vec4(vC*a,a); }`;

const DEFAULTS = {
  colors: { night: '#3f97a0', dawn: '#f2a900', day: '#f4efe4', on: '#f2a900', off: '#38808a' },
  fill: 0.8,          // globe diameter as a share of the canvas height
  pointSize: 1,       // multiplier on the dot size
  spin: 0.012,        // radians per second; 0 keeps it still
  tilt: 0.28,         // radians, north towards the viewer
  faceDawn: true,     // start with the morning line in view
  drag: true,         // the mouse can turn the globe
  maxDpr: 2,
  powerPreference: 'low-power', // a background must not wake a laptop's discrete GPU
};

/**
 * @param {HTMLCanvasElement} canvas  sized by CSS; the globe fills it
 * @param {{land:number[], markers?:Array<{lon:number,lat:number,open?:boolean|(()=>boolean)}>}} opts
 *   land: [lon×10, lat×10, ...] integers (data/land.json); markers: optional lit points, e.g. trading centres
 */
export function mountDaylightGlobe(canvas, opts) {
  const o = { ...DEFAULTS, ...opts, colors: { ...DEFAULTS.colors, ...(opts.colors || {}) } };
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, depth: false, powerPreference: o.powerPreference });
  if (!gl) return null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const land = o.land, NL = land.length / 2, markers = o.markers || [], N = NL + markers.length;
  const aN = new Float32Array(N * 3), aKind = new Float32Array(N), aOpen = new Float32Array(N), aSeed = new Float32Array(N);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const [lon, lat] = i < NL ? [land[2 * i] / 10, land[2 * i + 1] / 10] : [markers[i - NL].lon, markers[i - NL].lat];
    aN.set(sph(lon, lat), 3 * i); aKind[i] = i < NL ? 0 : 1; aSeed[i] = rnd();
  }
  const attr = (name, data, size, dynamic) => {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); return b;
  };
  attr('aN', aN, 3); attr('aKind', aKind, 1); attr('aSeed', aSeed, 1); const openBuf = attr('aOpen', aOpen, 1, true);
  const U = Object.fromEntries(['uSun', 'uNight', 'uDawn', 'uDay', 'uOn', 'uOff', 'uRot', 'uTilt', 'uAspect', 'uFocal', 'uCamZ', 'uScale', 'uTime', 'uMove'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  for (const [u, k] of [['uNight', 'night'], ['uDawn', 'dawn'], ['uDay', 'day'], ['uOn', 'on'], ['uOff', 'off']]) gl.uniform3fv(U[u], hex(o.colors[k]));
  gl.uniform1f(U.uTilt, o.tilt); gl.uniform1f(U.uMove, reduce ? 0 : 1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const focal = 1 / Math.tan(15 * RAD), camZ = focal / o.fill;
  gl.uniform1f(U.uFocal, focal); gl.uniform1f(U.uCamZ, camZ);

  // Live inputs: the sun and the markers change slowly, so they update once a minute, not per frame.
  const live = () => {
    const s = subsolarPoint(); gl.uniform3fv(U.uSun, sph(s.lon, s.lat));
    markers.forEach((m, k) => { aOpen[NL + k] = typeof m.open === 'function' ? (m.open() ? 1 : 0) : m.open ? 1 : 0; });
    gl.bindBuffer(gl.ARRAY_BUFFER, openBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, aOpen);
    return s;
  };
  const sun = live();
  let rot = o.faceDawn ? -(((sun.lon - 90 + 25 + 540) % 360) - 180) * RAD : 0, user = 0, drag = null;

  const fit = () => {
    const dpr = Math.min(o.maxDpr, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.uniform1f(U.uAspect, w / h); gl.uniform1f(U.uScale, 0.009 * h * camZ * o.pointSize);
  };
  const t0 = performance.now(); let last = t0;
  const draw = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduce && !drag) rot += o.spin * dt;
    gl.uniform1f(U.uRot, rot + user); gl.uniform1f(U.uTime, (now - t0) / 1000);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
    if (!canvas.dataset.ready) canvas.dataset.ready = '1';   // CSS fades the canvas in over the fallback
  };

  // Run only while the globe is on screen and the tab is visible; reduced motion draws one still frame.
  let raf = 0, onScreen = true, dead = false;
  const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
  const run = () => { cancelAnimationFrame(raf); if (dead) return; if (reduce) { draw(performance.now()); return; } if (onScreen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const ro = new ResizeObserver(() => { fit(); if (reduce || !onScreen) draw(performance.now()); });
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; run(); });
  const minute = setInterval(() => { live(); if (reduce) draw(performance.now()); }, 60000);
  const down = (e) => { if (o.drag && e.pointerType === 'mouse') drag = [e.clientX, user]; };
  const move = (e) => { if (drag) { user = drag[1] + (e.clientX - drag[0]) * 0.006; if (reduce) draw(performance.now()); } };
  const up = () => { drag = null; };
  const lost = (e) => { e.preventDefault(); dead = true; cancelAnimationFrame(raf); delete canvas.dataset.ready; }; // fallback shows again
  canvas.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up);
  canvas.addEventListener('webglcontextlost', lost); document.addEventListener('visibilitychange', run);
  ro.observe(canvas); io.observe(canvas); fit(); run();

  return {
    destroy() {
      dead = true; cancelAnimationFrame(raf); clearInterval(minute); ro.disconnect(); io.disconnect();
      canvas.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      canvas.removeEventListener('webglcontextlost', lost); document.removeEventListener('visibilitychange', run);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
    refresh: () => { live(); if (reduce) draw(performance.now()); },
  };
}
