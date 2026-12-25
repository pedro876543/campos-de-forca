// Atualização 5: evolução gráfica e otimização de desempenho (restaurada a partir de EntreSombras_Atualizacao5.html)
import { THREE, clamp, damp, lerp, storage, seeded } from '../core/util.js';
import { energyMaterial, toon, tint, getGradient, Particles, Transients } from '../core/fx.js';
import { buildDrone, buildEnemyModel } from '../world/models.js';
import { Player, CameraRig } from '../game/player.js';
import { Enemy } from '../game/enemies.js';

// js/gfx/graphics.js — Atualização 5: evolução gráfica e otimização de desempenho
// ============================================================================
// Configurações gráficas, perfis e presets
// ============================================================================
var GFX_KEY = "entre-sombras-graficos";
var GFX_ORDER = ["muito_baixa", "baixa", "media", "alta", "ultra"];
var GFX_NAMES = { muito_baixa: "Muito baixa", baixa: "Baixa", media: "M\xE9dia", alta: "Alta", ultra: "Ultra", auto: "Autom\xE1tica", personalizada: "Personalizada", celular: "Celular" };
var GFX_PRESETS = {
  muito_baixa: { resolucao: 0.5, prCap: 1, sombras: 0, texturas: 0, materiais: "estilizado", distancia: 0, efeitos: 0, pos: false, bloom: 0, motionBlur: 0, dof: false, ao: 0, aa: "off" },
  baixa: { resolucao: 0.7, prCap: 1, sombras: 1, texturas: 1, materiais: "estilizado", distancia: 1, efeitos: 1, pos: true, bloom: 1, motionBlur: 0, dof: false, ao: 0, aa: "fxaa" },
  media: { resolucao: 0.85, prCap: 1.25, sombras: 2, texturas: 2, materiais: "realista", distancia: 2, efeitos: 2, pos: true, bloom: 1, motionBlur: 0, dof: false, ao: 0, aa: "fxaa" },
  alta: { resolucao: 1, prCap: 1.5, sombras: 3, texturas: 3, materiais: "realista", distancia: 3, efeitos: 3, pos: true, bloom: 2, motionBlur: 0, dof: false, ao: 1, aa: "msaa" },
  ultra: { resolucao: 1, prCap: 2, sombras: 4, texturas: 3, materiais: "realista", distancia: 4, efeitos: 3, pos: true, bloom: 2, motionBlur: 0.35, dof: true, ao: 2, aa: "msaa" },
  // Atualização 8: perfil do celular. Sem passes de pós (o que mais pesa em GPU de celular), antialias nativo
  // (barato em GPU de celular) e resolução nítida. O ajuste automático corta efeitos antes de baixar a nitidez.
  celular: { resolucao: 1, prCap: 1.5, sombras: 1, texturas: 1, materiais: "realista", distancia: 1, efeitos: 1, pos: false, bloom: 0, motionBlur: 0, dof: false, ao: 0, aa: "off" }
};
// Atualização 8: escolha feita na tela inicial (celular ou computador). O computador continua exatamente como antes.
var GFX_MOBILE = () => typeof window !== "undefined" && window.__ES_DISPOSITIVO === "celular";
// Três perfis de renderização: definem o preset base e a política do ajuste automático.
var GFX_MODES = {
  desempenho: { nome: "Desempenho", preset: "media", alvo: 60, piso: 0.55, desc: "Prioriza fluidez: menos efeitos secund\xE1rios, sombras otimizadas e quadros est\xE1veis." },
  equilibrado: { nome: "Equilibrado", preset: "alta", alvo: 60, piso: 0.65, desc: "Boa qualidade gr\xE1fica sem abrir m\xE3o dos 60 FPS." },
  qualidade: { nome: "Qualidade", preset: "ultra", alvo: 50, piso: 0.75, desc: "Prioriza a apar\xEAncia. Ainda reduz detalhes se cair abaixo de 50 FPS." },
  celular: { nome: "Celular", preset: "celular", alvo: 45, piso: 1, desc: "Feito para celular: imagem n\xEDtida, sem p\xF3s-processamento pesado. Se travar, tira efeitos e sombras antes de baixar a nitidez." }
};
var GFX_SHADOWS = [
  { on: false },
  { on: true, size: 1024, ext: 28, soft: false },
  { on: true, size: 2048, ext: 36, soft: true },
  { on: true, size: 2048, ext: 46, soft: true },
  { on: true, size: 4096, ext: 58, soft: true }
];
var GFX_DIST = [70, 100, 140, 200, 280];
var GFX_GRASS_DIST = [0, 24, 34, 46, 60];
var GFX_TEX = [{ size: 128, aniso: 1 }, { size: 256, aniso: 2 }, { size: 512, aniso: 8 }, { size: 1024, aniso: 16 }];
var GFX_FX = [
  { part: 0.4, luzesFixas: 2, luzesFx: 0, grama: 0, distorcao: false },
  { part: 0.65, luzesFixas: 3, luzesFx: 1, grama: 0.45, distorcao: true },
  { part: 1, luzesFixas: 4, luzesFx: 2, grama: 0.8, distorcao: true },
  { part: 1, luzesFixas: 5, luzesFx: 3, grama: 1.1, distorcao: true }
];
var GFX_DEFAULTS = { preset: "auto", modo: "equilibrado", ajusteAuto: true, fpsLimite: 0, monitor: false, vibracao: 1, ...GFX_PRESETS.alta };
var GFX_INDIVIDUAL = ["resolucao", "sombras", "texturas", "materiais", "distancia", "efeitos", "pos", "bloom", "motionBlur", "dof", "ao", "aa"];
function gfxLoadSettings() {
  if (GFX_MOBILE()) return { ...GFX_DEFAULTS, ...GFX_PRESETS.celular, preset: "celular", modo: "celular", ajusteAuto: true, ...storage.get(GFX_KEY + "-celular") || {} };
  const s = storage.get(GFX_KEY);
  return { ...GFX_DEFAULTS, ...s || {} };
}
// O renderizador é criado com antialias nativo só quando não há passe de pós (economiza o MSAA da tela).
function gfxWantsNativeAA() {
  return GFX_MOBILE(); // Atualização 8: no celular o MSAA nativo substitui o FXAA/pós
}

// ============================================================================
// Registro de materiais: estilo "estilizado" (toon original) ou "realista" (PBR)
// ============================================================================
var GFX_KINDS = {
  padrao: 0, parede: 1, telhado: 2, asfalto: 3, concreto: 4, grama: 5, piso: 6, metal: 7, madeira: 8, folhagem: 9, casca: 10, terra: 11, tijolo: 12,
  tecido: 13, pele: 14, cabelo: 15, borracha: 16, armadura: 17, plastico: 18
};
// [máscara de detalhe rgba] [escala, força, relevo, rugosidade] [metal, variação macro]
var GFX_KIND_TABLE = [
  [[1, 0, 0, 0], [0.5, 0.25, 0.4, 0.85], [0, 0.3]],
  [[1, 0, 0, 0], [0.33, 0.34, 0.7, 0.92], [0, 0.25]],
  [[0, 0, 0, 1], [0.55, 0.42, 1.1, 0.78], [0, 0.3]],
  [[0, 0, 1, 0], [0.22, 0.5, 0.6, 0.95], [0, 0.7]],
  [[1, 0, 0, 0], [0.55, 0.3, 0.6, 0.9], [0, 0.35]],
  [[0.55, 0, 0.45, 0], [0.16, 0.5, 0.35, 1], [0, 1]],
  [[0, 0, 0, 1], [0.45, 0.32, 0.8, 0.8], [0, 0.4]],
  [[0.7, 0, 0.3, 0], [1.1, 0.16, 0.25, 0.36], [0.85, 0.2]],
  [[0, 1, 0, 0], [0.55, 0.42, 0.9, 0.72], [0, 0.2]],
  [[0.5, 0, 0.5, 0], [0.8, 0.34, 0.8, 0.9], [0, 0.45]],
  [[0, 1, 0, 0], [1.4, 0.4, 1, 0.95], [0, 0.2]],
  [[0.5, 0, 0.5, 0], [0.3, 0.5, 0.6, 1], [0, 0.7]],
  [[0, 0, 0, 1], [0.5, 0.4, 1, 0.88], [0, 0.3]],
  [[1, 0, 0, 0], [1, 0.1, 0.2, 0.95], [0, 0]],
  [[1, 0, 0, 0], [1, 0, 0, 0.6], [0, 0]],
  [[1, 0, 0, 0], [1, 0, 0, 0.45], [0, 0]],
  [[1, 0, 0, 0], [1, 0, 0, 0.7], [0, 0]],
  [[1, 0, 0, 0], [1, 0.1, 0.2, 0.34], [0.6, 0]],
  [[1, 0, 0, 0], [1, 0, 0, 0.4], [0, 0]]
];
var GFX_STYLE = { atual: (gfxLoadSettings().materiais || "realista") };
var GFX_TOON_SET = /* @__PURE__ */ new Set();
var GFX_PAIR = /* @__PURE__ */ new Map();
var GFX_RIM = { value: new THREE.Color(0) };
var GFX_LOWE = { value: 0 };
var GFX_ZERO = { value: 0 };
function gfxKindOf(m) {
  return GFX_KINDS[m?.userData?.kind] ?? 0;
}
function gfxRim(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uRimColor = GFX_RIM;
    sh.fragmentShader = "uniform vec3 uRimColor;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight += uRimColor * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "gfxRim";
  return m;
}
// chamado por toon(): registra e, se o estilo for realista, devolve o par PBR
function gfxRegisterToon(m, opts) {
  m.userData.kind = opts.kind || null;
  m.userData.shared = !opts.unique;
  GFX_TOON_SET.add(m);
  if (!opts.semRim && !m.transparent) gfxRim(m);
  return GFX_STYLE.atual === "realista" ? gfxStdOf(m) : m;
}
function gfxStdOf(toonMat) {
  let s = GFX_PAIR.get(toonMat);
  if (s) return s;
  const k = GFX_KIND_TABLE[gfxKindOf(toonMat)] || GFX_KIND_TABLE[0];
  s = new THREE.MeshStandardMaterial({
    color: toonMat.color.clone(),
    map: toonMat.map || null,
    side: toonMat.side,
    transparent: toonMat.transparent,
    opacity: toonMat.opacity,
    roughness: k[1][3],
    metalness: k[2][0],
    envMapIntensity: 0.9
  });
  if (toonMat.emissive) {
    s.emissive.copy(toonMat.emissive);
    s.emissiveIntensity = toonMat.emissiveIntensity;
  }
  s.userData = { ...toonMat.userData, toon: toonMat };
  if (toonMat.onBeforeCompile && toonMat.customProgramCacheKey?.() === "gfxRim") gfxRim(s);
  GFX_PAIR.set(toonMat, s);
  GFX_PAIR.set(s, toonMat);
  return s;
}
// material equivalente no estilo atual (aceita a versão toon ou a PBR)
function gfxStyled(m) {
  if (!m) return m;
  const isStd = !!m.userData?.toon;
  if (GFX_STYLE.atual === "realista") return GFX_TOON_SET.has(m) ? gfxStdOf(m) : m;
  return isStd ? m.userData.toon : m;
}
function toonK(kind, color, opts = {}) {
  return toon(color, { ...opts, kind });
}
// Vidro das janelas: reflete o céu de dia e acende à noite.
var GFX_GLASS = null;
function gfxGlassMaterial() {
  const basic = new THREE.MeshBasicMaterial({ color: 16765578, toneMapped: false });
  const std = new THREE.MeshStandardMaterial({ color: 1316897, roughness: 0.06, metalness: 0.15, emissive: 16765578, emissiveIntensity: 1, envMapIntensity: 1.6 });
  GFX_GLASS = { basic, std };
  GFX_PAIR.set(basic, std);
  GFX_PAIR.set(std, basic);
  basic.userData.glass = std.userData.glass = true;
  return GFX_STYLE.atual === "realista" ? std : basic;
}
function gfxSetGlass(off, on, k) {
  if (!GFX_GLASS) return;
  GFX_GLASS.basic.color.copy(off).lerp(on, k);
  GFX_GLASS.std.emissive.copy(off).lerp(on, k).multiplyScalar(0.25 + 0.75 * k);
}
function gfxStyledAny(m) {
  if (m?.userData?.glass) return GFX_STYLE.atual === "realista" ? GFX_GLASS.std : GFX_GLASS.basic;
  return gfxStyled(m);
}

// ============================================================================
// Registros preenchidos durante a construção da vila
// ============================================================================
var GFX_TREES = [];
var GFX_HOUSES = [];
var GFX_LAMPS = [];
var GFX_RIGS = /* @__PURE__ */ new Set();
var GFX_HIT = { pos: new THREE.Vector3(), t: -9 };
function gfxNoteHit(p) {
  if (!p) return;
  GFX_HIT.pos.copy(p);
  GFX_HIT.t = performance.now();
}
// Árvore registrada (desenhada depois com instanciamento e LOD)
function gfxTree(colliders, map, rng, x, z, s, kind, canopies) {
  const h = 2.4 * s;
  const ci = kind !== null ? kind : Math.floor(rng() * canopies.length);
  const blobs = [];
  for (let i = 0; i < 3; i++) {
    const r = (1.2 + rng() * 0.7) * s;
    const bx = x + (rng() - 0.5) * 1.4 * s, by = h + r * 0.6 + i * 0.5 * s, bz = z + (rng() - 0.5) * 1.4 * s;
    blobs.push({ x: bx, y: by, z: bz, r, rx: rng(), ry: rng(), rz: rng() });
  }
  GFX_TREES.push({ x, z, s, h, cor: canopies[ci].color.clone(), ci, blobs });
  colliders.addCentered(x, 0, z, 0.6 * s, h, 0.6 * s, "arvore");
  map.push({ tipo: "arvore", x, z, r: 1.6 * s });
}

// ============================================================================
// Texturas procedurais de detalhe (geradas na GPU, com mipmaps e anisotropia)
// ============================================================================
var GFX_DETAIL_FS = `
precision highp float; varying vec2 vUv;
float hsh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hsh(mod(i, per)), b = hsh(mod(i + vec2(1.0, 0.0), per)), c = hsh(mod(i + vec2(0.0, 1.0), per)), d = hsh(mod(i + vec2(1.0, 1.0), per));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y); }
float fbm(vec2 uv, vec2 per, int oct){ float s = 0.0, a = 0.5, n = 0.0;
  for (int k = 0; k < 6; k++){ if (k >= oct) break; s += a * vn(uv * per, per); n += a; per *= 2.0; a *= 0.5; } return s / n; }
void main(){
  vec2 uv = vUv;
  // R: reboco / concreto
  float pl = fbm(uv, vec2(4.0), 5);
  float sp = step(0.94, vn(uv * 96.0, vec2(96.0)));
  float r = 0.5 + (pl - 0.5) * 0.9 - sp * 0.16;
  // G: tábuas de madeira
  float row = floor(uv.y * 8.0); float fy = fract(uv.y * 8.0);
  float tone = hsh(vec2(row, 7.0));
  float grain = fbm(vec2(uv.x + tone, uv.y), vec2(3.0, 64.0), 4);
  float gap = smoothstep(0.0, 0.05, fy) * smoothstep(1.0, 0.95, fy);
  float seam = step(0.035, abs(fract(uv.x * 2.0 + tone) - 0.5) * 2.0);
  float g = (0.4 + tone * 0.18 + (grain - 0.5) * 0.45) * mix(0.5, 1.0, gap * seam);
  // B: asfalto / cascalho com rachaduras
  float n1 = fbm(uv, vec2(24.0), 3); float n2 = vn(uv * 160.0, vec2(160.0));
  float cr = abs(fbm(uv + 0.3, vec2(5.0), 4) - 0.5);
  float b = 0.5 + (n1 - 0.5) * 0.6 + (n2 - 0.5) * 0.4 - smoothstep(0.014, 0.0, cr) * 0.3;
  // A: tijolos / telhas / ladrilhos
  float by = uv.y * 16.0; float brow = floor(by);
  float bx = uv.x * 8.0 + mod(brow, 2.0) * 0.5;
  vec2 bf = vec2(fract(bx), fract(by));
  float mort = smoothstep(0.0, 0.07, bf.x) * smoothstep(1.0, 0.93, bf.x) * smoothstep(0.0, 0.12, bf.y) * smoothstep(1.0, 0.88, bf.y);
  float btone = hsh(vec2(floor(bx), brow));
  float a = mix(0.25, 0.42 + btone * 0.2 + (fbm(uv, vec2(32.0), 3) - 0.5) * 0.3, mort);
  gl_FragColor = vec4(clamp(r, 0.0, 1.0), clamp(g, 0.0, 1.0), clamp(b, 0.0, 1.0), clamp(a, 0.0, 1.0));
}`;
var GFX_FSQ_VS = "varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }";
function gfxFullscreenGeo() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}

// ============================================================================
// Material unificado do cenário estático (cor e oclusão por vértice + detalhe projetado no mundo)
// ============================================================================
var GFX_WORLD_U = {
  uDetail: { value: null },
  uKindA: { value: GFX_KIND_TABLE.map((k) => new THREE.Vector4(...k[0])) },
  uKindB: { value: GFX_KIND_TABLE.map((k) => new THREE.Vector4(...k[1])) },
  uKindC: { value: GFX_KIND_TABLE.map((k) => new THREE.Vector4(k[2][0], k[2][1], 0, 0)) },
  uDetailOn: { value: 1 }
};
function gfxWorldInject(sh, std) {
  Object.assign(sh.uniforms, GFX_WORLD_U);
  sh.vertexShader = "attribute float aKind;\nvarying vec3 vGW; varying vec3 vGN; varying float vKind;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vec4 gfxW = modelMatrix * vec4(transformed, 1.0); vGW = gfxW.xyz; vGN = normalize(mat3(modelMatrix) * objectNormal); vKind = aKind;");
  let f = `uniform sampler2D uDetail; uniform vec4 uKindA[19]; uniform vec4 uKindB[19]; uniform vec4 uKindC[19]; uniform float uDetailOn;
varying vec3 vGW; varying vec3 vGN; varying float vKind;
vec3 gfxPerturb(vec3 sp, vec3 sn, float h){ vec3 sx = dFdx(sp), sy = dFdy(sp); vec3 r1 = cross(sy, sn), r2 = cross(sn, sx); float det = dot(sx, r1);
vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * sn - grad); }
` + sh.fragmentShader;
  f = f.replace("#include <color_fragment>", `#include <color_fragment>
int gk = int(vKind + 0.5); vec4 gA = uKindA[gk]; vec4 gB = uKindB[gk]; vec4 gC = uKindC[gk];
vec3 gan = abs(normalize(vGN)); vec2 guv = gan.y > max(gan.x, gan.z) ? vGW.xz : (gan.x > gan.z ? vGW.zy : vGW.xy);
vec4 gd = texture2D(uDetail, guv * gB.x);
float gdet = mix(0.5, dot(gd, gA), uDetailOn);
float gmac = texture2D(uDetail, vGW.xz * 0.011 + 0.37).r;
diffuseColor.rgb *= (1.0 + (gdet - 0.5) * gB.y * 2.0) * mix(1.0, 0.82 + gmac * 0.36, gC.y * uDetailOn);`);
  f = f.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n  normal = gfxPerturb(-vViewPosition, normal, gdet * gB.z * 0.06 * uDetailOn);");
  if (std) {
    f = f.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = clamp(gB.w + (0.5 - gdet) * 0.2, 0.04, 1.0);");
    f = f.replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n  metalnessFactor = gC.x;");
  }
  sh.fragmentShader = f;
}
function gfxWorldMaterial(style, opts = {}) {
  const std = style === "realista";
  const m = std ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.85, ...opts }) : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: getGradient(), ...opts });
  m.onBeforeCompile = (sh) => gfxWorldInject(sh, std);
  m.customProgramCacheKey = () => "gfxWorld" + style;
  m.userData.gfxWorld = style;
  return m;
}

