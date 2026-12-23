// Atualização 4: Pátio de Testes do Véu, atrás da Escola Horizonte.
// Área aberta com coberturas, contêineres altos (atiradores sobem com propulsor) e refletores ciano.
import { THREE } from '../core/util.js';
import { toon, glow } from '../core/fx.js';
import { toonK } from '../render/graficos.js'; // Atualização 5

export const ARENA = { x: 66, z: -76, r: 15 };

export function buildArena(game) {
  const root = new THREE.Group(); game.scene.add(root);
  const c = game.colliders, { x: AX, z: AZ, r: R } = ARENA;
  const add = (m, x, y, z, cast = true) => { m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; root.add(m); return m; };
  // piso de concreto com faixas de teste
  const floor = add(new THREE.Mesh(new THREE.CircleGeometry(R, 48), toonK('concreto', '#5d6270')), AX, 0.03, AZ, false); floor.rotation.x = -Math.PI / 2;
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x4ff7e6, transparent: true, opacity: 0.35, toneMapped: false });
  [R * 0.45, R * 0.92].forEach(rr => { const ring = add(new THREE.Mesh(new THREE.RingGeometry(rr - 0.12, rr, 64), lineMat), AX, 0.05, AZ, false); ring.rotation.x = -Math.PI / 2; });
  const hz = toon('#ffd23f');
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const s = add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.3), hz), AX + Math.cos(a) * (R - 0.5), 0.06, AZ + Math.sin(a) * (R - 0.5), false); s.rotation.y = -a; }
  // contêineres empilhados (pontos altos para os atiradores)
  const perches = [];
  const container = (x, z, rot, col, top) => {
    const w = 2.6, l = 5.2, h = 2.4;
    const m = add(new THREE.Mesh(new THREE.BoxGeometry(rot ? l : w, h, rot ? w : l), toonK('metal', col)), x, h / 2, z);
    for (let k = -2; k <= 2; k++) add(new THREE.Mesh(new THREE.BoxGeometry(rot ? 0.08 : w + 0.04, h - 0.3, rot ? w + 0.04 : 0.08), toon('#2a2e38')), x + (rot ? k * 1 : 0), h / 2, z + (rot ? 0 : k * 1), false);
    c.add(x - (rot ? l : w) / 2, 0, z - (rot ? w : l) / 2, x + (rot ? l : w) / 2, h, z + (rot ? w : l) / 2, 'caixote');
    if (top) perches.push({ x, y: h, z, busy: null });
    return m;
  };
  container(AX - 10.5, AZ - 6, false, '#7a3b3b', true);
  container(AX + 11, AZ + 5, false, '#2f5a7a', true);
  container(AX + 4, AZ - 12, true, '#4f6a3a', true);
  // coberturas baixas (barricadas de concreto)
  const cover = toonK('concreto', '#8a8f9a');
  [[AX - 4, AZ + 4, 0], [AX + 5, AZ - 3, 1], [AX - 2, AZ - 7, 1], [AX + 1, AZ + 9, 0]].forEach(([x, z, r]) => {
    const w = r ? 0.6 : 2.6, d = r ? 2.6 : 0.6;
    add(new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), cover), x, 0.55, z);
    c.add(x - w / 2, 0, z - d / 2, x + w / 2, 1.1, z + d / 2, 'muro');
  });
  // refletores do Véu
  const poleMat = toonK('metal', '#30343f'), lamp = glow('#4ff7e6', 2);
  [[AX - 13, AZ + 7], [AX + 13, AZ - 8], [AX - 6, AZ + 14]].forEach(([x, z]) => {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6, 8), poleMat), x, 3, z);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 0.4), lamp), x, 6.1, z, false);
    c.addCentered(x, 0, z, 0.35, 6, 0.35, 'poste');
  });
  const light = new THREE.PointLight(0x4ff7e6, 0.8, 30, 2); light.position.set(AX, 7, AZ); root.add(light);
  // placa
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
  const g2 = cv.getContext('2d'); g2.fillStyle = '#1a1d26'; g2.fillRect(0, 0, 512, 96); g2.fillStyle = '#4ff7e6'; g2.font = '900 46px system-ui, sans-serif'; g2.textAlign = 'center'; g2.fillText('PÁTIO DE TESTES · VÉU', 256, 64);
  // fixada na lateral do contêiner verde
  add(new THREE.Mesh(new THREE.PlaneGeometry(5, 0.95), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), toneMapped: false })), AX + 4, 1.4, AZ - 10.68, false);
  game.world.map.push({ tipo: 'terreno', x: AX, z: AZ, r: R, nome: 'Pátio de Testes' });
  return { root, perches, center: new THREE.Vector3(AX, 0, AZ), r: R };
}
