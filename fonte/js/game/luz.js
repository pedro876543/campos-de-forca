// Atualização 9 (Capítulo 2): poderes de luz da Violeta.
// Clarão Prismático, Fio de Luz, Aurora Restauradora, Bolha Lenta e Vaga-lumes.
// Seguem as regras dos outros poderes: energia e recarga (powers.begin), fadiga, modificadores (abilities.p), poses e sons.
import { THREE, clamp, rand } from '../core/util.js';
import { energyMaterial } from '../core/fx.js';
import { ABILITY_BY_ID } from '../data/abilities.js';
import { Enemy } from './enemies.js';

export const LIGHT_POWERS = ['clarao', 'fio_luz', 'aurora', 'bolha_lenta', 'vagalumes'];
const LIGHT_SET = new Set(LIGHT_POWERS);
const LILAC = 0xd2b4ff, WHITE = 0xfff4d6, TEAL = 0x7ee0c3, ICE = 0x9fd8ff;
const PRISMA = [0xff7ab8, 0xffc977, 0xfff4a0, 0x7ee0c3, 0x6fc3ff, 0xc9a2ff];
const flat = (v) => new THREE.Vector3(v.x, 0, v.z);
const h2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const SOLID = (b) => ['predio', 'caixote', 'movel', 'muro', 'porta'].includes(b.tag);
const ANCHOR = (b) => SOLID(b) || b.tag === 'poste' || b.tag === 'limite';

