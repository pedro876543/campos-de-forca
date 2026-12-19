import { THREE, seeded } from '../core/util.js';
import { toon, glow, energyMaterial, labelSprite } from '../core/fx.js';
import { CATEGORIES } from '../data/missions.js';

// Objetos de missão espalhados pela Vila: terreno de treino, pistas, grafites, peças, câmeras e feixes de início de missão.
export class MissionProps {
  constructor(game) {
    this.game = game;
    const w = game.world;
    this.root = new THREE.Group(); game.scene.add(this.root);
    this.it = w.interactables;
    this.T = { x: 66, z: 80 };
    this.targets = []; this.rings = []; this.balls = []; this.cams = []; this.beacons = new Map();
    this.launcherOn = false; this.launchT = 0; this.sensorSide = null; this.camerasOn = false;
    this.buildTraining();
    this.buildClues();
    this.buildCameras();
  }
  add(m, x, y, z, cast = true) { m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; this.root.add(m); return m; }

  // ---------------- Terreno baldio (treino) ----------------
  buildTraining() {
    const { x: TX, z: TZ } = this.T, c = this.game.colliders;
    const dirt = this.add(new THREE.Mesh(new THREE.CircleGeometry(13, 32), toon('#8a6a4a')), TX, 0.025, TZ, false); dirt.rotation.x = -Math.PI / 2;
    this.game.world.map.push({ tipo: 'terreno', x: TX, z: TZ, r: 13, nome: 'Terreno baldio' });
    // pneus velhos
    [[TX - 8, TZ + 6], [TX + 9, TZ + 7], [TX - 10, TZ - 4]].forEach(([x, z]) => { const t = this.add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.22, 8, 16), toon('#1c1c22')), x, 0.22, z); t.rotation.x = Math.PI / 2; });
    // latas (alvos)
    const post = toon('#6b5a48'), can = toon('#d9503a'), can2 = toon('#3b6fa8');
    for (let i = 0; i < 8; i++) {
      const x = TX - 9 + i * 2.6, z = TZ + 8 + Math.sin(i * 1.7) * 1.2;
      this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.1, 8), post), x, 0.55, z);
      const m = this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 12), i % 2 ? can : can2), x, 1.3, z);
      this.targets.push({ mesh: m, base: new THREE.Vector3(x, 1.3, z), up: true, t: 0, vel: new THREE.Vector3() });
    }
    // linha de lasers (sensores de treino)
    const lx = TX - 9, z1 = TZ - 7, z2 = TZ;
    [z1, z2].forEach(z => { this.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 0.3), toon('#30333a')), lx, 1.1, z); c.addCentered(lx, 0, z, 0.3, 2.2, 0.3, 'poste'); });
    this.laserMat = new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0.8, toneMapped: false });
    [0.5, 1.1, 1.7].forEach(y => { const l = this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, z2 - z1, 6), this.laserMat), lx, y, (z1 + z2) / 2, false); l.rotation.x = Math.PI / 2; });
    this.laser = { x: lx, z1, z2 };
    // anéis de luz (escalada)
    for (let i = 0; i < 5; i++) {
      const pos = new THREE.Vector3(TX + 2 + i * 2.6, 2.1 + i * 1.45, TZ - 6 + (i % 2) * 2.2);
      const mat = energyMaterial({ color: 0x6fc3ff, opacity: 0.9, density: 6 });
      const m = this.add(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 8, 32), mat), pos.x, pos.y, pos.z, false);
      m.rotation.y = Math.PI / 2;
      this.rings.push({ mesh: m, mat, pos, lit: false });
    }
    this.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 8), toon('#5a5f6a')), TX + 14, 4.5, TZ - 4);
    // lançador de bolinhas
    const L = new THREE.Group(); L.position.set(TX, 0, TZ - 7.5); this.root.add(L);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), toon('#2f6a3a')); base.position.y = 0.4; base.castShadow = true; L.add(base);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.1, 12), toon('#1f2a22')); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 1.05, 0.4); L.add(barrel);
    this.launcherLight = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow('#7ee0a3', 1)); this.launcherLight.position.set(0, 0.9, -0.62); L.add(this.launcherLight);
    c.addCentered(TX, 0, TZ - 7.5, 1.2, 0.8, 1.2, 'movel');
    this.launcher = L; this.ballGeo = new THREE.SphereGeometry(0.13, 10, 8); this.ballMat = toon('#e4ff4a');
  }

  // ---------------- Pistas, grafites, peças ----------------
  buildClues() {
    const it = this.it;
    const antena = (id, x, z, nome) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); this.root.add(g);
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 5), toon('#888')); const a = i / 3 * Math.PI * 2; l.position.set(Math.cos(a) * 0.3, 0.75, Math.sin(a) * 0.3); l.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); g.add(l); }
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glow('#4ff7e6', 2)); top.position.y = 1.6; g.add(top);
      g.visible = false;
      it.push({ id, nome: 'Medir o sinal com o rádio', pos: new THREE.Vector3(x, 0, z), raio: 2.2, ativo: false, mesh: g, texto: nome, item: true });
    };
    antena('sinal_a', 8, -58, 'Sinal medido perto da escola: 31%. Fraco.');
    antena('sinal_b', 44, 21, 'Sinal medido na praça: 58%. Vem do oeste.');
    antena('sinal_c', -75, 34, 'Sinal medido no fim da Rua do Trilho: 94%! A fonte está perto do galpão.');
    // marcas de pneu
    const marks = new THREE.Group(); marks.position.set(-45, 0.035, 31); this.root.add(marks);
    [-0.9, 0.9].forEach(dz => { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.35), new THREE.MeshBasicMaterial({ color: 0x1a120c, transparent: true, opacity: 0.75 })); m.rotation.x = -Math.PI / 2; m.position.z = dz; marks.add(m); });
    it.push({ id: 'marcas_pneu', nome: 'Investigar marcas de pneu', pos: new THREE.Vector3(-45, 0, 31), raio: 3, ativo: false, dialogo: 'inv_marcas_pneu' });
    // caixa de entregas da escola
    const box = this.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.7), toon('#2c6ac9')), 5.5, 0.55, -62.6);
    this.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.05), toon('#111')), 5.5, 0.9, -62.24, false);
    this.game.colliders.addCentered(5.5, 0, -62.6, 0.9, 1.1, 0.7, 'movel');
    it.push({ id: 'caixa_escola', nome: 'Deixar o trabalho na caixa de entregas', pos: new THREE.Vector3(5.5, 0, -61.6), raio: 2, ativo: false, requerItem: 'trabalho', consome: true, texto: 'Trabalho entregue. A professora Íris vai adorar a parte do arco-íris.' });
    // patinete da Bia
    const sc = new THREE.Group(); sc.position.set(25.6, 0, 23.6); sc.rotation.y = 0.8; this.root.add(sc);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.9), toon('#ff5d8f')); deck.position.y = 0.12; sc.add(deck);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 6), toon('#ccc')); stem.position.set(0, 0.55, 0.42); stem.rotation.x = 0.5; sc.add(stem);
    it.push({ id: 'patinete', nome: 'Consertar o patinete', pos: new THREE.Vector3(25.6, 0, 23.6), raio: 2, ativo: false });
    // grafites de olho fechado
    const tagTex = eyeTexture();
    const tag = (id, x, y, z, rotY, ox, oz) => {
      const m = this.add(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), new THREE.MeshBasicMaterial({ map: tagTex, transparent: true })), x, y, z, false);
      m.rotation.y = rotY;
      it.push({ id, nome: 'Fotografar o grafite', pos: new THREE.Vector3(x + ox, 0, z + oz), raio: 2.2, ativo: false, item: true, texto: 'Foto tirada. O mesmo olho fechado, com a mesma data embaixo: 7/7.' });
    };
    tag('tag_1', -21.08, 2, 20, -Math.PI / 2, -1.2, 0);
    tag('tag_2', -15, 1.3, -63.78, 0, 0, 1.2);
    tag('tag_3', -37.96, 2.2, 63, Math.PI / 2, 1.2, 0);
    tag('tag_4', 43.82, 1.8, 26, Math.PI / 2, 1.2, 0);
    // peças do rádio do Caio
    const piece = (id, x, z, cor) => {
      const m = this.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glow(cor, 1.4)), x, 0.3, z, false);
      m.visible = false;
      it.push({ id, nome: 'Pegar a peça de rádio', pos: new THREE.Vector3(x, 0, z), raio: 1.8, ativo: false, mesh: m, item: true, texto: 'Peça encontrada!' });
    };
    piece('peca_1', -4.8, 40, '#6fc3ff'); piece('peca_2', 35, -29, '#ffd23f'); piece('peca_3', -70, -6.8, '#ff9ecb');
  }

  // ---------------- Câmeras de segurança do galpão ----------------
  buildCameras() {
    const { GX, GZ } = this.game.world.galpao;
    [[GX - 11.2, 4.6, GZ - 6.2, Math.PI * 0.25], [GX + 11.2, 4.6, GZ + 6.2, Math.PI * 1.25]].forEach(([x, y, z, yaw]) => {
      const g = new THREE.Group(); g.position.set(x, y, z); this.root.add(g);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 0.55), toon('#22252d')); g.add(body);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), glow('#ff3d6e', 2)); led.position.set(0, 0.08, 0.28); g.add(led);
      const coneMat = new THREE.MeshBasicMaterial({ color: 0xff3d6e, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.FrontSide });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(3.8, 10, 20, 1, true), coneMat);
      cone.rotation.x = -Math.PI / 2 - 0.45; cone.position.set(0, -2.1, 4.6); g.add(cone);
      g.visible = false;
      this.cams.push({ g, cone, coneMat, base: yaw, t: Math.random() * 6, cool: 0 });
    });
  }
  setCameras(on) { this.camerasOn = on; this.cams.forEach(c => { c.g.visible = on; }); }

  // ---------------- Treino ----------------
  treino(modo) {
    if (modo === 'alvos') this.targets.forEach(t => this.resetTarget(t));
    if (modo === 'aneis') this.rings.forEach(r => { r.lit = false; r.mat.uniforms.uColor.value.set(0x6fc3ff); });
    if (modo === 'lancador') { this.launcherOn = true; this.launchT = 1.5; }
    if (modo === 'parar') { this.launcherOn = false; this.balls.forEach(b => this.root.remove(b.mesh)); this.balls = []; }
  }
  resetTarget(t) { t.up = true; t.t = 0; t.mesh.position.copy(t.base); t.mesh.rotation.set(0, 0, 0); }
  knock(t, dir) {
    t.up = false; t.t = 0; t.vel.copy(dir).setY(0).normalize().multiplyScalar(5).setY(4);
    this.game.particles.burst(t.base.x, t.base.y, t.base.z, 10, { speed: 3, color: 0xffd23f, size: 0.3, life: 0.4 });
    this.game.audio.play('inimigoDano');
    this.game.missions.notify('alvo');
  }
  // chamados pelo Pulso (cone) e pelo Campo de Força (raio)
  hitCone(origin, dir, range) {
    const f = dir.clone().setY(0).normalize();
    for (const t of this.targets) {
      if (!t.up) continue;
      const to = t.base.clone().sub(origin); const d = to.length();
      if (d > range + 0.5) continue;
      if (to.setY(0).normalize().dot(f) < 0.6) continue;
      this.knock(t, to);
    }
  }
  // projétil pontual (Disparo Energético)
  hitPoint(p, r, vel) {
    for (const t of this.targets) if (t.up && t.base.distanceTo(p) < r + 0.25) { this.knock(t, vel.clone()); return true; }
    return false;
  }
  hitRadius(c, r) {
    for (const t of this.targets) if (t.up && t.base.distanceTo(c) < r + 0.6) this.knock(t, t.base.clone().sub(c));
  }

  // ---------------- Feixes de início de missão ----------------
  syncBeacons(list) {
    const want = new Set(list.map(m => m.id));
    for (const [id, b] of this.beacons) if (!want.has(id)) { this.root.remove(b.g); this.beacons.delete(id); }
    for (const m of list) {
      if (this.beacons.has(m.id) || !m.local) continue;
      const cor = CATEGORIES[m.tipo]?.cor || '#fff';
      const g = new THREE.Group(); g.position.set(m.local.x, 0, m.local.z);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 16, 16, 1, true), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = 8; g.add(beam);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 32), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.8, side: THREE.DoubleSide, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
      const icon = labelSprite('!', cor, 1); icon.position.y = 2.6; g.add(icon);
      this.root.add(g);
      this.beacons.set(m.id, { g, ring, icon, m });
    }
  }
  beaconNear(p) {
    for (const [, b] of this.beacons) if (Math.hypot(p.x - b.g.position.x, p.z - b.g.position.z) < 2.6 && Math.abs(p.y) < 2) return b.m;
    return null;
  }

  update(dt, t) {
    const g = this.game, pl = g.player.pos;
    // latas caindo e voltando
    for (const tg of this.targets) {
      if (tg.up) continue;
      tg.t += dt;
      if (tg.t < 1.2) { tg.vel.y -= 14 * dt; tg.mesh.position.addScaledVector(tg.vel, dt); tg.mesh.rotation.x += dt * 8; if (tg.mesh.position.y < 0.16) { tg.mesh.position.y = 0.16; tg.vel.set(0, 0, 0); } }
      if (tg.t > 6) this.resetTarget(tg);
    }
    // linha de lasers
    const L = this.laser;
    if (pl.z > L.z1 && pl.z < L.z2 && pl.y < 2.2) {
      const side = pl.x < L.x ? -1 : 1;
      if (this.sensorSide !== null && side !== this.sensorSide) {
        if (g.abilities.invisible) { g.missions.notify('sensorTreino'); g.audio.play('objetivo'); }
        else { g.missions.notify('sensorFalhou'); g.audio.play('alerta'); this.laserMat.color.set(0xffffff); setTimeout(() => this.laserMat.color.set(0xff2d55), 250); }
      }
      this.sensorSide = side;
    } else if (Math.abs(pl.x - L.x) > 1.5 || pl.z < L.z1 - 1 || pl.z > L.z2 + 1) this.sensorSide = pl.x < L.x ? -1 : 1;
    // anéis
    const center = pl.clone().setY(pl.y + 1);
    for (const r of this.rings) {
      r.mesh.rotation.z += dt * (r.lit ? 0.3 : 1.2);
      if (!r.lit && center.distanceTo(r.pos) < 1.45) {
        r.lit = true; r.mat.uniforms.uColor.value.set(0xffd23f); g.audio.play('item');
        g.particles.ring(r.pos.x, r.pos.y, r.pos.z, 1.2, 24, { color: 0xffd23f, speed: 3, life: 0.5 });
        g.missions.notify('anel');
      }
    }
    // lançador
    this.launcherLight.material.color.set(this.launcherOn ? 0xff3d6e : 0x7ee0a3);
    if (this.launcherOn) {
      const to = pl.clone().sub(this.launcher.position); to.y = 0;
      this.launcher.rotation.y = Math.atan2(to.x, to.z);
      this.launchT -= dt;
      if (this.launchT <= 0 && to.length() < 24) {
        this.launchT = 1.25;
        const from = this.launcher.position.clone().add(new THREE.Vector3(0, 1.05, 0)).addScaledVector(to.clone().normalize(), 1);
        const aim = pl.clone().setY(pl.y + 1.1);
        const m = new THREE.Mesh(this.ballGeo, this.ballMat); m.position.copy(from); this.root.add(m);
        this.balls.push({ mesh: m, pos: from.clone(), vel: aim.sub(from).normalize().multiplyScalar(15), life: 3, from: from.clone() });
        g.audio.play('pulo');
      }
    }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]; const prev = b.pos.clone();
      b.pos.addScaledVector(b.vel, dt); b.life -= dt; b.mesh.position.copy(b.pos);
      let dead = b.life <= 0;
      if (!dead && (g.abilities.barrierBlocks(prev, b.pos) || g.abilities.domeBlocks(prev, b.pos))) dead = true;
      if (!dead && !b.refl && g.abilities.reflects(b.pos)) { b.vel.multiplyScalar(-1); b.refl = true; }
      if (!dead && !b.refl && b.pos.distanceTo(pl.clone().setY(pl.y + 1)) < 0.75) {
        dead = true;
        if (!g.abilities.shieldBlocks(pl, b.from)) { const res = g.abilities.blastResist(); g.audio.play('dano'); g.camRig.shake(0.12 * res); g.player.vel.addScaledVector(b.vel.clone().setY(0).normalize(), 3 * res); }
      }
      if (dead) { this.root.remove(b.mesh); this.balls.splice(i, 1); }
    }
    // câmeras de segurança
    if (this.camerasOn) {
      for (const c of this.cams) {
        c.t += dt; c.cool = Math.max(0, c.cool - dt);
        c.g.rotation.y = c.base + Math.sin(c.t * 0.6) * 0.65;
        const fwd = new THREE.Vector3(Math.sin(c.g.rotation.y), -0.42, Math.cos(c.g.rotation.y)).normalize();
        const to = center.clone().sub(c.g.position); const d = to.length();
        let seen = false;
        if (!g.abilities.invisible && d < 10.5 && to.normalize().dot(fwd) > 0.9) {
          seen = !g.colliders.raycast(c.g.position.x, c.g.position.y, c.g.position.z, center.x, center.y, center.z, b => b.tag === 'predio' || b.tag === 'movel' || b.tag === 'porta');
        }
        c.coneMat.opacity = seen ? 0.3 : 0.08;
        if (seen && c.cool <= 0) { c.cool = 2; g.audio.play('alerta'); g.missions.notify('detectada', { fonte: 'camera' }); }
      }
    }
    // feixes
    for (const [, b] of this.beacons) { b.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.12); b.icon.position.y = 2.6 + Math.sin(t * 2) * 0.15; }
    // antenas e peças
    for (const it of this.it) if (it.mesh && !it.eco && it.id !== 'pipoca') { it.mesh.visible = it.ativo; if (it.id.startsWith('peca')) it.mesh.rotation.y = t * 2; }
  }
}

function eyeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 200;
  const g = c.getContext('2d');
  g.strokeStyle = '#ff5d8f'; g.lineWidth = 14; g.lineCap = 'round';
  g.beginPath(); g.moveTo(30, 100); g.quadraticCurveTo(128, 170, 226, 100); g.stroke();
  for (let i = 0; i < 5; i++) { const x = 60 + i * 34; g.beginPath(); g.moveTo(x, 128 + Math.abs(2 - i) * -8); g.lineTo(x - 6 + i * 3, 168 - Math.abs(2 - i) * 6); g.stroke(); }
  g.fillStyle = '#ffd23f'; g.font = '900 36px system-ui'; g.textAlign = 'center'; g.fillText('7/7', 128, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