// ============================================================================
// Junção de geometrias estáticas (lotes por célula do mapa)
// ============================================================================
function gfxMergeMeshes(items, unified) {
  let nv = 0, ni = 0;
  for (const it of items) {
    const g = it.mesh.geometry;
    nv += g.attributes.position.count;
    ni += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  const col = unified ? new Float32Array(nv * 3) : null, kind = unified ? new Float32Array(nv) : null;
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  for (const it of items) {
    const m = it.mesh, g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    nm.getNormalMatrix(m.matrixWorld);
    const c = it.color, k = it.kind ?? 0;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      pos[(vo + i) * 3] = v.x;
      pos[(vo + i) * 3 + 1] = v.y;
      pos[(vo + i) * 3 + 2] = v.z;
      if (N) n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      else n.set(0, 1, 0);
      nor[(vo + i) * 3] = n.x;
      nor[(vo + i) * 3 + 1] = n.y;
      nor[(vo + i) * 3 + 2] = n.z;
      if (U) {
        uv[(vo + i) * 2] = U.getX(i);
        uv[(vo + i) * 2 + 1] = U.getY(i);
      }
      if (unified) {
        // oclusão de ambiente pré-calculada: bases de paredes e faces de baixo ficam mais escuras
        let ao = 1;
        if (it.ao !== false) {
          if (Math.abs(n.y) < 0.5) ao *= 0.6 + 0.4 * Math.min(1, Math.max(0, v.y / 1.7)) ** 0.8;
          if (n.y < -0.5) ao *= 0.7;
        }
        col[(vo + i) * 3] = c.r * ao;
        col[(vo + i) * 3 + 1] = c.g * ao;
        col[(vo + i) * 3 + 2] = c.b * ao;
        kind[vo + i] = k;
      }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo;
    else for (let i = 0; i < P.count; i++) idx[io + i] = i + vo;
    io += g.index ? g.index.count : P.count;
    vo += P.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  if (unified) {
    out.setAttribute("color", new THREE.BufferAttribute(col, 3));
    out.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
  }
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}
// assinatura para unir materiais idênticos criados separadamente (halos, telas)
function gfxMatSig(m) {
  if (m.userData?.live) return m.uuid;
  return [m.type, m.color?.getHexString(), m.opacity, m.transparent, m.blending, m.side, m.depthWrite, m.toneMapped, m.map?.uuid || ""].join("|");
}


// ============================================================================
// Pós-processamento: bloom, oclusão de ambiente, motion blur, profundidade de campo,
// distorções (impactos e invisibilidade), vinheta e antisserrilhado (MSAA ou FXAA)
// ============================================================================
var GFX_POST_COMMON = `
float gfxLinDepth(float d, float n, float f){ float z = d * 2.0 - 1.0; return 2.0 * n * f / (f + n - z * (f - n)); }`;
var GFX_DOWN_FS = `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold; uniform float uPrefilter; varying vec2 vUv;
vec3 tap(vec2 o){ return texture2D(tSrc, vUv + o * uTexel).rgb; }
void main(){
  vec3 a = tap(vec2(-1.0,-1.0)), b = tap(vec2(1.0,-1.0)), c = tap(vec2(-1.0,1.0)), d = tap(vec2(1.0,1.0)), e = tap(vec2(0.0));
  vec3 col;
  if (uPrefilter > 0.5) {
    // média de Karis: evita pontos piscando (fireflies)
    float wa = 1.0 / (1.0 + max(a.r, max(a.g, a.b))), wb = 1.0 / (1.0 + max(b.r, max(b.g, b.b))), wc = 1.0 / (1.0 + max(c.r, max(c.g, c.b))), wd = 1.0 / (1.0 + max(d.r, max(d.g, d.b))), we = 1.0 / (1.0 + max(e.r, max(e.g, e.b)));
    col = (a * wa + b * wb + c * wc + d * wd + e * we * 2.0) / (wa + wb + wc + wd + we * 2.0);
    float br = max(col.r, max(col.g, col.b));
    float soft = clamp(br - uThreshold + 0.25, 0.0, 0.5); soft = soft * soft / 0.5;
    float contrib = max(soft, br - uThreshold) / max(br, 1e-4);
    col *= contrib;
  } else col = (a + b + c + d) * 0.125 + e * 0.5;
  gl_FragColor = vec4(col, 1.0);
}`;
var GFX_UP_FS = `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uScatter; varying vec2 vUv;
void main(){
  vec3 s = texture2D(tSrc, vUv + vec2(-1.0,-1.0) * uTexel).rgb + texture2D(tSrc, vUv + vec2(1.0,-1.0) * uTexel).rgb
    + texture2D(tSrc, vUv + vec2(-1.0,1.0) * uTexel).rgb + texture2D(tSrc, vUv + vec2(1.0,1.0) * uTexel).rgb;
  s = s * 0.125 + texture2D(tSrc, vUv).rgb * 0.5;
  gl_FragColor = vec4(s * uScatter, 1.0);
}`;
var GFX_AO_FS = `uniform sampler2D tDepth; uniform vec2 uTexel; uniform mat4 uProjInv; uniform float uProjScale; uniform float uRadius; uniform float uSamples; uniform float uTime; uniform float uNear; uniform float uFar; varying vec2 vUv;
${GFX_POST_COMMON}
vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 c = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec4 v = uProjInv * c; return v.xyz / v.w; }
float hsh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  float d0 = texture2D(tDepth, vUv).x;
  if (d0 >= 0.99999) { gl_FragColor = vec4(1.0); return; }
  vec3 p = viewPos(vUv);
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  float rpx = uProjScale * uRadius / -p.z;
  float ang = hsh(gl_FragCoord.xy) * 6.2831;
  float occ = 0.0;
  for (int i = 0; i < 16; i++) {
    if (float(i) >= uSamples) break;
    float fi = (float(i) + 0.5) / uSamples;
    float a = ang + float(i) * 2.39996;
    vec2 off = vec2(cos(a), sin(a)) * fi * rpx * uTexel;
    vec3 q = viewPos(vUv + off);
    vec3 v = q - p;
    float vv = dot(v, v);
    float w = 1.0 - clamp(vv / (uRadius * uRadius * 4.0), 0.0, 1.0);
    occ += max(0.0, dot(v, n) - 0.02 * -p.z) / (vv + 0.02) * w;
  }
  occ = clamp(1.0 - occ / uSamples * 1.6, 0.0, 1.0);
  float fade = smoothstep(80.0, 40.0, -p.z);
  gl_FragColor = vec4(vec3(mix(1.0, occ, fade)), 1.0);
}`;
var GFX_AOBLUR_FS = `uniform sampler2D tSrc; uniform sampler2D tDepth; uniform vec2 uTexel; uniform float uNear; uniform float uFar; varying vec2 vUv;
${GFX_POST_COMMON}
void main(){
  float d0 = gfxLinDepth(texture2D(tDepth, vUv).x, uNear, uFar);
  float s = 0.0, w = 0.0;
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
    vec2 uv = vUv + vec2(float(x), float(y)) * uTexel;
    float d = gfxLinDepth(texture2D(tDepth, uv).x, uNear, uFar);
    float ww = 1.0 / (1.0 + abs(d - d0) * 4.0);
    s += texture2D(tSrc, uv).r * ww; w += ww;
  }
  gl_FragColor = vec4(vec3(s / w), 1.0);
}`;
var GFX_COMP_FS = `uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tBloom; uniform sampler2D tAO; uniform sampler2D tBlur;
uniform float uBloom; uniform float uAO; uniform float uMB; uniform float uDof; uniform float uFocus; uniform float uNear; uniform float uFar; uniform float uTime;
uniform mat4 uInvVP; uniform mat4 uPrevVP; uniform vec4 uRip[6]; uniform vec4 uInvis; uniform float uAspect; uniform float uVig; uniform float uHurt; uniform float uHasDepth;
varying vec2 vUv;
${GFX_POST_COMMON}
float hsh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vnz(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1,0)), u.x), mix(hsh(i + vec2(0,1)), hsh(i + vec2(1,1)), u.x), u.y); }
void main(){
  vec2 uv = vUv;
  // ondas de choque: distorção radial sutil
  for (int i = 0; i < 6; i++) {
    vec4 r = uRip[i]; if (r.w <= 0.0) continue;
    vec2 d = (uv - r.xy) * vec2(uAspect, 1.0); float l = length(d);
    float band = exp(-pow((l - r.z) * 18.0, 2.0));
    uv -= (d / max(l, 1e-4)) * band * r.w * 0.018 / vec2(uAspect, 1.0);
  }
  // invisibilidade: o ar em volta da Violeta ondula (refração falsa)
  if (uInvis.w > 0.0) {
    vec2 d = (uv - uInvis.xy) * vec2(uAspect, 1.0) / vec2(uInvis.z * 0.45, uInvis.z);
    float m = smoothstep(1.0, 0.35, length(d)) * uInvis.w;
    vec2 o = vec2(vnz(uv * 46.0 + uTime * 1.7) - 0.5, vnz(uv * 46.0 - uTime * 1.3 + 7.0) - 0.5);
    uv += o * 0.011 * m;
  }
  vec4 c = texture2D(tScene, uv);
  float dep = uHasDepth > 0.5 ? texture2D(tDepth, uv).x : 1.0;
  float lin = gfxLinDepth(dep, uNear, uFar);
  // motion blur de câmera por reprojeção (personagens perto da câmera não borram)
  if (uMB > 0.0 && uHasDepth > 0.5) {
    vec4 wp = uInvVP * vec4(uv * 2.0 - 1.0, dep * 2.0 - 1.0, 1.0); wp /= wp.w;
    vec4 pp = uPrevVP * wp; vec2 puv = pp.xy / pp.w * 0.5 + 0.5;
    vec2 vel = (uv - puv) * uMB * smoothstep(7.0, 14.0, lin);
    float vl = length(vel); if (vl > 0.035) vel *= 0.035 / vl;
    if (vl > 0.0008) {
      vec3 acc = c.rgb;
      for (int i = 1; i <= 6; i++) { float t = float(i) / 6.0 - 0.5; acc += texture2D(tScene, uv + vel * t).rgb; }
      c.rgb = acc / 7.0;
    }
  }
  // profundidade de campo: desfoca o fundo distante, mantém a Violeta nítida
  if (uDof > 0.0 && uHasDepth > 0.5) {
    float coc = smoothstep(uFocus + 6.0, uFocus + 45.0, lin) * 0.85 + smoothstep(uFocus * 0.45, uFocus * 0.12, lin) * 0.6;
    c.rgb = mix(c.rgb, texture2D(tBlur, uv).rgb, clamp(coc * uDof, 0.0, 1.0));
  }
  if (uAO > 0.0) c.rgb *= mix(1.0, texture2D(tAO, uv).r, uAO);
  if (uBloom > 0.0) c.rgb += texture2D(tBloom, uv).rgb * uBloom;
  // vinheta suave e pulso de dano nas bordas
  vec2 q = vUv - 0.5; float vg = dot(q, q);
  c.rgb *= 1.0 - vg * uVig;
  c.rgb = mix(c.rgb, c.rgb * vec3(1.25, 0.55, 0.6), clamp(vg * 2.6, 0.0, 1.0) * uHurt);
  c.rgb += (hsh(gl_FragCoord.xy + uTime) - 0.5) / 255.0;
  gl_FragColor = vec4(c.rgb, 1.0);
}`;
var GFX_FXAA_FS = `uniform sampler2D tSrc; uniform vec2 uTexel; varying vec2 vUv;
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec3 rgbNW = texture2D(tSrc, vUv + vec2(-1.0, -1.0) * uTexel).rgb, rgbNE = texture2D(tSrc, vUv + vec2(1.0, -1.0) * uTexel).rgb;
  vec3 rgbSW = texture2D(tSrc, vUv + vec2(-1.0, 1.0) * uTexel).rgb, rgbSE = texture2D(tSrc, vUv + vec2(1.0, 1.0) * uTexel).rgb;
  vec3 rgbM = texture2D(tSrc, vUv).rgb;
  float lNW = lum(rgbNW), lNE = lum(rgbNE), lSW = lum(rgbSW), lSE = lum(rgbSE), lM = lum(rgbM);
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
  float red = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * uTexel;
  vec3 a = 0.5 * (texture2D(tSrc, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tSrc, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
  vec3 b = a * 0.5 + 0.25 * (texture2D(tSrc, vUv + dir * -0.5).rgb + texture2D(tSrc, vUv + dir * 0.5).rgb);
  float lb = lum(b);
  gl_FragColor = vec4((lb < lMin || lb > lMax) ? a : b, 1.0);
}`;
var PostFX = class {
  constructor(renderer) {
    this.r = renderer;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(gfxFullscreenGeo(), null);
    this.quad.frustumCulled = false;
    this.qscene = new THREE.Scene();
    this.qscene.add(this.quad);
    this.qscene.matrixWorldAutoUpdate = false;
    this.mk = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: GFX_FSQ_VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false });
    this.mDown = this.mk(GFX_DOWN_FS, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0.96 }, uPrefilter: { value: 0 } });
    this.mUp = this.mk(GFX_UP_FS, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uScatter: { value: 0.85 } });
    this.mUp.blending = THREE.AdditiveBlending;
    this.mUp.transparent = true;
    this.mAO = this.mk(GFX_AO_FS, { tDepth: { value: null }, uTexel: { value: new THREE.Vector2() }, uProjInv: { value: new THREE.Matrix4() }, uProjScale: { value: 500 }, uRadius: { value: 0.9 }, uSamples: { value: 8 }, uTime: { value: 0 }, uNear: { value: 0.1 }, uFar: { value: 600 } });
    this.mAOBlur = this.mk(GFX_AOBLUR_FS, { tSrc: { value: null }, tDepth: { value: null }, uTexel: { value: new THREE.Vector2() }, uNear: { value: 0.1 }, uFar: { value: 600 } });
    this.mComp = this.mk(GFX_COMP_FS, {
      tScene: { value: null }, tDepth: { value: null }, tBloom: { value: null }, tAO: { value: null }, tBlur: { value: null },
      uBloom: { value: 0 }, uAO: { value: 0 }, uMB: { value: 0 }, uDof: { value: 0 }, uFocus: { value: 6 }, uNear: { value: 0.1 }, uFar: { value: 600 }, uTime: { value: 0 },
      uInvVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() }, uRip: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) },
      uInvis: { value: new THREE.Vector4() }, uAspect: { value: 1 }, uVig: { value: 0.35 }, uHurt: { value: 0 }, uHasDepth: { value: 0 }
    });
    this.mFxaa = this.mk(GFX_FXAA_FS, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    this.white.needsUpdate = true;
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    this.black.needsUpdate = true;
    this.key = "";
    this.prevVP = new THREE.Matrix4();
    this.vp = new THREE.Matrix4();
    this.hasPrev = false;
    this.focus = 6;
  }
  pass(mat, target, clear = true) {
    this.quad.material = mat;
    const r = this.r, ac = r.autoClear;
    r.setRenderTarget(target);
    r.autoClear = false;
    if (clear) r.clear(true, false, false);
    r.render(this.qscene, this.cam);
    r.autoClear = ac;
  }
  rt(w, h, o = {}) {
    return new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  }
  dispose() {
    [this.scene, this.ldr, this.aoRaw, this.aoBlur, this.dofA, this.dofB, ...this.mips || []].forEach((t) => t?.dispose());
    this.scene?.depthTexture?.dispose();
    this.scene = this.ldr = this.aoRaw = this.aoBlur = this.dofA = this.dofB = null;
    this.mips = [];
    this.key = "";
  }
  ensure(w, h, o) {
    const key = [w, h, o.samples, o.depth, o.bloomLevels, o.ao, o.dof, o.fxaa].join(",");
    if (key === this.key) return;
    this.dispose();
    this.key = key;
    const s = this.scene = this.rt(w, h, { depthBuffer: true, samples: o.samples });
    // o alvo recebe tom e sRGB como a tela (mantém a arte original) mas guarda valores acima de 1 para o bloom
    s.isXRRenderTarget = true;
    s.texture.colorSpace = THREE.SRGBColorSpace;
    if (o.depth) {
      s.depthTexture = new THREE.DepthTexture(w, h);
      s.depthTexture.type = THREE.UnsignedIntType;
    }
    if (o.fxaa) this.ldr = this.rt(w, h, { type: THREE.UnsignedByteType });
    this.mips = [];
    let mw = w >> 1, mh = h >> 1;
    for (let i = 0; i < o.bloomLevels; i++) {
      this.mips.push(this.rt(mw, mh));
      mw = Math.max(1, mw >> 1);
      mh = Math.max(1, mh >> 1);
    }
    if (o.ao) {
      this.aoRaw = this.rt(w >> 1, h >> 1, { type: THREE.UnsignedByteType });
      this.aoBlur = this.rt(w >> 1, h >> 1, { type: THREE.UnsignedByteType });
    }
    if (o.dof) {
      this.dofA = this.rt(w >> 2, h >> 2);
      this.dofB = this.rt(w >> 2, h >> 2);
    }
    this.hasPrev = false;
  }
  // o = { w, h, samples, depth, bloom, bloomLevels, ao, aoQ, mb, dof, fxaa, ripples, invis, hurt, vig, time }
  render(scene, camera, o) {
    const r = this.r;
    this.ensure(o.w, o.h, o);
    r.setRenderTarget(this.scene);
    r.render(scene, camera);
    o.onScene?.();
    const C = this.mComp.uniforms;
    // bloom: cadeia de reduções e ampliações somadas
    if (o.bloomLevels > 0) {
      let src = this.scene.texture, sw = o.w, sh = o.h;
      for (let i = 0; i < this.mips.length; i++) {
        const U = this.mDown.uniforms;
        U.tSrc.value = src;
        U.uTexel.value.set(1 / sw, 1 / sh);
        U.uPrefilter.value = i === 0 ? 1 : 0;
        this.pass(this.mDown, this.mips[i]);
        src = this.mips[i].texture;
        sw = this.mips[i].width;
        sh = this.mips[i].height;
      }
      for (let i = this.mips.length - 1; i > 0; i--) {
        const U = this.mUp.uniforms;
        U.tSrc.value = this.mips[i].texture;
        U.uTexel.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
        this.pass(this.mUp, this.mips[i - 1], false);
      }
      C.tBloom.value = this.mips[0].texture;
      C.uBloom.value = o.bloom;
    } else {
      C.tBloom.value = this.black;
      C.uBloom.value = 0;
    }
    const near = camera.near, far = camera.far;
    if (o.ao && this.aoRaw) {
      const A = this.mAO.uniforms;
      A.tDepth.value = this.scene.depthTexture;
      A.uTexel.value.set(1 / this.aoRaw.width, 1 / this.aoRaw.height);
      A.uProjInv.value.copy(camera.projectionMatrixInverse);
      A.uProjScale.value = this.aoRaw.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
      A.uSamples.value = o.aoQ >= 2 ? 14 : 8;
      A.uRadius.value = o.aoQ >= 2 ? 1.1 : 0.85;
      A.uNear.value = near;
      A.uFar.value = far;
      this.pass(this.mAO, this.aoRaw);
      const B = this.mAOBlur.uniforms;
      B.tSrc.value = this.aoRaw.texture;
      B.tDepth.value = this.scene.depthTexture;
      B.uTexel.value.set(1 / this.aoBlur.width, 1 / this.aoBlur.height);
      B.uNear.value = near;
      B.uFar.value = far;
      this.pass(this.mAOBlur, this.aoBlur);
      C.tAO.value = this.aoBlur.texture;
      C.uAO.value = o.aoQ >= 2 ? 0.85 : 0.7;
    } else {
      C.tAO.value = this.white;
      C.uAO.value = 0;
    }
    if (o.dof && this.dofA) {
      const U = this.mDown.uniforms;
      U.uPrefilter.value = 0;
      U.tSrc.value = this.scene.texture;
      U.uTexel.value.set(2 / o.w, 2 / o.h);
      this.pass(this.mDown, this.dofA);
      U.tSrc.value = this.dofA.texture;
      U.uTexel.value.set(1.5 / this.dofA.width, 1.5 / this.dofA.height);
      this.pass(this.mDown, this.dofB);
      C.tBlur.value = this.dofB.texture;
      C.uDof.value = o.dof;
    } else {
      C.tBlur.value = this.black;
      C.uDof.value = 0;
    }
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    C.uInvVP.value.copy(this.vp).invert();
    C.uPrevVP.value.copy(this.hasPrev ? this.prevVP : this.vp);
    this.prevVP.copy(this.vp);
    this.hasPrev = true;
    C.tScene.value = this.scene.texture;
    C.tDepth.value = this.scene.depthTexture || this.white;
    C.uHasDepth.value = this.scene.depthTexture ? 1 : 0;
    C.uMB.value = o.mb;
    C.uNear.value = near;
    C.uFar.value = far;
    C.uFocus.value = o.focus;
    C.uTime.value = o.time;
    C.uAspect.value = o.w / o.h;
    C.uVig.value = o.vig;
    C.uHurt.value = o.hurt;
    for (let i = 0; i < 6; i++) {
      const rp = o.ripples[i];
      if (rp) C.uRip.value[i].set(rp.x, rp.y, rp.r, rp.s);
      else C.uRip.value[i].set(0, 0, 0, 0);
    }
    if (o.invis) C.uInvis.value.copy(o.invis);
    else C.uInvis.value.set(0, 0, 0, 0);
    if (o.fxaa && this.ldr) {
      this.pass(this.mComp, this.ldr);
      this.mFxaa.uniforms.tSrc.value = this.ldr.texture;
      this.mFxaa.uniforms.uTexel.value.set(1 / o.w, 1 / o.h);
      this.pass(this.mFxaa, null);
    } else this.pass(this.mComp, null);
  }
};


