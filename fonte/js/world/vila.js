import { THREE, seeded } from '../core/util.js';
import { toon, glow, energyMaterial } from '../core/fx.js';
import { buildCat } from './models.js';
import { toonK, gfxGlassMaterial, gfxSetGlass, gfxTree, GFX_HOUSES, GFX_LAMPS } from '../render/graficos.js'; // Atualização 5

// Constrói a Vila Jacarandá. Retorna referências que o jogo usa (interagíveis, sensores, mapa).
export function buildVila(game) {
  const { scene, colliders } = game;
  const root = new THREE.Group(); scene.add(root);
  const rng = seeded(7);
  const map = []; // formas para minimapa e mapa
  const blocked = []; // retângulos ocupados (para não plantar árvore em cima)
  const add = (m, x = 0, y = 0, z = 0, cast = true, recv = true) => { m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; root.add(m); return m; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // ---------- Materiais compartilhados que mudam com o período ----------
  const winMat = gfxGlassMaterial();
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe3a8, toneMapped: false });
  lampMat.userData.live = true;
  const winOff = new THREE.Color(0x1a1830), winOn = new THREE.Color(0xffc977).multiplyScalar(1.25);
  const lampOff = new THREE.Color(0x2a2838), lampOn = new THREE.Color(0xfff0c8).multiplyScalar(1.6);
  const lights = [];
  game.stage.cb.janelas = (k) => gfxSetGlass(winOff, winOn, k);
  game.stage.cb.postes = (k) => { lampMat.color.copy(lampOff).lerp(lampOn, k); lights.forEach(l => { l.intensity = l.userData.base * k; }); };

  // ---------- Chão e ruas ----------
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(600, 600), toonK('grama', '#5d7d4e')), 0, 0, 0, false, true);
  ground.rotation.x = -Math.PI / 2;
  const asphalt = toonK('asfalto', '#34323f'), curb = toonK('concreto', '#6f6a7c'), lineMat = new THREE.MeshBasicMaterial({ color: 0xe8e0c8 });
  const street = (x1, z1, x2, z2, w) => {
    const horiz = z1 === z2, len = horiz ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const s = add(new THREE.Mesh(new THREE.PlaneGeometry(horiz ? len : w, horiz ? w : len), asphalt), cx, 0.02, cz, false, true); s.rotation.x = -Math.PI / 2;
    [-1, 1].forEach(sd => {
      const c = add(new THREE.Mesh(B(horiz ? len : 1.4, 0.12, horiz ? 1.4 : len), curb), cx + (horiz ? 0 : sd * (w / 2 + 0.7)), 0.06, cz + (horiz ? sd * (w / 2 + 0.7) : 0), false, true);
      c.castShadow = false;
    });
    for (let d = -len / 2 + 2; d < len / 2 - 2; d += 6) {
      const l = add(new THREE.Mesh(new THREE.PlaneGeometry(horiz ? 2.6 : 0.22, horiz ? 0.22 : 2.6), lineMat), cx + (horiz ? d : 0), 0.03, cz + (horiz ? 0 : d), false, false);
      l.rotation.x = -Math.PI / 2;
    }
    map.push({ tipo: 'rua', x: cx, z: cz, w: horiz ? len : w, d: horiz ? w : len });
    blocked.push([cx, cz, (horiz ? len : w) + 4, (horiz ? w : len) + 4]);
  };
  street(-95, 0, 95, 0, 9);          // Rua das Acácias
  street(0, 4.5, 0, 95, 9);          // Avenida Jacarandá (sul)
  street(0, -4.5, 0, -62, 9);        // Avenida Jacarandá (norte, até a escola)
  street(-95, 30, -4.5, 30, 8);      // Rua do Trilho

  // ---------- Casas ----------
  const roofShape = (w, d, rh) => {
    const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.5, 0); s.lineTo(d / 2 + 0.5, 0); s.lineTo(0, rh); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w + 0.6, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(-(w + 0.6) / 2, 0, 0);
    return g;
  };
  const frameMat = toonK('madeira', '#f2eee8'), doorMat = toonK('madeira', '#5a3b2e'), stepMat = toonK('concreto', '#bdb5a8');
  function house({ x, z, w = 9, d = 9, h = 5, wall, roof, flat = false, face = 1, nome = null, andares = 1 }) {
    add(new THREE.Mesh(B(w, h, d), toonK('parede', wall)), x, h / 2, z);
    const rh = flat ? 0 : 2.6;
    if (flat) {
      add(new THREE.Mesh(B(w + 0.4, 0.4, d + 0.4), toonK('concreto', roof)), x, h + 0.2, z);
      colliders.add(x - w / 2, 0, z - d / 2, x + w / 2, h + 0.4, z + d / 2, 'predio');
    } else {
      add(new THREE.Mesh(roofShape(w, d, rh), toonK('telhado', roof)), x, h, z);
      colliders.add(x - w / 2, 0, z - d / 2, x + w / 2, h + rh * 0.55, z + d / 2, 'predio');
    }
    const fz = z + face * (d / 2 + 0.02);
    // porta, degrau
    const door = add(new THREE.Mesh(B(1.3, 2.3, 0.12), doorMat), x - w * 0.18, 1.15, fz, false);
    add(new THREE.Mesh(B(2.2, 0.25, 1.2), stepMat), x - w * 0.18, 0.12, fz + face * 0.6, false);
    // janelas
    const floors = flat ? Math.max(1, Math.floor(h / 3)) : andares;
    for (let f = 0; f < floors; f++) {
      const wy = flat ? 1.8 + f * 3 : h * 0.55;
      const cols = f === 0 ? [w * 0.18] : [-w * 0.22, w * 0.22];
      cols.forEach(wx => {
        add(new THREE.Mesh(B(1.7, 1.4, 0.1), frameMat), x + wx, wy, fz, false);
        add(new THREE.Mesh(B(1.4, 1.1, 0.14), winMat), x + wx, wy, fz, false);
      });
      // janelas laterais
      [-1, 1].forEach(sd => add(new THREE.Mesh(B(0.14, 1.1, 1.3), winMat), x + sd * (w / 2 + 0.02), flat ? wy : h * 0.55, z, false));
    }
    if (!flat) { // chaminé
      add(new THREE.Mesh(B(0.8, 1.8, 0.8), toonK('tijolo', '#7a6a6a')), x + w * 0.3, h + 1.6, z - d * 0.15);
    }
    GFX_HOUSES.push({ x, z, w, d, h, face, flat });
    map.push({ tipo: 'casa', x, z, w, d, cor: wall, nome, topo: h + (flat ? 0.4 : rh * 0.55), plano: flat });
    blocked.push([x, z, w + 3, d + 5]);
    return door;
  }

  const north = [
    { x: -26, wall: '#a898cc', roof: '#3d2f57', nome: 'Sua casa', w: 10, h: 5.5 },
    { x: -11, wall: '#7fc8a9', roof: '#2f4f4a' },
    { x: 12, wall: '#f0a987', roof: '#6a3b33' },
    { x: 27, wall: '#f2c84b', roof: '#8a6a2a', flat: true, h: 9, d: 10, nome: 'Sobrado amarelo' },
    { x: 42, wall: '#8fb8de', roof: '#2e3e5e', w: 10, h: 5.5 },
    { x: 58, wall: '#e58fa6', roof: '#4e2a3a' },
    { x: 74, wall: '#b4e0d0', roof: '#35504a', h: 6 },
    { x: -42, wall: '#c7d38a', roof: '#4a5530' },
    { x: -58, wall: '#e7dccb', roof: '#6b4a3a', w: 10, h: 6 },
    { x: -74, wall: '#d79c6f', roof: '#4a3024' },
  ];
  north.forEach(hh => house({ z: -17, face: 1, ...hh }));
  [[-62, '#c6b3e6', '#3a2e52'], [-38, '#f1d6a0', '#6a4a2a'], [-18, '#9ccfd8', '#2a4450'], [18, '#e3b2c8', '#56324a'], [40, '#bfe0a0', '#3e5a2a'], [62, '#f3c1a0', '#5a3626']]
    .forEach(([x, wall, roof]) => house({ x, z: -42, wall, roof, face: 1, h: 5 + rng() * 1.5 }));
  [[-36, 16, '#e9b8d8', '#5a2a4a'], [-60, 16, '#a8d0f0', '#2a3a5a'], [-80, 16, '#d8c8a8', '#4a3a2a'], [55, 15, '#b8a8f0', '#3a2a6a'], [72, 15, '#f0d080', '#6a5020'],
    [60, 42, '#8fd0b8', '#2a4a40'], [76, 62, '#f0a0a0', '#5a2a2a'], [12, 60, '#c8d890', '#4a5a20'], [30, 64, '#a0c0f0', '#2a3a6a'], [50, 62, '#f0c0e0', '#5a3050'],
    [-20, 46, '#e0c0a0', '#5a3a2a'], [-22, 66, '#b0e0e0', '#2a5050'], [-80, 46, '#d0b0f0', '#40306a']]
    .forEach(([x, z, wall, roof]) => house({ x, z, wall, roof, face: -1, h: 4.8 + rng() * 1.6 }));

  // Porta da casa da Violeta = descanso / salvar
  const interactables = [];
  interactables.push({ id: 'casa', nome: 'Descansar e salvar', pos: new THREE.Vector3(-28.8, 0, -11.6), raio: 2.2, ativo: true });

  // ---------- Mercadinho Sol ----------
  add(new THREE.Mesh(B(12, 4.5, 10), toonK('parede', '#f6e3b0')), -15, 2.25, 18);
  add(new THREE.Mesh(B(12.4, 0.35, 10.4), toon('#d9503a')), -15, 4.6, 18);
  colliders.add(-21, 0, 13, -9, 4.78, 23, 'predio');
  const awning = add(new THREE.Mesh(B(12, 0.15, 2.4), toon('#ff8a3d')), -15, 3.2, 12.2); awning.rotation.x = -0.25;
  for (let i = 0; i < 6; i++) add(new THREE.Mesh(B(1, 0.16, 2.42), toon('#fff1d6')), -20 + i * 2, 3.21, 12.2).rotation.x = -0.25;
  add(new THREE.Mesh(B(7, 2.2, 0.12), winMat), -15, 1.4, 12.98, false);
  add(signMesh('MERCADINHO SOL', '#ffcf3d', '#4a1d10', 7, 1.1), -15, 3.9, 12.9, false);
  map.push({ tipo: 'casa', x: -15, z: 18, w: 12, d: 10, cor: '#f6e3b0', nome: 'Mercadinho Sol' });
  blocked.push([-15, 18, 15, 14]);

  // ---------- Praça Ipê ----------
  const PX = 28, PZ = 30;
  const plaza = add(new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.12, 48), toonK('piso', '#b7a6c4')), PX, 0.06, PZ, false, true);
  plaza.castShadow = false;
  add(new THREE.Mesh(new THREE.RingGeometry(9, 9.6, 48), new THREE.MeshBasicMaterial({ color: 0x8c7aa4 })), PX, 0.13, PZ, false).rotation.x = -Math.PI / 2;
  map.push({ tipo: 'praca', x: PX, z: PZ, r: 15, nome: 'Praça Ipê' });
  blocked.push([PX, PZ, 32, 32]);
  add(new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.7, 32), toonK('concreto', '#d8d0e0')), PX, 0.35, PZ);
  const water = add(new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.1, 32), new THREE.MeshBasicMaterial({ color: 0x5f7fd8, transparent: true, opacity: 0.8 })), PX, 0.62, PZ, false);
  water.userData.dynamic = true; water.userData.gfxWater = true;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.2, 12), toon('#d8d0e0')), PX, 1.1, PZ);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 10), toon('#c9a2ff')), PX, 2.4, PZ);
  colliders.addCentered(PX, 0, PZ, 5.6, 0.72, 5.6, 'predio');
  colliders.addCentered(PX, 0, PZ, 1, 2.9, 1, 'predio');
  const bench = (x, z, rot) => {
    const g = new THREE.Group();
    const wood = toonK('madeira', '#8a5a3a'), iron = toonK('metal', '#2a2a33');
    const seat = new THREE.Mesh(B(2.4, 0.12, 0.6), wood); seat.position.y = 0.5; g.add(seat);
    const back = new THREE.Mesh(B(2.4, 0.5, 0.1), wood); back.position.set(0, 0.85, -0.28); g.add(back);
    [-1, 1].forEach(s => { const l = new THREE.Mesh(B(0.1, 0.5, 0.6), iron); l.position.set(s * 1.05, 0.25, 0); g.add(l); });
    g.traverse(o => { o.castShadow = true; });
    g.position.set(x, 0, z); g.rotation.y = rot; root.add(g);
    const c = Math.abs(Math.cos(rot)) > 0.5;
    colliders.addCentered(x, 0, z, c ? 2.4 : 0.7, 0.62, c ? 0.7 : 2.4, 'movel');
  };
  bench(PX, PZ - 6.5, 0); bench(PX, PZ + 6.5, Math.PI); bench(PX - 6.5, PZ, Math.PI / 2); bench(PX + 6.5, PZ, -Math.PI / 2);

  // Muro grafitado (eco escondido)
  const muralTex = muralTexture();
  add(new THREE.Mesh(B(0.6, 3.6, 11), toon('#e9e1f0')), PX + 15.5, 1.8, PZ);
  add(new THREE.Mesh(new THREE.PlaneGeometry(10.6, 3.3), new THREE.MeshToonMaterial({ map: muralTex })), PX + 15.18, 1.8, PZ, false).rotation.y = -Math.PI / 2;
  colliders.addCentered(PX + 15.5, 0, PZ, 0.6, 3.6, 11, 'predio');

  // ---------- Postes ----------
  const poleMat = toonK('metal', '#2b2a36');
  function lamp(x, z, real = false, side = 1) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 8), poleMat), x, 2.6, z);
    add(new THREE.Mesh(B(1.4, 0.1, 0.1), poleMat), x + side * 0.6, 5.1, z);
    const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), lampMat), x + side * 1.2, 4.9, z, false);
    GFX_LAMPS.push({ x: x + side * 1.2, y: 4.9, z, real });
    const halo = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.08, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2; halo.position.set(x + side * 1.2, 0.05, z); root.add(halo);
    colliders.addCentered(x, 0, z, 0.3, 5.2, 0.3, 'poste');
    if (real) {
      const l = new THREE.PointLight(0xffd59a, 30, 20, 1.6); l.position.set(x + side * 1.2, 4.6, z); l.userData.base = 30; root.add(l); lights.push(l);
    }
    return bulb;
  }
  for (let x = -84; x <= 84; x += 21) { lamp(x, -6.2, Math.abs(x + 21) < 22, 1); lamp(x + 10, 6.2, false, -1); }
  for (let z = 12; z <= 84; z += 20) lamp(6.2, z, z === 32 || z === 52, -1);
  for (let x = -84; x <= -10; x += 20) lamp(x, 35.2, x === -44, 1);
  [[PX - 11, PZ - 11], [PX + 11, PZ + 11], [PX - 11, PZ + 11], [PX + 11, PZ - 11]].forEach(([x, z], i) => lamp(x, z, i < 2, 1));

  // ---------- Galpão abandonado + pátio cercado ----------
  const GX = -50, GZ = 59;
  // paredes ocas: o galpão pode ser invadido (Operação Noturna)
  const gWall = toonK('concreto', '#7d8790'), gInner = toonK('concreto', '#565d68');
  const gw = (x1, z1, x2, z2, y1 = 0, y2 = 6) => {
    const m = add(new THREE.Mesh(B(x2 - x1, y2 - y1, z2 - z1), gWall), (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    colliders.add(x1, y1, z1, x2, y2, z2, 'predio'); return m;
  };
  gw(GX - 12, GZ + 6.6, GX + 12, GZ + 7); gw(GX - 12, GZ - 7, GX - 11.6, GZ + 7); gw(GX + 11.6, GZ - 7, GX + 12, GZ + 7);
  gw(GX - 12, GZ - 7, GX - 3, GZ - 6.6); gw(GX + 3, GZ - 7, GX + 12, GZ - 6.6); gw(GX - 3, GZ - 7, GX + 3, GZ - 6.6, 4.6, 6);
  const gFloor = add(new THREE.Mesh(new THREE.PlaneGeometry(23.2, 13.2), toonK('concreto', '#4a4f57')), GX, 0.03, GZ, false, true); gFloor.rotation.x = -Math.PI / 2;
  const shutter = add(new THREE.Mesh(B(6, 4.6, 0.25), toonK('metal', '#3a3f47')), GX, 2.3, GZ - 6.8);
  shutter.userData.dynamic = true;
  for (let y = 0.4; y < 4.6; y += 0.45) { const r = new THREE.Mesh(B(6.02, 0.06, 0.28), toon('#2c3037')); r.position.y = y - 2.3; shutter.add(r); }
  const shutterBox = colliders.add(GX - 3, 0, GZ - 7, GX + 3, 4.6, GZ - 6.6, 'porta');
  const cardReader = add(new THREE.Mesh(B(0.3, 0.45, 0.12), toon('#15171c')), GX + 3.6, 1.4, GZ - 7.1, false);
  const readerLed = add(new THREE.Mesh(B(0.12, 0.08, 0.05), glow('#ff3d6e', 1.6)), GX + 3.6, 1.55, GZ - 7.17, false);
  readerLed.userData.dynamic = true;
  // interior: prateleiras (cobertura), mesas, arquivo, mural, terminal
  const shelfMat = toonK('metal', '#6b5a48'), boxMat = toonK('madeira', '#a98b5e');
  [GX - 5, GX + 5].forEach(x => {
    add(new THREE.Mesh(B(1.1, 3.2, 6.5), shelfMat), x, 1.6, GZ - 0.5);
    for (let i = 0; i < 6; i++) add(new THREE.Mesh(B(0.9, 0.7, 0.9), boxMat), x, 0.9 + (i % 3) * 1, GZ - 3 + Math.floor(i / 3) * 4.2, false);
    colliders.add(x - 0.55, 0, GZ - 3.75, x + 0.55, 3.2, GZ + 2.75, 'movel');
  });
  const desk = (x, z) => { add(new THREE.Mesh(B(2.4, 0.9, 1.1), toon('#3b3530')), x, 0.45, z); colliders.addCentered(x, 0, z, 2.4, 0.9, 1.1, 'movel'); };
  desk(GX - 6, GZ + 5.6); desk(GX + 6, GZ + 5.6);
  add(new THREE.Mesh(B(0.9, 0.06, 0.6), toon('#f0ead8')), GX - 6.3, 0.93, GZ + 5.5, false); // pasta de documentos
  const monitorMat = glow('#4ff7e6', 1.1);
  add(new THREE.Mesh(B(1.1, 0.7, 0.08), toon('#111')), GX + 6, 1.35, GZ + 5.9);
  const monitor = add(new THREE.Mesh(B(1.0, 0.6, 0.02), monitorMat), GX + 6, 1.35, GZ + 5.84, false);
  monitorMat.userData.live = true;
  add(new THREE.Mesh(B(0.8, 1.8, 1.6), toon('#5a6270')), GX - 11, 0.9, GZ - 1); colliders.addCentered(GX - 11, 0, GZ - 1, 0.8, 1.8, 1.6, 'movel');
  const cork = add(new THREE.Mesh(B(4, 2, 0.08), toon('#a8784a')), GX, 2.3, GZ + 6.5, false);
  for (let i = 0; i < 9; i++) add(new THREE.Mesh(B(0.5, 0.4, 0.02), toon(['#f4f0e6', '#d9e7ff', '#ffe6b3'][i % 3])), GX - 1.5 + (i % 3) * 1.5, 1.7 + Math.floor(i / 3) * 0.6, GZ + 6.44, false);
  for (let i = 0; i < 4; i++) { const l = add(new THREE.Mesh(B(1.7, 0.03, 0.02), glow('#ff3d6e', 1)), GX - 0.7 + (i % 2) * 1.4, 2 + Math.floor(i / 2) * 0.5, GZ + 6.42, false); l.rotation.z = i % 2 ? 0.35 : -0.35; }
  [[GX, 5.4, GZ - 2], [GX, 5.4, GZ + 4]].forEach(([x, y, z]) => { const l = new THREE.PointLight(0x7fe9ff, 9, 13, 1.6); l.position.set(x, y, z); root.add(l); });
  add(new THREE.Mesh(B(24.6, 0.4, 14.6), toon('#4c535c')), GX, 6.2, GZ);
  for (let i = 0; i < 24; i += 1.2) if (Math.abs(i - 12) > 3.4) add(new THREE.Mesh(B(0.12, 6, 0.1), toon('#68717a')), GX - 12 + i, 3, GZ - 7.03, false);
  add(signMesh('GALPÃO 3', '#2a2e35', '#c9d1d9', 4, 0.9), GX, 5.2, GZ - 7.16, false);
  colliders.add(GX - 12, 6, GZ - 7, GX + 12, 6.4, GZ + 7, 'predio'); // telhado
  map.push({ tipo: 'galpao', x: GX, z: GZ, w: 24, d: 14, cor: '#7d8790', nome: 'Galpão 3' });
  blocked.push([GX, GZ - 7, 34, 50]);
  // caixotes-escada no lado leste
  const crateMat = toonK('madeira', '#b07a3e'), crateDark = toonK('madeira', '#7a5228');
  [[GX + 13.4, GZ + 5, 1.2], [GX + 13.4, GZ + 2.6, 2.4], [GX + 13.4, GZ + 0.2, 3.6], [GX + 13.4, GZ - 2.2, 4.8]].forEach(([x, z, h]) => {
    add(new THREE.Mesh(B(2.4, h, 2.4), crateMat), x, h / 2, z);
    add(new THREE.Mesh(B(2.45, 0.15, 2.45), crateDark), x, h - 0.1, z, false);
    colliders.addCentered(x, 0, z, 2.4, h, 2.4, 'caixote');
  });
  // cerca
  const fenceMat = toonK('metal', '#5b5f6a');
  const fenceLine = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, horiz = z1 === z2;
    for (let d = 0; d <= len; d += 2.5) add(new THREE.Mesh(B(0.12, 2.2, 0.12), fenceMat), horiz ? x1 + d * Math.sign(x2 - x1) : x1, 1.1, horiz ? z1 : z1 + d * Math.sign(z2 - z1));
    [0.8, 1.9].forEach(y => add(new THREE.Mesh(B(horiz ? len : 0.06, 0.06, horiz ? 0.06 : len), fenceMat), cx, y, cz, false));
    const mesh2 = add(new THREE.Mesh(new THREE.PlaneGeometry(len, 2.1), new THREE.MeshBasicMaterial({ color: 0x8a8f9a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })), cx, 1.05, cz, false, false);
    if (!horiz) mesh2.rotation.y = Math.PI / 2;
    colliders.add(Math.min(x1, x2) - 0.15, 0, Math.min(z1, z2) - 0.15, Math.max(x1, x2) + 0.15, 2.2, Math.max(z1, z2) + 0.15, 'cerca');
  };
  fenceLine(-64, 36, -53, 36); fenceLine(-47, 36, -36, 36);
  fenceLine(-64, 36, -64, 52); fenceLine(-36, 36, -36, 52);
  [-53, -47].forEach(x => { add(new THREE.Mesh(B(0.5, 2.6, 0.5), toon('#30333a')), x, 1.3, 36); colliders.addCentered(x, 0, 36, 0.5, 2.6, 0.5, 'cerca'); });
  // sensores laser no portão
  const laserMat = new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0.85, toneMapped: false });
  const lasers = new THREE.Group(); root.add(lasers);
  lasers.userData.dynamic = true;
  [0.45, 1.05, 1.65].forEach(y => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 5.6, 6), laserMat); l.rotation.z = Math.PI / 2; l.position.set(-50, y, 36); lasers.add(l); });
  lasers.visible = false;
  const sensor = { zona: { minX: -53, maxX: -47, minZ: 35.2, maxZ: 36.8 }, ativo: false, mesh: lasers, mat: laserMat, disparado: false };
  // tambores e entulho no pátio (cobertura)
  [[-58, 40], [-43, 49], [-55, 49], [-45, 39]].forEach(([x, z]) => {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 14), toon('#3b6fa8')), x, 0.65, z);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 14), toon('#a84a3b')), x + 1.2, 0.65, z + 0.3);
    colliders.addCentered(x + 0.6, 0, z + 0.15, 2.4, 1.3, 1.3, 'movel');
  });
  // van preta
  add(new THREE.Mesh(B(2.2, 2, 5), toon('#15161c')), -61.5, 1.2, 42);
  add(new THREE.Mesh(B(2.0, 0.8, 1.2), new THREE.MeshBasicMaterial({ color: 0x223 })), -61.5, 1.8, 39.6, false);
  colliders.addCentered(-61.5, 0, 42, 2.2, 2.2, 5, 'movel');

  // ---------- Caixa d'água + transmissor ----------
  const TX = -50, TZ = 77, TY = 14;
  const steel = toonK('metal', '#8b93a6');
  [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]].forEach(([dx, dz]) => {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 10, 8), steel), TX + dx, 5, TZ + dz);
    colliders.addCentered(TX + dx, 0, TZ + dz, 0.5, 10, 0.5, 'poste');
  });
  for (let y = 2.5; y < 10; y += 3.5) {
    [[0, -2.4, 4.8, 0.12], [0, 2.4, 4.8, 0.12], [-2.4, 0, 0.12, 4.8], [2.4, 0, 0.12, 4.8]].forEach(([dx, dz, w, d]) => add(new THREE.Mesh(B(w, 0.14, d), steel), TX + dx, y, TZ + dz, false));
  }
  // escada quebrada (só até 4 m)
  for (let y = 0.5; y < 4; y += 0.5) add(new THREE.Mesh(B(0.8, 0.06, 0.06), toon('#6a6f7a')), TX, y, TZ - 2.65, false);
  add(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 4, 28), toonK('metal', '#c7cfe0')), TX, 12, TZ);
  add(new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 0.3, 28), toon('#8b93a6')), TX, TY, TZ);
  colliders.add(TX - 3.4, 10, TZ - 3.4, TX + 3.4, TY + 0.15, TZ + 3.4, 'predio');
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) add(new THREE.Mesh(B(0.06, 1, 0.06), steel), TX + Math.cos(a) * 3.5, TY + 0.6, TZ + Math.sin(a) * 3.5, false);
  const ringRail = add(new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.05, 6, 40), steel), TX, TY + 1.1, TZ, false); ringRail.rotation.x = Math.PI / 2;
  // transmissor do Véu
  const trans = new THREE.Group(); trans.position.set(TX + 1.2, TY + 0.15, TZ + 0.6); root.add(trans);
  trans.userData.dynamic = true;
  const tBox = new THREE.Mesh(B(1, 1, 0.8), toon('#1a1d26')); tBox.position.y = 0.5; tBox.castShadow = true; trans.add(tBox);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.4, 6), toon('#2a2e38')); mast.position.y = 2.6; trans.add(mast);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, 0.9), toon('#30343f', { params: { side: THREE.DoubleSide } })); dish.position.set(0, 1.6, 0.3); dish.rotation.x = 1.2; trans.add(dish);
  const tLightMat = glow('#4ff7e6', 2);
  const tLight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), tLightMat); tLight.position.y = 4.35; trans.add(tLight);
  const tPanel = new THREE.Mesh(B(0.7, 0.4, 0.05), glow('#4ff7e6', 1.2)); tPanel.position.set(0, 0.6, 0.43); trans.add(tPanel);
  const signalRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 6, 40), new THREE.MeshBasicMaterial({ color: 0x4ff7e6, transparent: true, opacity: 0.6, toneMapped: false }));
  signalRing.rotation.x = Math.PI / 2; signalRing.position.y = 4.3; trans.add(signalRing);
  interactables.push({ id: 'transmissor', nome: 'Desativar transmissor', pos: new THREE.Vector3(TX + 1.2, TY + 0.15, TZ + 0.6), raio: 2.4, ativo: false });
  map.push({ tipo: 'torre', x: TX, z: TZ, r: 3.4, nome: "Caixa d'água" });
  blocked.push([TX, TZ, 10, 10]);

  interactables.push({ id: 'porta_galpao', nome: 'Usar cartão de acesso', pos: new THREE.Vector3(GX + 2.5, 0, GZ - 8), raio: 2.8, ativo: false, requerItem: 'cartao_veu' });
  interactables.push({ id: 'doc_1', nome: 'Ler pasta de relatórios', pos: new THREE.Vector3(GX - 6.3, 0, GZ + 4.6), raio: 2, ativo: false, dialogo: 'inv_doc_1', item: true });
  interactables.push({ id: 'doc_2', nome: 'Vasculhar arquivo de aço', pos: new THREE.Vector3(GX - 10.2, 0, GZ - 1), raio: 2, ativo: false, dialogo: 'inv_doc_2', item: true });
  interactables.push({ id: 'doc_3', nome: 'Examinar mural de fotos', pos: new THREE.Vector3(GX, 0, GZ + 5.5), raio: 2.2, ativo: false, dialogo: 'inv_doc_3', item: true });
  interactables.push({ id: 'terminal', nome: 'Copiar arquivos do terminal', pos: new THREE.Vector3(GX + 6, 0, GZ + 4.7), raio: 2.2, ativo: false });

  // trilhos ao norte do galpão (decoração e limite visual)
  for (let x = -92; x < 92; x += 1.6) add(new THREE.Mesh(B(0.3, 0.12, 3), toonK('madeira', '#5a4030')), x, 0.06, 88, false);
  [-0.8, 0.8].forEach(dz => add(new THREE.Mesh(B(184, 0.14, 0.12), toonK('metal', '#9aa0aa')), 0, 0.18, 88 + dz, false));

  // ---------- Escola Horizonte (próximo capítulo) ----------
  add(new THREE.Mesh(B(44, 10, 14), toonK('parede', '#e8dcc8')), 0, 5, -80);
  add(new THREE.Mesh(B(44.6, 0.6, 14.6), toon('#4a6a8a')), 0, 10.3, -80);
  for (let fl = 0; fl < 3; fl++) for (let i = -19; i <= 19; i += 3.4) add(new THREE.Mesh(B(2, 1.5, 0.14), winMat), i, 1.8 + fl * 3, -72.95, false);
  add(signMesh('ESCOLA HORIZONTE', '#2c4f7a', '#ffffff', 12, 1.5), 0, 8.6, -72.9, false);
  colliders.add(-22, 0, -87, 22, 10.6, -73, 'predio');
  // portão fechado
  const gateMat = toonK('metal', '#3b3f4f');
  // Atualização 9: o portão corre para o lado quando as aulas voltam (Capítulo 2)
  const gate = new THREE.Group(); gate.userData.dynamic = true; root.add(gate);
  const gatePart = (m, x, y, z) => { m.position.set(x, y, z); m.receiveShadow = true; gate.add(m); };
  for (let x = -5; x <= 5; x += 0.5) gatePart(new THREE.Mesh(B(0.08, 2.4, 0.08), gateMat), x, 1.2, -64);
  gatePart(new THREE.Mesh(B(10.2, 0.12, 0.12), gateMat), 0, 2.3, -64);
  const gateBox = colliders.add(-6, 0, -64.3, 6, 2.6, -63.7, 'cerca');
  for (let s of [-1, 1]) { add(new THREE.Mesh(B(30, 2.2, 0.4), toonK('tijolo', '#cfc6b6')), s * 21, 1.1, -64); colliders.add(s > 0 ? 6 : -36, 0, -64.3, s > 0 ? 36 : -6, 2.2, -63.7, 'muro'); }
  interactables.push({ id: 'placa_escola', nome: 'Ler aviso no portão', pos: new THREE.Vector3(0, 0, -62.6), raio: 2.5, ativo: true });
  map.push({ tipo: 'escola', x: 0, z: -80, w: 44, d: 14, cor: '#e8dcc8', nome: 'Escola Horizonte' });
  blocked.push([0, -76, 80, 30]);

  // ---------- Limites do bairro: cerca viva ----------
  const hedge = toonK('folhagem', '#2f5a3a');
  // Atualização 9: a cerca abre no fim da avenida (sul, para o Parque das Garças) e no fim da rua (leste, para o Centro)
  [[0, -93, 190, 2], [-50.25, 93, 89.5, 2], [50.25, 93, 89.5, 2], [-93, 0, 2, 190], [93, -50.25, 2, 89.5], [93, 50.25, 2, 89.5]].forEach(([x, z, w, d]) => {
    add(new THREE.Mesh(B(w, 2.4, d), hedge), x, 1.2, z);
    colliders.add(x - w / 2, 0, z - d / 2, x + w / 2, 30, z + d / 2, 'limite');
  });

  // ---------- Árvores ----------
  const trunkMat = toonK('casca', '#5a3e2e');
  const canopies = [toonK('folhagem', '#c77dff'), toonK('folhagem', '#e38bd0'), toonK('folhagem', '#4f8a4a'), toonK('folhagem', '#3f7a52'), toonK('folhagem', '#9a6ad8')];
  function tree(x, z, s = 1, kind = null) {
    gfxTree(colliders, map, rng, x, z, s, kind, canopies); // Atualização 5: árvores com instâncias e vento
  }
  // ipês da praça
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.3; tree(PX + Math.cos(a) * 12.5, PZ + Math.sin(a) * 12.5, 1.15, i % 2); }
  const free = (x, z) => !blocked.some(([bx, bz, w, d]) => Math.abs(x - bx) < w / 2 && Math.abs(z - bz) < d / 2);
  blocked.push([66, 80, 30, 24], [57, 76, 8, 10], [8, -61, 6, 6], [-75, 34, 6, 6], [44, 22, 5, 5]);
  let planted = 0, tries = 0;
  while (planted < 70 && tries < 2000) {
    tries++;
    const x = (rng() - 0.5) * 176, z = (rng() - 0.5) * 176;
    if (!free(x, z)) continue;
    tree(x, z, 0.8 + rng() * 0.6); blocked.push([x, z, 4, 4]); planted++;
  }

  // ---------- Silhueta da cidade ao longe ----------
  const cityTex = windowsTexture();
  const cityMat = new THREE.MeshBasicMaterial({ map: cityTex, color: 0x6a6698 });
  for (let i = 0; i < 70; i++) {
    const a = rng() * Math.PI * 2, r = 175 + rng() * 90;
    const w = 10 + rng() * 18, h = 20 + rng() * (a > 4 && a < 5.6 ? 110 : 55);
    const m = new THREE.Mesh(B(w, h, w), cityMat);
    m.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
    if (Math.abs(m.position.x) < 75 && m.position.z > 0 && m.position.z < 235) m.position.z = 235 + (r - 175) * 0.5; // Atualização 9: longe do parque
    root.add(m);
  }
  const tower = add(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4, 150, 6), new THREE.MeshBasicMaterial({ color: 0x2a2840 })), 60, 75, -230, false, false);
  const towerLight = add(new THREE.Mesh(new THREE.SphereGeometry(2, 10, 8), glow('#ff3d6e', 2)), 60, 152, -230, false, false);
  towerLight.userData.dynamic = true;

  // ---------- Ecos de memória ----------
  const ecoDefs = [
    { id: 'eco_1', pos: [-15, 5.8, 18], nome: 'Eco de memória' },
    { id: 'eco_2', pos: [-43, 1.3, 71], nome: 'Eco de memória' },
    { id: 'eco_3', pos: [PX + 14, 1.5, PZ + 2], nome: 'Eco de memória', soInvisivel: true },
  ];
  ecoDefs.forEach(e => {
    const g = new THREE.Group(); g.position.set(...e.pos); g.userData.dynamic = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), glow('#d9b8ff', 1.8)); g.add(core);
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), energyMaterial({ color: 0xb27cff, opacity: 0.8, density: 6 })); g.add(shell);
    root.add(g);
    interactables.push({ id: e.id, nome: 'Tocar no eco de memória', pos: new THREE.Vector3(...e.pos), raio: 1.8, ativo: true, mesh: g, eco: true, soInvisivel: !!e.soInvisivel });
  });

  // ---------- Pipoca (gata) no sobrado ----------
  const cat = buildCat(); cat.root.userData.dynamic = true; cat.root.position.set(28.5, 9.4, -15); cat.root.rotation.y = 0.6; root.add(cat.root);
  interactables.push({ id: 'pipoca', nome: 'Pegar a Pipoca', pos: new THREE.Vector3(28.5, 9.4, -15), raio: 2.2, ativo: false, mesh: cat.root });

  return {
    root, map, interactables, sensor, lights, spawn: { x: -26, z: -8, rot: Math.PI },
    update(t) {
      water.material.opacity = 0.7 + Math.sin(t * 2) * 0.1;
      tLight.visible = Math.sin(t * 6) > 0;
      signalRing.scale.setScalar(1 + (t * 1.5 % 1) * 3); signalRing.material.opacity = 0.6 * (1 - (t * 1.5 % 1));
      towerLight.visible = Math.sin(t * 2.5) > -0.2;
      cat.tail.rotation.z = Math.sin(t * 3) * 0.4;
      interactables.forEach(it => { if (it.eco && it.mesh) { it.mesh.rotation.y = t; it.mesh.position.y = it.pos.y + Math.sin(t * 2) * 0.15; } });
      if (sensor.ativo) sensor.mat.opacity = 0.6 + Math.sin(t * 12) * 0.25;
    },
    setDoorOpen(open) {
      shutterBox.ativo = !open;
      shutter.position.y = open ? 6.6 : 2.3; shutter.scale.y = open ? 0.15 : 1;
      readerLed.material = glow(open ? '#7ee0a3' : '#ff3d6e', 1.6);
    },
    setGateOpen(open) { gateBox.ativo = !open; gate.position.set(open ? 10.6 : 0, 0, open ? -0.45 : 0); }, // Atualização 9
    setMonitor(k) { monitorMat.color.set(0x4ff7e6).multiplyScalar(1.1 + k * 2); },
    galpao: { GX, GZ },
    setTransmitterOn(on) { tLight.visible = on; signalRing.visible = on; tPanel.material.color.set(on ? 0x4ff7e6 : 0x222831); },
  };
}

function signMesh(text, bg, fg, w, h) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg; g.font = `800 ${Math.round(c.height * 0.55)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
}

function muralTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 320;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#2b1d5e'); gr.addColorStop(0.5, '#7a3fb0'); gr.addColorStop(1, '#ff7aa8');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 320);
  const r = seeded(3);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = ['#ffd23f', '#5ff2e0', '#ffffff', '#ff5d8f', '#c9a2ff'][i % 5];
    g.globalAlpha = 0.75;
    g.beginPath(); g.arc(r() * 1024, r() * 320, 10 + r() * 50, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = '900 92px system-ui, sans-serif'; g.textAlign = 'center';
  g.lineWidth = 10; g.strokeStyle = '#1a0f2e'; g.strokeText('VILA JACARANDÁ', 512, 200); g.fillText('VILA JACARANDÁ', 512, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function windowsTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#1b1a2e'; g.fillRect(0, 0, 64, 128);
  const r = seeded(11);
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) { if (r() > 0.55) { g.fillStyle = r() > 0.5 ? '#ffd28a' : '#b7a8ff'; g.fillRect(x, y, 4, 5); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 5); t.colorSpace = THREE.SRGBColorSpace; return t;
}
