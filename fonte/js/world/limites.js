// Atualização 9: áreas jogáveis em um só lugar. Mantém inimigos e a Violeta dentro da região em que estão.
export const PARQUE = { x: 0, z: 150, minX: -52, maxX: 52, minZ: 94, maxZ: 206 };
export function clampRegiao(p) {
  let r;
  if (p.x > 91) r = [90, 198, -40, 40]; // Centro (Capítulo 3)
  else if (p.z > 91) r = [-50, 50, 90, 204]; // Parque das Garças (Capítulo 2)
  else r = [-90, 90, -90, 90]; // Vila Jacarandá
  p.x = Math.max(r[0], Math.min(r[1], p.x)); p.z = Math.max(r[2], Math.min(r[3], p.z));
}
