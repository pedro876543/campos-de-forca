// Atualização 9 (Capítulo 2): Parque das Garças, o Observatório (base) e o Bloco de Ciências da Escola Horizonte.
// O parque fica ao sul da vila, no fim da Avenida Jacarandá (z ≈ 94 a 206). O Bloco de Ciências fica no pátio da escola.
// Como no Centro: o que é estático entra no root e vira lote (graficos.js batchRoot); o que se mexe ou muda fica em "dyn".
import { THREE } from '../core/util.js';
import { glow } from '../core/fx.js';
import { toonK, gfxTree, GFX_LAMPS, GFX_GLASS, GFX_STYLE } from '../render/graficos.js';
import { PARQUE } from './limites.js';

export const OBSERVATORIO = { x: 0, z: 182 };
export const BLOCO = { x: -31, z: -79 };
const LAGO = { x: -28, z: 138, rx: 17, rz: 14 };

function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

export function buildParque(game) {
  const root = new THREE.Group(); root.name = 'parque'; game.scene.add(root);
  const dyn = new THREE.Group(); dyn.name = 'parque-dyn'; game.scene.add(dyn);
  const c = game.colliders, map = game.world.map, its = game.world.interactables;
  const rng = seeded(57);
  const put = (g, m, x, y, z, cast, recv) => { m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; g.add(m); return m; };
  const add = (m, x = 0, y = 0, z = 0, cast = true, recv = true) => put(root, m, x, y, z, cast, recv);
  const addDyn = (m, x = 0, y = 0, z = 0, g = dyn) => put(g, m, x, y, z, false, false);
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
  const glass = () => (GFX_STYLE.atual === 'realista' ? GFX_GLASS?.std : GFX_GLASS?.basic) || toonK('metal', '#26304a');
  const flat = (geo, mat, x, y, z) => { const m = add(new THREE.Mesh(geo, mat), x, y, z, false, true); m.rotation.x = -Math.PI / 2; return m; };
  const placa = (texto, bg, fg, w, h, x, y, z, ry = 0) => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w);
    const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, cv.height);
    let f = cv.height * 0.6; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    do { g.font = `900 ${f}px system-ui, sans-serif`; f -= 2; } while (g.measureText(texto).width > 470 && f > 10);
    g.fillText(texto, 256, cv.height / 2);
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), toneMapped: false })), x, y, z, false);
    m.rotation.y = ry; m.userData.semAO = true; return m;
  };
  const wood = toonK('madeira', '#8a5a3a'), woodD = toonK('madeira', '#5f3d28'), iron = toonK('metal', '#2b2a36');
  const pedra = toonK('concreto', '#a9a294'), pedraE = toonK('concreto', '#7d776c'), trilha = toonK('piso', '#c2a981');

  // ---------- caminhos ----------
  // a avenida da vila termina em z = 95; a trilha de terra começa ali
  flat(new THREE.PlaneGeometry(7, 80), trilha, 0, 0.03, 133);
  flat(new THREE.CircleGeometry(9, 40), trilha, 0, 0.034, 122);
  flat(new THREE.PlaneGeometry(22, 4), trilha, 13, 0.032, 122);
  flat(new THREE.PlaneGeometry(9, 4), trilha, -8, 0.032, 138);
  flat(new THREE.CircleGeometry(16, 44), toonK('concreto', '#8d877b'), 0, 0.036, 178);
  map.push({ tipo: 'rua', x: 0, z: 133, w: 7, d: 80 });
  map.push({ tipo: 'rua', x: 13, z: 122, w: 22, d: 4 });

  // ---------- limites: cerca viva em volta do parque (com a entrada ao norte) ----------
  const hedge = toonK('folhagem', '#2f5a3a');
  const mz = (95 + PARQUE.maxZ) / 2, lz = PARQUE.maxZ - 95;
  [[PARQUE.minX, mz, 2, lz], [PARQUE.maxX, mz, 2, lz], [0, PARQUE.maxZ, 106, 2]].forEach(([x, z, w, d]) => {
    add(new THREE.Mesh(B(w, 2.6, d), hedge), x, 1.3, z);
    c.add(x - w / 2, 0, z - d / 2, x + w / 2, 30, z + d / 2, 'limite');
  });

  // ---------- portal de entrada ----------
  [-5.4, 5.4].forEach(x => { add(new THREE.Mesh(B(1.1, 5, 1.1), pedra), x, 2.5, 98); add(new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), pedraE), x, 5.5, 98); c.addCentered(x, 0, 98, 1.1, 5, 1.1, 'muro'); });
  add(new THREE.Mesh(B(10.8, 1.3, 0.3), woodD), 0, 4.9, 98);
  placa('PARQUE DAS GARÇAS', '#234a35', '#f3ecd0', 9.4, 1, 0, 4.9, 97.83, Math.PI);

  // ---------- feira de domingo ----------
  const toldos = ['#d9503a', '#f2a03d', '#3d8bff', '#8fc46a'];
  [[-9, 104], [9, 104], [-9, 111], [9, 111]].forEach(([x, z], i) => {
    add(new THREE.Mesh(B(4, 1, 1.6), wood), x, 0.5, z);
    for (const dx of [-1.9, 1.9]) add(new THREE.Mesh(B(0.12, 2.8, 0.12), woodD), x + dx, 1.4, z, false);
    for (let k = 0; k < 5; k++) add(new THREE.Mesh(B(0.9, 0.12, 2.8), toonK('tecido', k % 2 ? '#fff1d6' : toldos[i])), x - 1.8 + k * 0.9, 2.85, z, k === 2);
    for (let k = 0; k < 5; k++) add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), toonK('folhagem', ['#ff8a3d', '#d33b3b', '#8fc46a', '#ffd23f'][(k + i) % 4])), x - 1.4 + k * 0.7, 1.15, z, false);
    c.addCentered(x, 0, z, 4, 1, 1.6, 'movel');
  });
  map.push({ tipo: 'praca', x: 0, z: 108, r: 5, nome: 'Feira de Domingo' });

  // ---------- coreto ----------
  const CX = 0, CZ = 122;
  add(new THREE.Mesh(Cy(3.6, 3.9, 0.4, 8), pedra), CX, 0.2, CZ);
  c.addCentered(CX, 0, CZ, 6.4, 0.4, 6.4, 'caixote');
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; const x = CX + Math.cos(a) * 3.2, z = CZ + Math.sin(a) * 3.2; add(new THREE.Mesh(Cy(0.1, 0.12, 3.4, 8), toonK('metal', '#e8e2d2')), x, 2.1, z); c.addCentered(x, 0, z, 0.25, 3.7, 0.25, 'poste'); }
  add(new THREE.Mesh(Cy(3.2, 4.3, 0.7, 8), toonK('telhado', '#5a7d8a')), CX, 4.05, CZ);
  add(new THREE.Mesh(Cy(0.3, 0.3, 0.6, 8), toonK('metal', '#d9b45a')), CX + 1.8, 4.6, CZ + 1.6, false);
  c.addCentered(CX, 3.75, CZ, 6.2, 0.65, 6.2, 'caixote');
  map.push({ tipo: 'torre', x: CX, z: CZ, r: 3.8, nome: 'Coreto' });

  // ---------- lago, píer e garças ----------
  const borda = flat(new THREE.CircleGeometry(1, 48), toonK('concreto', '#a39a84'), LAGO.x, 0.04, LAGO.z); borda.scale.set(LAGO.rx + 0.9, LAGO.rz + 0.9, 1);
  const aguaM = new THREE.MeshBasicMaterial({ color: 0x4f97b8, transparent: true, opacity: 0.8, depthWrite: false });
  const agua = addDyn(new THREE.Mesh(new THREE.CircleGeometry(1, 48), aguaM), LAGO.x, 0.09, LAGO.z); agua.rotation.x = -Math.PI / 2; agua.scale.set(LAGO.rx, LAGO.rz, 1);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) > 0) continue;
    const s = 0.35 + rng() * 0.4; add(new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), pedraE), LAGO.x + Math.cos(a) * (LAGO.rx + 0.5), s * 0.35, LAGO.z + Math.sin(a) * (LAGO.rz + 0.5));
  }
  add(new THREE.Mesh(B(13, 0.18, 2.6), wood), -17, 0.36, 138);
  for (let i = 0; i < 6; i++) for (const dz of [-1.2, 1.2]) add(new THREE.Mesh(Cy(0.1, 0.1, 0.9, 6), woodD), -11.4 - i * 2.4, 0.45, 138 + dz, false);
  c.addCentered(-17, 0, 138, 13, 0.45, 2.6, 'caixote');
  for (let i = 0; i < 9; i++) { const a = rng() * 6.28, r = 0.4 + rng() * 0.45; const v = flat(new THREE.CircleGeometry(0.5 + rng() * 0.3, 10, 0.4, 5.6), toonK('folhagem', '#4f8a4a'), LAGO.x + Math.cos(a) * LAGO.rx * r, 0.11, LAGO.z + Math.sin(a) * LAGO.rz * r); v.rotation.z = rng() * 6; }
  map.push({ tipo: 'lago', x: LAGO.x, z: LAGO.z, rx: LAGO.rx, rz: LAGO.rz, r: LAGO.rx, nome: 'Lago das Garças' });
  // Pedra da Garça: degraus altos de rocha na margem do lago
  const PX = -40, PZ = 155;
  [[0, 0, 7, 2.2, 6], [-0.6, 0.3, 5, 4, 4.4], [-0.9, 0.4, 3.4, 5.6, 3.2]].forEach(([dx, dz, w, h, d]) => { add(new THREE.Mesh(B(w, h, d), pedraE), PX + dx, h / 2, PZ + dz); c.addCentered(PX + dx, 0, PZ + dz, w, h, d, 'caixote'); });
  map.push({ tipo: 'casa', x: PX, z: PZ, w: 7, d: 6, cor: '#7d776c', nome: 'Pedra da Garça', topo: 5.6, plano: true });
  // garças: voam quando a Violeta chega perto e depois voltam
  const branco = toonK('tecido', '#f7f5ef'), bico = toonK('plastico', '#f2a03d'), perna = toonK('metal', '#4a4438');
  const garca = (x, y, z, r) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = r;
    const m = (geo, mat, px, py, pz, rx = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); o.rotation.x = rx; o.castShadow = true; g.add(o); return o; };
    for (const s of [-0.08, 0.08]) m(Cy(0.018, 0.018, 0.7, 5), perna, s, 0.35, 0);
    const corpo = m(new THREE.SphereGeometry(0.24, 10, 8), branco, 0, 0.85, 0); corpo.scale.set(0.8, 0.8, 1.5);
    m(Cy(0.045, 0.07, 0.6, 6), branco, 0, 1.2, 0.3, 0.35); m(new THREE.SphereGeometry(0.09, 8, 6), branco, 0, 1.5, 0.42);
    m(new THREE.ConeGeometry(0.03, 0.32, 5), bico, 0, 1.48, 0.62, Math.PI / 2);
    const asas = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.14, 0.95, 0); const a = new THREE.Mesh(B(0.75, 0.03, 0.42), branco); a.position.x = s * 0.36; p.add(a); p.rotation.z = -s * 1.45; g.add(p); return p; });
    dyn.add(g);
    return { g, asas, base: g.position.clone(), t: 0, voo: 0, fase: rng() * 6, r };
  };
  const garcas = [[-24, 0.05, 133, 1.2], [-34, 0.05, 130, 2.6], [-31, 0.05, 145, 0.3], [-20, 0.05, 146, 4], [-38, 0.05, 139, 5.2], [PX - 0.9, 5.6, PZ + 1, 0.8]].map(a => garca(...a));

  // ---------- pista de skate e parede de escalada ----------
  const SX = 31, SZ = 119, conc = toonK('concreto', '#9ea3ad'), cop = toonK('metal', '#d9d9de');
  flat(new THREE.PlaneGeometry(24, 18), toonK('concreto', '#7f848f'), SX, 0.045, SZ);
  const degrau = (x0, dir, z, d) => { for (let i = 0; i < 5; i++) { const h = 0.4 * (i + 1); add(new THREE.Mesh(B(0.9, h, d), conc), x0 + dir * i * 0.9, h / 2, z); c.addCentered(x0 + dir * i * 0.9, 0, z, 0.9, h, d, 'caixote'); } add(new THREE.Mesh(B(0.1, 0.1, d), cop), x0 + dir * 3.2, 2.05, z, false); };
  degrau(SX + 7, 1, SZ, 14); degrau(SX - 7, -1, SZ + 3, 8);
  add(new THREE.Mesh(B(5, 0.6, 2.4), conc), SX, 0.3, SZ - 3); c.addCentered(SX, 0, SZ - 3, 5, 0.6, 2.4, 'caixote');
  add(new THREE.Mesh(B(6, 0.08, 0.08), cop), SX, 0.7, SZ + 4, false); for (const dx of [-2.8, 2.8]) add(new THREE.Mesh(B(0.08, 0.7, 0.08), cop), SX + dx, 0.35, SZ + 4, false);
  map.push({ tipo: 'terreno', x: SX, z: SZ, w: 24, d: 18, cor: '#7f848f', nome: 'Pista de Skate' });
  const WX = 32, WZ = 143;
  add(new THREE.Mesh(B(9, 7, 2.6), toonK('concreto', '#b98f6a')), WX, 3.5, WZ); c.addCentered(WX, 0, WZ, 9, 7, 2.6, 'caixote');
  for (let i = 0; i < 26; i++) add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), toonK('plastico', ['#ff5d8f', '#ffd23f', '#6fc3ff', '#8fc46a'][i % 4])), WX - 4 + rng() * 8, 0.6 + rng() * 5.8, WZ - 1.34, false);
  map.push({ tipo: 'casa', x: WX, z: WZ, w: 9, d: 2.6, cor: '#b98f6a', nome: 'Parede de Escalada', topo: 7, plano: true });

  // ---------- bancos ----------
  [[-5, 115, 0], [5, 130, 0], [-5, 146, 0], [5, 152, 0], [20, 126, 1]].forEach(([x, z, r]) => {
    add(new THREE.Mesh(r ? B(2.2, 0.12, 0.6) : B(0.6, 0.12, 2.2), wood), x, 0.5, z); add(new THREE.Mesh(r ? B(1.9, 0.44, 0.4) : B(0.4, 0.44, 1.9), iron), x, 0.22, z, false);
    c.addCentered(x, 0, z, r ? 2.2 : 0.6, 0.56, r ? 0.6 : 2.2, 'movel');
  });

  // ---------- Observatório (ruínas por fora, base por dentro) ----------
  const { x: OX, z: OZ } = OBSERVATORIO, OW = 20, OD = 18, OH = 6, F = OZ - OD / 2;
  const velho = toonK('parede', '#b9ad97'), velhoE = toonK('concreto', '#6f695f');
  flat(new THREE.PlaneGeometry(OW - 0.4, OD - 0.4), toonK('piso', '#5b5262'), OX, 0.055, OZ);
  const wall = (x, z, w, d, h = OH) => { add(new THREE.Mesh(B(w, h, d), velho), x, h / 2, z); add(new THREE.Mesh(B(w + 0.12, 0.5, d + 0.12), velhoE), x, 0.25, z, false); c.addCentered(x, 0, z, w, h, d, 'predio'); };
  wall(OX, OZ + OD / 2, OW, 0.6); wall(OX - OW / 2, OZ, 0.6, OD); wall(OX + OW / 2, OZ, 0.6, OD);
  wall(OX - 6.25, F, 7.5, 0.6); wall(OX + 6.25, F, 7.5, 0.6);
  add(new THREE.Mesh(B(5, 1.8, 0.6), velho), OX, OH - 0.9, F); c.add(OX - 2.5, OH - 1.8, F - 0.3, OX + 2.5, OH, F + 0.3, 'predio');
  placa('OBSERVATÓRIO MUNICIPAL · 1954', '#4a4339', '#e6d9b8', 4.6, 0.6, OX, OH - 0.8, F - 0.32, Math.PI);
  // laje em volta da abertura da cúpula (dá para andar no telhado)
  const laje = toonK('concreto', '#8b8579');
  [[OX, OZ - 7.6, OW + 0.8, 3.6], [OX, OZ + 7.6, OW + 0.8, 3.6], [OX - 8.1, OZ, 4.6, 11.6], [OX + 8.1, OZ, 4.6, 11.6]].forEach(([x, z, w, d]) => { add(new THREE.Mesh(B(w, 0.4, d), laje), x, OH + 0.2, z); c.addCentered(x, OH, z, w, 0.4, d, 'caixote'); });
  const cobre = toonK('metal', '#5f9488', { params: { side: THREE.DoubleSide } });
  // a cúpula tem uma fenda virada para o parque, por onde sai o telescópio
  add(new THREE.Mesh(new THREE.SphereGeometry(6.4, 30, 12, Math.PI * 1.5 + 0.2, Math.PI * 2 - 0.4, 0, Math.PI / 2), cobre), OX, OH + 0.3, OZ).rotation.y = Math.PI;
  add(new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.22, 6, 40), velhoE), OX, OH + 0.45, OZ, false).rotation.x = Math.PI / 2;
  c.addCentered(OX, OH, OZ, 11, 4, 11, 'predio'); c.addCentered(OX, OH + 4, OZ, 6.6, 2.4, 6.6, 'predio');
  // telescópio
  add(new THREE.Mesh(Cy(0.9, 1.3, 1.8, 14), velhoE), OX, 0.9, OZ + 1); c.addCentered(OX, 0, OZ + 1, 2.2, 1.8, 2.2, 'movel');
  const tubo = add(new THREE.Mesh(Cy(0.55, 0.42, 5.4, 16), toonK('metal', '#d8c48a')), OX, 3.6, OZ); tubo.rotation.x = -0.72;
  const lente = add(new THREE.Mesh(Cy(0.6, 0.6, 0.35, 16), iron), OX, 5.55, OZ - 1.72); lente.rotation.x = -0.72;
  // janelas altas e entulho
  for (const s of [-1, 1]) for (const dz of [-5, 0, 5]) add(new THREE.Mesh(B(0.7, 1.6, 1.4), glass()), OX + s * OW / 2, 3.4, OZ + dz, false);
  // colunas quebradas do antigo jardim
  [[-13, 167, 3.4], [13, 167, 2], [-15, 174, 1.4], [15, 174, 4], [-9, 163, 0.9], [9, 163, 2.8]].forEach(([x, z, h]) => { add(new THREE.Mesh(Cy(0.55, 0.62, h, 12), pedra), x, h / 2, z); add(new THREE.Mesh(B(1.6, 0.35, 1.6), pedraE), x, 0.17, z, false); if (h > 3) add(new THREE.Mesh(B(1.5, 0.3, 1.5), pedraE), x, h + 0.15, z, false); c.addCentered(x, 0, z, 1.1, h, 1.1, 'muro'); });
  // coberturas para a defesa da base
  [[-6, 168, 3, 0.7], [6, 168, 3, 0.7], [-11, 179.5, 0.7, 3]].forEach(([x, z, w, d]) => { add(new THREE.Mesh(B(w, 1.1, d), pedraE), x, 0.55, z); c.addCentered(x, 0, z, w, 1.1, d, 'muro'); });
  map.push({ tipo: 'casa', x: OX, z: OZ, w: OW, d: OD, cor: '#b9ad97', nome: 'O Observatório', topo: OH + 0.4, plano: true });
  // gerador
  const GX = OX - 8, GZ = OZ + 6.6;
  add(new THREE.Mesh(B(2.6, 1.7, 1.6), toonK('metal', '#4f6a3a')), GX, 0.85, GZ); add(new THREE.Mesh(Cy(0.16, 0.16, 2.2, 8), iron), GX - 0.8, 2.4, GZ, false); c.addCentered(GX, 0, GZ, 2.6, 1.7, 1.6, 'movel');
  const ledGer = addDyn(new THREE.Mesh(B(0.5, 0.18, 0.05), glow('#ff3d6e', 1.6)), GX + 0.6, 1.2, GZ - 0.83);

  // base montada (aparece quando a energia volta)
  const base = new THREE.Group(); base.visible = false; dyn.add(base);
  const inB = (geo, mat, x, y, z) => { const m = put(base, new THREE.Mesh(geo, mat), x, y, z, true, true); return m; };
  inB(B(4.2, 0.12, 1.4), wood, OX + 7, 0.95, OZ + 7.4); for (const dx of [-1.9, 1.9]) inB(B(0.12, 0.9, 1.2), woodD, OX + 7 + dx, 0.45, OZ + 7.4);
  const telas = [[-1.3, '#4ff7e6'], [0, '#b388ff'], [1.3, '#ffc977']].map(([dx, cor]) => { inB(B(1.15, 0.75, 0.08), iron, OX + 7 + dx, 1.55, OZ + 7.6); return inB(B(1.02, 0.62, 0.02), glow(cor, 1), OX + 7 + dx, 1.55, OZ + 7.54); });
  inB(B(0.08, 2.2, 4.6), toonK('madeira', '#b98d5c'), OX + 9.6, 2, OZ - 1);
  for (let i = 0; i < 9; i++) inB(B(0.03, 0.42, 0.34), toonK('tecido', ['#fff1d6', '#ffd23f', '#ff9ecb', '#9fd8ff'][i % 4]), OX + 9.54, 1.3 + (i % 3) * 0.65, OZ - 2.7 + Math.floor(i / 3) * 1.6);
  inB(B(1.3, 0.45, 3.2), toonK('tecido', '#6a4aa0'), OX - 8.6, 0.3, OZ - 1); inB(B(0.35, 1, 3.2), toonK('tecido', '#5b3a8c'), OX - 9.3, 0.6, OZ - 1);
  flatIn(base, new THREE.CircleGeometry(2.6, 30), toonK('tecido', '#7a4a8c'), OX - 5.6, 0.075, OZ - 1);
  for (let i = 0; i < 22; i++) { const k = i / 21, x = OX - 9.4 + k * 18.8; inB(new THREE.SphereGeometry(0.08, 6, 5), glow(['#ffd58a', '#c9a2ff', '#7ee0c3'][i % 3], 1.7), x, 5 - Math.sin(k * Math.PI * 3 % Math.PI) * 0.6, OZ + 8.4).castShadow = false; }
  function flatIn(g, geo, mat, x, y, z) { const m = put(g, new THREE.Mesh(geo, mat), x, y, z, false, true); m.rotation.x = -Math.PI / 2; return m; }

  // ---------- Bloco de Ciências (Clube de Robótica) no pátio da escola ----------
  const { x: BX, z: BZ } = BLOCO, BW = 14, BD = 18, BH = 4.6, BF = BZ + BD / 2;
  const esc = toonK('parede', '#e8dcc8'), escA = toonK('metal', '#4a6a8a');
  flat(new THREE.PlaneGeometry(BW - 0.4, BD - 0.4), toonK('piso', '#7d8794'), BX, 0.05, BZ);
  flat(new THREE.PlaneGeometry(72, 7.6), toonK('concreto', '#a8a196'), 0, 0.028, -68.2);
  const wB = (x, z, w, d) => { add(new THREE.Mesh(B(w, BH, d), esc), x, BH / 2, z); c.addCentered(x, 0, z, w, BH, d, 'predio'); };
  wB(BX, BZ - BD / 2, BW, 0.4); wB(BX - BW / 2, BZ, 0.4, BD); wB(BX + BW / 2, BZ, 0.4, BD); wB(BX - 4.75, BF, 4.5, 0.4); wB(BX + 4.75, BF, 4.5, 0.4);
  add(new THREE.Mesh(B(5, 1.4, 0.4), esc), BX, BH - 0.7, BF); c.add(BX - 2.5, BH - 1.4, BF - 0.2, BX + 2.5, BH, BF + 0.2, 'predio');
  add(new THREE.Mesh(B(BW + 0.6, 0.4, BD + 0.6), escA), BX, BH + 0.2, BZ); c.addCentered(BX, BH, BZ, BW + 0.6, 0.4, BD + 0.6, 'caixote');
  placa('BLOCO DE CIÊNCIAS', '#2c4f7a', '#ffffff', 4.8, 0.7, BX, BH - 0.65, BF + 0.22);
  for (const dx of [-4.75, 4.75]) add(new THREE.Mesh(B(2.6, 1.3, 0.46), glass()), BX + dx, 2.3, BF, false);
  const banc = toonK('madeira', '#c9a26a');
  [[BX - 3.4, BZ + 3], [BX + 3.4, BZ + 3], [BX - 3.4, BZ - 2]].forEach(([x, z]) => { add(new THREE.Mesh(B(3.4, 0.12, 1.5), banc), x, 0.95, z); add(new THREE.Mesh(B(3, 0.88, 1.1), escA), x, 0.45, z, false); c.addCentered(x, 0, z, 3.4, 1.02, 1.5, 'movel'); });
  add(new THREE.Mesh(B(0.7, 2.4, 6), escA), BX - 6.3, 1.2, BZ - 5); c.addCentered(BX - 6.3, 0, BZ - 5, 0.7, 2.4, 6, 'movel');
  add(new THREE.Mesh(B(3.2, 1, 1.3), woodD), BX + 3.6, 0.5, BZ - 6.6); c.addCentered(BX + 3.6, 0, BZ - 6.6, 3.2, 1, 1.3, 'movel');
  add(new THREE.Mesh(B(5, 1.9, 0.08), toonK('plastico', '#234a3c')), BX, 2.3, BZ - 8.72, false);
  map.push({ tipo: 'casa', x: BX, z: BZ, w: BW, d: BD, cor: '#9fb4cc', nome: 'Bloco de Ciências', topo: BH + 0.4, plano: true });
  // robô do clube
  const robo = new THREE.Group(); robo.position.set(BX + 3.4, 1.02, BZ + 3); dyn.add(robo);
  const rp = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; robo.add(m); return m; };
  rp(B(0.6, 0.5, 0.45), toonK('metal', '#f2a03d'), 0, 0.42, 0); const cab = rp(B(0.42, 0.32, 0.36), toonK('metal', '#e8e4f0'), 0, 0.86, 0);
  for (const s of [-1, 1]) { rp(Cy(0.14, 0.14, 0.12, 12), iron, s * 0.34, 0.14, 0).rotation.z = Math.PI / 2; const o = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glow('#4ff7e6', 1.8)); o.position.set(s * 0.1, 0.02, 0.19); cab.add(o); }
  // quadra
  const QX = 30, QZ = -77;
  flat(new THREE.PlaneGeometry(13, 19), toonK('piso', '#4f7fa0'), QX, 0.04, QZ);
  const linha = new THREE.MeshBasicMaterial({ color: 0xf5f0e2 });
  [[QX, QZ, 12, 0.12], [QX, QZ - 9, 12, 0.12], [QX, QZ + 9, 12, 0.12], [QX - 6, QZ, 0.12, 18], [QX + 6, QZ, 0.12, 18]].forEach(([x, z, w, d]) => flat(new THREE.PlaneGeometry(w, d), linha, x, 0.05, z));
  for (const s of [-1, 1]) { add(new THREE.Mesh(B(0.16, 3.4, 0.16), iron), QX, 1.7, QZ + s * 9.4); add(new THREE.Mesh(B(1.8, 1.1, 0.08), toonK('plastico', '#f5f0e2')), QX, 3.3, QZ + s * 9.25); c.addCentered(QX, 0, QZ + s * 9.4, 0.3, 3.4, 0.3, 'poste'); }
  map.push({ tipo: 'terreno', x: QX, z: QZ, w: 13, d: 19, cor: '#4f7fa0', nome: 'Quadra' });

  // ---------- árvores e postes do parque ----------
  const canopies = [toonK('folhagem', '#4f8a4a'), toonK('folhagem', '#3f7a52'), toonK('folhagem', '#6f9a4a'), toonK('folhagem', '#e38bd0')];
  const livre = (x, z) => Math.abs(x) > 7.5 && Math.hypot((x - LAGO.x) / (LAGO.rx + 3), (z - LAGO.z) / (LAGO.rz + 3)) > 1 && Math.hypot(x - OX, z - OZ) > 21 && !(x > 16 && x < 46 && z > 107 && z < 131) && Math.hypot(x - WX, z - WZ) > 8 && Math.hypot(x - PX, z - PZ) > 8 && !(Math.abs(x) < 13 && z < 128);
  const postas = [];
  for (let k = 0; k < 900 && postas.length < 46; k++) { const x = -48 + rng() * 96, z = 100 + rng() * 102; if (!livre(x, z) || postas.some(p => Math.hypot(p[0] - x, p[1] - z) < 5.5)) continue; postas.push([x, z]); gfxTree(c, map, rng, x, z, 0.9 + rng() * 0.6, null, canopies); }
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false }); lampMat.userData.live = true;
  const off = new THREE.Color(0x2a2838), on = new THREE.Color(0xffe2a8).multiplyScalar(1.5);
  [[-4.4, 101], [4.4, 114], [-4.4, 131], [4.4, 139], [-4.4, 151], [4.4, 162], [-10, 172], [10, 172], [20, 119.5], [-9.6, 140.6]].forEach(([x, z], i) => {
    add(new THREE.Mesh(Cy(0.08, 0.12, 4, 8), iron), x, 2, z); addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), lampMat), x, 4.15, z);
    GFX_LAMPS.push({ x, y: 4.15, z, real: false }); c.addCentered(x, 0, z, 0.26, 4, 0.26, 'poste'); void i;
  });
  const prev = game.stage.cb.postes; game.stage.cb.postes = (k) => { prev?.(k); lampMat.color.copy(off).lerp(on, k); };

  // ---------- interagíveis ----------
  const meus = [];
  const reg = (o) => { const it = { raio: 2.2, ativo: false, ...o, pos: new THREE.Vector3(...o.pos) }; its.push(it); meus.push(it); return it; };
  const brilho = (cor, x, y, z, r = 0.22) => { const m = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), glow(cor, 1.4)), x, y, z); m.visible = false; return m; };
  const peca = (id, nome, x, y, z, cor, texto) => reg({ id, nome, pos: [x, y, z], raio: 2, mesh: brilho(cor, x, y + 0.4, z), item: true, texto });
  // Escola
  reg({ id: 'mesa_prof', nome: 'Examinar a mesa do professor', pos: [BX + 3.6, 0, BZ - 5.4], raio: 2.4, mesh: brilho('#ffd58a', BX + 3.6, 1.5, BZ - 6.6, 0.16) });
  peca('robo_1', 'Pegar a roda do robô', 30, 0, -70, '#ffb347', 'Roda dentada do Faísca guardada.');
  peca('robo_2', 'Pegar a placa do robô', 14, 0, -66.5, '#ffb347', 'Placa de circuito guardada. Está um pouco mordida.');
  peca('robo_3', 'Pegar a antena do robô', BX - 3, BH + 0.4, BZ + 4, '#ffb347', 'Antena recuperada. Como ela veio parar no telhado?');
  // Parque: sensores do Véu em lugares altos
  peca('sensor_1', 'Arrancar o sensor do Véu', CX - 1, 4.4, CZ, '#4ff7e6', 'Sensor do coreto desligado.');
  peca('sensor_2', 'Arrancar o sensor do Véu', WX + 1.5, 7, WZ, '#4ff7e6', 'Sensor da parede de escalada desligado.');
  peca('sensor_3', 'Arrancar o sensor do Véu', PX - 0.9, 5.6, PZ - 0.4, '#4ff7e6', 'Sensor da Pedra da Garça desligado.');
  reg({ id: 'refletor_pier', nome: 'Tocar no reflexo da luz na água', pos: [-22, 0.45, 138], raio: 2.4, mesh: brilho('#c9a2ff', -23, 1.2, 138, 0.3) });
  // Observatório
  peca('fusivel_1', 'Pegar o fusível', -13, 0, 169, '#ffd23f', 'Fusível encontrado.');
  peca('fusivel_2', 'Pegar o fusível', 15.6, 0, 178, '#ffd23f', 'Fusível encontrado.');
  peca('fusivel_3', 'Pegar o fusível', OX + 7, OH + 0.4, OZ - 7.4, '#ffd23f', 'Fusível do telhado encontrado.');
  reg({ id: 'gerador', nome: 'Ligar o gerador', pos: [GX, 0, GZ - 1.4], raio: 2.6 });
  reg({ id: 'diario_pai', nome: 'Abrir o compartimento do telescópio', pos: [OX, 0, OZ - 0.8], raio: 2.4, mesh: brilho('#c9a2ff', OX, 2.1, OZ - 0.1, 0.16) });
  // funções da base
  const bases = [
    reg({ id: 'base_casos', nome: 'Painel de casos (missões)', pos: [OX + 8.6, 0, OZ - 1], raio: 2.2 }),
    reg({ id: 'base_treino', nome: 'Computadores (evoluir poderes)', pos: [OX + 7, 0, OZ + 6.2], raio: 2.2 }),
    reg({ id: 'base_descanso', nome: 'Descansar no sofá e salvar', pos: [OX - 7.6, 0, OZ - 1], raio: 2.2 }),
  ];
  const verde = glow('#7ee0a3', 1.7), vermelho = glow('#ff3d6e', 1.6);
  let ligada = null;

  const update = (dt, t) => {
    const fl = game.state.flags || {}, pl = game.player?.pos, ativa = !!fl.base_ativa;
    if (ativa !== ligada) { ligada = ativa; base.visible = ativa; ledGer.material = ativa ? verde : vermelho; }
    for (const b of bases) b.ativo = ativa;
    for (const it of meus) if (it.mesh) { it.mesh.visible = it.ativo; if (it.ativo) it.mesh.rotation.y = t * 1.6; }
    if (!pl || pl.z < 60) { if (pl && pl.z < -50) { cab.rotation.y = Math.sin(t * 0.9) * 0.6; } return; } // longe: nada a animar
    aguaM.opacity = 0.76 + Math.sin(t * 1.4) * 0.05;
    if (ativa) telas.forEach((m, i) => { m.scale.y = 0.96 + Math.sin(t * 3 + i * 2) * 0.03; });
    for (const g of garcas) {
      if (g.voo <= 0 && Math.hypot(pl.x - g.base.x, pl.z - g.base.z) < 5.5 && Math.abs(pl.y - g.base.y) < 4 && !game.abilities.invisible) { g.voo = 9; g.t = 0; }
      if (g.voo > 0) {
        g.voo -= dt; g.t += dt;
        const k = Math.min(1, g.t / 1.6) * Math.min(1, Math.max(0, g.voo) / 1.6), a = g.t * 0.75 + g.fase;
        g.g.position.set(g.base.x + (Math.cos(a) - Math.cos(g.fase)) * 9 * k, g.base.y + 8 * k, g.base.z + (Math.sin(a) - Math.sin(g.fase)) * 9 * k);
        g.g.rotation.y = -a;
        g.asas.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(g.t * 9) * 0.7; });
        if (g.voo <= 0) { g.g.position.copy(g.base); g.g.rotation.y = g.r; g.asas.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * 1.45; }); }
      } else g.g.rotation.y = g.r + Math.sin(t * 0.5 + g.fase) * 0.25;
    }
  };
  return { root, dyn, update, center: new THREE.Vector3(PARQUE.x, 0, PARQUE.z) };
}