// ============================================================================
// Sistema gráfico principal
// ============================================================================
var GFX_PART = { mul: 1 };
var GFX_SKY_FS = `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform float stars; uniform float time;
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uSunVis; uniform float uCloud; uniform float uCloudOn; varying vec3 vP;
float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1,0)), u.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * n2(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
void main(){ vec3 d = normalize(vP); float y = d.y;
  vec3 c = y > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, y)) : mix(bottom, mid, smoothstep(-0.1, 0.12, y));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  c += uSunCol * (pow(sd, 90.0) * 0.9 + pow(sd, 7.0) * 0.12) * uSunVis;
  float cov = 0.0;
  if (uCloudOn > 0.5 && y > 0.0) {
    vec2 cuv = d.xz / (y + 0.12) * 1.25 + vec2(time * 0.006, time * 0.0025);
    float n = fbm(cuv);
    cov = smoothstep(1.0 - uCloud, 1.0 - uCloud + 0.32, n) * smoothstep(0.0, 0.22, y);
    vec3 cc = mix(bottom, mid, 0.55) * 0.92 + top * 0.08;
    cc += uSunCol * pow(sd, 5.0) * 0.35 * uSunVis;
    cc *= 0.85 + 0.25 * smoothstep(0.3, 0.9, n);
    c = mix(c, cc, cov * 0.82);
  }
  vec3 cell = floor(vP * 260.0); float s = step(0.9965, h(cell)) * smoothstep(0.05, 0.4, y) * (1.0 - cov);
  s *= 0.6 + 0.4 * sin(time * 2.0 + h(cell + 1.0) * 40.0);
  gl_FragColor = vec4(c + vec3(s * stars), 1.0); }`;
var GFX_CLOUD = { dia: 0.46, entardecer: 0.55, noite: 0.36, apagao: 0.5 };
var Graphics = class {
  constructor(game) {
    this.game = game;
    this.stage = game.stage;
    this.r = game.stage.renderer;
    this.S = gfxLoadSettings();
    this.dyn = { step: 0, ceil: 99, badN: 0, goodN: 0, cool: 0, hist: [], lockUntil: 0, lastChange: "" };
    this.stats = { frames: [], cpuU: 0, cpuR: 0, gpu: null, fps: 0, avg: 0, low: 0, calls: 0, tris: 0, vis: 0 };
    this.refresh = 60;
    this.rafHist = [];
    this.ripples = [];
    this.ready = false;
    this.limiter = { acc: 0, last: 0 };
    this.time = 0;
    this.r.info.autoReset = false;
    this.detectGPU();
    if (this.S.preset === "auto") this.autoBase = this.detectPreset();
    this.eff = this.effective();
    GFX_STYLE.atual = this.eff.materiais;
    this.post = new PostFX(this.r);
    this.initDetail();
    this.initLights();
    this.upgradeSky();
    this.buildWorld();
    this.initFxPatches();
    this.initAudio();
    this.initMonitor();
    this.buildUI();
    this.hookGame();
    this.applyAll(true);
    this.dbg = { style: GFX_STYLE, part: GFX_PART, modes: GFX_MODES };
    this.prewarm();
  }
  // ---------------- Detecção de hardware ----------------
  detectGPU() {
    const gl = this.r.getContext();
    let name = "";
    try {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    } catch {
    }
    this.gpuName = String(name || "desconhecida");
    this.timerExt = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    this.gl = gl;
  }
  detectPreset() {
    const n = this.gpuName.toLowerCase(), touch = matchMedia("(pointer: coarse)").matches;
    let p = "alta";
    if (/swiftshader|llvmpipe|software|basic render/.test(n)) p = "muito_baixa";
    else if (touch || /mali|adreno|powervr|apple gpu|videocore/.test(n)) p = "baixa";
    else if (/intel|uhd|iris|hd graphics/.test(n)) p = "media";
    else if (/nvidia|geforce|rtx|gtx|radeon|amd|apple m\d/.test(n)) p = "alta";
    const cap = GFX_MODES[this.S.modo]?.preset || "alta";
    if (GFX_ORDER.indexOf(p) > GFX_ORDER.indexOf(cap)) p = cap;
    return p;
  }
  // ---------------- Parâmetros efetivos (configuração + ajuste dinâmico) ----------------
  effective() {
    const S = this.S, e = { ...S };
    if (S.preset === "auto") Object.assign(e, GFX_PRESETS[this.autoBase || "alta"]);
    else if (GFX_PRESETS[S.preset]) Object.assign(e, GFX_PRESETS[S.preset]);
    if (S.preset === "personalizada") e.prCap = S.prCap ?? 1.5;
    e.resMul = 1;
    e.grassMul = 1;
    e.shadowExtMul = 1;
    const st = S.ajusteAuto ? this.dyn.step : 0;
    // Atualização 8: escada própria do celular (nitidez é a última coisa a cair, e nunca abaixo de 1x)
    if (S.preset === "celular") {
      if (st >= 1) e.grassMul = 0.5;
      if (st >= 2) { e.efeitos = 0; e.grassMul = 0; }
      if (st >= 3) e.shadowExtMul = 0.7;
      if (st >= 4) e.sombras = 0;
      if (st >= 5) e.prCap = 1.3;
      if (st >= 6) e.materiais = "estilizado";
      if (st >= 7) { e.prCap = 1.15; e.distancia = 0; }
      if (st >= 8) e.prCap = 1;
      e.res = 1;
      return e;
    }
    const floor = GFX_MODES[S.modo]?.piso ?? 0.6;
    if (st >= 1) e.resMul = 0.9;
    if (st >= 2) {
      e.resMul = 0.82;
      e.grassMul = 0.7;
    }
    if (st >= 3) {
      e.ao = 0;
      e.bloom = Math.min(e.bloom, 1);
    }
    if (st >= 4) {
      e.resMul = 0.75;
      e.shadowExtMul = 0.75;
    }
    if (st >= 5) {
      e.motionBlur = 0;
      e.dof = false;
      e.grassMul = 0.4;
      e.resMul = 0.7;
    }
    if (st >= 6) {
      e.sombras = Math.min(e.sombras, 2);
      e.distancia = Math.max(0, e.distancia - 1);
      e.efeitos = Math.max(0, e.efeitos - 1);
    }
    if (st >= 7) {
      e.resMul = 0.6;
      e.sombras = Math.min(e.sombras, 1);
      e.grassMul = 0;
    }
    if (st >= 8) {
      e.sombras = 0;
      e.bloom = 0;
      e.aa = e.aa === "msaa" ? "fxaa" : e.aa;
    }
    e.resMul = Math.max(floor, e.resMul);
    e.res = clamp(e.resolucao * e.resMul, 0.35, 1);
    if (S.ajusteAuto && st > 0 && S.preset !== "auto") e.materiais = S.preset === "personalizada" ? S.materiais : GFX_PRESETS[S.preset]?.materiais ?? S.materiais;
    return e;
  }
  // ---------------- Aplicação ----------------
  applyAll(first = false) {
    const prev = this.eff || {}, e = this.eff = this.effective();
    const r = this.r, sun = this.stage.sun;
    // resolução
    const dpr = devicePixelRatio || 1, pr = Math.min(dpr, e.prCap || 1);
    this.usePost = e.pos || e.aa !== "off";
    r.setPixelRatio(this.usePost ? pr : pr * e.res);
    this.stage.resize();
    // sombras
    const sh = GFX_SHADOWS[e.sombras];
    const wantType = sh.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    if (r.shadowMap.enabled !== sh.on || sh.on && r.shadowMap.type !== wantType) {
      r.shadowMap.enabled = sh.on;
      r.shadowMap.type = wantType;
      sun.castShadow = sh.on;
      if (!first) this.game.scene.traverse((o) => {
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.needsUpdate = true);
      });
    }
    if (sh.on && sun.shadow.mapSize.x !== sh.size) {
      sun.shadow.mapSize.set(sh.size, sh.size);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    this.shadowExt = (sh.ext || 40) * e.shadowExtMul;
    sun.shadow.bias = sh.size >= 4096 ? -3e-4 : -6e-4;
    // texturas
    const tx = GFX_TEX[e.texturas];
    if (!this.detailRT || this.detailRT.width !== tx.size) this.genDetail(tx.size);
    this.detailRT.texture.anisotropy = Math.min(tx.aniso, r.capabilities.getMaxAnisotropy());
    this.detailRT.texture.needsUpdate = false;
    GFX_WORLD_U.uDetailOn.value = e.texturas > 0 ? 1 : 0.55;
    // efeitos
    const fx = GFX_FX[e.efeitos];
    GFX_PART.mul = fx.part;
    if (!first && (prev.efeitos !== e.efeitos)) this.resizeLightPool();
    if (this.cones) this.cones.visible = e.efeitos > 0;
    if (this.motes) this.motes.visible = e.efeitos > 0;
    const grassD = fx.grama * e.grassMul;
    if (this.grassDensity !== grassD) this.buildGrass(grassD);
    // materiais
    if (GFX_STYLE.atual !== e.materiais) this.setStyle(e.materiais);
    this.updateStatus?.();
  }
  setSetting(k, v) {
    this.S[k] = v;
    if (GFX_INDIVIDUAL.includes(k) && this.S.preset !== "personalizada") {
      const base = this.S.preset === "auto" ? GFX_PRESETS[this.autoBase] : GFX_PRESETS[this.S.preset];
      for (const kk of GFX_INDIVIDUAL) if (kk !== k && base) this.S[kk] = base[kk];
      this.S.prCap = base?.prCap ?? 1.5;
      this.S.preset = "personalizada";
    }
    if (k === "preset") {
      if (v === "auto") this.autoBase = this.detectPreset();
      else if (GFX_PRESETS[v]) Object.assign(this.S, GFX_PRESETS[v]);
      this.dyn.step = 0;
      this.dyn.ceil = 99;
    }
    if (k === "ajusteAuto" && !v) this.dyn.step = 0;
    this.save();
    this.applyAll();
    this.refreshUI();
  }
  setMode(m) {
    const M = GFX_MODES[m];
    if (!M) return;
    this.S.modo = m;
    this.S.ajusteAuto = true;
    this.S.preset = M.preset;
    Object.assign(this.S, GFX_PRESETS[M.preset]);
    if (m === "desempenho") {
      this.S.motionBlur = 0;
      this.S.dof = false;
    }
    this.dyn.step = 0;
    this.dyn.ceil = 99;
    this.save();
    this.applyAll();
    this.refreshUI();
  }
  setPreset(p, o = {}) {
    if (o.auto !== void 0) this.S.ajusteAuto = o.auto;
    this.setSetting("preset", p);
  }
  resetDefaults() {
    this.S = { ...GFX_DEFAULTS };
    this.autoBase = this.detectPreset();
    this.dyn.step = 0;
    this.dyn.ceil = 99;
    this.save();
    this.applyAll();
    this.refreshUI();
  }
  save() {
    storage.set(GFX_MOBILE() ? GFX_KEY + "-celular" : GFX_KEY, this.S); // Atualização 8: celular guarda à parte
  }
  // ---------------- Luzes: poucas luzes reais, distribuídas para as fontes mais próximas ----------------
  initLights() {
    const scene = this.game.scene, roots = [this.game.world.root, this.game.arena.root];
    this.virtual = [];
    const wp = new THREE.Vector3();
    roots.forEach((root) => {
      const found = [];
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        if (o.isPointLight) found.push(o);
      });
      found.forEach((l) => {
        l.getWorldPosition(wp);
        l.parent.remove(l);
        this.virtual.push({ src: l, pos: wp.clone(), w: 0 });
      });
    });
    this.fixed = [];
    this.fxl = [];
    this.resizeLightPool(true);
    this.lightT = 0;
  }
  addVirtualLight(l, pos, alive) {
    this.virtual.push({ src: l, pos: pos.clone(), w: 0, alive });
  }
  resizeLightPool(first = false) {
    const scene = this.game.scene, fx = GFX_FX[this.eff?.efeitos ?? 3];
    const mk = () => {
      const l = new THREE.PointLight(16777215, 0, 10, 2);
      scene.add(l);
      return l;
    };
    while (this.fixed.length < fx.luzesFixas) this.fixed.push({ l: mk(), v: null });
    while (this.fixed.length > fx.luzesFixas) scene.remove(this.fixed.pop().l);
    while (this.fxl.length < fx.luzesFx) this.fxl.push({ l: mk(), t: 1, dur: 1, i0: 0 });
    while (this.fxl.length > fx.luzesFx) scene.remove(this.fxl.pop().l);
    if (!first) scene.traverse((o) => {
      if (o.material && !o.material.isShaderMaterial) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.needsUpdate = true);
    });
  }
  flash(pos, color, intensity = 6, dist = 9, dur = 0.35) {
    if (!this.fxl.length) return;
    let best = this.fxl[0];
    for (const f of this.fxl) if (f.t / f.dur > best.t / best.dur) best = f;
    best.l.position.copy(pos);
    best.l.color.set(color);
    best.l.distance = dist;
    best.i0 = intensity;
    best.t = 0;
    best.dur = dur;
  }
  updateLights(dt) {
    const focus = this.game.player.pos;
    this.virtual = this.virtual.filter((v) => !v.alive || v.alive());
    this.lightT -= dt;
    if (this.lightT <= 0) {
      this.lightT = 0.25;
      const n = this.fixed.length, pick = Math.max(1, n > 2 ? n - 1 : n);
      const cand = this.virtual.filter((v) => v.src.intensity > 0.01).map((v) => ({ v, d: v.pos.distanceToSquared(focus) / Math.pow(v.src.distance || 20, 2) })).sort((a, b) => a.d - b.d);
      const sel = new Set(cand.slice(0, pick).filter((c) => c.d < 9).map((c) => c.v));
      this.virtual.forEach((v) => v.sel = sel.has(v));
    }
    const k = 1 - Math.exp(-dt * 5);
    for (const v of this.virtual) v.w += ((v.sel ? 1 : 0) - v.w) * k;
    const active = this.virtual.filter((v) => v.w > 0.01).sort((a, b) => b.w - a.w);
    for (let i = 0; i < this.fixed.length; i++) {
      const f = this.fixed[i], v = active[i];
      if (!v) {
        f.l.intensity = 0;
        continue;
      }
      f.l.position.copy(v.pos);
      f.l.color.copy(v.src.color);
      f.l.distance = v.src.distance;
      f.l.decay = v.src.decay;
      f.l.intensity = v.src.intensity * v.w;
    }
    for (const f of this.fxl) {
      f.t = Math.min(f.dur, f.t + dt);
      const q = 1 - f.t / f.dur;
      f.l.intensity = f.i0 * q * q;
    }
  }
  // ---------------- Sombras estáveis (texel snapping) e alcance configurável ----------------
  updateShadow() {
    const sun = this.stage.sun;
    if (!sun.castShadow) return;
    const ext = this.shadowExt, sc = sun.shadow.camera;
    if (sc.right !== ext) {
      sc.left = sc.bottom = -ext;
      sc.right = sc.top = ext;
      sc.updateProjectionMatrix();
    }
    const d = this.stage.current.sunDir, dir = this._sd || (this._sd = new THREE.Vector3());
    dir.set(d[0], d[1], d[2]).normalize();
    const right = this._sr || (this._sr = new THREE.Vector3()), up = this._su || (this._su = new THREE.Vector3());
    right.set(0, 1, 0).cross(dir);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    right.normalize();
    up.copy(dir).cross(right).normalize();
    const f = this.game.player.pos, texel = 2 * ext / sun.shadow.mapSize.x;
    const tx = Math.round(f.dot(right) / texel) * texel, ty = Math.round(f.dot(up) / texel) * texel, tz = f.dot(dir);
    const t = sun.target.position.set(0, 0, 0).addScaledVector(right, tx).addScaledVector(up, ty).addScaledVector(dir, tz);
    sun.position.copy(t).addScaledVector(dir, 90);
    sc.far = 200;
  }
  // ---------------- Céu com nuvens e brilho do sol; reflexos do céu (PMREM) ----------------
  upgradeSky() {
    const st = this.stage, U = st.skyU;
    U.uSunDir = { value: new THREE.Vector3(0, 1, 0) };
    U.uSunCol = { value: new THREE.Color() };
    U.uSunVis = { value: 1 };
    U.uCloud = { value: 0.5 };
    U.uCloudOn = { value: 1 };
    st.sky.material.fragmentShader = GFX_SKY_FS;
    st.sky.material.needsUpdate = true;
    this.envScene = new THREE.Scene();
    this.envSky = new THREE.Mesh(st.sky.geometry, st.sky.material);
    this.envScene.add(this.envSky);
    this.pmrem = new THREE.PMREMGenerator(this.r);
    this.envKey = "";
    this.envT = 0;
  }
  updateSky(dt) {
    const st = this.stage, U = st.skyU, c = st.current, tn = st.timeName || "dia";
    U.uSunDir.value.set(c.sunDir[0], c.sunDir[1], c.sunDir[2]);
    U.uSunCol.value.set(c.sun).multiplyScalar(tn === "noite" || tn === "apagao" ? 0.0 : 1);
    U.uSunVis.value = damp(U.uSunVis.value, tn === "noite" || tn === "apagao" ? 0 : 1, 1.5, dt);
    U.uCloud.value = damp(U.uCloud.value, GFX_CLOUD[tn] ?? 0.45, 1.2, dt);
    U.uCloudOn.value = this.eff.efeitos > 0 ? 1 : 0;
    // névoa acompanha a distância de renderização
    const fog = this.game.scene.fog, far = GFX_DIST[this.eff.distancia] * 1.55;
    if (fog.far > far) {
      fog.far = far;
      fog.near = Math.min(fog.near, far * 0.35);
    }
    // ambiente para reflexos (somente materiais realistas)
    this.envT -= dt;
    if (GFX_STYLE.atual === "realista") {
      const key = c.top + c.mid + c.bottom + (U.uCloud.value * 20 | 0);
      if (key !== this.envKey && this.envT <= 0) {
        this.envKey = key;
        this.envT = 0.6;
        const old = this.envRT;
        this.envRT = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 1e3);
        this.game.scene.environment = this.envRT.texture;
        old?.dispose();
      }
    } else if (this.game.scene.environment) {
      this.game.scene.environment = null;
      this.envKey = "";
    }
    GFX_RIM.value.set(c.hemiSky).multiplyScalar(0.22 * (GFX_STYLE.atual === "realista" ? 1 : 0.8));
  }
};