export class Luz {
  constructor(game) {
    this.game = game;
    this.fio = null; this.auroras = []; this.bolhas = []; this.orbes = null;
    this.orbGeo = new THREE.SphereGeometry(0.13, 12, 10); this.haloGeo = new THREE.SphereGeometry(0.26, 12, 10);
    this.orbMat = new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false });
    this.haloMat = new THREE.MeshBasicMaterial({ color: LILAC, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    this.fioMat = new THREE.MeshBasicMaterial({ color: 0xe6d2ff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    this.fioMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 6), this.fioMat); this.fioMesh.visible = false; this.fioMesh.frustumCulled = false; game.scene.add(this.fioMesh);
    this.patchEnemies();
  }
  get ab() { return this.game.abilities; }
  get pw() { return this.game.powers; }
  handles(id) { return LIGHT_SET.has(id); }

  // Dentro da Bolha Lenta o tempo do inimigo passa mais devagar (movimento, ataques e recargas dele).
  patchEnemies() {
    if (Enemy.prototype.__luz) return;
    const up = Enemy.prototype.update;
    Enemy.prototype.update = function (dt) { return up.call(this, this.alive ? dt * (this.game.luz?.slowFor(this) ?? 1) : dt); };
    Enemy.prototype.__luz = true;
  }
  slowFor(e) {
    let k = 1;
    for (const b of this.bolhas) if (e.center().distanceTo(b.c) < b.R + (e.type.raio || 0.5) * 0.5) k = Math.min(k, e.boss ? 0.5 + b.pr.ritmo * 0.5 : b.pr.ritmo);
    return k;
  }

  // Recompensa de missão: desperta o poder e põe na barra 2.
  awaken(id) {
    const g = this.game, had = g.state.desbloqueados.includes(id);
    g.powers.grant(id);
    if (had) return;
    const a = ABILITY_BY_ID[id], p = g.player.pos;
    g.audio.play('nivel');
    PRISMA.forEach((color, i) => g.particles.ring(p.x, p.y + 0.3 + i * 0.25, p.z, 1.6, 14, { color, speed: 3 + i * 0.4, life: 0.9 }));
    g.fx.shockwave(p.clone().setY(p.y + 1), 3, LILAC, 0.6);
    g.ui.banner(`Novo poder de luz: ${a.nome}`, `${a.subtitulo}. Fica na barra 2 (Y).`);
  }
  activate(id) {
    switch (id) {
      case 'clarao': return this.flash();
      case 'fio_luz': return this.grapple();
      case 'aurora': return this.heal();
      case 'bolha_lenta': return this.bubble();
      case 'vagalumes': return this.fireflies();
      default: return undefined;
    }
  }
  isActive(id) {
    if (id === 'fio_luz') return !!this.fio;
    if (id === 'aurora') return this.auroras.length > 0;
    if (id === 'bolha_lenta') return this.bolhas.length > 0;
    if (id === 'vagalumes') return !!this.orbes;
    return false;
  }

  // ======================= 1. Clarão Prismático =======================
  flash() {
    const g = this.game, ab = this.ab, pl = g.player, id = 'clarao';
    const pr = this.pw.begin(id); if (!pr) return;
    pl.cast = 0.4; ab.setPose('clarao', 0.45);
    const f = pl.forward(), o = pl.pos.clone().setY(pl.pos.y + 1.4), ang = Math.acos(clamp(pr.arco, -1, 1));
    // leque de raios coloridos
    PRISMA.forEach((color, i) => {
      const a = ((i + 0.5) / PRISMA.length * 2 - 1) * ang, d = f.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
      const geo = new THREE.ConeGeometry(pr.alcance * Math.tan(ang / PRISMA.length) * 1.1, pr.alcance, 12, 1, true); geo.translate(0, -pr.alcance / 2, 0);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const m = new THREE.Mesh(geo, mat); m.position.copy(o); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
      g.fx.add(m, 0.5, (t) => { m.scale.set(1, Math.min(1, 0.3 + t * 4), 1); mat.opacity = 0.5 * (1 - t) * (1 - t); }, () => { geo.dispose(); mat.dispose(); });
      for (let k = 0; k < 7; k++) { const s = rand(9, 20); g.particles.spawn(o.x, o.y, o.z, { vx: d.x * s, vy: rand(-1, 2.5), vz: d.z * s, life: 0.5, size: 0.4, color }); }
    });
    g.fx.shockwave(o.clone().addScaledVector(f, 0.8), 1.6, WHITE, 0.25);
    g.audio.play('luzClarao'); g.camRig.shake(0.12);
    ab.revealOnAttack(false); ab.noise(pl.pos, 8);
    let n = 0;
    for (const e of g.enemies.alive()) {
      const c = e.center(), to = c.clone().sub(o), d = to.length();
      if (d > pr.alcance + 0.5 || (d > 1.5 && flat(to).normalize().dot(f) < pr.arco)) continue;
      if (g.colliders.raycast(o.x, o.y, o.z, c.x, c.y, c.z, SOLID)) continue;
      const maquina = !!e.type.voa;
      e.ai?.cancelAct?.();
      e.damage(pr.dano * (maquina ? 2 : 1), flat(to).normalize(), pr.atordoa, 2, id);
      if (!e.alive) { n++; g.missions.notify('ofuscado'); continue; }
      if (!e.boss) {
        e.stun = Math.max(e.stun, pr.atordoa * (maquina ? 1.4 : 1));
        e._cegoAte = g.time + pr.cegueira;
        if (e.state === 'combate') { e.state = 'busca'; e.searchT = pr.cegueira + 2; e.lostT = 4; }
        e.detect = Math.min(e.detect, 0.2);
      }
      g.combat?.num(c.setY(e.headY + 0.3), maquina ? 'Pane!' : 'Ofuscado', 'interrompido');
      n++; g.missions.notify('ofuscado');
    }
    if (n > 1) g.ui.toast(`${n} inimigos ofuscados`, 'info');
  }

  // ======================= 2. Fio de Luz =======================
  // Procura onde o fio prende: topo de um prédio, muro ou poste (sobe até ele) ou a própria parede.
  anchor(range) {
    const g = this.game, pl = g.player, col = g.colliders;
    const o = pl.pos.clone().setY(pl.pos.y + 1.5), d = this.ab.aimDir();
    if (flat(d).normalize().dot(pl.forward()) < 0.1 && Math.abs(d.y) < 0.9) d.copy(pl.forward());
    const hit = col.raycast(o.x, o.y, o.z, o.x + d.x * range, o.y + d.y * range, o.z + d.z * range, ANCHOR);
    if (!hit || hit.box.tag === 'limite') return null;
    const p = o.clone().addScaledVector(d, range * hit.t), b = hit.box, back = flat(d).normalize();
    const perto = p.clone().addScaledVector(back, -0.65);
    if (b.max.y - p.y < 5 && b.max.y > pl.pos.y + 0.6) {
      const dest = new THREE.Vector3(clamp(p.x + back.x * 0.7, b.min.x + 0.1, b.max.x - 0.1), b.max.y, clamp(p.z + back.z * 0.7, b.min.z + 0.1, b.max.z - 0.1));
      const y = b.max.y + 1;
      const livre = !col.pointInside(dest.x, y, dest.z, SOLID) && !col.raycast(perto.x, p.y, perto.z, perto.x, y, perto.z, SOLID) && !col.raycast(perto.x, y, perto.z, dest.x, y, dest.z, SOLID);
      if (livre) return { p, dest, via: perto.clone().setY(b.max.y + 0.5) };
    }
    if (h2(perto, pl.pos) < 2 && Math.abs(p.y - o.y) < 2) return null;
    const pe = perto.clone().setY(Math.max(pl.pos.y, p.y - 1.4));
    if (col.pointInside(pe.x, pe.y + 0.9, pe.z, SOLID)) return null;
    return { p, dest: pe, via: null };
  }
  grapple() {
    const g = this.game, ab = this.ab, pl = g.player, id = 'fio_luz';
    if (this.fio) return;
    if (!ab.ready(id)) { ab.notReady(id); return; }
    const pr0 = ab.p(id), o = pl.pos.clone().setY(pl.pos.y + 1.3);
    // inimigo leve bem na mira: o fio puxa ele até a Violeta
    const alvo = ab.aimTarget(o, ab.aimDir(), pr0.alcance, 0.985);
    const c = alvo?.center();
    if (alvo && !g.colliders.raycast(o.x, o.y, o.z, c.x, c.y, c.z, SOLID)) {
      if (alvo.boss || (alvo.type.poise || 0) >= 0.4) { g.combat?.num(c.setY(alvo.headY + 0.3), 'Pesado demais', 'resiste'); g.audio.play('semEnergia'); return; }
      const pr = this.pw.begin(id); if (!pr) return;
      pl.cast = 0.35; ab.setPose('fio', 0.4); g.audio.play('luzFio'); ab.revealOnAttack(false);
      const dist = Math.max(0, h2(alvo.pos, pl.pos) - 2.2), dir = flat(pl.pos.clone().sub(alvo.pos)).normalize();
      alvo.ai?.cancelAct?.();
      alvo.damage(pr.dano, dir, 0.9, 0, id);
      if (alvo.alive) { alvo.stun = Math.max(alvo.stun, 0.9); alvo.knock.copy(dir).multiplyScalar(dist * 5); } // o empurrão perde força com exp(-5t): anda dist metros
      this.fio = { alvo, p: c.clone(), t: 0, dur: 0.35 };
      g.missions.notify('fio', { id });
      return;
    }
    const a = this.anchor(pr0.alcance);
    if (!a) { g.ui.toast('Mire a câmera numa parede, telhado ou poste para prender o Fio de Luz', 'info'); g.audio.play('semEnergia'); return; }
    const pr = this.pw.begin(id); if (!pr) return;
    const from = pl.pos.clone(), len = from.distanceTo(a.dest);
    pl.cast = 0.2; ab.setPose('fio', 0.6); g.audio.play('luzFio');
    this.fio = { p: a.p, from, via: a.via, to: a.dest, t: 0, dur: clamp(len / pr.velocidade, 0.25, 1.1) };
    g.particles.burst(a.p.x, a.p.y, a.p.z, 16, { speed: 4, color: LILAC, size: 0.35, life: 0.4 });
    g.missions.notify('fio', { id });
  }
  updateFio(dt) {
    const f = this.fio, g = this.game, pl = g.player; if (!f) { this.fioMesh.visible = false; return; }
    f.t += dt;
    const k = clamp(f.t / f.dur, 0, 1);
    if (f.alvo) { if (f.alvo.alive) f.p.copy(f.alvo.center()); }
    else {
      const e = k * k * (3 - 2 * k), p = pl.pos;
      if (f.via && e < 0.8) p.lerpVectors(f.from, f.via, e / 0.8);
      else if (f.via) p.lerpVectors(f.via, f.to, (e - 0.8) / 0.2);
      else p.lerpVectors(f.from, f.to, e);
      pl.vel.set(0, 0, 0); pl.grounded = false; pl.doubleJumped = false; pl.invuln = Math.max(pl.invuln, 0.1);
      if (Math.random() < 0.8) g.particles.spawn(p.x, p.y + 0.8, p.z, { life: 0.4, size: 0.4, color: LILAC });
    }
    const mao = pl.pos.clone().setY(pl.pos.y + 1.45), d = f.p.clone().sub(mao), len = Math.max(0.05, d.length());
    this.fioMesh.visible = true; this.fioMesh.position.copy(mao).addScaledVector(d, 0.5); this.fioMesh.scale.set(1, len, 1);
    this.fioMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    if (k >= 1) {
      this.fio = null; this.fioMesh.visible = false;
      if (!f.alvo) { pl.pos.copy(f.to); pl.vel.set(0, f.via ? 0 : 3.5, 0); g.fx.groundRing(pl.pos, 1.4, LILAC, 0.35); }
    }
  }

  // ======================= 3. Aurora Restauradora =======================
  heal() {
    const g = this.game, ab = this.ab, pl = g.player, id = 'aurora';
    const pr = this.pw.begin(id); if (!pr) return;
    pl.cast = 0.5; ab.setPose('aurora', 0.7);
    const c = pl.pos.clone(), grp = new THREE.Group(); grp.position.copy(c);
    const mats = [TEAL, LILAC, ICE].map((color, i) => {
      const mat = energyMaterial({ jogador: i === 1, color, opacity: 0.5, density: 5 });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(pr.raio * (1 - i * 0.12), pr.raio * (1 - i * 0.12), 2.6 - i * 0.4, 40, 1, true), mat); m.position.y = 1.3 - i * 0.2; grp.add(m); return { m, mat };
    });
    const discMat = new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(pr.raio, 40), discMat); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.07; grp.add(disc);
    g.scene.add(grp);
    this.auroras.push({ c, pr, t: 0, dur: pr.duracao, grp, mats, disc, discMat, num: 0, curado: 0 });
    g.fx.groundRing(c, pr.raio, TEAL, 0.6); g.audio.play('luzAurora');
  }
  updateAuroras(dt) {
    const g = this.game, st = g.state.player;
    for (let i = this.auroras.length - 1; i >= 0; i--) {
      const a = this.auroras[i]; a.t += dt;
      const f = Math.min(1, a.t / 0.4) * clamp((a.dur - a.t) / 0.8, 0, 1);
      a.mats.forEach(({ m, mat }, k) => { mat.uniforms.uFade.value = f * (0.42 + Math.sin(a.t * 2 + k * 2) * 0.12); m.rotation.y += dt * (k % 2 ? -0.5 : 0.4); });
      a.discMat.opacity = 0.16 * f;
      const dentro = (p) => h2(p, a.c) < a.pr.raio && Math.abs(p.y - a.c.y) < 3;
      if (dentro(g.player.pos) && st.vida > 0) { const v = Math.min(st.vidaMax - st.vida, a.pr.cura * dt); st.vida += v; a.curado += v; }
      for (const cv of g.npcs.activeCivilians()) if (dentro(cv.pos)) cv.hp = Math.min(cv.maxHp, cv.hp + a.pr.cura * dt);
      a.num += dt;
      if (a.num >= 1) { a.num = 0; if (a.curado >= 1) g.combat?.num(g.player.pos.clone().setY(g.player.pos.y + 2.2), `+${Math.round(a.curado)}`, 'perfeito'); a.curado = 0; }
      if (Math.random() < dt * 26) { const an = rand(0, 6.28), r = Math.sqrt(Math.random()) * a.pr.raio; g.particles.spawn(a.c.x + Math.cos(an) * r, a.c.y + 0.1, a.c.z + Math.sin(an) * r, { vy: rand(1, 2.2), life: 1, size: 0.3, color: Math.random() < 0.5 ? TEAL : LILAC, drag: 0.4 }); }
      if (a.t >= a.dur) { this.dropAurora(a); this.auroras.splice(i, 1); }
    }
  }
  dropAurora(a) { this.game.scene.remove(a.grp); a.mats.forEach(({ m, mat }) => { m.geometry.dispose(); mat.disposeEnergy(); }); a.disc.geometry.dispose(); a.discMat.dispose(); }

  // ======================= 4. Bolha Lenta =======================
  bubble() {
    const g = this.game, ab = this.ab, pl = g.player, id = 'bolha_lenta';
    if (!ab.ready(id)) { ab.notReady(id); return; }
    const pr0 = ab.p(id), alvo = this.pw.pickTarget(pr0.alcance, 0.3);
    const c = alvo ? alvo.center() : pl.pos.clone().addScaledVector(pl.forward(), Math.min(6, pr0.alcance)).setY(pl.pos.y + 1);
    const pr = this.pw.begin(id); if (!pr) return;
    pl.cast = 0.4; ab.setPose('bolha', 0.5);
    const mat = energyMaterial({ jogador: true, color: ICE, opacity: 0.6, density: 9 });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24), mat); m.position.copy(c); m.scale.setScalar(0.1); g.scene.add(m);
    this.bolhas.push({ c, R: pr.raio, pr, t: 0, dur: pr.duracao, m, mat, vistos: new Set() });
    g.fx.groundRing(c.clone().setY(pl.pos.y), pr.raio, ICE, 0.6); g.audio.play('luzBolha');
    ab.noise(pl.pos, 5);
  }
  updateBolhas(dt) {
    const g = this.game;
    for (let i = this.bolhas.length - 1; i >= 0; i--) {
      const b = this.bolhas[i]; b.t += dt;
      const k = clamp(b.t / 0.3, 0, 1), fim = clamp((b.dur - b.t) / 0.4, 0, 1);
      b.m.scale.setScalar(b.R * (1 - Math.pow(1 - k, 3)) * (0.9 + fim * 0.1)); b.m.rotation.y += dt * 0.25; b.mat.uniforms.uFade.value = 0.55 * fim;
      for (const e of g.enemies.alive()) if (!b.vistos.has(e) && e.center().distanceTo(b.c) < b.R) {
        b.vistos.add(e); g.combat?.num(e.center().setY(e.headY + 0.3), 'Lento', 'interrompido'); g.missions.notify('desacelerado');
      }
      // disparos inimigos também perdem velocidade (enemies.update já andou com eles neste quadro)
      for (const s of g.enemies.shots) if (!s.refletido && s.pos.distanceTo(b.c) < b.R) { s.pos.addScaledVector(s.vel, -dt * (1 - b.pr.ritmo)); s.mesh.position.copy(s.pos); s.life += dt * (1 - b.pr.ritmo); }
      if (Math.random() < dt * 14) { const v = new THREE.Vector3(rand(-1, 1), rand(-0.4, 1), rand(-1, 1)).normalize().multiplyScalar(b.R * rand(0.4, 0.95)).add(b.c); g.particles.spawn(v.x, v.y, v.z, { life: 1.1, size: 0.24, color: ICE, vy: 0.2 }); }
      if (b.t >= b.dur) { g.scene.remove(b.m); b.m.geometry.dispose(); b.mat.disposeEnergy(); this.bolhas.splice(i, 1); }
    }
  }

  // ======================= 5. Vaga-lumes =======================
  fireflies() {
    const g = this.game, ab = this.ab, id = 'vagalumes';
    if (this.orbes) return;
    const pr = this.pw.begin(id); if (!pr) return;
    g.player.cast = 0.3; ab.setPose('vagalumes', 0.6);
    const list = [];
    for (let i = 0; i < pr.quantidade; i++) { const o = new THREE.Group(); o.add(new THREE.Mesh(this.orbGeo, this.orbMat), new THREE.Mesh(this.haloGeo, this.haloMat)); g.scene.add(o); list.push({ o, cd: 0.5 + i * (pr.intervalo / pr.quantidade), fase: i / pr.quantidade * Math.PI * 2 }); }
    this.orbes = { pr, t: 0, list };
    g.audio.play('luzVagalumes');
  }
  updateOrbes(dt) {
    const w = this.orbes, g = this.game; if (!w) return;
    w.t += dt;
    const p = g.player.pos, inv = this.ab.invisible, sobe = Math.min(1, w.t / 0.4);
    this.haloMat.opacity = w.pr.duracao - w.t < 1.5 && Math.sin(w.t * 20) < 0 ? 0.08 : 0.35;
    for (const v of w.list) {
      const a = w.t * 2.2 + v.fase;
      v.o.visible = !inv;
      v.o.position.set(p.x + Math.cos(a) * 1.15 * sobe, p.y + 1.5 + Math.sin(w.t * 3 + v.fase) * 0.25, p.z + Math.sin(a) * 1.15 * sobe);
      if (!inv && Math.random() < 0.18) g.particles.spawn(v.o.position.x, v.o.position.y, v.o.position.z, { life: 0.35, size: 0.22, color: WHITE });
      v.cd -= dt;
      if (v.cd > 0 || inv) continue; // invisível: os vaga-lumes apagam e não atacam
      const o = v.o.position;
      let alvo = null, bd = w.pr.alcance;
      for (const e of g.enemies.alive()) {
        if (e.type.foge && !e.fleeing) continue;
        if (e.state === 'patrulha' && !e.boss) continue; // não entrega a posição atacando quem ainda não percebeu a Violeta
        const c = e.center(), d = c.distanceTo(o); if (d > bd) continue;
        if (g.colliders.raycast(o.x, o.y, o.z, c.x, c.y, c.z, SOLID)) continue;
        bd = d; alvo = e;
      }
      if (!alvo) { v.cd = 0.25; continue; }
      v.cd = w.pr.intervalo;
      const c = alvo.center();
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([o.clone(), c]), new THREE.LineBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 1, blending: THREE.AdditiveBlending }));
      g.fx.add(line, 0.18, (t) => { line.material.opacity = 1 - t; }, () => { line.geometry.dispose(); line.material.dispose(); });
      for (let i = 1; i < 6; i++) { const q = o.clone().lerp(c, i / 6); g.particles.spawn(q.x, q.y, q.z, { life: 0.25, size: 0.35, color: WHITE }); }
      alvo.damage(w.pr.dano, flat(c.clone().sub(o)).normalize(), 0.1, 1.5, 'vagalumes');
      g.audio.play('luzPicada');
    }
    if (w.t >= w.pr.duracao) this.endOrbes();
  }
  endOrbes() {
    if (!this.orbes) return;
    for (const v of this.orbes.list) { const p = v.o.position; this.game.particles.burst(p.x, p.y, p.z, 6, { speed: 2, color: WHITE, size: 0.25, life: 0.4 }); this.game.scene.remove(v.o); }
    this.orbes = null;
  }

  // ======================= Loop =======================
  update(dt) { this.updateFio(dt); this.updateAuroras(dt); this.updateBolhas(dt); this.updateOrbes(dt); }
  cancelAll() {
    this.fio = null; this.fioMesh.visible = false;
    this.auroras.forEach(a => this.dropAurora(a)); this.auroras = [];
    for (const b of this.bolhas) { this.game.scene.remove(b.m); b.m.geometry.dispose(); b.mat.disposeEnergy(); }
    this.bolhas = [];
    this.endOrbes();
  }
}
