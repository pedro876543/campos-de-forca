import { THREE, rand } from './util.js';
import { gfxStyled, gfxRegisterToon, gfxEnergyExtras, gfxEnergyShader } from '../render/graficos.js'; // Atualização 5

// ---------- Materiais estilizados ----------
let gradientMap = null;
export function getGradient() {
  if (gradientMap) return gradientMap;
  const data = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
  gradientMap = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}
const toonCache = new Map();
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!opts.unique && toonCache.has(key)) return gfxStyled(toonCache.get(key));
  const m = new THREE.MeshToonMaterial({ color, gradientMap: getGradient(), ...opts.params });
  if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.emissiveIntensity ?? 1; }
  if (!opts.unique) toonCache.set(key, m);
  return gfxRegisterToon(m, opts);
}
export function glow(color, intensity = 1) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false });
}

// ---------- Shader de energia (campos, escudos, esferas, plataformas) ----------
const energyVS = `
varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const energyFS = `
uniform float uTime; uniform float uOpacity; uniform float uHit; uniform float uDensity; uniform float uFade; uniform float uCrack;
uniform vec3 uColor;
varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW;
float hexDist(vec2 p){ p = abs(p); return max(dot(p, normalize(vec2(1.0, 1.73))), p.x); }
vec2 hexGv(vec2 uv){ vec2 r = vec2(1.0, 1.73); vec2 h = r * 0.5; vec2 a = mod(uv, r) - h; vec2 b = mod(uv - h, r) - h; return dot(a,a) < dot(b,b) ? a : b; }
void main(){
  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
  vec2 gv = hexGv(vUv * vec2(uDensity, uDensity * 0.55));
  float edge = 0.5 - hexDist(gv);
  float lines = smoothstep(0.06, 0.0, edge);
  float scan = 0.5 + 0.5 * sin(vW.y * 5.0 - uTime * 4.0);
  float shimmer = 0.5 + 0.5 * sin(uTime * 2.0 + vUv.x * 30.0);
  float crack = uCrack * step(0.82, fract(sin(dot(floor(vUv * 14.0), vec2(12.9898, 78.233))) * 43758.5453));
  float a = (0.07 + fres * 0.85 + lines * (0.25 + 0.25 * scan) + uHit * 0.7 + shimmer * 0.03 - crack * 0.5) * uOpacity * uFade;
  a = clamp(a, 0.0, 1.0);
  vec3 col = mix(uColor, vec3(1.0, 0.95, 1.0), fres * 0.35 + uHit * 0.5 + lines * 0.15);
  gl_FragColor = vec4(col * a, a);
}`;

const energyMats = new Set();
// ---------- Atualização 7: cor da energia escolhida na personalização ----------
// Troca só os tons violeta/lilás (a "assinatura" da Violeta). Inimigos (ciano, laranja) e explosões rosadas não mudam.
let energyHue = null; // { h, s, white }
const tintCache = new Map();
const _c = new THREE.Color(), _hsl = {};
export function tint(hex) {
  if (!energyHue || typeof hex !== 'number') return hex;
  let v = tintCache.get(hex); if (v !== undefined) return v;
  _c.setHex(hex).getHSL(_hsl);
  v = hex;
  if (_hsl.h > 0.69 && _hsl.h < 0.83 && _hsl.s > 0.25) {
    _c.setHSL(energyHue.h, energyHue.white ? 0.12 : Math.max(_hsl.s, energyHue.s), energyHue.white ? Math.max(0.78, _hsl.l) : _hsl.l);
    v = _c.getHex();
  }
  tintCache.set(hex, v);
  return v;
}
export function setEnergyColor(hex) {
  tintCache.clear();
  if (hex == null) energyHue = null;
  else { _c.setHex(hex).getHSL(_hsl); energyHue = { h: _hsl.h, s: _hsl.s, white: _hsl.s < 0.15 }; }
  for (const m of energyMats) if (m.userData.base !== undefined) m.uniforms.uColor.value.setHex(tint(m.userData.base));
}
// Geometrias compartilhadas pelos efeitos (Atualização 7: otimização)
const SHOCK_GEO = new THREE.SphereGeometry(1, 32, 16), RING_GEO = new THREE.RingGeometry(0.85, 1, 48);
export function energyMaterial({ color = 0xa66bff, opacity = 0.7, density = 16, side = THREE.DoubleSide, jogador = false } = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uColor: { value: new THREE.Color(tint(color)) }, uOpacity: { value: opacity },
      uHit: { value: 0 }, uDensity: { value: density }, uFade: { value: 1 }, uCrack: { value: 0 },
    },
    vertexShader: gfxEnergyShader('vs'), fragmentShader: gfxEnergyShader('fs'), // Atualização 5: shader novo
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side,
  });
  m.userData.base = color;
  energyMats.add(m);
  m.disposeEnergy = () => { energyMats.delete(m); m.dispose(); };
  gfxEnergyExtras(m, jogador);
  return m;
}

// Material de "corpo invisível": só a borda refrata.
export function invisMaterial() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(tint(0xc9a2ff)) }, uOpacity: { value: 1 }, uHit: { value: 0 }, uDensity: { value: 30 }, uFade: { value: 1 }, uCrack: { value: 0 }, uLevel: { value: 1 }, uIn: { value: 1 }, uScan: { value: 0 } },
    vertexShader: gfxEnergyShader('vs'),
    // uLevel (1 a 3) = nível da Invisibilidade: o contorno fica mais fino e sofisticado
    fragmentShader: `
      uniform float uTime; uniform vec3 uColor; uniform float uLevel; uniform float uIn; uniform float uScan; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){
        float k = uLevel - 1.0;
        float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0 + k * 1.2);
        float wave = 0.5 + 0.5 * sin(vW.y * (12.0 + k * 10.0) - uTime * (6.0 + k * 2.0));
        float ripple = 0.5 + 0.5 * sin(vW.x * 9.0 + vW.z * 9.0 + uTime * 3.0);
        float a = fres * (0.35 + 0.25 * wave + k * 0.2 * ripple) * (1.0 - k * 0.18) + 0.02 * (1.0 - k * 0.4);
        vec3 col = mix(uColor, vec3(0.62, 0.95, 1.0), k * 0.35 * ripple);
        // Atualização 7: transição ao sumir (faixa de luz subindo pelo corpo e contorno que se apaga aos poucos)
        float tr = 1.0 - uIn;
        float band = tr * exp(-pow((vW.y - uScan) * 5.0, 2.0));
        a += band * 0.9 + tr * 0.35 * fres;
        col = mix(col, vec3(1.0), band * 0.6);
        gl_FragColor = vec4(col * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  m.userData.base = 0xc9a2ff;
  energyMats.add(m);
  return m;
}

