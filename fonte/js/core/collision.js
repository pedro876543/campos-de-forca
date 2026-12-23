// Colisão simples com caixas alinhadas aos eixos (AABB). Suficiente para um mundo urbano estilizado.
export class Colliders {
  constructor() { this.boxes = []; }

  add(minX, minY, minZ, maxX, maxY, maxZ, tag = 'static', data = null) {
    const b = { min: { x: minX, y: minY, z: minZ }, max: { x: maxX, y: maxY, z: maxZ }, tag, data, ativo: true };
    this.boxes.push(b);
    return b;
  }
  addCentered(cx, cy, cz, sx, sy, sz, tag, data) {
    return this.add(cx - sx / 2, cy, cz - sz / 2, cx + sx / 2, cy + sy, cz + sz / 2, tag, data);
  }
  remove(b) { const i = this.boxes.indexOf(b); if (i >= 0) this.boxes.splice(i, 1); }

  // Altura do chão sob (x,z) para um corpo com pés em y.
  groundAt(x, z, y, r = 0.35, step = 0.5) {
    let g = 0;
    for (const b of this.boxes) {
      if (!b.ativo || b.tag === 'semChao') continue;
      if (x < b.min.x - r * 0.6 || x > b.max.x + r * 0.6 || z < b.min.z - r * 0.6 || z > b.max.z + r * 0.6) continue;
      if (b.max.y <= y + step && b.max.y > g) g = b.max.y;
    }
    return g;
  }

  // Empurra um cilindro (pés em p.y, altura h, raio r) para fora das caixas.
  pushOut(p, r, h, step = 0.5, filter = null) {
    let hit = false;
    for (const b of this.boxes) {
      if (!b.ativo) continue;
      if (filter && !filter(b)) continue;
      if (p.y + h <= b.min.y || p.y >= b.max.y - step) continue;
      const cx = Math.max(b.min.x, Math.min(p.x, b.max.x));
      const cz = Math.max(b.min.z, Math.min(p.z, b.max.z));
      let dx = p.x - cx, dz = p.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2), k = (r - d) / d;
        p.x += dx * k; p.z += dz * k;
      } else {
        // centro dentro da caixa: sai pelo lado mais próximo
        const opts = [[b.min.x - r - p.x, 0], [b.max.x + r - p.x, 0], [0, b.min.z - r - p.z], [0, b.max.z + r - p.z]];
        opts.sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1]));
        p.x += opts[0][0]; p.z += opts[0][1];
      }
    }
    return hit;
  }

  // Segmento a->b contra caixas. Retorna fração t (0..1) do primeiro impacto ou null.
  raycast(ax, ay, az, bx, by, bz, filter = null) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    let best = null;
    for (const b of this.boxes) {
      if (!b.ativo) continue;
      if (filter && !filter(b)) continue;
      const t = segBox(ax, ay, az, dx, dy, dz, b);
      if (t !== null && (best === null || t < best.t)) best = { t, box: b };
    }
    return best;
  }

  pointInside(x, y, z, filter = null) {
    for (const b of this.boxes) {
      if (!b.ativo) continue;
      if (filter && !filter(b)) continue;
      if (x > b.min.x && x < b.max.x && y > b.min.y && y < b.max.y && z > b.min.z && z < b.max.z) return b;
    }
    return null;
  }
}

function segBox(ax, ay, az, dx, dy, dz, b) {
  let tmin = 0, tmax = 1;
  const o = [ax, ay, az], d = [dx, dy, dz], mn = [b.min.x, b.min.y, b.min.z], mx = [b.max.x, b.max.y, b.max.z];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      if (o[i] < mn[i] || o[i] > mx[i]) return null;
    } else {
      let t1 = (mn[i] - o[i]) / d[i], t2 = (mx[i] - o[i]) / d[i];
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}
