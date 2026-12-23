// Atualização 8 (Capítulo 3): o Centro de Nova Aurora.
// Fica a leste da Vila Jacarandá, no fim da Avenida Jacarandá (x ≈ 96 a 198).
// Prédios espelhados, Praça da Estação, Estação Aurora do metrô e a torre de transmissão que nunca apaga.
// Tudo que é estático entra no root e vira lote (render/graficos.js batchRoot); o que se mexe fica em "dyn".
import { THREE } from '../core/util.js';
import { glow } from '../core/fx.js';
import { toonK, gfxTree, GFX_LAMPS, GFX_GLASS, GFX_STYLE } from '../render/graficos.js';

export const CENTRO = { x: 147, z: 0, minX: 96, maxX: 198, minZ: -40, maxZ: 40, entrada: { x: 100, z: 0 } };
export const TORRE = { x: 188, z: -1.5, deck: 9 };

function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

export function buildCentro(game) {
  const root = new THREE.Group(); root.name = 'centro'; game.scene.add(root);
  const dyn = new THREE.Group(); dyn.name = 'centro-dyn'; game.scene.add(dyn);
  const c = game.colliders, map = game.world.map, its = game.world.interactables;
  const rng = seeded(31);
  const add = (m, x = 0, y = 0, z = 0, cast = true, recv = true) => { m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; root.add(m); return m; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const glass = () => (GFX_STYLE.atual === 'realista' ? GFX_GLASS?.std : GFX_GLASS?.basic) || toonK('metal', '#26304a');

  // ---------- chão, avenida e calçadas ----------
  const pave = add(new THREE.Mesh(new THREE.PlaneGeometry(104, 82), toonK('concreto', '#676b76')), 148, 0.02, 0, false, true); pave.rotation.x = -Math.PI / 2;
  const road = add(new THREE.Mesh(new THREE.PlaneGeometry(92, 9), toonK('asfalto', '#31313b')), 138, 0.035, 0, false, true); road.rotation.x = -Math.PI / 2;
  // ligação com a Avenida Jacarandá (a avenida da vila termina em x = 95)
  const link = add(new THREE.Mesh(new THREE.PlaneGeometry(8, 9), toonK('asfalto', '#31313b')), 96, 0.034, 0, false, true); link.rotation.x = -Math.PI / 2;
  const dash = toonK('plastico', '#f1d36b');
  for (let x = 94; x < 182; x += 6) add(new THREE.Mesh(B(3, 0.02, 0.22), dash), x, 0.05, 0, false);
  const zebra = toonK('plastico', '#e9e6ee');
  for (let i = -3; i <= 3; i++) { add(new THREE.Mesh(B(0.7, 0.02, 3.6), zebra), 120 + i * 1.3, 0.05, 2.3, false); add(new THREE.Mesh(B(0.7, 0.02, 3.6), zebra), 120 + i * 1.3, 0.05, -2.3, false); }
  const curb = toonK('concreto', '#8c909b');
  add(new THREE.Mesh(B(92, 0.18, 0.3), curb), 138, 0.09, 4.65, false); add(new THREE.Mesh(B(92, 0.18, 0.3), curb), 138, 0.09, -4.65, false);
  map.push({ tipo: 'rua', x: 138, z: 0, w: 92, d: 9 });
  map.push({ tipo: 'rua', x: 96, z: 0, w: 8, d: 9 });

  // ---------- prédios espelhados ----------
  const bandMat = toonK('metal', '#1d2333');
  function tower(x, z, w, d, h, cor, nome, opts = {}) {
    const body = add(new THREE.Mesh(B(w, h, d), toonK('metal', cor)), x, h / 2, z);
    body.userData.semAO = false;
    // faixas de janela (vidro que acende à noite) nas quatro faces
    for (let y = 2.2; y < h - 1; y += 3.2) {
      add(new THREE.Mesh(B(w + 0.06, 1.5, d + 0.06), glass()), x, y, z, false);
    }
    // pilares verticais escuros por cima das faixas
    const n = Math.max(2, Math.round(w / 3));
    for (let i = 0; i <= n; i++) {
      const px = x - w / 2 + i * (w / n);
      add(new THREE.Mesh(B(0.35, h, 0.2), bandMat), px, h / 2, z + d / 2 + 0.05, false);
      add(new THREE.Mesh(B(0.35, h, 0.2), bandMat), px, h / 2, z - d / 2 - 0.05, false);
    }
    // coroamento no topo
    add(new THREE.Mesh(B(w + 0.4, 0.6, d + 0.4), bandMat), x, h + 0.3, z);
    if (opts.antena) add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6, 6), bandMat), x + w * 0.25, h + 3.6, z, false);
    c.addCentered(x, 0, z, w, h + 0.6, d, 'predio');
    map.push({ tipo: 'casa', x, z, w, d, cor: cor, nome, topo: h + 0.6, plano: true });
    return body;
  }
  tower(110, -22, 12, 12, 26, '#3c4f6e', 'Torre Horizonte', { antena: true });
  tower(128, -25, 14, 14, 36, '#2f4566', 'Edifício Meridiano');
  tower(146, -22, 12, 12, 22, '#45586f', '');
  tower(164, -24, 12, 14, 30, '#344a6a', 'Banco Aurora', { antena: true });
  tower(106, 24, 10, 12, 14, '#4c5870', 'Edifício Lumen');
  tower(175, 22, 10, 12, 20, '#3a4a66', 'Jornal Nova Aurora');
  // Café da esquina: degrau para subir nos prédios
  add(new THREE.Mesh(B(8, 4.2, 5), toonK('parede', '#c98a6b')), 138, 2.1, -11.5);
  add(new THREE.Mesh(B(8.6, 0.25, 6.2), toonK('tecido', '#7a2e4a')), 138, 3.3, -9.6, false);
  add(new THREE.Mesh(B(6.4, 1.6, 0.1), glass()), 138, 1.6, -8.95, false);
  c.addCentered(138, 0, -11.5, 8, 4.2, 5, 'predio');
  map.push({ tipo: 'casa', x: 138, z: -11.5, w: 8, d: 5, cor: '#c98a6b', nome: 'Café Aurora', topo: 4.2, plano: true });

  // telão no Edifício Meridiano
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const gx = cv.getContext('2d');
  const grd = gx.createLinearGradient(0, 0, 512, 256); grd.addColorStop(0, '#2a1458'); grd.addColorStop(1, '#0e5a78');
  gx.fillStyle = grd; gx.fillRect(0, 0, 512, 256);
  gx.fillStyle = '#ffd58a'; gx.font = '900 54px system-ui, sans-serif'; gx.textAlign = 'center'; gx.fillText('NOVA AURORA', 256, 112);
  gx.fillStyle = '#e8dcff'; gx.font = '600 28px system-ui, sans-serif'; gx.fillText('a luz que nunca apaga', 256, 160);
  gx.fillStyle = 'rgba(255,255,255,.15)'; for (let y = 0; y < 256; y += 4) gx.fillRect(0, y, 512, 1);
  const tela = add(new THREE.Mesh(new THREE.PlaneGeometry(10, 5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), toneMapped: false })), 128, 22, -17.9, false);
  tela.userData.semAO = true;

  // ---------- Praça da Estação ----------
  const PX = 128, PZ = 17;
  const praca = add(new THREE.Mesh(new THREE.CircleGeometry(11, 48), toonK('piso', '#8a7f99')), PX, 0.045, PZ, false, true); praca.rotation.x = -Math.PI / 2;
  const anel = add(new THREE.Mesh(new THREE.RingGeometry(10.4, 11, 48), toonK('concreto', '#b9b2c6')), PX, 0.05, PZ, false, true); anel.rotation.x = -Math.PI / 2;
  // chafariz
  add(new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.7, 28), toonK('concreto', '#a9a3b6')), PX, 0.35, PZ);
  const agua = add(new THREE.Mesh(new THREE.CircleGeometry(2.7, 28), new THREE.MeshBasicMaterial({ color: 0x5fa8d8, transparent: true, opacity: 0.75 })), PX, 0.68, PZ, false, false); agua.rotation.x = -Math.PI / 2;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.2, 12), toonK('concreto', '#a9a3b6')), PX, 1.4, PZ);
  c.addCentered(PX, 0, PZ, 6.2, 0.7, 6.2, 'muro');
  map.push({ tipo: 'praca', x: PX, z: PZ, r: 11, nome: 'Praça da Estação' });
  // bancos
  const wood = toonK('madeira', '#8a5a3a'), iron = toonK('metal', '#2b2a36');
  [[0.4], [1.6], [2.8], [4.0], [5.2]].forEach(([a]) => {
    const x = PX + Math.cos(a) * 7.5, z = PZ + Math.sin(a) * 7.5;
    const b = add(new THREE.Mesh(B(2.2, 0.12, 0.6), wood), x, 0.5, z); b.rotation.y = -a + Math.PI / 2;
    const l = add(new THREE.Mesh(B(2, 0.45, 0.5), iron), x, 0.22, z, false); l.rotation.y = -a + Math.PI / 2;
    c.addCentered(x, 0, z, 1.6, 0.55, 1.6, 'movel');
  });

  // ---------- árvores (mesmo sistema com vento da vila) ----------
  const canopies = [toonK('folhagem', '#4f8a4a'), toonK('folhagem', '#3f7a52'), toonK('folhagem', '#c77dff')];
  for (let x = 102; x < 180; x += 16) { gfxTree(c, map, rng, x, 7.6, 0.85, x % 32 === 6 ? 2 : null, canopies); gfxTree(c, map, rng, x + 8, -7.6, 0.85, null, canopies); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.2; gfxTree(c, map, rng, PX + Math.cos(a) * 12.4, PZ + Math.sin(a) * 12.4, 0.95, 2, canopies); }

  // ---------- postes ----------
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false }); lampMat.userData.live = true;
  const lampOff = new THREE.Color(0x2a2838), lampOn = new THREE.Color(0xd8f0ff).multiplyScalar(1.6);
  const pole = toonK('metal', '#2b2a36');
  for (let x = 100; x < 182; x += 14) for (const side of [-1, 1]) {
    const z = side * 6;
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 8), pole), x, 3.1, z);
    add(new THREE.Mesh(B(0.1, 0.1, 1.6), pole), x, 6.1, z - side * 0.7);
    const bulb = new THREE.Mesh(B(0.7, 0.12, 0.35), lampMat); bulb.position.set(x, 6.0, z - side * 1.4); dyn.add(bulb);
    GFX_LAMPS.push({ x, y: 6.0, z: z - side * 1.4, real: x % 28 === 2 });
    c.addCentered(x, 0, z, 0.3, 6.2, 0.3, 'poste');
  }
  const prevPostes = game.stage.cb.postes;
  game.stage.cb.postes = (k) => { prevPostes?.(k); lampMat.color.copy(lampOff).lerp(lampOn, k); };

  // ---------- portal de entrada ----------
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 96;
  const sg = sc.getContext('2d'); sg.fillStyle = '#1a1d26'; sg.fillRect(0, 0, 512, 96); sg.fillStyle = '#ffd58a'; sg.font = '900 46px system-ui, sans-serif'; sg.textAlign = 'center'; sg.fillText('CENTRO · NOVA AURORA', 256, 64);
  [-5.6, 5.6].forEach(z => { add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 7, 8), pole), 99, 3.5, z); c.addCentered(99, 0, z, 0.4, 7, 0.4, 'poste'); });
  add(new THREE.Mesh(B(0.3, 1.4, 11.4), pole), 99, 6.6, 0, false);
  const placa = add(new THREE.Mesh(new THREE.PlaneGeometry(10.6, 1.25), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), toneMapped: false, side: THREE.DoubleSide })), 98.82, 6.6, 0, false);
  placa.rotation.y = -Math.PI / 2; placa.userData.semAO = true;

  // ---------- Estação Aurora (metrô) ----------
  const EX = 152, EZ = 24, EW = 22, ED = 14, EH = 7;
  const wallM = toonK('parede', '#d8d2c6'), tile = toonK('piso', '#3f4a5a');
  const fl = add(new THREE.Mesh(new THREE.PlaneGeometry(EW - 0.6, ED - 0.6), tile), EX, 0.05, EZ, false, true); fl.rotation.x = -Math.PI / 2;
  const wall = (x, z, w, d, h = EH) => { add(new THREE.Mesh(B(w, h, d), wallM), x, h / 2, z); c.addCentered(x, 0, z, w, h, d, 'predio'); };
  wall(EX, EZ + ED / 2, EW, 0.5); // fundo
  wall(EX - EW / 2, EZ, 0.5, ED); wall(EX + EW / 2, EZ, 0.5, ED); // laterais
  wall(EX - 7.75, EZ - ED / 2, 6.5, 0.5); wall(EX + 7.75, EZ - ED / 2, 6.5, 0.5); // frente com a entrada larga no meio
  add(new THREE.Mesh(B(9, 1.6, 0.5), wallM), EX, EH - 0.8, EZ - ED / 2); // verga da entrada
  c.add(EX - 4.5, EH - 1.6, EZ - ED / 2 - 0.25, EX + 4.5, EH, EZ - ED / 2 + 0.25, 'predio');
  // laje (dá para andar no telhado)
  add(new THREE.Mesh(B(EW + 0.6, 0.4, ED + 0.6), toonK('concreto', '#8f949e')), EX, EH + 0.2, EZ);
  c.add(EX - EW / 2 - 0.3, EH, EZ - ED / 2 - 0.3, EX + EW / 2 + 0.3, EH + 0.4, EZ + ED / 2 + 0.3, 'caixote');
  // letreiro
  const mc = document.createElement('canvas'); mc.width = 512; mc.height = 128;
  const mg = mc.getContext('2d'); mg.fillStyle = '#c43a3a'; mg.fillRect(0, 0, 512, 128); mg.fillStyle = '#fff'; mg.font = '900 58px system-ui, sans-serif'; mg.textAlign = 'center'; mg.fillText('M  ESTAÇÃO AURORA', 256, 84);
  const mt = add(new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(mc), toneMapped: false })), EX, EH - 0.8, EZ - ED / 2 - 0.27, false); mt.userData.semAO = true;
  // pilares, catracas e o trem parado
  for (const px of [EX - 6, EX, EX + 6]) { add(new THREE.Mesh(B(0.7, EH, 0.7), toonK('concreto', '#b8b2a6')), px, EH / 2, EZ + 1); c.addCentered(px, 0, EZ + 1, 0.7, EH, 0.7, 'muro'); }
  const cat = toonK('metal', '#7a8292');
  for (const px of [EX - 3.6, EX - 1.2, EX + 1.2, EX + 3.6]) { add(new THREE.Mesh(B(0.5, 1.05, 1.3), cat), px, 0.52, EZ - 3); c.addCentered(px, 0, EZ - 3, 0.5, 1.05, 1.3, 'movel'); }
  const faixa = add(new THREE.Mesh(new THREE.PlaneGeometry(EW - 1, 0.3), toonK('plastico', '#f1d36b')), EX, 0.06, EZ + 3.6, false, true); faixa.rotation.x = -Math.PI / 2;
  add(new THREE.Mesh(B(17, 3.2, 2.6), toonK('metal', '#c9ccd4')), EX - 1.5, 1.7, EZ + 5.3);
  for (let i = 0; i < 6; i++) add(new THREE.Mesh(B(1.6, 1, 0.06), glass()), EX - 8.5 + i * 2.8, 2.2, EZ + 3.98, false);
  add(new THREE.Mesh(B(17.1, 0.3, 2.7), toonK('plastico', '#3d6fd0')), EX - 1.5, 1.1, EZ + 5.3, false);
  c.addCentered(EX - 1.5, 0, EZ + 5.3, 17, 3.2, 2.6, 'caixote');
  // armários de serviço (cobertura para a infiltração)
  [[EX - 8.5, EZ - 1], [EX + 8.6, EZ - 0.5], [EX - 3, EZ + 2.4], [EX + 4.5, EZ + 2.4]].forEach(([x, z]) => { add(new THREE.Mesh(B(1.4, 2, 0.8), toonK('metal', '#5a6372')), x, 1, z); c.addCentered(x, 0, z, 1.4, 2, 0.8, 'movel'); });
  map.push({ tipo: 'casa', x: EX, z: EZ, w: EW, d: ED, cor: '#d8d2c6', nome: 'Estação Aurora', topo: EH + 0.4, plano: true });

  // ---------- Torre de transmissão ----------
  const { x: TX, z: TZ, deck: DY } = TORRE;
  const base = add(new THREE.Mesh(new THREE.CircleGeometry(10, 40), toonK('concreto', '#55596a')), TX, 0.04, TZ, false, true); base.rotation.x = -Math.PI / 2;
  const steel = toonK('metal', '#a33a3a'), steel2 = toonK('metal', '#d9d9de');
  // plataforma de serviço
  add(new THREE.Mesh(B(10, 0.4, 13), toonK('metal', '#4a4f5c')), TX, DY - 0.2, TZ);
  c.add(TX - 5, DY - 0.4, TZ - 6.5, TX + 5, DY, TZ + 6.5, 'caixote');
  // grade da plataforma (só visual, dá para pular)
  for (const [x, z, w, d] of [[TX + 5, TZ, 0.08, 13], [TX, TZ + 6.5, 10, 0.08], [TX, TZ - 6.5, 10, 0.08]]) add(new THREE.Mesh(B(w, 1, d), steel2), x, DY + 0.5, z, false);
  // escada até a plataforma (degraus maciços de 45 cm)
  for (let i = 0; i < 20; i++) {
    const x0 = TX - 15 + i * 0.5, top = (i + 1) * 0.45;
    add(new THREE.Mesh(B(0.5, top, 2.6), toonK('concreto', '#7d8290')), x0 + 0.25, top / 2, TZ - 5.2);
    c.add(x0, 0, TZ - 6.5, x0 + 0.5, top, TZ - 3.9, 'caixote');
  }
  // pernas e treliça até 38 m
  const H = 38, legs = [[-4.4, -5.8], [4.4, -5.8], [4.4, 5.8], [-4.4, 5.8]];
  const top = [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]];
  const beam = (a, b, r, mat) => {
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat);
    m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    m.castShadow = true; m.receiveShadow = false; root.add(m); return m;
  };
  const P = (i, y) => { const k = y / H; return new THREE.Vector3(TX + legs[i][0] * (1 - k) + top[i][0] * k, y, TZ + legs[i][1] * (1 - k) + top[i][1] * k); };
  for (let i = 0; i < 4; i++) { beam(P(i, 0), P(i, H), 0.22, steel); c.addCentered(P(i, 0).x, 0, P(i, 0).z, 0.6, DY - 0.4, 0.6, 'poste'); }
  for (let y = 4; y < H; y += 5) for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, mat = (y / 5) % 2 < 1 ? steel : steel2;
    beam(P(i, y), P(j, y), 0.07, mat);
    beam(P(i, y), P(j, Math.min(H, y + 5)), 0.05, mat);
  }
  beam(new THREE.Vector3(TX, H, TZ), new THREE.Vector3(TX, H + 7, TZ), 0.12, steel2);
  map.push({ tipo: 'torre', x: TX, z: TZ, r: 5.5, nome: 'Torre de Transmissão' });
  map.push({ tipo: 'praca', x: TX, z: TZ, r: 10, nome: '' });
  // luz vermelha que pisca no topo
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8), glow('#ff3d4d', 2.2)); beacon.position.set(TX, H + 7.3, TZ); dyn.add(beacon);

  // ---------- Núcleo Penumbra (aparato do Véu no alto da plataforma) ----------
  const nucleo = new THREE.Group(); nucleo.position.set(TX + 1.5, DY, TZ + 1.5); dyn.add(nucleo);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.1, 16), toonK('metal', '#20232c')); pedestal.position.y = 0.55; nucleo.add(pedestal);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.75, 28, 18), new THREE.MeshBasicMaterial({ color: 0x0c0418 })); orb.position.y = 1.9; nucleo.add(orb);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xb07bff, transparent: true, opacity: 0.9, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false });
  const rings = [1.1, 1.35, 1.6].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 6, 48), ringMat); m.position.y = 1.9; m.rotation.x = i * 0.9; nucleo.add(m); return m; });
  c.addCentered(TX + 1.5, DY, TZ + 1.5, 1.6, 1.1, 1.6, 'movel');

  // ---------- Fenda de sombra (Capítulo 3, primeira missão) ----------
  const fenda = new THREE.Group(); fenda.position.set(PX + 4.5, 0.06, PZ - 5.5); dyn.add(fenda);
  const crack = new THREE.Mesh(new THREE.CircleGeometry(1.4, 7), new THREE.MeshBasicMaterial({ color: 0x0a0312, transparent: true, opacity: 0.92, depthWrite: false }));
  crack.rotation.x = -Math.PI / 2; crack.scale.set(1.6, 0.5, 1); fenda.add(crack);
  const crackGlow = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.5, 7), ringMat); crackGlow.rotation.x = -Math.PI / 2; crackGlow.scale.set(1.6, 0.5, 1); crackGlow.position.y = 0.01; fenda.add(crackGlow);
  fenda.visible = false;

  // ---------- interagíveis ----------
  const piece = (id, nome, x, y, z, cor, texto) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glow(cor, 1.4)); m.position.set(x, y + 0.35, z); m.visible = false; dyn.add(m);
    its.push({ id, nome, pos: new THREE.Vector3(x, y, z), raio: 1.9, ativo: false, mesh: m, item: true, texto });
  };
  its.push({ id: 'fenda_sombra', nome: 'Tocar na fenda de sombra', pos: new THREE.Vector3(PX + 4.5, 0, PZ - 5.5), raio: 2.4, ativo: false, mesh: fenda });
  its.push({ id: 'nucleo_torre', nome: 'Desligar o Núcleo Penumbra', pos: new THREE.Vector3(TX + 1.5, DY, TZ + 1.5), raio: 3, ativo: false });
  its.push({ id: 'painel_metro', nome: 'Copiar a rota do trem do Véu', pos: new THREE.Vector3(EX + 9.2, 0, EZ + 2.6), raio: 2.2, ativo: false });
  piece('pista_1', 'Pegar o cartão de memória da câmera', 112, 0, -14.6, '#ffd58a', 'Cartão de memória recuperado!');
  piece('pista_2', 'Pegar o panfleto rasgado', 160, 0, 11, '#ff9ecb', 'Panfleto do "Projeto Penumbra" guardado.');
  piece('pista_3', 'Pegar o crachá perdido', 172, 0, -13.5, '#7ee0c3', 'Crachá do Véu: "Setor Torre".');
  const painel = new THREE.Mesh(B(1, 1.6, 0.25), glow('#4ff7e6', 1.2)); painel.position.set(EX + 9.2, 1.3, EZ + 3.7); dyn.add(painel);

  // ---------- áreas para XP de exploração e mapa ----------
  const update = (dt, t) => {
    beacon.visible = Math.sin(t * 3) > -0.2;
    rings.forEach((r, i) => { r.rotation.y += dt * (0.6 + i * 0.4); r.rotation.z += dt * 0.3; });
    const on = !game.state.flags?.nucleo_desligado;
    nucleo.visible = true; ringMat.opacity = on ? 0.9 : 0.15; orb.scale.setScalar(on ? 1 + Math.sin(t * 4) * 0.05 : 0.6);
    if (fenda.visible) { crackGlow.material.opacity = 0.6 + Math.sin(t * 6) * 0.3; }
    agua.position.y = 0.68 + Math.sin(t * 2) * 0.01;
  };
  return { root, dyn, update, center: new THREE.Vector3(CENTRO.x, 0, CENTRO.z), praca: { x: PX, z: PZ }, estacao: { x: EX, z: EZ }, torre: TORRE };
}