// ---------- Partículas ----------
export class Particles {
  constructor(scene, max = 1500) {
    this.max = max;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max); this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.baseSize = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA;
        void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * (320.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
        float a = smoothstep(0.5, 0.0, r) * vA; gl_FragColor = vec4(vC * a, a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.cursor = 0;
  }
  spawn(x, y, z, { vx = 0, vy = 0, vz = 0, life = 0.8, size = 0.4, color = 0xb27cff, grav = 0, drag = 1.5 } = {}) {
    // Atualização 7: orçamento por quadro (limite de partículas novas) e cor da energia personalizada
    if (this.frameBudget !== undefined && --this.frameBudget < 0) return;
    const i = this.cursor; this.cursor = (this.cursor + 1) % this.max;
    const c = _c.setHex(tint(color));
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3); this.col.set([c.r, c.g, c.b], i * 3);
    this.life[i] = life; this.maxLife[i] = life; this.baseSize[i] = size; this.grav[i] = grav; this.drag[i] = drag;
  }
  burst(x, y, z, n = 20, { speed = 5, color = 0xb27cff, life = 0.8, size = 0.4, grav = 0, up = 0 } = {}) {
    for (let k = 0; k < n; k++) {
      const th = rand(0, Math.PI * 2), ph = Math.acos(rand(-1, 1)), s = speed * rand(0.4, 1);
      this.spawn(x, y, z, { vx: Math.sin(ph) * Math.cos(th) * s, vy: Math.cos(ph) * s + up, vz: Math.sin(ph) * Math.sin(th) * s,
        life: life * rand(0.6, 1.2), size: size * rand(0.6, 1.4), color, grav });
    }
  }
  ring(x, y, z, radius, n = 40, { color = 0xb27cff, speed = 6, life = 0.6, size = 0.5 } = {}) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      this.spawn(x + Math.cos(a) * radius * 0.2, y, z + Math.sin(a) * radius * 0.2,
        { vx: Math.cos(a) * speed, vy: rand(0, 1), vz: Math.sin(a) * speed, life, size, color, drag: 2.5 });
    }
  }
  update(dt) {
    this.frameBudget = this.budget || 420;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt;
      const k = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= k; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * k - this.grav[i] * dt; this.vel[i * 3 + 2] *= k;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const t = Math.max(0, this.life[i] / this.maxLife[i]);
      this.alpha[i] = t; this.size[i] = this.baseSize[i] * (0.4 + 0.6 * t);
    }
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = a.alpha.needsUpdate = a.size.needsUpdate = a.color.needsUpdate = true;
  }
}

