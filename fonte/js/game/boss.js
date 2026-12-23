// Atualização 4: sistema de chefes. Primeiro chefe: VX-9 "Ressonância".
// O chefe é um inimigo normal (game/enemies.js) com um "cérebro" próprio: fases, apresentação,
// ataques exclusivos com aviso, resistências, vulnerabilidades e derrota cinematográfica.
import { THREE, rand, clamp, angleLerp } from '../core/util.js';
import { animateCharacter } from '../world/models.js';
import { energyMaterial } from '../core/fx.js';
import { BOSSES } from '../data/combat.js';
import { diff } from './ai.js';

const flat = (v) => new THREE.Vector3(v.x, 0, v.z);
const h2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const PHASE_COLORS = [0x4ff7e6, 0xd27cff, 0xff3d6e];

export class BossBrain {
  constructor(e) {
    this.e = e; this.g = e.game; this.def = BOSSES[e.type.chefe];
    this.phase = 0; this.act = null; this.pauseT = 1.2; this.overheat = 0; this.invul = 0;
    this.intro = { t: 0, dur: 3.4 }; this.introDone = false; this.lastAtk = null; this.tempestT = 0;
    this.chargeDmg = 0; this.orbit = Math.random() < 0.5 ? 1 : -1;
    this.home = e.pos.clone().setY(0);
    e.pos.y = 14;
    this.chargeMat = energyMaterial({ color: 0x4ff7e6, opacity: 1, density: 8 });
    this.charge = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), this.chargeMat); this.charge.visible = false; this.g.scene.add(this.charge);
    this.g.enemies.boss = e;
    this.startIntro();
  }
  get phaseDef() { return this.def.fases[this.phase]; }
  get ai() { return this.e.ai; }

  // ---------------- Apresentação ----------------
  startIntro() {
    const g = this.g, e = this.e;
    g.cinematic = true;
    g.abilities.lowerShield?.();
    g.camRig.cine = { focus: () => e.pos.clone().setY(e.pos.y + 1.8).lerp(g.player.pos.clone().setY(g.player.pos.y + 1.2), 0.3), yaw: this.yawFromPlayer() + 0.6, dist: 11, pitch: 0.18 };
    g.audio.play('chefeChegada');
    g.ui.bossIntro?.(this.def.nome, this.def.titulo);
  }
  yawFromPlayer() { const v = this.g.player.pos.clone().sub(this.e.pos); return Math.atan2(v.x, v.z); }
  updateIntro(dt) {
    const g = this.g, e = this.e, it = this.intro;
    it.t += dt;
    const k = Math.min(1, it.t / 1.2);
    e.pos.y = Math.max(0, 14 * (1 - k * k));
    e.facing = angleLerp(e.facing, this.yawFromPlayer(), Math.min(1, dt * 4));
    e.root.rotation.y = e.facing;
    if (k < 1 && Math.random() < 0.9) g.particles.spawn(e.pos.x + rand(-0.4, 0.4), e.pos.y + 0.3, e.pos.z + rand(-0.4, 0.4), { vy: -6, life: 0.5, size: 0.6, color: 0x4ff7e6 });
    if (k >= 1 && !it.landed) {
      it.landed = true; e.pos.y = 0;
      g.fx.shockwave(e.pos.clone().setY(0.5), 7, 0x4ff7e6, 0.7); g.fx.groundRing(e.pos, 9, 0x4ff7e6, 0.8);
      g.particles.ring(e.pos.x, 0.3, e.pos.z, 8, 70, { color: 0x9ff3ff, speed: 14, life: 0.7 });
      g.audio.play('pisao'); g.camRig.shake(0.6); g.combat?.hitStop(0.12);
    }
    const r = e.rig;
    animateCharacter(r, dt, { speed: 0, grounded: it.landed });
    if (it.landed && it.t > 1.6) { // rugido: braços abertos, anel gira forte
      const s = Math.min(1, (it.t - 1.6) / 0.4);
      r.armL.rotation.z = 1.3 * s; r.armR.rotation.z = -1.3 * s; r.armL.rotation.x = r.armR.rotation.x = -0.4 * s; r.head.rotation.x = -0.35 * s;
      if (!it.roared) { it.roared = true; g.audio.play('chefeRugido'); g.camRig.shake(0.4); g.fx.shockwave(e.center(), 4, 0x4ff7e6, 0.5); }
    }
    this.spinRings(dt, it.roared ? 8 : 2);
    if (it.t >= it.dur) {
      this.introDone = true; g.cinematic = false; g.camRig.cine = null; e.state = 'combate'; e.detect = 1;
      g.ui.bossPhase?.(this.phaseDef.nome);
    }
  }
  spinRings(dt, sp) { const r = this.e.rig; if (r.ring) r.ring.rotation.z += dt * sp; if (r.ring2) r.ring2.rotation.z -= dt * sp * 1.4; }

  // ---------------- Laço principal ----------------
  update(dt, see, dist) {
    const g = this.g, e = this.e;
    if (!this.introDone) { this.updateIntro(dt); return; }
    e.state = 'combate'; e.detect = 1; e.lostT = 0;
    this.invul = Math.max(0, this.invul - dt);
    // não sai do pátio: se a Violeta foi embora, volta para o centro e espera
    if (h2(this.g.player.pos, this.home) > 26 && !this.act) {
      const mv = flat(this.home.clone().sub(e.pos)); const md = mv.length();
      if (md > 0.5) e.pos.addScaledVector(mv.normalize(), Math.min(md, this.def.velocidade * dt));
      e.pos.y = 0; e.collide(); this.face(this.home.clone().add(new THREE.Vector3(0, 0, 5)), dt, 3); e.root.rotation.y = e.facing;
      animateCharacter(e.rig, dt, { speed: md > 0.5 ? this.def.velocidade : 0, grounded: true }); this.spinRings(dt, 1);
      return;
    }
    // detecta perturbações: mesmo invisível, sabe mais ou menos onde ela está
    const pl = g.player, ab = g.abilities;
    if (!ab.invisible || ab.anyActive() && (ab.shieldUp || ab.domes.length) || g.time - (ab.lastUseT ?? -9) < 1.5) e.lastSeen.copy(pl.pos);
    else if (Math.random() < dt * 2) e.lastSeen.set(pl.pos.x + rand(-2.5, 2.5), 0, pl.pos.z + rand(-2.5, 2.5));
    // fases
    const f = e.hp / e.maxHp;
    if (this.phase < 2 && f <= this.phaseDef.ate && !this.act?.fase) { this.startPhase(this.phase + 1); }
    const col = PHASE_COLORS[this.phase];
    e.rig.coreMat.color.setHex(col).multiplyScalar(1.6 + e.flash * 3 + (this.overheat > 0 ? Math.abs(Math.sin(e.t * 20)) * 2 : 0));
    this.spinRings(dt, 2 + this.phase * 2);
    if (g.cinematic && !this.act?.fase) { animateCharacter(e.rig, dt, { speed: 0, grounded: true }); return; }
    if (this.overheat > 0) { this.updateOverheat(dt); return; }
    if (this.act) { this.runAct(dt); return; }
    // movimento entre ataques: circula a Violeta, mais perto e mais rápido a cada fase
    this.pauseT -= dt;
    const tp = this.target();
    const want = [7, 5.5, 4][this.phase];
    const toMe = flat(e.pos.clone().sub(tp)); const d = toMe.length() || 0.01; toMe.divideScalar(d);
    let ang = Math.atan2(toMe.x, toMe.z) + this.orbit * 0.55;
    const goal = tp.clone().add(new THREE.Vector3(Math.sin(ang) * want, 0, Math.cos(ang) * want));
    const mv = flat(goal.clone().sub(e.pos)); const md = mv.length();
    const sp = this.def.velocidade * this.phaseDef.vel * diff(g).vel;
    if (md > 0.3) e.pos.addScaledVector(mv.normalize(), Math.min(md, sp * dt));
    this.face(tp, dt, 7); e.collide(); e.root.rotation.y = e.facing;
    if (Math.random() < dt * 0.25) this.orbit *= -1;
    animateCharacter(e.rig, dt, { speed: md > 0.3 ? sp : 0, grounded: true });
    if (this.pauseT <= 0) this.choose(d);
  }
  target() { return this.e.lastSeen; }
  face(p, dt, k) { const f = p.clone().sub(this.e.pos); this.e.facing = angleLerp(this.e.facing, Math.atan2(f.x, f.z), Math.min(1, dt * k)); }

  choose(d) {
    const g = this.g, shield = g.abilities.shieldUp;
    if (this.phase === 2 && (this.tempestT -= 1) <= 0 && g.time - (this.lastTempest || -99) > 16) { this.lastTempest = g.time; this.startAttack('tempestade'); return; }
    const list = this.phaseDef.ataques.filter(k => k !== 'tempestade');
    const ws = list.map(k => {
      let w = 1;
      if (k === 'laminas') w = d < 4 ? 3 : 0.4;
      if (k === 'disparoRessonante' || k === 'rajadaLeque') w = d > 5 ? 2 : 0.6;
      if (k === 'investida') w = d > 6 ? 2 : 0.5;
      if (k === 'impactoSismico') w = 1.3;
      if (k === 'pulsoDisruptor') w = g.combat?.weakT > 0 ? 0.1 : 1;
      if (shield && (k === 'investida' || k === 'impactoSismico' || k === 'pulsoDisruptor')) w *= 2.5; // contorna o escudo
      if (k === this.lastAtk) w *= 0.35;
      return w;
    });
    let r = Math.random() * ws.reduce((a, b) => a + b, 0), pick = list[0];
    for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) { pick = list[i]; break; } }
    // com o escudo levantado de frente, às vezes se teleporta para as costas antes das lâminas
    if (pick === 'laminas' && shield && this.phase >= 1 && Math.random() < 0.6) { this.blink(); }
    this.startAttack(pick);
  }
  blink() {
    const g = this.g, e = this.e, pl = g.player;
    const back = new THREE.Vector3(-Math.sin(pl.rot), 0, -Math.cos(pl.rot)).multiplyScalar(2.2);
    g.particles.burst(e.pos.x, e.pos.y + 1.5, e.pos.z, 30, { speed: 5, color: PHASE_COLORS[this.phase], size: 0.5 });
    e.pos.set(pl.pos.x + back.x, 0, pl.pos.z + back.z); e.collide();
    g.particles.burst(e.pos.x, e.pos.y + 1.5, e.pos.z, 30, { speed: 5, color: PHASE_COLORS[this.phase], size: 0.5 });
    g.audio.play('teleporte');
    this.face(pl.pos, 1, 100);
  }

  // ---------------- Fases ----------------
  startPhase(n) {
    const g = this.g, e = this.e;
    this.cancel();
    this.phase = n; this.invul = 2.4;
    this.act = { fase: true, t: 0, dur: 2.4 };
    g.audio.play('chefeFase'); g.camRig.shake(0.5);
    g.ui.bossPhase?.(this.phaseDef.nome);
    g.combat?.slowMo(0.6, 0.35);
    if (n === 2) this.lastTempest = -99, this.tempestT = 0;
  }
  updatePhase(dt) {
    const g = this.g, e = this.e, a = this.act, r = e.rig;
    animateCharacter(r, dt, { speed: 0, grounded: true });
    const s = Math.min(1, a.t / 0.5);
    r.armL.rotation.z = 1.4 * s; r.armR.rotation.z = -1.4 * s; r.head.rotation.x = -0.4 * s;
    e.pos.y = Math.sin(Math.min(1, a.t / a.dur) * Math.PI) * 1.2;
    if (Math.random() < 0.8) g.particles.spawn(e.pos.x + rand(-1, 1), e.pos.y + rand(0.5, 3), e.pos.z + rand(-1, 1), { vy: 3, life: 0.6, size: 0.5, color: PHASE_COLORS[this.phase] });
    if (!a.burst && a.t > 0.9) {
      a.burst = true;
      const c = e.center();
      g.fx.shockwave(c, 8, PHASE_COLORS[this.phase], 0.7); g.fx.groundRing(e.pos, 10, PHASE_COLORS[this.phase], 0.8);
      g.audio.play('campo'); g.camRig.shake(0.5);
      // empurra a Violeta para trás sem dano (dá espaço para respirar)
      const pl = g.player, to = flat(pl.pos.clone().sub(e.pos)); const d = to.length();
      if (d < 8) pl.vel.add(to.normalize().multiplyScalar(14 * (1 - d / 9))).setY(5);
      g.enemies.destroyProjectiles(() => true);
    }
    if (a.t >= a.dur) { this.act = null; e.pos.y = 0; this.pauseT = 0.4; }
  }

  // ---------------- Ataques ----------------
  startAttack(id) {
    const g = this.g, e = this.e, A = this.def.ataques[id], D = diff(g);
    this.lastAtk = id;
    const wind = A.aviso * D.aviso * (this.phase === 2 ? 0.85 : 1);
    const tp = this.target().clone();
    const act = this.act = { id, A, t: 0, wind, phase: 'aviso', tp, dir: flat(tp.clone().sub(e.pos)).normalize(), n: 0, hits: new Set() };
    this.chargeDmg = 0;
    g.audio.play(A.perigo === 'normal' ? 'aviso' : 'avisoPesado');
    this.ai.showIcon(A.perigo);
    const T = g.enemies.tele;
    if (id === 'investida') { act.repeat = this.phase === 0 ? 1 : this.phase === 1 ? 2 : 3; act.tele = T.line(e.pos, act.dir, A.alcance, 2.2, A.perigo, wind); }
    if (id === 'impactoSismico') act.tele = T.circle(tp, A.raio, A.perigo, wind + 0.5);
    if (id === 'pulsoDisruptor') { act.tele = T.circle(e.pos, A.raio, A.perigo, wind + 0.3); this.charge.visible = true; }
    if (id === 'tempestade') { act.tele = T.circle(e.pos, 14, A.perigo, wind); g.ui.toast?.('VX-9 está carregando a Tempestade de Ressonância!', 'ruim'); }
    this.ai.cue = false;
  }
  cancel() {
    if (this.act?.tele) this.act.tele.kill();
    this.ai.hideIcons(); this.charge.visible = false; this.act = null;
  }
  runAct(dt) {
    const g = this.g, e = this.e, a = this.act;
    a.t += dt;
    if (a.fase) { this.updatePhase(dt); return; }
    const A = a.A, r = e.rig;
    if (a.phase === 'aviso') {
      const lock = a.t > a.wind * 0.65;
      if (!lock && a.id !== 'tempestade' && a.id !== 'pulsoDisruptor') { a.tp.copy(this.target()); a.dir.copy(flat(a.tp.clone().sub(e.pos)).normalize()); a.tele?.track?.(e.pos, a.dir, a.tp); }
      e.facing = angleLerp(e.facing, Math.atan2(a.dir.x, a.dir.z), Math.min(1, dt * (lock ? 2 : 8))); e.root.rotation.y = e.facing;
      animateCharacter(r, dt, { speed: 0, grounded: true });
      this.windPose(a, a.t / a.wind);
      if (!this.ai.cue && A.bloqueavel && a.wind - a.t < 0.24) { this.ai.cue = true; g.enemies.tele.cue(e); g.audio.play('janela'); }
      if (a.id === 'pulsoDisruptor') {
        const k = a.t / a.wind; this.charge.position.copy(e.center()).setY(e.pos.y + 2.2); this.charge.scale.setScalar(0.3 + k * 1.4);
        this.chargeMat.uniforms.uHit.value = Math.abs(Math.sin(a.t * 18)) * k;
        // dá para interromper com golpes fortes durante a carga
        if (this.chargeDmg >= 55) { this.cancel(); this.overheat = 2.4; g.combat?.num(e.center().setY(e.headY + 0.6), 'Sobrecarga interrompida!', 'critico'); g.audio.play('quebraGuarda'); g.fx.shockwave(e.center(), 3, 0x4ff7e6, 0.4); return; }
      }
      if (a.id === 'impactoSismico' && a.t > a.wind * 0.5) { e.pos.y = Math.min(6, (a.t - a.wind * 0.5) / (a.wind * 0.5) * 6); a.from = a.from || e.pos.clone().setY(0); }
      if (a.t >= a.wind) { a.phase = 'golpe'; a.t = 0; this.ai.hideIcons(); this.strikeStart(a); }
      return;
    }
    if (a.phase === 'golpe') { this.strikeUpdate(dt, a); return; }
    if (a.phase === 'recupera') {
      animateCharacter(r, dt, { speed: 0, grounded: true });
      if (a.t >= (a.rec || 0.6)) { this.act = null; this.pauseT = this.phaseDef.pausa * diff(g).cooldown * rand(0.8, 1.2); }
    }
  }
  windPose(a, w) {
    const r = this.e.rig;
    switch (a.id) {
      case 'laminas': r.armR.rotation.x = -2.4 * w; r.armL.rotation.x = -1.8 * w; r.body.rotation.x = -0.2 * w; break;
      case 'disparoRessonante': case 'rajadaLeque': r.armR.rotation.x = r.armL.rotation.x = -1.5; r.armL.rotation.z = -0.3; r.armR.rotation.z = 0.3; break;
      case 'investida': r.body.position.y -= 0.25 * w; r.body.rotation.x = 0.55 * w; r.armL.rotation.x = r.armR.rotation.x = 0.9 * w; break;
      case 'impactoSismico': r.armL.rotation.x = r.armR.rotation.x = -3 * w; break;
      case 'pulsoDisruptor': case 'tempestade': r.armL.rotation.z = 1.5 * w; r.armR.rotation.z = -1.5 * w; r.armL.rotation.x = r.armR.rotation.x = -0.8 * w; break;
    }
    if (r.weaponMat) r.weaponMat.color.setHex(a.A.perigo === 'imbloqueavel' ? 0xff3d6e : a.A.perigo === 'pesado' ? 0xff9a3c : 0xffffff).multiplyScalar(1.4 + w * 2.5);
  }
  strikeStart(a) {
    const g = this.g, e = this.e, A = a.A;
    if (a.id === 'investida') { a.run = 0; g.audio.play('investida'); }
    if (a.id === 'disparoRessonante' || a.id === 'rajadaLeque') a.n = 0;
    if (a.id === 'impactoSismico') { a.fall = 0; a.from = e.pos.clone(); }
    if (a.id === 'pulsoDisruptor') this.releaseDisruptor(a);
    if (a.id === 'tempestade') { a.wave = 0; a.waveT = 0; }
    if (a.id === 'laminas') { a.n = 0; a.swingT = 0; }
  }
  strikeUpdate(dt, a) {
    const g = this.g, e = this.e, A = a.A, r = e.rig, pl = g.player, D = diff(g);
    const finish = (rec) => { a.phase = 'recupera'; a.t = 0; a.rec = rec; if (a.tele) { a.tele.kill(); a.tele = null; } };
    switch (a.id) {
      case 'laminas': {
        a.swingT -= dt;
        animateCharacter(r, dt, { speed: 0, grounded: true });
        r.armR.rotation.x = a.n % 2 ? -0.3 : -2.2; r.armL.rotation.x = a.n % 2 ? -2.2 : -0.3;
        if (a.swingT <= 0 && a.n < A.golpes + (this.phase === 2 ? 1 : 0)) {
          a.swingT = 0.3; a.n++;
          this.face(pl.pos, 1, 100); e.root.rotation.y = e.facing;
          const fwd = new THREE.Vector3(Math.sin(e.facing), 0, Math.cos(e.facing));
          e.pos.addScaledVector(fwd, 0.9); e.collide();
          g.audio.play('lamina');
          const wp = e.pos.clone().addScaledVector(fwd, 1.6).setY(1.4);
          g.particles.burst(wp.x, wp.y, wp.z, 14, { speed: 5, color: PHASE_COLORS[this.phase], size: 0.35, life: 0.3 });
          const to = flat(pl.pos.clone().sub(e.pos)); const d = to.length();
          if (d < A.alcance + 0.6 && to.normalize().dot(fwd) > 0.2) this.hit(A, e.pos.clone());
        } else if (a.swingT <= 0) finish(0.55);
        return;
      }
      case 'disparoRessonante': case 'rajadaLeque': {
        animateCharacter(r, dt, { speed: 0, grounded: true }); this.windPose(a, 1);
        a.shotT = (a.shotT || 0) - dt;
        const total = A.tiros + this.phase;
        if (a.shotT <= 0 && a.n < total) {
          a.shotT = a.id === 'rajadaLeque' ? 0.05 : 0.15;
          const from = e.pos.clone().setY(e.pos.y + 2.2).addScaledVector(new THREE.Vector3(Math.sin(e.facing), 0, Math.cos(e.facing)), 0.9);
          let to = this.target().clone().setY(pl.pos.y + 1).addScaledVector(flat(pl.vel), 0.4);
          if (a.id === 'rajadaLeque') { const base = Math.atan2(to.x - from.x, to.z - from.z), sp = (a.n / (total - 1) - 0.5) * 1.3; const L = from.distanceTo(to); to = from.clone().add(new THREE.Vector3(Math.sin(base + sp) * L, to.y - from.y, Math.cos(base + sp) * L)); }
          g.enemies.fire(from, to, 26, A.dano * D.dano, { atk: A, enemy: e, bloqueavel: true, impacto: A.impacto, perigo: 'normal', cor: PHASE_COLORS[this.phase] });
          g.audio.play('disparo'); a.n++;
        } else if (a.n >= total) finish(0.5);
        return;
      }
      case 'investida': {
        const step = A.velocidade * D.vel * dt, before = e.pos.clone();
        e.pos.addScaledVector(a.dir, step); e.collide(); e.root.rotation.y = e.facing; a.run += step;
        animateCharacter(r, dt, { speed: 0, grounded: true }); r.body.rotation.x = 0.6;
        g.particles.spawn(e.pos.x, 1, e.pos.z, { life: 0.4, size: 0.9, color: PHASE_COLORS[this.phase] });
        if (!a.hits.has(a.repeat) && h2(e.pos, pl.pos) < 1.8) { a.hits.add(a.repeat); const res = this.hit(A, before); if (res === 'dano') pl.vel.addScaledVector(a.dir, 12).setY(6); }
        const wall = before.distanceTo(e.pos) < step * 0.3;
        if (a.run >= A.alcance || wall) {
          if (wall) { g.camRig.shake(0.3); g.audio.play('impactoPesado'); this.overheat = 1.6; g.combat?.num(e.center().setY(e.headY + 0.6), 'Bateu na parede!', 'critico'); finish(0); return; }
          a.repeat--;
          if (a.repeat > 0) { a.phase = 'aviso'; a.t = a.wind * 0.45; a.run = 0; a.tele?.kill(); a.tp.copy(this.target()); a.dir.copy(flat(a.tp.clone().sub(e.pos)).normalize()); a.tele = g.enemies.tele.line(e.pos, a.dir, A.alcance, 2.2, A.perigo, a.wind * 0.55); g.audio.play('avisoPesado'); this.ai.showIcon(A.perigo); }
          else finish(0.8);
        }
        return;
      }
      case 'impactoSismico': {
        a.fall += dt;
        const k = Math.min(1, a.fall / 0.35);
        e.pos.lerpVectors(a.from, a.tp.clone().setY(0), k); e.pos.y = (1 - k) * 6;
        if (k >= 1) {
          e.collide();
          g.audio.play('pisao'); g.camRig.shake(0.6); g.combat?.hitStop(0.08);
          g.fx.shockwave(e.pos.clone().setY(0.6), A.raio, PHASE_COLORS[this.phase], 0.55); g.fx.groundRing(e.pos, A.raio, 0xff3d6e, 0.7);
          g.particles.ring(e.pos.x, 0.3, e.pos.z, A.raio, 70, { color: 0xffb0c8, speed: A.raio * 2.4, life: 0.55 });
          const air = pl.pos.y - g.colliders.groundAt(pl.pos.x, pl.pos.z, pl.pos.y + 0.2, 0.3, 0.4) > 0.6;
          if (h2(e.pos, pl.pos) < A.raio && !air) { const res = this.hit(A, e.pos.clone()); if (res === 'dano') pl.vel.add(flat(pl.pos.clone().sub(e.pos)).normalize().multiplyScalar(10)).setY(7); }
          // depois do impacto fica sobreaquecido: janela para atacar
          this.overheat = 2.2; finish(0);
        }
        return;
      }
      case 'pulsoDisruptor': finish(0.7); return;
      case 'tempestade': {
        animateCharacter(r, dt, { speed: 0, grounded: true }); this.windPose(a, 1);
        e.pos.y = Math.min(2.5, e.pos.y + dt * 4);
        a.waveT -= dt;
        if (a.waveT <= 0 && a.wave < 3) {
          a.waveT = 0.75; a.wave++;
          const c = e.pos.clone().setY(1.2), n = 18, off = a.wave * 0.35, gap = Math.floor(Math.random() * n);
          for (let i = 0; i < n; i++) {
            if (i === gap || i === (gap + 1) % n) continue; // brecha para passar
            const ang = off + i / n * Math.PI * 2;
            g.enemies.fire(c, c.clone().add(new THREE.Vector3(Math.sin(ang) * 10, 0, Math.cos(ang) * 10)), 13, 10 * D.dano, { atk: A, enemy: e, bloqueavel: false, perigo: 'imbloqueavel', cor: 0xff3d6e });
          }
          g.audio.play('tempestade'); g.fx.groundRing(e.pos, 3, 0xff3d6e, 0.4);
        } else if (a.wave >= 3 && a.waveT <= 0) {
          // final: salto e impacto sobre a Violeta
          if (a.tele) a.tele.kill();
          const S = this.def.ataques.impactoSismico;
          this.act = { id: 'impactoSismico', A: { ...S, dano: A.dano + 10 }, t: 0, wind: 0.8 * D.aviso, phase: 'aviso', tp: this.target().clone(), dir: new THREE.Vector3(0, 0, 1), hits: new Set(), tele: g.enemies.tele.circle(this.target(), S.raio, 'imbloqueavel', 0.8 * D.aviso + 0.5) };
          g.audio.play('avisoPesado'); this.ai.showIcon('imbloqueavel');
        }
        return;
      }
    }
  }
  releaseDisruptor(a) {
    const g = this.g, e = this.e, A = a.A, pl = g.player;
    this.charge.visible = false;
    const c = e.center().setY(e.pos.y + 2);
    g.fx.shockwave(c, A.raio, 0x4ff7e6, 0.8); g.fx.groundRing(e.pos, A.raio, 0x9ff3ff, 0.9);
    g.particles.ring(e.pos.x, 0.5, e.pos.z, A.raio, 80, { color: 0x9ff3ff, speed: A.raio * 2.2, life: 0.6 });
    g.audio.play('disruptor'); g.camRig.shake(0.4);
    // desfaz barreiras e cúpulas por perto
    for (const b of g.abilities.barriers) if (h2(b.center, e.pos) < A.raio) b.t = b.dur;
    for (const d of g.abilities.domes) if (h2(d.c, e.pos) < A.raio) d.t = Math.max(d.t, d.dur - 0.3);
    if (h2(pl.pos, e.pos) < A.raio) {
      g.combat?.weaken(A.enfraquece);
      this.hit(A, e.pos.clone());
    }
  }
  hit(A, from) {
    const g = this.g, D = diff(g);
    return g.player.damage(A.dano * D.dano, from, A.bloqueavel ? 'corpo' : 'explosao', { atk: A, enemy: this.e, bloqueavel: A.bloqueavel, impacto: A.impacto || 0, perigo: A.perigo, chefe: true });
  }

  // ---------------- Sobreaquecido: janela de ataque ----------------
  updateOverheat(dt) {
    const g = this.g, e = this.e, r = e.rig;
    this.overheat -= dt;
    animateCharacter(r, dt, { speed: 0, grounded: true });
    r.body.rotation.x = 0.35; r.head.rotation.x = 0.4; r.armL.rotation.x = r.armR.rotation.x = 0.3;
    e.pos.y = Math.max(0, e.pos.y - dt * 8);
    if (Math.random() < 0.5) g.particles.spawn(e.pos.x + rand(-0.6, 0.6), e.pos.y + rand(1.5, 3), e.pos.z + rand(-0.6, 0.6), { vy: 2, life: 0.5, size: 0.35, color: 0xffd23f });
    if (this.overheat <= 0) { this.pauseT = 0.3; }
  }
  stagger(t) { if (this.act?.fase) return; this.cancel(); this.overheat = Math.max(this.overheat, t); }
  onDamage(amount) { if (this.act?.id === 'pulsoDisruptor' && this.act.phase === 'aviso') this.chargeDmg += amount; }

  // ---------------- Derrota ----------------
  defeatStart() {
    const g = this.g, e = this.e;
    this.cancel();
    this.dying = { t: 0 };
    g.cinematic = true;
    g.camRig.cine = { focus: () => e.pos.clone().setY(1.8), yaw: this.yawFromPlayer() + 0.9, dist: 9, pitch: 0.22 };
    g.combat?.slowMo(1.2, 0.35);
    g.audio.play('chefeDerrota');
    g.ui.bossDefeated?.(this.def.nome);
  }
  updateDeath(dt) {
    const g = this.g, e = this.e, d = this.dying, r = e.rig;
    d.t += dt;
    animateCharacter(r, dt, { speed: 0, grounded: true });
    const k = Math.min(1, d.t / 1.6);
    r.body.rotation.x = 0.4 * k; r.body.position.y = -0.55 * k; r.head.rotation.x = 0.5 * k; r.armL.rotation.z = 0.3; r.armR.rotation.z = -0.3;
    if (Math.random() < 0.6) { const c = e.center(); g.particles.burst(c.x + rand(-0.8, 0.8), c.y + rand(0, 1.5), c.z + rand(-0.8, 0.8), 4, { speed: 4, color: Math.random() < 0.5 ? 0xffd23f : 0x4ff7e6, size: 0.3, life: 0.4 }); }
    if (r.coreMat) r.coreMat.color.setHex(0x4ff7e6).multiplyScalar(Math.random() < 0.3 ? 0.2 : 2);
    if (d.t > 2.2 && !d.boom) {
      d.boom = true;
      const c = e.center();
      g.fx.shockwave(c, 9, 0x4ff7e6, 0.9); g.fx.shockwave(c, 5, 0xffffff, 0.5); g.fx.groundRing(e.pos, 11, 0x9ff3ff, 1);
      g.particles.burst(c.x, c.y, c.z, 120, { speed: 12, color: 0x9ff3ff, size: 0.7, life: 1, up: 2 });
      g.audio.play('explosao'); g.camRig.shake(0.8); g.combat?.hitStop(0.15);
      e.root.visible = false;
    }
    if (d.t > 3.4) {
      g.cinematic = false; g.camRig.cine = null;
      if (this.g.enemies.boss === e) this.g.enemies.boss = null;
      this.charge.parent?.remove(this.charge); this.chargeMat.disposeEnergy();
      e.dispose();
    }
  }
}