// ============================================================================
// Cenário: texturas de detalhe, lotes estáticos, árvores instanciadas com LOD,
// grama, decoração, cones de luz, vaga-lumes, bandeirinhas, fios e água.
// ============================================================================
var GFX_DITHER = `float gfxBayer(vec2 p){ return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }`;
var GFX_WIND = { value: 0 };
Object.assign(Graphics.prototype, {
  initDetail() {
    this.detailMat = new THREE.ShaderMaterial({ vertexShader: GFX_FSQ_VS, fragmentShader: GFX_DETAIL_FS, depthTest: false, depthWrite: false });
    this.detailScene = new THREE.Scene();
    const q = new THREE.Mesh(gfxFullscreenGeo(), this.detailMat);
    q.frustumCulled = false;
    this.detailScene.add(q);
    this.detailCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  },
  genDetail(size) {
    const old = this.detailRT;
    const rt = new THREE.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false });
    rt.texture.wrapS = rt.texture.wrapT = THREE.RepeatWrapping;
    const r = this.r, prev = r.getRenderTarget();
    r.setRenderTarget(rt);
    r.render(this.detailScene, this.detailCam);
    r.setRenderTarget(prev);
    this.detailRT = rt;
    GFX_WORLD_U.uDetail.value = rt.texture;
    old?.dispose();
  },
  // ---------- lotes estáticos ----------
  buildWorld() {
    const g = this.game, w = g.world;
    this.batches = [];
    this.styleMeshes = [];
    this.worldMats = { estilizado: gfxWorldMaterial("estilizado"), realista: gfxWorldMaterial("realista") };
    const gp = w.galpao;
    this.interior = { minX: gp.GX - 11.6, maxX: gp.GX + 11.6, minZ: gp.GZ - 6.6, maxZ: gp.GZ + 6.6 };
    this.batchRoot(w.root, true);
    this.batchRoot(g.arena.root, false);
    if (g.centro) this.batchRoot(g.centro.root, false); // Atualização 8: Centro (Capítulo 3)
    if (g.parque) this.batchRoot(g.parque.root, false); // Atualização 9: parque e Bloco de Ciências (Capítulo 2)
    this.buildTrees();
    this.buildDecor();
    this.buildCones();
    this.buildMotes();
    this.buildBunting();
    this.buildWires();
    this.upgradeWater();
    this.cullT = 0;
  },
  batchRoot(root, withInterior) {
    root.updateMatrixWorld(true);
    const items = [];
    const visit = (o) => {
      if (o.userData.dynamic) return;
      if (o.isMesh) {
        if (o.children.length || !o.geometry?.attributes?.position || o.isInstancedMesh || o.isSkinnedMesh) return;
        items.push(o);
        return;
      }
      if (o.isLight || o.isSprite || o.isPoints || o.isLine) return;
      o.children.forEach(visit);
    };
    root.children.forEach(visit);
    const groups = /* @__PURE__ */ new Map(), sigCanon = /* @__PURE__ */ new Map(), sphere = new THREE.Sphere();
    const CELL = 32;
    for (const m of items) {
      const mat = m.material;
      if (Array.isArray(mat)) continue;
      m.geometry.computeBoundingSphere();
      sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld);
      const unified = (mat.isMeshToonMaterial || mat.isMeshStandardMaterial) && !mat.map && !mat.transparent && !mat.userData.glass && mat.side !== THREE.DoubleSide;
      let mkey;
      if (unified) mkey = "U";
      else {
        const sg = gfxMatSig(mat);
        if (!sigCanon.has(sg)) sigCanon.set(sg, mat);
        const canon = mat.isMeshBasicMaterial && !mat.userData.glass ? sigCanon.get(sg) : mat;
        mkey = canon.uuid;
        m.userData.canon = canon;
      }
      const big = sphere.radius > 2.6;
      const huge = sphere.radius > 60;
      const c = sphere.center;
      const inside = withInterior && c.x > this.interior.minX && c.x < this.interior.maxX && c.z > this.interior.minZ && c.z < this.interior.maxZ && c.y < 5.9;
      const cell = huge ? "H" : Math.floor(c.x / CELL) + ":" + Math.floor(c.z / CELL);
      const key = [cell, mkey, m.castShadow ? 1 : 0, m.receiveShadow ? 1 : 0, big ? 1 : 0, inside ? 1 : 0, m.renderOrder].join("/");
      let gr = groups.get(key);
      if (!gr) groups.set(key, gr = { items: [], unified, mat: unified ? null : m.userData.canon || mat, cast: m.castShadow, recv: m.receiveShadow, det: !big && !huge, inside, renderOrder: m.renderOrder });
      const base = mat.userData?.toon || mat;
      gr.items.push({ mesh: m, color: unified ? base.color.clone() : null, kind: unified ? gfxKindOf(base) : 0, ao: m.userData.semAO ? false : true });
    }
    for (const gr of groups.values()) {
      const geo = gfxMergeMeshes(gr.items, gr.unified);
      const mat = gr.unified ? this.worldMats[GFX_STYLE.atual] : gfxStyledAny(gr.mat);
      const bm = new THREE.Mesh(geo, mat);
      bm.castShadow = gr.cast;
      bm.receiveShadow = gr.recv;
      bm.renderOrder = gr.renderOrder;
      bm.matrixAutoUpdate = false;
      bm.userData.batch = { det: gr.det, inside: gr.inside, unified: gr.unified, src: gr.mat, r: geo.boundingSphere.radius, c: geo.boundingSphere.center };
      root.add(bm);
      this.batches.push(bm);
      if (!gr.unified) this.styleMeshes.push({ mesh: bm, src: gr.mat });
    }
    for (const it of items) {
      it.parent?.remove(it);
      it.geometry.dispose();
    }
  },
  // alterna o estilo de material em tudo (cenário, personagens, árvores)
  setStyle(style) {
    GFX_STYLE.atual = style;
    for (const b of this.batches) if (b.userData.batch.unified) b.material = this.worldMats[style];
    for (const s of this.styleMeshes) s.mesh.material = gfxStyledAny(s.src);
    this.game.scene.traverse((o) => {
      if (!o.isMesh || o.userData.batch || o === this.game.player) return;
      if (o.material && !Array.isArray(o.material)) o.material = gfxStyledAny(o.material);
    });
    (this.styleHooks || []).forEach((f) => f(style));
    const p = this.game.player;
    if (p.invK > 0) p.invK = Math.min(p.invK, 0.999);
    this.envKey = "";
  },
  // ---------- árvores instanciadas com 3 níveis de detalhe e transição suave (dithering) ----------
  buildTrees() {
    const trees = GFX_TREES;
    if (!trees.length) return;
    const root = this.game.world.root;
    this.treeLod = { lv: [], t: 0, last: new THREE.Vector3(1e9, 0, 0) };
    const details = [2, 1, 0], ranges = [32, 75];
    this.treeLod.ranges = ranges;
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.4, 9);
    const mkMat = (style, kind, vc, wind) => {
      const base = style === "realista" ? new THREE.MeshStandardMaterial({ color: 16777215, roughness: kind === "casca" ? 0.95 : 0.85, metalness: 0, envMapIntensity: 0.7 }) : new THREE.MeshToonMaterial({ color: 16777215, gradientMap: getGradient() });
      base.onBeforeCompile = (sh) => {
        sh.uniforms.uWind = GFX_WIND;
        sh.vertexShader = "attribute vec2 aFade; varying vec2 vFade; uniform float uWind;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
          vFade = aFade;
          ${wind ? "vec3 ip = instanceMatrix[3].xyz; float ph = ip.x * 0.37 + ip.z * 0.21; transformed.x += sin(uWind * 1.3 + ph) * 0.06 * (position.y + 1.0); transformed.z += cos(uWind * 1.1 + ph * 1.7) * 0.05 * (position.y + 1.0);" : ""}`);
        sh.fragmentShader = "varying vec2 vFade;\n" + GFX_DITHER + "\n" + sh.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          float gb = gfxBayer(gl_FragCoord.xy); if (vFade.y < 0.5 ? gb >= vFade.x : gb < 1.0 - vFade.x) discard;`);
      };
      base.customProgramCacheKey = () => "gfxTree" + style + (wind ? "w" : "");
      return base;
    };
    const mats = { estilizado: { trunk: mkMat("estilizado", "casca", false, false), leaf: mkMat("estilizado", "folhagem", true, true) }, realista: { trunk: mkMat("realista", "casca", false, false), leaf: mkMat("realista", "folhagem", true, true) } };
    this.treeMats = mats;
    const nTr = trees.length, nBl = trees.length * 3;
    for (let L = 0; L < 3; L++) {
      const leafGeo = new THREE.IcosahedronGeometry(1, details[L]);
      const mk = (geo, mat, n, cast) => {
        const im = new THREE.InstancedMesh(geo, mat, n);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        const fade = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
        fade.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute("aFade", fade);
        im.castShadow = cast;
        im.receiveShadow = true;
        im.count = 0;
        im.frustumCulled = false;
        root.add(im);
        return im;
      };
      const trunk = mk(L === 0 ? trunkGeo : trunkGeo.clone(), mats[GFX_STYLE.atual].trunk, nTr, L < 2);
      const leaf = mk(leafGeo, mats[GFX_STYLE.atual].leaf, nBl, L < 2);
      leaf.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(nBl * 3), 3);
      trunk.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(nTr * 3), 3);
      this.treeLod.lv.push({ trunk, leaf });
    }
    const trunkCol = new THREE.Color("#5a3e2e");
    trees.forEach((t, i) => {
      const rng = seeded(31 + i * 7);
      t.mTrunk = new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.h / 2, t.z), new THREE.Quaternion(), new THREE.Vector3(t.s, t.s, t.s));
      t.cTrunk = trunkCol.clone().multiplyScalar(0.85 + rng() * 0.3);
      t.mBlobs = t.blobs.map((b) => new THREE.Matrix4().compose(new THREE.Vector3(b.x, b.y, b.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(b.rx, b.ry, b.rz)), new THREE.Vector3(b.r, b.r * (0.9 + rng() * 0.2), b.r)));
      t.cBlobs = t.blobs.map(() => {
        const c = t.cor.clone(), hsl = {};
        c.getHSL(hsl);
        return c.setHSL(hsl.h + (rng() - 0.5) * 0.03, clamp(hsl.s * (0.9 + rng() * 0.2), 0, 1), clamp(hsl.l * (0.88 + rng() * 0.24), 0, 1));
      });
    });
    this.styleHooks = this.styleHooks || [];
    this.styleHooks.push((style) => this.treeLod.lv.forEach((lv) => {
      lv.trunk.material = mats[style].trunk;
      lv.leaf.material = mats[style].leaf;
    }));
  },
  updateTrees(force) {
    const T = this.treeLod;
    if (!T) return;
    const cam = this.stage.camera.position;
    if (!force && cam.distanceToSquared(T.last) < 0.5) return;
    T.last.copy(cam);
    const band = 5, [r0, r1] = T.ranges.map((r) => r * (0.75 + this.eff.distancia * 0.12));
    const counts = [0, 0, 0], bcounts = [0, 0, 0];
    const put = (L, t, fade, mode) => {
      const lv = T.lv[L], i = counts[L]++;
      lv.trunk.setMatrixAt(i, t.mTrunk);
      lv.trunk.setColorAt(i, t.cTrunk);
      lv.trunk.geometry.attributes.aFade.setXY(i, fade, mode);
      for (let k = 0; k < 3; k++) {
        const j = bcounts[L]++;
        lv.leaf.setMatrixAt(j, t.mBlobs[k]);
        lv.leaf.setColorAt(j, t.cBlobs[k]);
        lv.leaf.geometry.attributes.aFade.setXY(j, fade, mode);
      }
    };
    for (const t of GFX_TREES) {
      const d = Math.hypot(t.x - cam.x, t.z - cam.z);
      if (d < r0 - band) put(0, t, 1, 0);
      else if (d < r0 + band) {
        const w = smooth01((d - (r0 - band)) / (2 * band));
        put(0, t, 1 - w, 0);
        put(1, t, w, 1);
      } else if (d < r1 - band) put(1, t, 1, 0);
      else if (d < r1 + band) {
        const w = smooth01((d - (r1 - band)) / (2 * band));
        put(1, t, 1 - w, 0);
        put(2, t, w, 1);
      } else put(2, t, 1, 0);
    }
    T.lv.forEach((lv, L) => {
      lv.trunk.count = counts[L];
      lv.leaf.count = bcounts[L];
      for (const im of [lv.trunk, lv.leaf]) {
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.geometry.attributes.aFade.needsUpdate = true;
        im.visible = im.count > 0;
      }
    });
  },
  // ---------- grama instanciada por células, com vento e desaparecimento suave na distância ----------
  grassMaterial(style) {
    const m = style === "realista" ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.5 }) : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: getGradient(), side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uWind = GFX_WIND;
      sh.uniforms.uGrassFar = this.grassFarU;
      sh.vertexShader = "uniform float uWind; uniform float uGrassFar;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vec3 gip = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float gdf = 1.0 - smoothstep(uGrassFar * 0.65, uGrassFar, distance(cameraPosition.xz, gip.xz));
        float gh = max(position.y, 0.0);
        transformed.x += sin(uWind * 2.1 + gip.x * 0.5 + gip.z * 0.3) * 0.09 * gh * 2.5;
        transformed.z += cos(uWind * 1.7 + gip.z * 0.45) * 0.06 * gh * 2.5;
        transformed *= gdf;`);
    };
    m.customProgramCacheKey = () => "gfxGrass" + style;
    return m;
  },
  buildGrass(density) {
    this.grassDensity = density;
    this.grassFarU = this.grassFarU || { value: 40 };
    (this.grass || []).forEach((im) => {
      im.parent?.remove(im);
      im.dispose();
    });
    this.grass = [];
    if (!(density > 0)) return;
    if (!this.grassMats) {
      this.grassMats = { estilizado: this.grassMaterial("estilizado"), realista: this.grassMaterial("realista") };
      this.styleHooks = this.styleHooks || [];
      this.styleHooks.push((s) => (this.grass || []).forEach((im) => im.material = im.userData.flor ? this.flowerMats[s] : this.grassMats[s]));
      this.flowerMats = { estilizado: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: getGradient(), side: THREE.DoubleSide }), realista: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }) };
      for (const s in this.flowerMats) {
        const fm = this.flowerMats[s], gm = this.grassMats[s];
        fm.onBeforeCompile = gm.onBeforeCompile;
        fm.customProgramCacheKey = () => "gfxGrass" + s;
      }
    }
    if (!this.tuftGeo) this.tuftGeo = gfxTuftGeo(), this.flowerGeo = gfxFlowerGeo();
    const map = this.game.world.map, col = this.game.colliders;
    const blocked = (x, z) => {
      if (z > 96 ? Math.abs(x) > 50.5 || z > 204.5 : Math.abs(x) > 90.5 || Math.abs(z) > 90.5) return true; // Atualização 9: o parque também tem grama
      for (const e of map) {
        if (e.tipo === "arvore") continue;
        const m = e.tipo === "rua" ? 1.6 : 0.5;
        if (e.r !== void 0 && e.w === void 0) {
          if (Math.hypot(x - e.x, z - e.z) < e.r + m) return true;
        } else if (e.w !== void 0 && Math.abs(x - e.x) < e.w / 2 + m && Math.abs(z - e.z) < e.d / 2 + m) return true;
      }
      return !!col.pointInside(x, 0.15, z);
    };
    const CELL = 16, rng = seeded(97), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const flowerCols = ["#ffd23f", "#ff7ab8", "#ffffff", "#c9a2ff", "#ff9a3c"].map((h) => new THREE.Color(h));
    const cells = [];
    for (let cx = -96; cx < 96; cx += CELL) for (let cz = -96; cz < 96; cz += CELL) cells.push([cx, cz]);
    if (this.game.parque) for (let cx = -64; cx < 64; cx += CELL) for (let cz = 96; cz < 208; cz += CELL) cells.push([cx, cz]);
    for (const [cx, cz] of cells) {
      const pts = [], fls = [];
      const n = Math.round(CELL * CELL * density * 0.55);
      for (let i = 0; i < n; i++) {
        const x = cx + rng() * CELL, z = cz + rng() * CELL;
        if (blocked(x, z)) continue;
        if (rng() < 0.05) fls.push([x, z]);
        else pts.push([x, z]);
      }
      const mk = (list, geo, flor) => {
        if (!list.length) return;
        const im = new THREE.InstancedMesh(geo, flor ? this.flowerMats[GFX_STYLE.atual] : this.grassMats[GFX_STYLE.atual], list.length);
        im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 3), 3);
        list.forEach(([x, z], i) => {
          e.set((rng() - 0.5) * 0.25, rng() * 6.28, (rng() - 0.5) * 0.25);
          q.setFromEuler(e);
          const sc = 0.7 + rng() * 0.7;
          s.set(sc, sc * (0.8 + rng() * 0.5), sc);
          p.set(x, 0.01, z);
          mtx.compose(p, q, s);
          im.setMatrixAt(i, mtx);
          if (flor) c.copy(flowerCols[Math.floor(rng() * flowerCols.length)]);
          else c.setRGB(0.82 + rng() * 0.22, 0.86 + rng() * 0.2, 0.78 + rng() * 0.16);
          im.setColorAt(i, c);
        });
        im.castShadow = false;
        im.receiveShadow = true;
        im.userData.flor = flor;
        im.userData.cell = new THREE.Vector3(cx + CELL / 2, 0, cz + CELL / 2);
        im.computeBoundingSphere();
        this.game.world.root.add(im);
        this.grass.push(im);
      };
      mk(pts, this.tuftGeo, false);
      mk(fls, this.flowerGeo, true);
    }
  },
  // ---------- arbustos, lixeiras, caixas de correio, antenas e aparelhos de ar ----------
  buildDecor() {
    const root = this.game.world.root, rng = seeded(41);
    const bushes = [], bins = [], posts = [], antennas = [], acs = [];
    for (const h of GFX_HOUSES) {
      const fz = h.z + h.face * (h.d / 2 + 0.55);
      const wx = h.x + h.w * 0.18;
      for (let k = -1; k <= 1; k++) if (rng() < 0.85) bushes.push([wx + k * 0.75 + (rng() - 0.5) * 0.2, fz + (rng() - 0.5) * 0.2, 0.5 + rng() * 0.3]);
      if (rng() < 0.7) bins.push([h.x + h.w * 0.44, h.z + h.face * (h.d / 2 + 2.3), rng() * 6.28]);
      if (rng() < 0.8) posts.push([h.x - h.w * 0.42, h.z + h.face * (h.d / 2 + 2.6)]);
      if (!h.flat && rng() < 0.55) antennas.push([h.x - h.w * 0.2, h.h + 1.2, h.z]);
      if (rng() < 0.6) acs.push([h.x + (rng() < 0.5 ? -1 : 1) * (h.w / 2 + 0.25), 2.3 + rng() * 1.5, h.z + (rng() - 0.5) * h.d * 0.5]);
    }
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const inst = (geo, mat, list, fn, cast = true) => {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((it, i) => {
        fn(it, p, q, s, c, i);
        mtx.compose(p, q, s);
        im.setMatrixAt(i, mtx);
        if (im.instanceColor || c.__set) im.setColorAt(i, c);
      });
      im.castShadow = cast;
      im.receiveShadow = true;
      root.add(im);
      im.computeBoundingSphere();
      this.decor.push(im);
      return im;
    };
    this.decor = [];
    const bushGeo = new THREE.IcosahedronGeometry(1, 1);
    const leafT = toonK("folhagem", "#3f7a4a"), plast = toonK("plastico", "#3d6b4f"), metal = toonK("metal", "#7a8292"), box = toonK("metal", "#c94a3a"), acM = toonK("metal", "#d8dde4");
    const bim = inst(bushGeo, leafT, bushes, ([x, z, r], p2, q2, s2, c2) => {
      p2.set(x, r * 0.55, z);
      q2.setFromEuler(new THREE.Euler(rng(), rng(), rng()));
      s2.set(r, r * 0.8, r);
    });
    if (bim) {
      bim.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(bushes.length * 3), 3);
      bushes.forEach((_, i) => bim.setColorAt(i, c.setHSL(0.33 + (rng() - 0.5) * 0.06, 0.4, 0.75 + rng() * 0.4)));
    }
    inst(new THREE.CylinderGeometry(0.3, 0.26, 0.95, 12), plast, bins, ([x, z, r], p2, q2, s2) => {
      p2.set(x, 0.475, z);
      q2.setFromEuler(new THREE.Euler(0, r, 0));
      s2.set(1, 1, 1);
    });
    inst(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), toonK("plastico", "#2c4a38"), bins, ([x, z], p2, q2, s2) => {
      p2.set(x, 0.99, z);
      q2.identity();
      s2.set(1, 1, 1);
    }, false);
    inst(new THREE.BoxGeometry(0.07, 1.1, 0.07), metal, posts, ([x, z], p2, q2, s2) => {
      p2.set(x, 0.55, z);
      q2.identity();
      s2.set(1, 1, 1);
    }, false);
    inst(new THREE.BoxGeometry(0.34, 0.26, 0.48), box, posts, ([x, z], p2, q2, s2) => {
      p2.set(x, 1.2, z);
      q2.identity();
      s2.set(1, 1, 1);
    });
    inst(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5), metal, antennas, ([x, y, z], p2, q2, s2) => {
      p2.set(x, y + 0.6, z);
      q2.identity();
      s2.set(1, 1, 1);
    }, false);
    inst(new THREE.BoxGeometry(1.1, 0.04, 0.04), metal, antennas, ([x, y, z], p2, q2, s2) => {
      p2.set(x, y + 1.3, z);
      q2.identity();
      s2.set(1, 1, 1);
    }, false);
    inst(new THREE.BoxGeometry(0.45, 0.6, 0.85), acM, acs, ([x, y, z], p2, q2, s2) => {
      p2.set(x, y, z);
      q2.identity();
      s2.set(1, 1, 1);
    });
    this.styleHooks = this.styleHooks || [];
    this.styleHooks.push(() => this.decor.forEach((im) => im.material = gfxStyled(im.material)));
  },
  // ---------- cones de luz dos postes (iluminação volumétrica falsa, barata) ----------
  buildCones() {
    if (!GFX_LAMPS.length) return;
    const geo = new THREE.CylinderGeometry(0.2, 2.5, 4.7, 22, 1, true);
    geo.translate(0, -2.35, 0);
    this.coneU = { uNight: { value: 0 }, uTime: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.coneU,
      vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV; varying vec3 vW;
        void main(){ vY = -position.y / 4.7; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz;
          vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uNight; uniform float uTime; varying float vY; varying vec3 vN; varying vec3 vV; varying vec3 vW;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
          float fall = (1.0 - vY) * smoothstep(0.0, 0.08, vY) * smoothstep(1.0, 0.75, vY);
          float dust = 0.85 + 0.15 * sin(vW.y * 6.0 + uTime * 0.7 + vW.x * 2.0);
          float a = edge * fall * dust * uNight * 0.13;
          gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * a, a); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide
    });
    const im = new THREE.InstancedMesh(geo, mat, GFX_LAMPS.length);
    const m = new THREE.Matrix4();
    GFX_LAMPS.forEach((l, i) => im.setMatrixAt(i, m.makeTranslation(l.x, l.y - 0.1, l.z)));
    im.computeBoundingSphere();
    im.castShadow = im.receiveShadow = false;
    im.renderOrder = 2;
    this.game.world.root.add(im);
    this.cones = im;
  },
  // ---------- vaga-lumes e mariposas animados na GPU ----------
  buildMotes() {
    const N = 160, pos = new Float32Array(N * 3), ph = new Float32Array(N), rng = seeded(5);
    const spots = GFX_LAMPS.map((l) => [l.x, l.y - 0.6, l.z, 1.2]).concat(GFX_TREES.filter((_, i) => i < 12).map((t) => [t.x, 1.5, t.z, 3]));
    for (let i = 0; i < N; i++) {
      const sp = spots[i % spots.length] || [0, 2, 0, 3];
      pos[i * 3] = sp[0] + (rng() - 0.5) * sp[3] * 2;
      pos[i * 3 + 1] = sp[1] + (rng() - 0.5) * 1.2;
      pos[i * 3 + 2] = sp[2] + (rng() - 0.5) * sp[3] * 2;
      ph[i] = rng() * 100;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
    this.motesU = { uNight: { value: 0 }, uTime: { value: 0 }, uScale: { value: 300 } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.motesU,
      vertexShader: `attribute float aPh; uniform float uTime; uniform float uScale; varying float vA;
        void main(){ vec3 p = position + vec3(sin(uTime * 0.7 + aPh) * 0.8, sin(uTime * 1.1 + aPh * 1.7) * 0.35, cos(uTime * 0.6 + aPh * 0.8) * 0.8);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = 0.5 + 0.5 * sin(uTime * 3.0 + aPh * 5.0);
          gl_PointSize = 0.11 * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uNight; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
        float a = smoothstep(0.5, 0.0, r) * vA * uNight; gl_FragColor = vec4(vec3(1.3, 1.15, 0.55) * a, a); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    this.game.world.root.add(pts);
    this.motes = pts;
  },
  // ---------- bandeirinhas na praça (balançam com o vento) ----------
  buildBunting() {
    const PX = 28, PZ = 30, top = new THREE.Vector3(PX, 6.1, PZ);
    const corners = [[PX - 11, PZ - 11], [PX + 11, PZ + 11], [PX - 11, PZ + 11], [PX + 11, PZ - 11]];
    const flags = [], lines = [];
    corners.forEach(([x, z]) => {
      const a = new THREE.Vector3(x + 1.2, 4.95, z);
      const len = a.distanceTo(top), n = Math.floor(len / 0.85);
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n, pnt = a.clone().lerp(top, t);
        pnt.y -= Math.sin(t * Math.PI) * 0.9;
        if (prev) lines.push(prev.x, prev.y, prev.z, pnt.x, pnt.y, pnt.z);
        prev = pnt;
        if (i > 0 && i < n) flags.push({ p: pnt, yaw: Math.atan2(top.x - a.x, top.z - a.z) + Math.PI / 2 });
      }
    });
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(lines), 3));
    this.game.world.root.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 3815994 })));
    const fg = new THREE.BufferGeometry();
    fg.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-0.22, 0, 0, 0.22, 0, 0, 0, -0.42, 0]), 3));
    fg.setAttribute("normal", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    fg.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 0.5, 0]), 2));
    const mats = {};
    for (const st of ["estilizado", "realista"]) {
      const m = st === "realista" ? new THREE.MeshStandardMaterial({ color: 16777215, roughness: 0.8, side: THREE.DoubleSide }) : new THREE.MeshToonMaterial({ color: 16777215, gradientMap: getGradient(), side: THREE.DoubleSide });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uWind = GFX_WIND;
        sh.vertexShader = "uniform float uWind;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
          float fp = instanceMatrix[3].x * 1.3 + instanceMatrix[3].z * 0.9; transformed.z += sin(uWind * 3.2 + fp) * 0.16 * (-position.y / 0.42);`);
      };
      m.customProgramCacheKey = () => "gfxFlag" + st;
      mats[st] = m;
    }
    const im = new THREE.InstancedMesh(fg, mats[GFX_STYLE.atual], flags.length);
    const cols = ["#ff4d6d", "#ffd23f", "#4fc36a", "#3d8bff", "#ff8ad8", "#ffffff", "#ff9a3c"].map((h) => new THREE.Color(h));
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    flags.forEach((f, i) => {
      q.setFromEuler(new THREE.Euler(0, f.yaw, 0));
      im.setMatrixAt(i, mtx.compose(f.p, q, one));
      im.setColorAt(i, cols[i % cols.length]);
    });
    im.castShadow = true;
    im.computeBoundingSphere();
    this.game.world.root.add(im);
    this.styleHooks = this.styleHooks || [];
    this.styleHooks.push((s) => im.material = mats[s]);
  },
  // ---------- fios elétricos entre os postes da rua principal ----------
  buildWires() {
    const pts = [];
    const row = (z, x0, dx, n, side) => {
      for (let i = 0; i < n - 1; i++) {
        const ax = x0 + i * dx, bx = ax + dx;
        for (const off of [0, 0.25]) {
          let prev = null;
          for (let k = 0; k <= 12; k++) {
            const t = k / 12, x = ax + (bx - ax) * t, y = 5.18 - off - Math.sin(t * Math.PI) * 0.55;
            const p = [x, y, z + side * 0.05];
            if (prev) pts.push(...prev, ...p);
            prev = p;
          }
        }
      }
    };
    row(-6.2, -84, 21, 9, 1);
    row(6.2, -74, 21, 9, -1);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 1710114 }));
    this.game.world.root.add(l);
  },
  // ---------- água do chafariz com ondulações e reflexo do céu ----------
  upgradeWater() {
    let water = null;
    this.game.world.root.traverse((o) => {
      if (o.userData.gfxWater) water = o;
    });
    if (!water) return;
    const U = this.stage.skyU;
    this.waterU = { uTime: { value: 0 }, top: U.top, mid: U.mid, bottom: U.bottom, uSun: U.uSunCol };
    water.material = new THREE.ShaderMaterial({
      uniforms: this.waterU,
      vertexShader: `varying vec3 vW; varying vec2 vL; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vL = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime; uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform vec3 uSun; varying vec3 vW; varying vec2 vL;
        void main(){ float r = length(vL); float w = sin(r * 9.0 - uTime * 3.2) * 0.5 + sin(vL.x * 5.0 + uTime * 1.3) * 0.25 + sin(vL.y * 6.0 - uTime * 1.7) * 0.25;
          vec3 n = normalize(vec3(cos(r * 9.0 - uTime * 3.2) * vL.x / max(r, 1e-3) * 0.25, 1.0, cos(r * 9.0 - uTime * 3.2) * vL.y / max(r, 1e-3) * 0.25));
          vec3 v = normalize(cameraPosition - vW); float f = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          vec3 deep = vec3(0.09, 0.32, 0.45); vec3 refl = mix(mid, top, 0.4);
          vec3 c = mix(deep, refl, 0.35 + f * 0.6) + uSun * pow(max(dot(reflect(-v, n), normalize(vec3(-0.5, 0.85, -0.35))), 0.0), 60.0) * 0.6 + vec3(0.06) * w;
          gl_FragColor = vec4(c, 0.86); }`,
      transparent: true,
      depthWrite: false
    });
  },
  // ---------- culling por distância e oclusão do interior do galpão ----------
  updateCulling() {
    const cam = this.stage.camera.position, dist = GFX_DIST[this.eff.distancia];
    const I = this.interior, door = !!this.game.doorOpen;
    const camInside = cam.x > I.minX - 0.5 && cam.x < I.maxX + 0.5 && cam.z > I.minZ - 0.5 && cam.z < I.maxZ + 0.5 && cam.y < 6.2;
    const frontView = door && cam.z < I.minZ && Math.abs(cam.x - (I.minX + I.maxX) / 2) < 40 && cam.z > I.minZ - 45;
    const pl = this.game.player.pos;
    const plInside = pl.x > I.minX && pl.x < I.maxX && pl.z > I.minZ && pl.z < I.maxZ;
    const showInterior = camInside || frontView || plInside;
    let hidden = 0;
    for (const b of this.batches) {
      const u = b.userData.batch;
      let vis = true;
      if (u.inside && !showInterior) vis = false;
      else if (u.det) vis = cam.distanceTo(u.c) - u.r < dist;
      b.visible = vis;
      if (!vis) hidden++;
    }
    this.culled = hidden;
    this.interiorVisible = showInterior;
    const gd = GFX_GRASS_DIST[this.eff.distancia] * (0.7 + 0.3 * Math.min(1, this.grassDensity || 0));
    if (this.grassFarU) this.grassFarU.value = gd;
    for (const im of this.grass || []) im.visible = gd > 0 && Math.hypot(cam.x - im.userData.cell.x, cam.z - im.userData.cell.z) < gd + 12;
  }
});
function smooth01(x) {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
}
function gfxTuftGeo() {
  const pos = [], col = [], nor = [];
  const base = new THREE.Color("#3e6a34"), tip = new THREE.Color("#a9cf6a");
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI + (i % 2) * 0.3, r = 0.12 + (i % 3) * 0.05, h = 0.26 + (i * 37 % 10) / 10 * 0.2;
    const cx = Math.cos(a) * 0.05, cz = Math.sin(a) * 0.05, dx = Math.cos(a + Math.PI / 2) * 0.035, dz = Math.sin(a + Math.PI / 2) * 0.035;
    const lean = 0.08 * (i % 2 ? 1 : -1);
    pos.push(cx - dx, 0, cz - dz, cx + dx, 0, cz + dz, cx + Math.cos(a) * lean, h, cz + Math.sin(a) * lean);
    for (let k = 0; k < 3; k++) nor.push(0, 1, 0);
    col.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(col), 3));
  return g;
}
function gfxFlowerGeo() {
  const pos = [], col = [], nor = [];
  const stem = new THREE.Color("#3e6a34");
  pos.push(-0.01, 0, 0, 0.01, 0, 0, 0, 0.3, 0);
  for (let k = 0; k < 3; k++) nor.push(0, 1, 0), col.push(stem.r, stem.g, stem.b);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, b = a + Math.PI * 2 / 5;
    pos.push(0, 0.3, 0, Math.cos(a) * 0.07, 0.31, Math.sin(a) * 0.07, Math.cos(b) * 0.07, 0.31, Math.sin(b) * 0.07);
    for (let k = 0; k < 3; k++) nor.push(0, 1, 0), col.push(1, 1, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(col), 3));
  return g;
}


// ============================================================================
// Poderes: novo shader dos campos de força (ondulação, reflexos, células, impacto)
// ============================================================================
// shaders novos dos campos de força (usados por energyMaterial em core/fx.js)
function gfxEnergyShader(kind) {
  return kind === 'vs' ? `
uniform float uTime; uniform float uHit;
varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW; varying vec3 vO;
void main(){
vUv = uv; vO = position;
vec3 p = position + normal * (sin(dot(position, vec3(3.1, 2.7, 3.7)) * 2.0 + uTime * 4.0) * 0.012 + uHit * 0.045 * sin(length(position) * 14.0 - uTime * 24.0));
vec4 wp = modelMatrix * vec4(p, 1.0);
vW = wp.xyz;
vN = normalize(mat3(modelMatrix) * normal);
vV = normalize(cameraPosition - wp.xyz);
gl_Position = projectionMatrix * viewMatrix * wp;
}` : `
uniform float uTime; uniform float uOpacity; uniform float uHit; uniform float uDensity; uniform float uFade; uniform float uCrack; uniform float uLow;
uniform vec3 uColor; uniform vec3 uHitPos;
varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW; varying vec3 vO;
float hexDist(vec2 p){ p = abs(p); return max(dot(p, normalize(vec2(1.0, 1.73))), p.x); }
vec4 hexGv(vec2 uv){ vec2 r = vec2(1.0, 1.73); vec2 h = r * 0.5; vec2 a = mod(uv, r) - h; vec2 b = mod(uv - h, r) - h; vec2 gv = dot(a,a) < dot(b,b) ? a : b; return vec4(gv, uv - gv); }
float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
float a = hs(i.xy + i.z * 17.0), b = hs(i.xy + vec2(1,0) + i.z * 17.0), c = hs(i.xy + vec2(0,1) + i.z * 17.0), d = hs(i.xy + vec2(1,1) + i.z * 17.0);
float e = hs(i.xy + (i.z + 1.0) * 17.0), g = hs(i.xy + vec2(1,0) + (i.z + 1.0) * 17.0), h2 = hs(i.xy + vec2(0,1) + (i.z + 1.0) * 17.0), k = hs(i.xy + vec2(1,1) + (i.z + 1.0) * 17.0);
return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y), mix(mix(e, g, f.x), mix(h2, k, f.x), f.y), f.z); }
void main(){
float ndv = abs(dot(normalize(vN), normalize(vV)));
float fres = pow(1.0 - ndv, 2.2);
vec4 hx = hexGv(vUv * vec2(uDensity, uDensity * 0.55));
float edge = 0.5 - hexDist(hx.xy);
float lines = smoothstep(0.06, 0.0, edge);
float cellPulse = smoothstep(0.86, 1.0, sin(uTime * 1.6 + hs(hx.zw) * 40.0)) * smoothstep(0.2, 0.05, hexDist(hx.xy) - 0.3);
float scan = 0.5 + 0.5 * sin(vW.y * 5.0 - uTime * 4.0);
float flow = n3(vW * 1.7 + vec3(0.0, -uTime * 0.7, uTime * 0.3));
flow = smoothstep(0.55, 0.95, n3(vW * 3.3 + flow * 2.0 + vec3(uTime * 0.4, 0.0, 0.0)));
float hd = distance(vW, uHitPos);
float ring = exp(-pow((hd - (1.0 - uHit) * 2.6) * 3.0, 2.0)) * uHit;
float crack = uCrack * step(0.82, fract(sin(dot(floor(vUv * 14.0), vec2(12.9898, 78.233))) * 43758.5453));
float flick = 1.0 - uLow * (0.45 + 0.45 * step(0.5, fract(uTime * 9.0)));
float a = (0.06 + fres * 0.85 + lines * (0.22 + 0.28 * scan) + cellPulse * 0.3 + flow * 0.14 + uHit * 0.55 + ring * 0.9 - crack * 0.5) * uOpacity * uFade * flick;
a = clamp(a, 0.0, 1.2);
vec3 col = mix(uColor, vec3(1.0, 0.95, 1.0), fres * 0.35 + uHit * 0.45 + lines * 0.15 + ring * 0.6);
col += vec3(0.35, 0.05, 0.4) * fres * fres * (0.6 + 0.4 * sin(uTime * 2.0 + vW.y * 3.0));
gl_FragColor = vec4(col * a, a);
}`;
}
// uniforms extras para todo material de energia; uHit registra o ponto do impacto
function gfxEnergyExtras(m, jogador) {
  const U = m.uniforms;
  U.uLow = jogador ? GFX_LOWE : GFX_ZERO;
  U.uHitPos = { value: new THREE.Vector3(0, -999, 0) };
  let hv = U.uHit.value;
  U.uHit = {
    get value() {
      return hv;
    },
    set value(v) {
      if (v >= 0.99 && hv < 0.6) {
        if (performance.now() - GFX_HIT.t < 250) U.uHitPos.value.copy(GFX_HIT.pos);
        else U.uHitPos.value.set(0, -999, 0);
      }
      hv = v;
    }
  };
  return m;
}
// dissolve gradual da Violeta ao ficar invisível
var GFX_DISSOLVE = { value: 0 };
var GFX_DIS_Y = { value: 0 };
function gfxDissolveOf(src) {
  src.userData.dissolve = src.userData.dissolve || (() => {
    const d = src.clone();
    const lit = !d.isMeshBasicMaterial;
    d.onBeforeCompile = (sh) => {
      sh.uniforms.uDissolve = GFX_DISSOLVE;
      sh.uniforms.uBaseY = GFX_DIS_Y;
      sh.uniforms.uRimColor = GFX_RIM;
      sh.vertexShader = "varying vec3 vDW;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vDW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = `uniform float uDissolve; uniform float uBaseY; uniform vec3 uRimColor; varying vec3 vDW;
        float dh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        float dn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y), mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }
        ` + sh.fragmentShader.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          float dv = dn(vDW * 7.0) * 0.45 + dn(vDW * 19.0) * 0.25 + (1.0 - clamp((vDW.y - uBaseY) / 1.9, 0.0, 1.0)) * 0.3;
          float dthr = uDissolve * 1.08 - 0.03;
          if (dv < dthr) discard;
          float dedge = smoothstep(dthr + 0.07, dthr, dv) * step(0.001, uDissolve);`).replace("#include <opaque_fragment>", (lit ? "outgoingLight += uRimColor * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);\n" : "") + " outgoingLight = mix(outgoingLight, vec3(1.1, 0.85, 1.9), dedge);\n#include <opaque_fragment>");
    };
    d.customProgramCacheKey = () => "gfxDissolve" + (lit ? "L" : "B");
    return d;
  })();
  return src.userData.dissolve;
}