// ---------- Efeitos temporários (ondas, anéis) ----------
export class Transients {
  constructor(scene) { this.scene = scene; this.list = []; }
  add(obj, dur, fn, onEnd) {
    // Atualização 7 (otimização): no máximo 80 efeitos passageiros ao mesmo tempo; o mais antigo termina antes
    if (this.list.length >= 80) { const o = this.list.shift(); this.scene.remove(o.obj); o.onEnd?.(); }
    this.scene.add(obj); this.list.push({ obj, t: 0, dur, fn, onEnd });
  }
  shockwave(pos, radius, color = 0xa66bff, dur = 0.55) {
    const mat = energyMaterial({ color, opacity: 1, density: 10 });
    const m = new THREE.Mesh(SHOCK_GEO, mat);
    m.position.copy(pos);
    this.add(m, dur, (t) => { const s = 0.3 + radius * (1 - Math.pow(1 - t, 3)); m.scale.setScalar(s); mat.uniforms.uFade.value = 1 - t; },
      () => { mat.disposeEnergy(); });
  }
  groundRing(pos, radius, color = 0xc9a2ff, dur = 0.6) {
    const mat = new THREE.MeshBasicMaterial({ color: tint(color), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(RING_GEO, mat);
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, pos.y + 0.06, pos.z);
    this.add(m, dur, (t) => { m.scale.setScalar(0.2 + radius * t); mat.opacity = 0.9 * (1 - t); }, () => { mat.dispose(); });
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const e = this.list[i]; e.t += dt;
      const t = Math.min(1, e.t / e.dur);
      e.fn?.(t, dt);
      if (t >= 1) { this.scene.remove(e.obj); e.onEnd?.(); this.list.splice(i, 1); }
    }
  }
}

export function updateEnergyTime(t) { for (const m of energyMats) m.uniforms.uTime.value = t; }

// ---------- Sprites de texto (alertas "!" e "?") ----------
const labelCache = new Map();
export function labelSprite(text, color = '#ffffff', scale = 1) {
  const key = text + color;
  let tex = labelCache.get(key);
  if (!tex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.font = '900 96px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 14; g.strokeStyle = 'rgba(10,6,20,.9)'; g.strokeText(text, 64, 70);
    g.fillStyle = color; g.fillText(text, 64, 70);
    tex = new THREE.CanvasTexture(c); labelCache.set(key, tex);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.setScalar(scale); s.renderOrder = 10;
  return s;
}