// ============================================================================
// Integração com o jogo: quadro, partículas, efeitos, câmera, animação, áudio
// ============================================================================
var GFX_JOINTS = ["legL", "legR", "armL", "armR", "torso", "head", "body"];
Object.assign(Graphics.prototype, {
  initFxPatches() {
    const g = this.game, self = this;
    // ---- partículas: sem alocação por partícula, upload só quando há partículas vivas ----
    const PCOL = /* @__PURE__ */ new Map();
    const P = g.particles;
    P.alive = 0;
    P.points.material.fragmentShader = `varying vec3 vC; varying float vA;
      void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;
      float a = pow(smoothstep(0.5, 0.0, r), 1.4) * vA; vec3 c = mix(vC, vec3(1.0), smoothstep(0.22, 0.0, r) * 0.45); gl_FragColor = vec4(c * a, a); }`;
    P.points.material.needsUpdate = true;
    Particles.prototype.spawn = function(x, y, z, { vx = 0, vy = 0, vz = 0, life = 0.8, size = 0.4, color = 11697407, grav = 0, drag = 1.5 } = {}) {
      if (GFX_PART.mul < 1 && Math.random() > GFX_PART.mul) return;
      // Atualização 7: orçamento de partículas novas por quadro e cor de energia personalizada
      if (this.frameBudget !== undefined && --this.frameBudget < 0) return;
      color = tint(color);
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      let c = PCOL.get(color);
      if (!c) {
        const cc = new THREE.Color(color);
        PCOL.set(color, c = [cc.r, cc.g, cc.b]);
      }
      const i3 = i * 3;
      this.pos[i3] = x;
      this.pos[i3 + 1] = y;
      this.pos[i3 + 2] = z;
      this.vel[i3] = vx;
      this.vel[i3 + 1] = vy;
      this.vel[i3 + 2] = vz;
      this.col[i3] = c[0];
      this.col[i3 + 1] = c[1];
      this.col[i3 + 2] = c[2];
      if (!(this.life[i] > 0)) this.alive++;
      this.life[i] = life;
      this.maxLife[i] = life;
      this.baseSize[i] = size;
      this.grav[i] = grav;
      this.drag[i] = drag;
      this.colDirty = true;
    };
    Particles.prototype.update = function(dt) {
      this.frameBudget = this.budget || 420; // Atualização 7
      const a = this.points.geometry.attributes;
      if (this.alive <= 0) {
        if (this.zeroed) {
          this.points.visible = false;
          return;
        }
      }
      this.points.visible = true;
      let alive = 0;
      for (let i = 0; i < this.max; i++) {
        if (this.life[i] <= 0) {
          this.alpha[i] = 0;
          continue;
        }
        this.life[i] -= dt;
        const k = Math.exp(-this.drag[i] * dt), i3 = i * 3;
        this.vel[i3] *= k;
        this.vel[i3 + 1] = this.vel[i3 + 1] * k - this.grav[i] * dt;
        this.vel[i3 + 2] *= k;
        this.pos[i3] += this.vel[i3] * dt;
        this.pos[i3 + 1] += this.vel[i3 + 1] * dt;
        this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
        const t = Math.max(0, this.life[i] / this.maxLife[i]);
        this.alpha[i] = t;
        this.size[i] = this.baseSize[i] * (0.4 + 0.6 * t);
        if (this.life[i] > 0) alive++;
      }
      this.alive = alive;
      this.zeroed = alive === 0;
      a.position.needsUpdate = a.alpha.needsUpdate = a.size.needsUpdate = true;
      if (this.colDirty) a.color.needsUpdate = true;
      this.colDirty = false;
    };
    // ---- ondas de choque e anéis reaproveitados (pool), com luz e distorção ----
    const fx = g.fx, SW_GEO = new THREE.SphereGeometry(1, 32, 16), RING_GEO = new THREE.RingGeometry(0.85, 1, 48);
    SW_GEO.userData.shared = RING_GEO.userData.shared = true;
    fx.swPool = [];
    fx.rgPool = [];
    Transients.prototype.shockwave = function(pos, radius, color = 10906623, dur = 0.55) {
      let e = this.swPool.pop();
      if (!e) {
        const mat = energyMaterial({ color, opacity: 1, density: 10 });
        e = { mat, mesh: new THREE.Mesh(SW_GEO, mat) };
      }
      const { mat, mesh: m } = e;
      mat.uniforms.uColor.value.set(tint(color)); // Atualização 7: cor da energia
      mat.uniforms.uFade.value = 1;
      m.position.copy(pos);
      m.scale.setScalar(0.3);
      this.add(m, dur, (t) => {
        m.scale.setScalar(0.3 + radius * (1 - Math.pow(1 - t, 3)));
        mat.uniforms.uFade.value = 1 - t;
      }, () => this.swPool.push(e));
      self.ripple(pos, radius, dur * 1.1);
      self.flash(pos, color, 3 + radius * 1.2, radius * 2.5 + 4, Math.min(0.5, dur));
    };
    Transients.prototype.groundRing = function(pos, radius, color = 13214463, dur = 0.6) {
      let e = this.rgPool.pop();
      if (!e) {
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
        const m2 = new THREE.Mesh(RING_GEO, mat);
        m2.rotation.x = -Math.PI / 2;
        e = { mat, mesh: m2 };
      }
      const { mat, mesh: m } = e;
      mat.color.set(tint(color)); // Atualização 7: cor da energia
      m.position.set(pos.x, pos.y + 0.06, pos.z);
      this.add(m, dur, (t) => {
        m.scale.setScalar(0.2 + radius * t);
        mat.opacity = 0.9 * (1 - t);
      }, () => this.rgPool.push(e));
    };
    // ---- câmera: vibração suave por "trauma" (ruído contínuo + leve rotação), intensidade configurável ----
    CameraRig.prototype.shake = function(t) {
      this.trauma = Math.min(1, (this.trauma || 0) + t * 1.5);
    };
    // ---- inimigos: libera geometrias e materiais próprios ao sumir (evita vazamento de memória) ----
    const origDispose = Enemy.prototype.dispose;
    Enemy.prototype.dispose = function() {
      if (this.disposed) return;
      origDispose.call(this);
      const free = (o) => o?.traverse?.((c) => {
        if (c.geometry && !c.geometry.userData.shared) c.geometry.dispose();
        const ms = Array.isArray(c.material) ? c.material : c.material ? [c.material] : [];
        for (const m of ms) if (!m.userData?.shared && !GFX_TOON_SET.has(m) && !m.userData?.toon && !m.userData?.keep) m.dispose();
      });
      [this.root, this.bar, this.alert, this.query, this.stars].forEach(free);
      if (this.ai?.icons) for (const k in this.ai.icons) free(this.ai.icons[k]);
      GFX_RIGS.delete(this.rig);
    };
    // ---- Violeta: transição gradual para a invisibilidade ----
    Player.prototype.setVisualInvisible = function(on) {
      this.gfxInv = on;
    };
    const pl = g.player;
    pl.invK = 0;
    pl.invStage = 0;
    pl.invMat.userData.keep = true;
    GFX_RIGS.delete(pl.rig);
    // ---- ataques que acertam escudos/barreiras registram o ponto do impacto (para a onda no campo) ----
    const ab = g.abilities;
    const sb = ab.shieldBlocks.bind(ab);
    ab.shieldBlocks = (pos, from) => {
      if (from) {
        const p = new THREE.Vector3(from.x, pos.y + 1.1, from.z).sub(pos).setY(0).normalize().multiplyScalar(1.3).add(pos);
        p.y = pos.y + 1.1;
        gfxNoteHit(p);
      }
      return sb(pos, from);
    };
    const bb = ab.barrierBlocks.bind(ab);
    ab.barrierBlocks = (a, b) => {
      gfxNoteHit(b);
      return bb(a, b);
    };
  },
  ripple(pos, radius, dur) {
    if (!this.eff.pos || !GFX_FX[this.eff.efeitos].distorcao) return;
    if (this.ripples.length >= 6) this.ripples.shift();
    this.ripples.push({ p: pos.clone(), R: radius, t: 0, dur });
  },
  // ---------- animação: transições suaves entre poses, aterrissagem e inclinação nas curvas ----------
  smoothRigs(dt) {
    const g = this.game, pl = g.player, rig = pl.rig;
    // aterrissagem e inclinação da Violeta
    if (pl.grounded && !this.wasGrounded && (this.fallVel || 0) < -7) this.landT = 0.32;
    this.wasGrounded = pl.grounded;
    this.fallVel = pl.vel.y;
    if (this.landT > 0) {
      this.landT -= dt;
      const k = Math.sin(Math.max(0, this.landT) / 0.32 * Math.PI) * Math.min(1, -(this.fallVelMax || -10) / 14);
      rig.body.position.y -= 0.16 * k;
      rig.legL.rotation.x -= 0.5 * k;
      rig.legR.rotation.x -= 0.5 * k;
      rig.torso.rotation.x += 0.2 * k;
    } else this.fallVelMax = Math.min(-7, pl.vel.y);
    if (!pl.grounded) this.fallVelMax = Math.min(this.fallVelMax || 0, pl.vel.y);
    const dr = Math.atan2(Math.sin(pl.rot - (this.lastRot ?? pl.rot)), Math.cos(pl.rot - (this.lastRot ?? pl.rot)));
    this.lastRot = pl.rot;
    this.turn = damp(this.turn || 0, dt > 0 ? dr / dt : 0, 8, dt);
    if (pl.grounded && pl.speed > 2 && !pl.dodge) rig.body.rotation.z += clamp(-this.turn * 0.05 * Math.min(1, pl.speed / 7), -0.2, 0.2);
    const smoothOne = (r, rate) => {
      const k = 1 - Math.exp(-rate * dt);
      let sm = r._sm;
      if (!sm) sm = r._sm = new Float32Array(GFX_JOINTS.length * 3 + 3);
      const init = !r._smInit;
      r._smInit = true;
      let j = 0;
      for (const name of GFX_JOINTS) {
        const o = r[name];
        if (!o) {
          j += 3;
          continue;
        }
        for (const ax of ["x", "y", "z"]) {
          const cur = o.rotation[ax];
          if (init) sm[j] = cur;
          else {
            let d = cur - sm[j];
            d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
            sm[j] += d * k;
            o.rotation[ax] = sm[j];
          }
          j++;
        }
      }
      const b = r.body.position;
      for (const ax of ["x", "y", "z"]) {
        if (init) sm[j] = b[ax];
        else {
          sm[j] += (b[ax] - sm[j]) * k;
          b[ax] = sm[j];
        }
        j++;
      }
    };
    smoothOne(rig, 26);
    for (const r of GFX_RIGS) if (r.root.parent && r.root.visible) smoothOne(r, 20);
  },
  // ---------- LOD dos personagens: detalhes pequenos e sombras só de perto ----------
  updateRigLod() {
    const cam = this.stage.camera.position;
    for (const r of GFX_RIGS) {
      if (!r.root.parent) continue;
      if (!r._details) {
        r._details = [];
        r._all = [];
        r.body.traverse((m) => {
          if (!m.isMesh) return;
          r._all.push(m);
          m.userData.cs = m.castShadow;
          if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
          const sc = m.scale.x * (r.s || 1), rad = m.geometry.boundingSphere.radius * sc;
          m.userData.bigShadow = rad >= 0.13;
          if (rad < 0.065 && m.material?.toneMapped !== false) r._details.push(m);
        });
        r._lod = 0;
      }
      const d = cam.distanceTo(r.root.position);
      let L = r._lod;
      if (L === 0 && d > 22) L = 1;
      else if (L === 1 && d < 20) L = 0;
      else if (L === 1 && d > 44) L = 2;
      else if (L === 2 && d < 41) L = 1;
      if (L !== r._lod || !r._lodSet) {
        r._lod = L;
        r._lodSet = true;
        r._details.forEach((m) => m.visible = L === 0);
        r._all.forEach((m) => m.castShadow = m.userData.cs && (L === 0 || L === 1 && m.userData.bigShadow));
      }
    }
  },
  // ---------- invisibilidade: dissolve, contorno cintilante e ar distorcido ----------
  updateInvis(dt) {
    const pl = this.game.player, target = pl.gfxInv ? 1 : 0;
    const prev = pl.invK;
    pl.invK = target > pl.invK ? Math.min(1, pl.invK + dt / 0.55) : Math.max(0, pl.invK - dt / 0.4);
    GFX_DISSOLVE.value = smooth01(pl.invK);
    GFX_DIS_Y.value = pl.pos.y;
    const stage = pl.invK <= 0 ? 0 : pl.invK >= 1 ? 2 : 1;
    if (stage !== pl.invStage || prev === void 0) {
      pl.invStage = stage;
      pl.rig.meshes.forEach((m, i) => {
        const base = gfxStyled(pl.origMats[i]);
        m.material = stage === 0 ? base : stage === 1 ? gfxDissolveOf(base) : pl.invMat;
      });
    }
    pl.rig.meshes.forEach((m) => m.castShadow = pl.invK < 0.45);
    pl.rig.blob.visible = pl.invK < 0.6;
    pl.invVisual = pl.invK > 0;
  },
  // ---------- chamado antes de renderizar ----------
  beforeRender(dt) {
    const g = this.game, cam = this.stage.camera;
    this.time += dt;
    GFX_WIND.value = this.time;
    const st = g.state?.player;
    GFX_LOWE.value = st ? clamp(1 - st.energia / Math.max(1, st.energiaMax * 0.2), 0, 1) : 0;
    this.updateInvis(dt);
    this.smoothRigs(dt);
    // vibração da câmera
    const cr = g.camRig;
    if (cr.trauma > 0 && g.playing) {
      const a = cr.trauma * cr.trauma * (this.S.vibracao ?? 1), t = this.time * 22;
      const nx = Math.sin(t * 1.13) * 0.6 + Math.sin(t * 2.71 + 1.3) * 0.4, ny = Math.sin(t * 1.37 + 2.1) * 0.6 + Math.sin(t * 3.11) * 0.4, nr = Math.sin(t * 0.91 + 4) * 0.7 + Math.sin(t * 2.3) * 0.3;
      cam.position.x += nx * 0.32 * a;
      cam.position.y += ny * 0.26 * a;
      cam.rotateZ(nr * 0.035 * a);
      cr.trauma = Math.max(0, cr.trauma - dt * 1.6);
    }
    cam.updateMatrixWorld();
    this.updateShadow();
    this.updateSky(dt);
    this.updateLights(dt);
    this.cullT -= dt;
    if (this.cullT <= 0) {
      this.cullT = 0.12;
      this.updateCulling();
      this.updateRigLod();
    }
    this.updateTrees(false);
    const night = this.stage.current.postes ?? 0;
    if (this.coneU) {
      this.coneU.uNight.value = night;
      this.coneU.uTime.value = this.time;
      this.cones.visible = night > 0.02 && this.eff.efeitos > 0;
    }
    if (this.motesU) {
      this.motesU.uNight.value = night;
      this.motesU.uTime.value = this.time;
      this.motesU.uScale.value = this.r.getDrawingBufferSize(this._v2 || (this._v2 = new THREE.Vector2())).y * 0.42;
      this.motes.visible = night > 0.02 && this.eff.efeitos > 0;
    }
    if (this.waterU) this.waterU.uTime.value = this.time;
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.t += dt;
      if (rp.t >= rp.dur) this.ripples.splice(i, 1);
    }
    this.audioUpdate(dt);
  },
  // composição final: cena + pós
  render() {
    const r = this.r, g = this.game, scene = this.game.scene, cam = this.stage.camera, e = this.eff;
    r.info.reset();
    const tq = this.gpuBegin();
    if (!this.usePost) {
      r.setRenderTarget(null);
      r.render(scene, cam);
      this.mainCalls = r.info.render.calls;
    } else {
      const size = r.getDrawingBufferSize(this._sz || (this._sz = new THREE.Vector2()));
      const w = Math.max(2, Math.round(size.x * e.res)), h = Math.max(2, Math.round(size.y * e.res));
      const fov = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
      const ripples = [];
      const v = this._rv || (this._rv = new THREE.Vector3());
      for (const rp of this.ripples) {
        v.copy(rp.p).project(cam);
        if (v.z > 1 || v.z < -1) continue;
        const dist = Math.max(1, cam.position.distanceTo(rp.p));
        const k = rp.t / rp.dur, ease = 1 - Math.pow(1 - k, 3);
        ripples.push({ x: v.x * 0.5 + 0.5, y: v.y * 0.5 + 0.5, r: (rp.R * ease + 0.3) / (dist * 2 * fov), s: (1 - k) * 0.9 });
      }
      let invis = null;
      const pl = g.player;
      if (e.pos && pl.invK > 0 && GFX_FX[e.efeitos].distorcao) {
        v.set(pl.pos.x, pl.pos.y + 1, pl.pos.z).project(cam);
        const dist = Math.max(1.5, cam.position.distanceTo(pl.pos));
        invis = this._iv || (this._iv = new THREE.Vector4());
        invis.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 1.15 / (dist * 2 * fov), pl.invK);
      }
      this.post.focus = damp(this.post.focus, Math.max(2, cam.position.distanceTo(pl.pos)), 6, 1 / 60);
      const fx = e.pos;
      this.post.render(scene, cam, {
        w, h,
        samples: e.aa === "msaa" ? 4 : 0,
        depth: fx && (e.ao > 0 || e.motionBlur > 0 || e.dof),
        bloomLevels: fx && e.bloom > 0 ? e.bloom >= 2 ? 5 : 4 : 0,
        bloom: e.bloom >= 2 ? 0.9 : 0.6,
        ao: fx && e.ao > 0,
        aoQ: e.ao,
        mb: fx ? e.motionBlur : 0,
        dof: fx && e.dof ? 1 : 0,
        fxaa: e.aa === "fxaa",
        ripples: fx ? ripples : [],
        invis,
        hurt: fx ? clamp(pl.hurt / 0.35, 0, 1) * 0.7 : 0,
        vig: fx ? 0.38 : 0,
        time: this.time,
        focus: this.post.focus,
        onScene: () => this.mainCalls = r.info.render.calls
      });
    }
    this.gpuEnd(tq);
  },
  gpuBegin() {
    const ext = this.timerExt, gl = this.gl;
    if (!ext || !this.S.monitor || this.gpuQ) return null;
    const q = gl.createQuery();
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    return q;
  },
  gpuEnd(q) {
    const ext = this.timerExt, gl = this.gl;
    if (q) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      this.gpuQ = q;
    } else if (this.gpuQ && gl.getQueryParameter(this.gpuQ, gl.QUERY_RESULT_AVAILABLE)) {
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) this.stats.gpu = gl.getQueryParameter(this.gpuQ, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(this.gpuQ);
      this.gpuQ = null;
    }
  },
  // ---------- laço de quadro com limite de FPS e medições ----------
  hookGame() {
    const g = this.game, self = this;
    g.applyQuality = () => {
    };
    g.probeFps = () => {
    };
    this.stage.render = () => self.render();
    g.frame = function(now) {
      requestAnimationFrame((t) => this.frame(t));
      self.rafHist.push(now);
      if (self.rafHist.length > 90) self.rafHist.shift();
      const lim = self.S.fpsLimite;
      if (lim > 0) {
        const L = self.limiter, el = now - (L.last || now);
        L.last = now;
        L.acc = Math.min(L.acc + el, 2000 / lim);
        if (L.acc < 1000 / lim - 1) return;
        L.acc = Math.max(0, L.acc - 1000 / lim);
      }
      const dt = Math.min(0.05, (now - this.last) / 1e3);
      this.last = now;
      this.time += dt;
      const t0 = performance.now();
      try {
        this.update(dt);
      } catch (e) {
        console.error(e);
      }
      const t1 = performance.now();
      try {
        self.beforeRender(dt);
      } catch (e) {
        console.error(e);
      }
      this.stage.render();
      const t2 = performance.now();
      this.input.endFrame();
      self.afterFrame(now, dt, t1 - t0, t2 - t1);
    };
    addEventListener("keydown", (e) => {
      if (e.code === "F3" || e.code === "Backquote" && e.shiftKey) {
        e.preventDefault();
        this.S.monitor = !this.S.monitor;
        this.save();
        this.refreshUI();
      }
    });
  },
  afterFrame(now, dt, cpuU, cpuR) {
    const s = this.stats;
    if (this.lastNow) s.frames.push(now - this.lastNow);
    this.lastNow = now;
    if (s.frames.length > 240) s.frames.shift();
    s.cpuU = s.cpuU * 0.9 + cpuU * 0.1;
    s.cpuR = s.cpuR * 0.9 + cpuR * 0.1;
    this.dynamicQuality(dt);
    this.monT = (this.monT || 0) - dt;
    if (this.monT <= 0) {
      this.monT = 0.25;
      this.updateMonitor();
    }
  },
  // taxa de atualização da tela estimada pelos intervalos do requestAnimationFrame
  estimateRefresh() {
    const h = this.rafHist;
    if (h.length < 30) return this.refresh;
    const d = [];
    for (let i = 1; i < h.length; i++) d.push(h[i] - h[i - 1]);
    d.sort((a, b) => a - b);
    const med = d[Math.floor(d.length / 2)];
    const hz = 1000 / med;
    for (const c of [30, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240]) if (Math.abs(hz - c) / c < 0.06) return c;
    return Math.round(hz);
  },
  // ---------- qualidade dinâmica com histerese ----------
  dynamicQuality(dt) {
    const D = this.dyn, g = this.game;
    if (!this.S.ajusteAuto || !g.playing || g.paused || g.ui?.menuOpen || document.hidden || !this.ready) {
      D.win = null;
      return;
    }
    if (!D.win) D.win = { t: 0, n: 0 };
    D.cool -= dt;
    D.win.t += dt;
    D.win.n++;
    if (D.win.t < 1.5) return;
    const fps = D.win.n / D.win.t;
    D.win = null;
    if (D.cool > 0) return;
    const refresh = this.refresh = this.estimateRefresh();
    const lim = this.S.fpsLimite || 0;
    let target = GFX_MODES[this.S.modo]?.alvo ?? 60;
    if (lim > 0) target = Math.min(target, lim);
    target = Math.min(target, refresh * 0.98);
    D.lastFps = fps;
    D.target = target;
    if (fps < target * 0.9) {
      D.badN++;
      D.goodN = 0;
    } else if (fps >= target * 0.97) {
      D.goodN++;
      D.badN = 0;
    } else {
      D.badN = 0;
      D.goodN = Math.max(0, D.goodN - 1);
    }
    const now = performance.now();
    if (D.badN >= 2 && D.step < 8) {
      if (D.justUp && now - D.justUp < 1e4) {
        D.ceil = D.step - 1;
        D.lockUntil = now + 6e4;
      }
      D.step = Math.min(8, D.step + (fps < target * 0.6 ? 2 : 1));
      D.badN = 0;
      D.cool = 3;
      D.justUp = 0;
      D.lastChange = `reduziu (${Math.round(fps)} FPS)`;
      this.applyAll();
    } else if (D.goodN >= 5 && D.step > 0) {
      const ceilOk = now > D.lockUntil || D.step - 1 > D.ceil;
      if (ceilOk && (now > D.lockUntil || D.step - 1 >= D.ceil)) {
        if (now > D.lockUntil) D.ceil = 99;
        D.step--;
        D.goodN = 0;
        D.cool = 3;
        D.justUp = now;
        D.lastChange = "aumentou";
        this.applyAll();
      }
    }
  }
});


// ============================================================================
// Áudio: ambiente (vento, pássaros, grilos), passos, camada de combate, limite de vozes
// ============================================================================
Object.assign(Graphics.prototype, {
  initAudio() {
    const A = this.game.audio, self = this;
    A.voices = 0;
    A.lastPlay = {};
    const bufs = /* @__PURE__ */ new Map();
    const MAXV = 32;
    A.tone = function({ f = 440, f2 = null, t = 0.2, type = "sine", g = 0.2, delay = 0, q = 0, bus = null } = {}) {
      if (!this.ctx || this.voices >= MAXV) return;
      const c = this.ctx, now = c.currentTime + delay;
      const o = c.createOscillator(), gn = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, now);
      if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + t);
      gn.gain.setValueAtTime(1e-4, now);
      gn.gain.exponentialRampToValueAtTime(g, now + Math.min(0.03, t / 4));
      gn.gain.exponentialRampToValueAtTime(1e-4, now + t);
      let node = o;
      if (q) {
        const fl = c.createBiquadFilter();
        fl.type = "bandpass";
        fl.frequency.value = f;
        fl.Q.value = q;
        o.connect(fl);
        node = fl;
      }
      node.connect(gn);
      gn.connect(bus || this.master);
      this.voices++;
      o.onended = () => {
        this.voices--;
        gn.disconnect();
      };
      o.start(now);
      o.stop(now + t + 0.05);
    };
    A.noise = function({ t = 0.3, g = 0.2, f = 1200, type = "lowpass", bus = null } = {}) {
      if (!this.ctx || this.voices >= MAXV) return;
      const c = this.ctx, n = Math.max(1, Math.floor(c.sampleRate * t));
      let buf = bufs.get(n);
      if (!buf) {
        buf = c.createBuffer(1, n, c.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
        bufs.set(n, buf);
      }
      const s = c.createBufferSource();
      s.buffer = buf;
      const fl = c.createBiquadFilter();
      fl.type = type;
      fl.frequency.value = f;
      const gn = c.createGain();
      gn.gain.value = g;
      s.connect(fl);
      fl.connect(gn);
      gn.connect(bus || this.master);
      this.voices++;
      s.onended = () => {
        this.voices--;
        gn.disconnect();
      };
      s.start();
    };
    const play = A.play.bind(A);
    A.play = (name) => {
      const now = performance.now();
      if (now - (A.lastPlay[name] || 0) < 35) return;
      A.lastPlay[name] = now;
      play(name);
    };
    const sa = A.startAmbience.bind(A);
    A.startAmbience = () => {
      sa();
      self.startSoundscape();
    };
    const tens = A.setTension.bind(A);
    A.setTension = (on) => {
      tens(on);
      self.combatOn = on;
    };
    this.sndT = { bird: 3, beat: 0, step: 0, crick: 0 };
    this.combatLvl = 0;
  },
  startSoundscape() {
    const A = this.game.audio, c = A.ctx;
    if (!c || this.snd) return;
    const n = c.sampleRate * 4, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029591;
      b1 = 0.985 * b1 + w * 0.032534;
      b2 = 0.95 * b2 + w * 0.048056;
      d[i] = (b0 + b1 + b2 + w * 0.02) * 0.5;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 420;
    bp.Q.value = 0.45;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2400;
    const wind = c.createGain();
    wind.gain.value = 0;
    src.connect(bp);
    bp.connect(lp);
    lp.connect(wind);
    wind.connect(A.master);
    src.start();
    // grilos: portadora aguda modulada em pulsos
    const co = c.createOscillator();
    co.type = "sine";
    co.frequency.value = 4400;
    const am = c.createGain();
    am.gain.value = 0;
    const lfo = c.createOscillator();
    lfo.type = "square";
    lfo.frequency.value = 27;
    const lfoG = c.createGain();
    lfoG.gain.value = 0.5;
    lfo.connect(lfoG);
    lfoG.connect(am.gain);
    const crick = c.createGain();
    crick.gain.value = 0;
    co.connect(am);
    am.connect(crick);
    crick.connect(A.master);
    co.start();
    lfo.start();
    // camada de combate e efeitos internos passam por este barramento
    const combat = c.createGain();
    combat.gain.value = 0;
    combat.connect(A.master);
    this.snd = { wind, lp, bp, crick, am, combat };
  },
  audioUpdate(dt) {
    const g = this.game, A = g.audio, S = this.snd;
    if (!A.ctx || !S || !g.playing) return;
    const c = A.ctx, now = c.currentTime, st = this.stage, tn = st.timeName || "dia";
    const night = tn === "noite" || tn === "apagao" ? 1 : tn === "entardecer" ? 0.4 : 0;
    const I = this.interior, p = g.player.pos;
    const inside = p.x > I.minX && p.x < I.maxX && p.z > I.minZ && p.z < I.maxZ;
    // vento com rajadas lentas; abafado dentro do galpão
    const gust = 0.55 + 0.45 * Math.sin(this.time * 0.13) * Math.sin(this.time * 0.071 + 1.3);
    S.wind.gain.setTargetAtTime((inside ? 0.012 : 0.045) * (0.6 + gust * 0.7) * (A.muted ? 0 : 1), now, 0.4);
    S.lp.frequency.setTargetAtTime(inside ? 380 : 2400, now, 0.3);
    S.bp.frequency.setTargetAtTime(320 + gust * 260, now, 1);
    // grilos à noite (cantam em blocos)
    this.sndT.crick -= dt;
    if (this.sndT.crick <= 0) {
      this.sndT.crick = 1.5 + Math.random() * 3;
      const on = night > 0.3 && !inside && Math.random() < 0.75;
      S.crick.gain.setTargetAtTime(on ? 0.0045 * night : 0, now, 0.25);
    }
    // pássaros de dia
    this.sndT.bird -= dt;
    if (this.sndT.bird <= 0) {
      this.sndT.bird = 2.5 + Math.random() * 6;
      if (night < 0.5 && !inside) {
        const base = 2200 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) A.tone({ f: base * (1 + Math.random() * 0.15), f2: base * (1.25 + Math.random() * 0.3), t: 0.07 + Math.random() * 0.05, type: "sine", g: 0.012, delay: i * (0.09 + Math.random() * 0.05) });
      }
    }
    // passos sincronizados com a animação (asfalto soa diferente da grama)
    const pl = g.player, ph = Math.sin(pl.rig.phase);
    if (pl.grounded && pl.speed > 0.8 && Math.sign(ph) !== Math.sign(this.lastPh || 0)) {
      const rua = g.world.map.some((e) => e.tipo === "rua" && Math.abs(p.x - e.x) < e.w / 2 + 1.4 && Math.abs(p.z - e.z) < e.d / 2 + 1.4) || inside;
      const k = (pl.running ? 1 : 0.6) * (g.abilities.invisible ? 0.35 : 1);
      A.noise({ t: 0.05, g: 0.05 * k, f: rua ? 1700 : 650, type: "lowpass" });
      if (rua) A.tone({ f: 180, f2: 90, t: 0.05, type: "triangle", g: 0.015 * k });
    }
    this.lastPh = ph;
    // camada rítmica de combate (entra e sai suavemente)
    this.combatLvl = damp(this.combatLvl, this.combatOn ? 1 : 0, this.combatOn ? 1.2 : 0.5, dt);
    S.combat.gain.setTargetAtTime(this.combatLvl * 0.9, now, 0.3);
    if (this.combatLvl > 0.05) {
      this.sndT.beat -= dt;
      if (this.sndT.beat <= 0) {
        this.sndT.beat += 0.25;
        this.beatN = (this.beatN || 0) + 1;
        if (this.beatN % 2 === 0) A.tone({ f: 120, f2: 42, t: 0.2, type: "sine", g: 0.09, bus: S.combat });
        A.noise({ t: 0.035, g: 0.018 + (this.beatN % 4 === 3 ? 0.012 : 0), f: 7000, type: "highpass", bus: S.combat });
        if (this.beatN % 16 === 0) A.tone({ f: 98, t: 1.6, type: "sawtooth", g: 0.018, q: 3, bus: S.combat });
      }
    } else this.sndT.beat = 0;
  },
  // ============================================================================
  // Monitor de desempenho (F3)
  // ============================================================================
  initMonitor() {
    const css = document.createElement("style");
    css.textContent = `
#gfx-monitor{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:35;background:rgba(10,6,22,.82);border:1px solid rgba(210,180,255,.25);border-radius:12px;padding:8px 11px;font:12px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#e9e2fb;pointer-events:none;min-width:240px;max-width:min(360px,calc(100vw - 24px))}
#gfx-monitor b{color:#fff}#gfx-monitor .ok{color:#7ee0a3}#gfx-monitor .meh{color:#ffc977}#gfx-monitor .bad{color:#ff6b8b}#gfx-monitor .mute{color:#b9aed3}
#gfx-monitor canvas{display:block;width:100%;height:34px;margin-top:4px}
#gfx-loading{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,#2a1a4a,#0b0716 70%);color:#f3ecff;transition:opacity .5s}
#gfx-loading.out{opacity:0;pointer-events:none}
#gfx-loading .box{text-align:center;width:min(360px,86vw)}
#gfx-loading h2{font:900 44px/1 'Big Shoulders Display',Impact,sans-serif;margin:0 0 6px;letter-spacing:.02em}
#gfx-loading .bar{height:6px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin:14px 0 8px}#gfx-loading .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7c4dff,#b388ff);transition:width .25s}
#gfx-loading small{color:#b9aed3}
.gfx-box{margin-top:14px;border-top:1px solid var(--line);padding-top:12px}
.gfx-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0 4px}
.gfx-modes button{background:rgba(255,255,255,.05);border:1px solid var(--line);border-radius:10px;padding:8px 6px;cursor:pointer;font-weight:600;font-size:13px;min-height:40px}
.gfx-modes button.on{border-color:var(--amber);background:rgba(255,201,119,.12);color:#ffe3b0}
.gfx-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;margin-top:10px}
.gfx-grid label{display:grid;gap:3px;font-size:13px;color:var(--mute)}
.gfx-grid label.chk{grid-template-columns:auto minmax(0,1fr);align-items:start;column-gap:8px}
.gfx-grid label.chk small{grid-column:2}
.gfx-grid select{background:#2a1f44;color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:6px;font:inherit;min-height:34px}
.gfx-grid .rng{display:grid;grid-template-columns:minmax(0,1fr) 46px;gap:6px;align-items:center}
.gfx-grid output{font-size:12px;color:var(--ink);text-align:right}
.gfx-grid small{font-size:11.5px;color:var(--mute);line-height:1.3}
.gfx-grid .dis{opacity:.45}
.gfx-sub{grid-column:1/-1;margin:6px 0 -2px;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--amber)}
#gfx-status{display:block;margin-top:10px;color:var(--mute);font-size:12px}
@media (max-width:560px){.gfx-grid{grid-template-columns:1fr}.gfx-modes{grid-template-columns:1fr}}`;
    document.head.appendChild(css);
    const el = this.monEl = document.createElement("div");
    el.id = "gfx-monitor";
    el.hidden = true;
    el.innerHTML = '<div id="gfx-mon-txt"></div><canvas id="gfx-mon-graph" width="240" height="34"></canvas>';
    document.body.appendChild(el);
    const ld = this.loadEl = document.createElement("div");
    ld.id = "gfx-loading";
    ld.innerHTML = '<div class="box"><h2>Entre Sombras</h2><small id="gfx-ld-txt">Preparando a vila…</small><div class="bar"><i id="gfx-ld-bar"></i></div><small>Atualiza\xE7\xE3o 5 \xB7 gr\xE1ficos e desempenho</small></div>';
    document.body.appendChild(ld);
    this.visCount = 0;
  },
  loading(txt, k) {
    const t = document.getElementById("gfx-ld-txt"), b = document.getElementById("gfx-ld-bar");
    if (t) t.textContent = txt;
    if (b) b.style.width = Math.round(k * 100) + "%";
  },
  countVisible() {
    const cam = this.stage.camera, fr = this._fr || (this._fr = new THREE.Frustum()), m = this._fm || (this._fm = new THREE.Matrix4());
    m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    fr.setFromProjectionMatrix(m);
    let n = 0, total = 0;
    const sp = this._fs || (this._fs = new THREE.Sphere());
    const walk = (o) => {
      if (!o.visible) return;
      if (o.isMesh || o.isPoints || o.isLine || o.isSprite) {
        total++;
        if (!o.frustumCulled) n++;
        else if (o.geometry) {
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
          if (fr.intersectsSphere(sp)) n++;
        } else n++;
      }
      for (const c of o.children) walk(c);
    };
    walk(this.game.scene);
    this.visCount = n;
    this.objTotal = total;
  },
  updateMonitor() {
    const el = this.monEl, on = !!this.S.monitor && this.ready;
    el.hidden = !on;
    if (!on) return;
    const s = this.stats, f = s.frames;
    if (f.length < 10) return;
    const last = f.slice(-20), avgL = last.reduce((a, b) => a + b, 0) / last.length;
    const avg = f.reduce((a, b) => a + b, 0) / f.length;
    const sorted = [...f].sort((a, b) => b - a), p99 = sorted[Math.max(0, Math.floor(f.length * 0.01))];
    const fps = 1e3 / avgL, fpsAvg = 1e3 / avg, low = 1e3 / p99;
    this.countVisible();
    const r = this.r, info = r.info, mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + " MB" : "n/d neste navegador";
    const tgt = this.dyn.target || 60;
    const cls = (v) => v >= tgt * 0.95 ? "ok" : v >= tgt * 0.75 ? "meh" : "bad";
    const e = this.eff, sz = r.getDrawingBufferSize(this._sz2 || (this._sz2 = new THREE.Vector2()));
    const w = this.usePost ? Math.round(sz.x * e.res) : sz.x, h = this.usePost ? Math.round(sz.y * e.res) : sz.y;
    const name = this.S.preset === "auto" ? `Autom\xE1tica (${GFX_NAMES[this.autoBase]})` : GFX_NAMES[this.S.preset] || this.S.preset;
    const dynTxt = this.S.ajusteAuto ? this.dyn.step ? `ajuste autom\xE1tico: −${this.dyn.step}` : "ajuste autom\xE1tico: sem cortes" : "ajuste autom\xE1tico desligado";
    const lights = this.fixed.length + this.fxl.length + 1;
    document.getElementById("gfx-mon-txt").innerHTML = `<b>FPS</b> <span class="${cls(fps)}">${fps.toFixed(0)}</span> <span class="mute">m\xE9dia</span> ${fpsAvg.toFixed(0)} <span class="mute">1% m\xEDn</span> <span class="${cls(low)}">${low.toFixed(0)}</span> <span class="mute">\xB7 tela ~${this.refresh} Hz</span><br>
<b>Quadro</b> ${avgL.toFixed(1)} ms <span class="mute">\xB7 CPU</span> ${(s.cpuU + s.cpuR).toFixed(1)} ms <span class="mute">(l\xF3gica ${s.cpuU.toFixed(1)}, render ${s.cpuR.toFixed(1)})</span><br>
<b>GPU</b> ${s.gpu != null ? s.gpu.toFixed(1) + " ms" : '<span class="mute">tempo n/d neste navegador</span>'}<br>
<b>Mem\xF3ria</b> JS ${mem} <span class="mute">\xB7 GPU</span> ${info.memory.geometries} geometrias, ${info.memory.textures} texturas<br>
<b>Objetos</b> ${this.visCount} vis\xEDveis de ${this.objTotal} <span class="mute">\xB7</span> ${info.render.calls} desenhos <span class="mute">\xB7</span> ${(info.render.triangles / 1e3).toFixed(0)} mil tri\xE2ngulos<br>
<b>Inimigos</b> ${this.game.enemies.alive().length} ativos <span class="mute">\xB7 part\xEDculas</span> ${this.game.particles.alive || 0} <span class="mute">\xB7 luzes</span> ${lights}<br>
<b>Qualidade</b> ${name} <span class="mute">\xB7 ${w}\xD7${h} (${Math.round(e.res * 100)}%) \xB7 ${dynTxt}</span>`;
    const cv = document.getElementById("gfx-mon-graph"), cx = cv.getContext("2d");
    cx.clearRect(0, 0, 240, 34);
    cx.fillStyle = "rgba(255,255,255,.06)";
    cx.fillRect(0, 0, 240, 34);
    const y = (ms) => 34 - Math.min(34, ms / 50 * 34);
    cx.strokeStyle = "rgba(126,224,163,.5)";
    cx.beginPath();
    cx.moveTo(0, y(1e3 / tgt));
    cx.lineTo(240, y(1e3 / tgt));
    cx.stroke();
    cx.strokeStyle = "#b388ff";
    cx.beginPath();
    f.slice(-240).forEach((ms, i, a) => {
      const x = i / Math.max(1, a.length - 1) * 240;
      i ? cx.lineTo(x, y(ms)) : cx.moveTo(x, y(ms));
    });
    cx.stroke();
  },
  // ============================================================================
  // Menu de configurações gráficas
  // ============================================================================
  buildUI() {
    const old = document.getElementById("opt-quality");
    const oldLabel = old?.closest("label");
    if (oldLabel) oldLabel.hidden = true;
    const box = document.querySelector("#pause .pause-box"), cam = box?.querySelector(".cam-box");
    if (!box) return;
    const sec = document.createElement("section");
    sec.className = "gfx-box";
    const sel = (k, opts, label, help = "") => `<label data-row="${k}">${label}<select data-k="${k}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select>${help ? `<small>${help}</small>` : ""}</label>`;
    const chk = (k, label, help) => `<label class="chk" data-row="${k}"><input type="checkbox" data-k="${k}"><span>${label}</span><small>${help}</small></label>`;
    const rng = (k, label, mn, mx, st, help = "") => `<label data-row="${k}">${label}<span class="rng"><input type="range" data-k="${k}" min="${mn}" max="${mx}" step="${st}"><output data-o="${k}"></output></span>${help ? `<small>${help}</small>` : ""}</label>`;
    sec.innerHTML = `<div class="cam-head"><h3>Gr\xE1ficos e desempenho</h3><button class="btn small ghost" id="gfx-reset">Restaurar padr\xF5es</button></div>
      <div class="gfx-modes">${Object.entries(GFX_MODES).filter(([k]) => k !== "celular" || GFX_MOBILE()).map(([k, m]) => `<button data-mode="${k}">Modo ${m.nome.toLowerCase()}</button>`).join("")}</div>
      <small id="gfx-mode-desc"></small>
      <div class="gfx-grid">
        ${sel("preset", [["muito_baixa", "Muito baixa"], ["baixa", "Baixa"], ["media", "M\xE9dia"], ["alta", "Alta"], ["ultra", "Ultra"], ["auto", "Autom\xE1tica"], ...GFX_MOBILE() ? [["celular", "Celular (recomendada)"]] : [], ["personalizada", "Personalizada"]], "Qualidade geral")}
        ${chk("ajusteAuto", "Ajuste autom\xE1tico de desempenho", "Se o FPS cair, reduz primeiro o que menos aparece e devolve aos poucos quando melhora.")}
        ${sel("fpsLimite", [["30", "30 FPS"], ["60", "60 FPS"], ["90", "90 FPS"], ["120", "120 FPS"], ["0", "Sem limite (taxa da tela)"]], "Limite de FPS", '<span id="gfx-hz"></span>')}
        <label class="chk dis"><input type="checkbox" checked disabled><span>V-Sync</span><small>Sempre ligado: o navegador sincroniza os quadros com a tela e n\xE3o permite desligar.</small></label>
        <div class="gfx-sub">Qualidade individual</div>
        ${sel("sombras", [["0", "Desligadas"], ["1", "Baixa"], ["2", "M\xE9dia"], ["3", "Alta"], ["4", "Ultra"]], "Sombras")}
        ${sel("texturas", [["0", "Baixa"], ["1", "M\xE9dia"], ["2", "Alta"], ["3", "Ultra"]], "Texturas")}
        ${sel("materiais", [["estilizado", "Estilizados (visual original)"], ["realista", "Realistas (metal, vidro, reflexos)"]], "Materiais")}
        ${sel("distancia", [["0", "Muito curta"], ["1", "Curta"], ["2", "M\xE9dia"], ["3", "Longa"], ["4", "M\xE1xima"]], "Dist\xE2ncia de renderiza\xE7\xE3o")}
        ${sel("efeitos", [["0", "Baixa"], ["1", "M\xE9dia"], ["2", "Alta"], ["3", "Ultra"]], "Qualidade dos efeitos", "Part\xEDculas, luzes dos poderes, grama e distor\xE7\xF5es.")}
        ${sel("aa", [["off", "Desligado"], ["fxaa", "FXAA (leve)"], ["msaa", "MSAA 4\xD7 (n\xEDtido)"]], "Antisserrilhado")}
        ${chk("pos", "P\xF3s-processamento", "Liga bloom, oclus\xE3o, motion blur, profundidade de campo e distor\xE7\xF5es.")}
        ${sel("bloom", [["0", "Desligado"], ["1", "Suave"], ["2", "Forte"]], "Bloom (brilho)")}
        ${sel("ao", [["0", "Desligada"], ["1", "Normal"], ["2", "Alta"]], "Oclus\xE3o de ambiente")}
        ${chk("dof", "Profundidade de campo", "Desfoca de leve o fundo distante.")}
        ${rng("motionBlur", "Motion blur", 0, 1, 0.05)}
        ${rng("resolucao", "Resolu\xE7\xE3o interna", 0.5, 1, 0.05)}
        ${rng("vibracao", "Vibra\xE7\xE3o da c\xE2mera", 0, 1, 0.05)}
        ${chk("monitor", "Monitor de desempenho", "Mostra FPS, tempo de quadro, mem\xF3ria e objetos. Atalho: F3.")}
      </div>
      <small id="gfx-status"></small>`;
    if (cam) box.insertBefore(sec, cam);
    else box.appendChild(sec);
    this.ui = sec;
    sec.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => {
      this.game.audio.play("ui");
      this.setMode(b.dataset.mode);
    }));
    sec.querySelector("#gfx-reset").addEventListener("click", () => {
      this.game.audio.play("ui");
      this.resetDefaults();
    });
    const NUM = ["sombras", "texturas", "distancia", "efeitos", "bloom", "ao", "fpsLimite"];
    sec.querySelectorAll("[data-k]").forEach((inp) => {
      const k = inp.dataset.k;
      const ev = inp.type === "range" ? "input" : "change";
      inp.addEventListener(ev, () => {
        let v = inp.type === "checkbox" ? inp.checked : inp.value;
        if (NUM.includes(k) || inp.type === "range") v = +v;
        if (k === "preset" && v === "personalizada") return;
        this.setSetting(k, v);
      });
    });
    document.getElementById("btn-settings")?.addEventListener("click", () => this.refreshUI());
    document.getElementById("btn-pause-hud")?.addEventListener("click", () => this.refreshUI());
    const sp = this.game.setPaused.bind(this.game);
    this.game.setPaused = (on) => {
      sp(on);
      if (on) this.refreshUI();
    };
    this.refreshUI();
  },
  refreshUI() {
    const sec = this.ui;
    if (!sec) return;
    const S = this.S, e = this.eff || this.effective();
    const shown = S.preset === "personalizada" ? S : S.preset === "auto" ? { ...S, ...GFX_PRESETS[this.autoBase] } : { ...S, ...GFX_PRESETS[S.preset] || {} };
    sec.querySelectorAll("[data-k]").forEach((inp) => {
      const k = inp.dataset.k;
      const v = k === "preset" || k === "ajusteAuto" || k === "fpsLimite" || k === "vibracao" || k === "monitor" ? S[k] : shown[k];
      if (inp.type === "checkbox") inp.checked = !!v;
      else inp.value = String(v);
      const o = sec.querySelector(`[data-o="${k}"]`);
      if (o) o.textContent = Math.round(+v * 100) + "%";
    });
    sec.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === S.modo));
    const md = document.getElementById("gfx-mode-desc");
    if (md) md.textContent = GFX_MODES[S.modo]?.desc || "";
    const post = shown.pos;
    ["bloom", "ao", "dof", "motionBlur"].forEach((k) => sec.querySelector(`[data-row="${k}"]`)?.classList.toggle("dis", !post));
    this.refresh = this.estimateRefresh();
    const hz = document.getElementById("gfx-hz");
    if (hz) hz.textContent = `Sua tela: cerca de ${this.refresh} Hz. Acima disso o navegador n\xE3o mostra quadros a mais.`;
    sec.querySelectorAll('[data-k="fpsLimite"] option').forEach((o) => {
      const v = +o.value;
      o.disabled = v > 0 && v > this.refresh * 1.05;
    });
    this.updateStatus();
  },
  updateStatus() {
    const el = document.getElementById("gfx-status");
    if (!el) return;
    const e = this.eff, S = this.S;
    const name = S.preset === "auto" ? `Autom\xE1tica (detectou ${GFX_NAMES[this.autoBase]})` : GFX_NAMES[S.preset];
    el.textContent = `Agora: ${name} \xB7 resolu\xE7\xE3o ${Math.round(e.res * 100)}% \xB7 ${S.ajusteAuto ? this.dyn.step ? `ajuste autom\xE1tico reduziu ${this.dyn.step} n\xEDvel(is)` : "ajuste autom\xE1tico sem cortes" : "ajuste autom\xE1tico desligado"} \xB7 GPU: ${this.gpuName}`;
  },
  // ============================================================================
  // Pré-carregamento: compila shaders e envia modelos à GPU antes de jogar (evita engasgos)
  // ============================================================================
  async prewarm() {
    const g = this.game, r = this.r, scene = g.scene, cam = this.stage.camera;
    const t0 = performance.now();
    const nf = () => new Promise((res) => requestAnimationFrame(() => res()));
    try {
      this.loading("Gerando texturas e cen\xE1rio…", 0.25);
      await nf();
      g.titleCamera(0);
      cam.updateMatrixWorld();
      const tmp = new THREE.Group();
      const fwd = new THREE.Vector3();
      cam.getWorldDirection(fwd);
      tmp.position.copy(cam.position).addScaledVector(fwd, 9);
      const rigs = [];
      ["soldado", "atirador", "contencao", "cacador", "pesado", "boss", "agente"].forEach((k, i) => {
        const rig = buildEnemyModel(k);
        rig.root.position.set((i - 3) * 1.4, -1, 0);
        tmp.add(rig.root);
        rigs.push(rig);
      });
      const dr = buildDrone();
      dr.root.position.set(0, 1.5, -1);
      tmp.add(dr.root);
      rigs.push(dr);
      const em = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.2), energyMaterial({ color: 10906623, opacity: 0.9, density: 10 }));
      tmp.add(em);
      scene.add(tmp);
      g.fx.shockwave(tmp.position, 1, 10906623, 0.2);
      g.fx.groundRing(tmp.position, 1, 13214463, 0.2);
      g.particles.burst(tmp.position.x, tmp.position.y, tmp.position.z, 4, { life: 0.2 });
      const pl = g.player, saved = pl.rig.meshes.map((m) => m.material);
      pl.rig.meshes.forEach((m, i) => m.material = gfxDissolveOf(gfxStyled(pl.origMats[i])));
      this.loading("Compilando shaders…", 0.55);
      await nf();
      try {
        await r.compileAsync(scene, cam);
      } catch {
        r.compile(scene, cam);
      }
      this.loading("Enviando modelos para a placa de v\xEDdeo…", 0.8);
      await nf();
      this.updateTrees(true);
      this.updateCulling();
      this.render();
      pl.rig.meshes.forEach((m, i) => m.material = pl.invMat);
      this.render();
      pl.rig.meshes.forEach((m, i) => m.material = saved[i]);
      scene.remove(tmp);
      rigs.forEach((rig) => {
        GFX_RIGS.delete(rig);
        rig.root.traverse((c) => {
          if (c.geometry && !c.geometry.userData.shared) c.geometry.dispose();
        });
      });
      em.geometry.dispose();
      em.material.disposeEnergy();
    } catch (e) {
      console.error("Pr\xE9-carregamento:", e);
    }
    this.loadMs = performance.now() - t0;
    this.loading("Pronto", 1);
    this.ready = true;
    setTimeout(() => {
      this.loadEl.classList.add("out");
      setTimeout(() => this.loadEl.remove(), 600);
    }, 120);
  }
});

export { gfxEnergyShader, GFX_KEY, GFX_ORDER, GFX_NAMES, GFX_PRESETS, GFX_MODES, GFX_SHADOWS, GFX_DIST, GFX_GRASS_DIST, GFX_TEX, GFX_FX, GFX_DEFAULTS, GFX_INDIVIDUAL, gfxLoadSettings, gfxWantsNativeAA, GFX_KINDS, GFX_KIND_TABLE, GFX_STYLE, GFX_TOON_SET, GFX_PAIR, GFX_RIM, GFX_LOWE, GFX_ZERO, gfxKindOf, gfxRim, gfxRegisterToon, gfxStdOf, gfxStyled, toonK, GFX_GLASS, gfxGlassMaterial, gfxSetGlass, gfxStyledAny, GFX_TREES, GFX_HOUSES, GFX_LAMPS, GFX_RIGS, GFX_HIT, gfxNoteHit, gfxTree, GFX_DETAIL_FS, GFX_FSQ_VS, gfxFullscreenGeo, GFX_WORLD_U, gfxWorldInject, gfxWorldMaterial, gfxMergeMeshes, gfxMatSig, GFX_POST_COMMON, GFX_DOWN_FS, GFX_UP_FS, GFX_AO_FS, GFX_AOBLUR_FS, GFX_COMP_FS, GFX_FXAA_FS, PostFX, GFX_PART, GFX_SKY_FS, GFX_CLOUD, Graphics, GFX_DITHER, GFX_WIND, smooth01, gfxTuftGeo, gfxFlowerGeo, gfxEnergyExtras, GFX_DISSOLVE, GFX_DIS_Y, gfxDissolveOf, GFX_JOINTS };
