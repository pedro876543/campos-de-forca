// Atualização 4: inteligência artificial de combate dos inimigos.
// Cada inimigo com "ia" ganha um CombatAI. Estados visíveis (aiState): patrulhar, investigar, perseguir, atacar,
// defender, reposicionar, recuar, atordoado, preso e derrotado. A percepção básica (visão, barulho, alerta aos aliados,
// perder o interesse) continua em game/enemies.js; aqui ficam busca, táticas, ataques com aviso e reações.
import { THREE, rand, clamp, angleLerp } from '../core/util.js';
import { animateCharacter } from '../world/models.js';
import { labelSprite, energyMaterial } from '../core/fx.js';
import { PERSONALITIES, ENEMY_ATTACKS, DIFFICULTY } from '../data/combat.js';

export const diff = (g) => DIFFICULTY[g.settings?.dificuldade] || DIFFICULTY.normal;
export const DANGER_HEX = { normal: 0xffffff, pesado: 0xff9a3c, imbloqueavel: 0xff3d6e };
const DANGER_CSS = { normal: '#ffffff', pesado: '#ff9a3c', imbloqueavel: '#ff3d6e' };
const BLOCK_PROOF = new Set(['campo', 'explosao', 'arremesso', 'contra', 'finalizacao', 'salto', 'investida_aerea', 'muralha', 'prisao_energetica', 'impulso', 'grupo', 'emboscada', 'infiltracao']);
const AREA_SRC = new Set(['campo', 'explosao', 'finalizacao', 'grupo', 'salto', 'prisao_energetica', 'investida_aerea', 'onda']);
const flat = (v) => new THREE.Vector3(v.x, 0, v.z);
const h2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class CombatAI {
  constructor(e) {
    this.e = e; this.g = e.game;
    this.P = PERSONALITIES[e.type.ia] || PERSONALITIES.agressivo;
    this.act = null; this.thinkT = rand(0.1, 0.5); this.tactic = 'perseguir';
    this.flankSide = Math.random() < 0.5 ? 1 : -1; this.strafe = Math.random() < 0.5 ? 1 : -1; this.strafeT = rand(1, 3);
    this.dodgeCd = rand(1, 3); this.blockT = 0; this.guard = 3; this.retreatT = 0; this.retreatCd = 0;
    this.search = null; this.perch = null; this.evadeT = 0; this.hitT = 0; this.down = 0; this.getUp = 0;
    this.goal = null; this.speedK = 1; this.trace = 0; this.scanT = rand(2, 5); this.trapCd = {};
    this.atkCd = rand(0.6, 1.6); this.tele = null; this.cue = false;
    this.icons = {};
  }
  get mgr() { return this.e.mgr; }
  get isMelee() { return this.P.distancia < 4; }

  // Estado mostrado para testes e para o HUD
  get state() {
    const e = this.e;
    if (!e.alive) return 'derrotado';
    if (e.trapped > 0) return 'preso';
    if (e.stun > 0.25 || this.down > 0) return 'atordoado';
    if (e.state === 'patrulha') return 'patrulhar';
    if (e.state === 'busca') return 'investigar';
    if (this.act?.kind === 'atk') return 'atacar';
    if (this.blockT > 0) return 'defender';
    return this.tactic;
  }

  // posição que o inimigo acha que a Violeta está (exata quando vê; aproximada para o Caçador)
  targetPos() {
    const g = this.g, e = this.e;
    if (!g.abilities.invisible || e.boss) return g.player.pos;
    return e.lastSeen;
  }

  // ---------------- Atualização principal (combate e busca) ----------------
  update(dt, see, dist) {
    const e = this.e, g = this.g;
    this.dodgeCd -= dt; this.retreatCd -= dt; this.evadeT -= dt; this.blockT = Math.max(0, this.blockT - dt);
    this.hitT = Math.max(0, this.hitT - dt);
    for (const k in this.trapCd) this.trapCd[k] -= dt;
    if (e.type.rastreia) this.track(dt);
    if (e.boss) { e.boss.update(dt, see, dist); return; }
    if (e.state === 'busca') { this.searchUpdate(dt, see); return; }
    if (g.cinematic) { this.cancelAct(); this.animate(dt, 0); return; }
    if (this.act) { this.runAct(dt); return; }
    this.atkCd -= dt * (this.distracted() ? 1.8 : 1) * (g.combat?.playerVulnerable() ? this.P.oportunista : 1);
    this.thinkT -= dt;
    if (this.thinkT <= 0) this.decide(dist, see);
    this.move(dt);
    this.animate(dt, this.goal ? this.curSpeed : 0);
  }

  // A Violeta está ocupada com outro inimigo? (atiradores aproveitam)
  distracted() {
    const g = this.g, pp = g.player.pos;
    for (const o of this.mgr.alive()) if (o !== this.e && o.ai?.isMelee && h2(o.pos, pp) < 3.2) return true;
    const f = g.player.forward(), to = flat(this.e.pos.clone().sub(pp)).normalize();
    return f.dot(to) < -0.2; // de costas para mim
  }

  // ---------------- Decisão tática ----------------
  decide(dist, see) {
    const e = this.e, g = this.g, P = this.P, D = diff(g), pl = g.player;
    this.thinkT = rand(0.25, 0.55) / Math.max(0.5, D.intel * 0.8 + 0.2);
    const tp = this.targetPos();
    const hpF = e.hp / e.maxHp;
    // recuar com pouca vida
    if (this.retreatT > 0) { this.retreatT -= 0.4; this.tactic = 'recuar'; }
    else if (P.recua > 0 && hpF < P.recua && this.retreatCd <= 0) {
      this.retreatT = rand(2.5, 4); this.retreatCd = 14; this.tactic = 'recuar'; this.mgr.release(e);
      this.mgr.callHelp(e);
    }
    if (this.tactic === 'recuar' && this.retreatT > 0) {
      const away = flat(e.pos.clone().sub(tp)).normalize();
      const allies = this.mgr.alive().filter(o => o !== e && o.state === 'combate');
      if (allies.length) { const c = allies[0].pos; away.add(flat(c.clone().sub(e.pos)).normalize().multiplyScalar(0.6)).normalize(); }
      this.goal = e.pos.clone().addScaledVector(away, 6); this.speedK = 1.15;
      if (!this.isMelee && see && this.atkCd <= 0 && this.mgr.token(e, 'disparo')) this.startAttack(this.pickAttack(dist, see));
      return;
    }
    if (this.tactic === 'recuar') this.tactic = 'perseguir';

    const shield = g.abilities.shieldUp;
    const pf = new THREE.Vector3(Math.sin(pl.rot), 0, Math.cos(pl.rot));
    const toMe = flat(e.pos.clone().sub(tp)); const dMe = toMe.length() || 0.01; toMe.divideScalar(dMe);
    const inFront = toMe.dot(pf) > 0.3;
    const vulnerable = g.combat?.playerVulnerable() || false;

    if (this.isMelee) {
      const has = this.mgr.token(e, 'corpo', vulnerable);
      if (has) {
        // contorna o escudo: vai para a lateral ou para as costas
        let ang = Math.atan2(toMe.x, toMe.z);
        const wantFlank = (shield && inFront) || (Math.random() < P.flanco * D.intel * 0.35);
        if (wantFlank) { ang = pl.rot + this.flankSide * rand(1.7, 2.9); this.tactic = 'reposicionar'; }
        else this.tactic = 'perseguir';
        // cerco: soldados acompanhados ocupam ângulos diferentes
        const pack = this.mgr.packIndex(e);
        if (pack.n >= 2 && e.tipo === 'soldado') { ang = pl.rot + Math.PI + (pack.i - (pack.n - 1) / 2) * 1.5; this.tactic = 'reposicionar'; }
        const atk0 = this.firstMeleeRange();
        const r = Math.max(1.2, atk0 * 0.75);
        this.goal = tp.clone().add(new THREE.Vector3(Math.sin(ang) * r, 0, Math.cos(ang) * r));
        this.speedK = 1;
        // já está em posição: ataca
        const angOk = !shield || !inFront || this.flankDone(toMe, pf) || Math.random() < 0.15 * D.intel;
        if (this.atkCd <= 0 && dMe < atk0 + 2.5) {
          const a = this.pickAttack(dMe, see);
          if (a && (angOk || !a.bloqueavel || a.perigo === 'pesado') && (dMe < (a.alcance || 2) + 0.4 || a.tipo === 'investida' || a.tipo === 'area' || a.tipo === 'onda')) { this.startAttack(a); return; }
        }
        // investida/ataque a distância de quem tem um
        if (this.atkCd <= 0 && dMe > 5) { const a = this.pickAttack(dMe, see); if (a && (a.tipo === 'investida' || a.tipo === 'area') && dMe <= a.alcance) { this.startAttack(a); return; } }
      } else {
        // espera a vez circulando a uma distância segura
        this.tactic = 'reposicionar';
        const ring = 4.2 + this.mgr.packIndex(e).i * 0.6;
        let ang = Math.atan2(toMe.x, toMe.z) + this.strafe * 0.6;
        this.goal = tp.clone().add(new THREE.Vector3(Math.sin(ang) * ring, 0, Math.cos(ang) * ring));
        this.speedK = 0.7;
        // soldado se defende quando a Violeta ataca por perto
        if (e.type.escudoFrontal && dMe < 8 && g.time - (g.abilities.lastUseT ?? -9) < 1.2 && Math.random() < P.bloqueia * Math.min(1.3, D.intel)) this.raiseGuard(rand(1.1, 2));
        // granadas e armadilhas mesmo sem a vez de corpo a corpo
        if (this.atkCd <= 0 && Math.random() < 0.35) { const a = this.pickAttack(dMe, see); if (a && a.tipo === 'area') { this.startAttack(a); return; } }
      }
    } else {
      // atiradores, contenção e drones: mantêm distância e se reposicionam
      let want = P.distancia;
      if (e.type.voa) want = 11;
      if (this.perchUpdate(tp)) return;
      let ang = Math.atan2(toMe.x, toMe.z);
      if (shield && inFront) ang = pl.rot + this.flankSide * 1.6; // sai da frente do escudo
      this.strafeT -= 0.4; if (this.strafeT <= 0) { this.strafe *= -1; this.strafeT = rand(1.5, 3.5); }
      ang += this.strafe * 0.35;
      this.goal = tp.clone().add(new THREE.Vector3(Math.sin(ang) * want, 0, Math.cos(ang) * want));
      this.speedK = dMe < want * 0.6 ? 1.2 : 0.85;
      this.tactic = dMe < want * 0.6 ? 'recuar' : 'reposicionar';
      if (this.atkCd <= 0 && (see || e.type.rastreia) && this.mgr.token(e, 'disparo')) {
        const a = this.pickAttack(dMe, see);
        if (a) { this.startAttack(a); return; }
      }
    }
  }
  firstMeleeRange() { const a = (this.e.type.ataques || []).map(k => ENEMY_ATTACKS[k]).find(x => x && x.tipo === 'corpo'); return a ? a.alcance : 1.9; }
  flankDone(toMe, pf) { return toMe.dot(pf) < -0.1; }

  pickAttack(dist, see) {
    const e = this.e, g = this.g, shield = g.abilities.shieldUp, invis = g.abilities.invisible;
    const list = [...new Set(e.type.ataques || [])].map(k => [k, ENEMY_ATTACKS[k]]).filter(([, a]) => a);
    let tot = 0; const ws = [];
    for (const [k, a] of list) {
      let w = 1;
      if (a.tipo === 'corpo' && dist > a.alcance + 0.6) w = 0;
      if (a.tipo === 'investida' && (dist < 3.5 || dist > a.alcance)) w = 0;
      if ((a.tipo === 'disparo' || a.tipo === 'area' || a.tipo === 'armadilha') && dist > a.alcance) w = 0;
      if (a.tipo === 'disparo' && !see) w = 0;
      if (a.tipo === 'onda' && dist > a.raio * 0.85) w = 0;
      if (a.tipo === 'armadilha' && ((this.trapCd[a.modo] || 0) > 0 || this.mgr.traps.countBy(e) >= 3)) w = 0;
      if (w && shield) { if (!a.bloqueavel) w *= 3; if (a.perigo === 'pesado') w *= 2.4; if (k === 'martelada') w *= 2; }
      if (w && invis && a.tipo === 'area') w *= 4;
      if (w && a.tipo === 'area' && this.e.type.rastreia && !invis) w *= 0.4;
      if (w && e.tipo === 'contencao' && a.modo === 'grade' && g.player.speed < 2) w *= 0.4;
      ws.push(w); tot += w;
    }
    if (tot <= 0) return null;
    let r = Math.random() * tot;
    for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return { ...list[i][1], id: list[i][0] }; }
    return { ...list[list.length - 1][1], id: list[list.length - 1][0] };
  }

  // atirador: procura um ponto alto ou protegido
  perchUpdate(tp) {
    const e = this.e;
    if (!e.type.procuraAltura || !this.mgr.perches.length) return false;
    if (this.perch && h2(e.pos, this.perch) < 0.8 && e.pos.y > this.perch.y - 0.3) {
      if (h2(tp, e.pos) < 5) { this.perch.busy = null; this.perch = null; return false; } // perto demais: desce
      this.goal = null; this.tactic = 'reposicionar';
      if (this.atkCd <= 0 && this.mgr.token(e, 'disparo')) { const a = this.pickAttack(h2(tp, e.pos), true); if (a) this.startAttack(a); }
      return true;
    }
    if (!this.perch) {
      let best = null, bd = Infinity;
      for (const p of this.mgr.perches) {
        if (p.busy && p.busy !== e && p.busy.alive) continue;
        const dp = h2(p, tp); if (dp < 7 || dp > 28) continue;
        const d = h2(p, e.pos) + dp * 0.3; if (d < bd) { bd = d; best = p; }
      }
      if (!best || bd > 30) return false;
      this.perch = best; best.busy = e;
    }
    // salta com o propulsor quando está perto
    if (h2(e.pos, this.perch) < 4.5) { this.act = { kind: 'salto', t: 0, dur: 0.75, from: e.pos.clone(), to: new THREE.Vector3(this.perch.x, this.perch.y, this.perch.z) }; this.g.audio.play('propulsor'); return true; }
    this.goal = new THREE.Vector3(this.perch.x, 0, this.perch.z); this.speedK = 1; this.tactic = 'reposicionar';
    return true;
  }

  // ---------------- Movimento com desvio simples de obstáculos ----------------
  move(dt) {
    const e = this.e, g = this.g, D = diff(g);
    if (!this.goal) { this.face(this.targetPos(), dt, 8); e.collide(); e.root.rotation.y = e.facing; this.curSpeed = 0; return; }
    const sp = (this.tactic === 'perseguir' ? e.type.velocidadePerseguir || e.type.velocidade : e.type.velocidade * 1.15) * this.speedK * D.vel * (this.blockT > 0 ? 0.45 : 1);
    this.curSpeed = sp;
    const to = flat(this.goal.clone().sub(e.pos)); const d = to.length();
    if (d < 0.35) { this.goal = null; }
    else {
      to.divideScalar(d);
      if (!e.type.voa) {
        // sonda à frente; se bater, tenta os lados
        const probe = (v) => g.colliders.pointInside(e.pos.x + v.x * 1.1, e.pos.y + 0.9, e.pos.z + v.z * 1.1, b => b.tag !== 'limite');
        if (probe(to)) {
          const l = to.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.0), r = to.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -1.0);
          if (!probe(l)) to.copy(l); else if (!probe(r)) to.copy(r);
        }
      }
      e.pos.addScaledVector(to, Math.min(d, sp * dt));
    }
    this.face(this.targetPos(), dt, 8);
    e.collide();
    e.root.rotation.y = e.facing;
    // não entra dentro da Violeta
    const pp = g.player.pos, pdx = e.pos.x - pp.x, pdz = e.pos.z - pp.z, pd = Math.hypot(pdx, pdz), pmin = e.type.raio + 0.5;
    if (pd < pmin && pd > 0.001 && Math.abs(e.pos.y - pp.y) < 1.8) { e.pos.x = pp.x + pdx / pd * pmin; e.pos.z = pp.z + pdz / pd * pmin; }
    // separação entre inimigos
    for (const o of this.mgr.alive()) {
      if (o === e) continue;
      const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, dd = Math.hypot(dx, dz), min = e.type.raio + o.type.raio + 0.25;
      if (dd < min && dd > 0.001) { e.pos.x += dx / dd * (min - dd) * 0.5; e.pos.z += dz / dd * (min - dd) * 0.5; }
    }
  }
  face(p, dt, k) { const f = p.clone().sub(this.e.pos); this.e.facing = angleLerp(this.e.facing, Math.atan2(f.x, f.z), Math.min(1, dt * k)); }

  // ---------------- Busca: investiga a última posição e arredores ----------------
  searchUpdate(dt, see) {
    const e = this.e;
    const key = Math.round(e.lastSeen.x * 2) + ',' + Math.round(e.lastSeen.z * 2);
    if (!this.search || this.search.key !== key) {
      const pts = [e.lastSeen.clone().setY(0)];
      for (let i = 0; i < 3; i++) { const a = rand(0, 6.28), r = rand(3, 7); pts.push(e.lastSeen.clone().setY(0).add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r))); }
      this.search = { key, pts, look: 0 };
      this.mgr.release(e);
    }
    const s = this.search;
    if (s.look > 0) {
      s.look -= dt; e.facing += dt * 2.2 * (s.pts.length % 2 ? 1 : -1);
      this.goal = null; e.collide(); e.root.rotation.y = e.facing; this.animate(dt, 0);
      if (s.look <= 0) s.pts.shift();
      if (!s.pts.length) e.searchT = Math.min(e.searchT, 0.4); // perde o interesse
      return;
    }
    if (!s.pts.length) { this.animate(dt, 0); return; }
    this.goal = s.pts[0]; this.speedK = 0.8; this.tactic = 'investigar';
    const before = e.pos.clone();
    this.move(dt);
    const f = flat(this.goal ? this.goal.clone().sub(e.pos) : new THREE.Vector3());
    if (!this.goal || f.length() < 1.1 || before.distanceTo(e.pos) < 0.002) { s.look = rand(0.8, 1.4); }
    else e.facing = angleLerp(e.facing, Math.atan2(f.x, f.z), Math.min(1, dt * 6));
    e.root.rotation.y = e.facing;
    this.animate(dt, this.curSpeed);
  }

  // ---------------- Caçador: rastros, sons e varredura ----------------
  track(dt) {
    const e = this.e, g = this.g, pl = g.player, ab = g.abilities;
    if (!ab.invisible) { this.trace = Math.max(0, this.trace - dt * 0.2); return; }
    const d = h2(e.pos, pl.pos);
    let sig = 0;
    if (d < 16) {
      if (pl.speed > 0.6) sig += pl.speed * 0.06 * (pl.running ? 2.2 : 1);
      if (g.time - (ab.lastUseT ?? -9) < 1.4) sig += 0.9;
      if (!pl.grounded) sig += 0.2;
      sig *= (1 - d / 16) * diff(g).intel * ab.detectMult();
    }
    // pegadas de energia deixadas pela Violeta invisível
    const fp = g.combat?.footprintNear(e.pos, 9);
    if (fp) { sig += 0.25; if (e.state !== 'combate') { e.lastSeen.copy(fp.pos); if (e.state === 'patrulha') { e.state = 'busca'; e.searchT = 7; } } g.combat.revealFootprint(fp); }
    this.trace = clamp(this.trace + sig * dt * 2.2 - dt * 0.3, 0, 1);
    // varredura periódica
    this.scanT -= dt;
    if (this.scanT <= 0 && e.state !== 'patrulha') {
      this.scanT = rand(5.5, 7.5) / diff(g).intel;
      g.fx.groundRing(e.pos, 11, 0xff9a3c, 0.9); g.audio.play('scanner');
      if (d < 11 && (pl.speed > 0.8 || g.time - (ab.lastUseT ?? -9) < 2)) {
        this.trace = 1; g.combat?.scanned(e);
      }
    }
    if (this.trace > 0.55) {
      const err = (1 - this.trace) * 3;
      e.lastSeen.set(pl.pos.x + rand(-err, err), 0, pl.pos.z + rand(-err, err));
      if (e.state !== 'combate') e.enterCombat();
      e.lostT = 0; e.detect = 1;
    }
  }

  // ---------------- Ataques com aviso ----------------
  startAttack(a) {
    if (!a) return;
    const e = this.e, g = this.g, D = diff(g);
    const tp = this.targetPos().clone();
    const wind = a.aviso * D.aviso * (e.boss ? 1 : 1 / Math.min(1.25, D.agress * 0.3 + 0.75));
    this.act = { kind: 'atk', a, t: 0, wind, phase: 'aviso', tp, shots: a.tiros || 1, shotT: 0, hit: false, dir: flat(tp.clone().sub(e.pos)).normalize() };
    g.audio.play(a.perigo === 'normal' ? 'aviso' : 'avisoPesado');
    this.showIcon(a.perigo);
    const tele = this.mgr.tele;
    if (a.tipo === 'investida') this.tele = tele.line(e.pos, this.act.dir, a.alcance, 1.6, a.perigo, wind);
    else if (a.tipo === 'area') this.tele = tele.circle(tp, a.raio, a.perigo, wind + 0.55);
    else if (a.tipo === 'onda') this.tele = tele.circle(e.pos, a.raio, a.perigo, wind + 0.3);
    else if (a.tipo === 'armadilha') this.tele = tele.circle(this.trapSpot(a), a.modo === 'grade' ? 1.2 : 2.6, 'normal', wind + 0.5);
    else if (a.tipo === 'disparo' && a.perigo !== 'normal') this.tele = tele.laser(e, a.perigo, wind);
    this.cue = false;
  }
  showIcon(perigo) {
    const e = this.e;
    if (!this.icons[perigo]) { this.icons[perigo] = labelSprite(perigo === 'imbloqueavel' ? '!!' : '!', DANGER_CSS[perigo], 0.85); this.g.scene.add(this.icons[perigo]); }
    for (const k in this.icons) this.icons[k].visible = k === perigo;
    this.iconT = 0;
  }
  hideIcons() { for (const k in this.icons) this.icons[k].visible = false; }
  cancelAct() {
    if (!this.act) return;
    if (this.tele) { this.tele.kill(); this.tele = null; }
    this.hideIcons(); this.act = null; this.mgr.release(this.e);
  }
  // interrompido por um golpe forte
  interrupt(stun) {
    const a = this.act; if (!a) return false;
    if (a.kind === 'atk' && a.phase === 'aviso') {
      const poise = this.e.type.poise || 0;
      if (stun * (1 - poise) < 0.3) return false;
      this.cancelAct(); this.atkCd = rand(0.8, 1.4);
      this.g.combat?.num(this.e.center().setY(this.e.headY + 0.3), 'Interrompido!', 'interrompido');
      return true;
    }
    if (a.kind === 'esquiva' || a.kind === 'salto') return false;
    this.cancelAct(); return true;
  }
  trapSpot(a) {
    const g = this.g, pl = g.player, pp = pl.pos.clone().setY(0);
    const v = flat(pl.vel); const sp = v.length();
    if (a.modo === 'grade') {
      // fecha a rota de fuga: à frente de onde ela vai, ou do lado oposto aos aliados
      let dir = sp > 1 ? v.normalize() : flat(pp.clone().sub(this.e.pos)).normalize();
      return pp.clone().addScaledVector(dir, 3.6);
    }
    if (a.modo === 'mina') return pp.clone().addScaledVector(sp > 1 ? v.normalize() : new THREE.Vector3(), 2.2);
    return pp.clone().addScaledVector(sp > 1 ? v.normalize() : new THREE.Vector3(), 1.5);
  }

  runAct(dt) {
    const e = this.e, g = this.g, act = this.act;
    act.t += dt;
    if (act.kind === 'esquiva') {
      const k = 1 - act.t / act.dur;
      e.pos.addScaledVector(act.dir, act.speed * (0.5 + k) * dt); e.collide(); e.root.rotation.y = e.facing;
      if (!e.type.voa) { this.e.root.rotation.z = Math.sin(act.t / act.dur * Math.PI) * 0.5 * act.side; animateCharacter(e.rig, dt, { speed: 0, grounded: false }); }
      if (act.t >= act.dur) { this.act = null; e.root.rotation.z = 0; }
      return;
    }
    if (act.kind === 'salto') {
      const k = Math.min(1, act.t / act.dur);
      e.pos.lerpVectors(act.from, act.to, k); e.pos.y += Math.sin(k * Math.PI) * 3;
      if (Math.random() < 0.7) this.g.particles.spawn(e.pos.x, e.pos.y + 0.6, e.pos.z, { vy: -3, life: 0.4, size: 0.4, color: 0xff7ad9 });
      animateCharacter(e.rig, dt, { speed: 0, grounded: false });
      if (k >= 1) { this.act = null; e.pos.copy(act.to); }
      return;
    }
    if (act.kind === 'guarda') { // tonto depois de um bloqueio perfeito da Violeta
      this.animate(dt, 0);
      if (act.t >= act.dur) this.act = null;
      return;
    }
    const a = act.a;
    if (act.phase === 'aviso') {
      // acompanha a Violeta no começo do aviso e trava a direção no fim (dá para reagir)
      const lock = act.t > act.wind * 0.6;
      if (!lock) { act.tp.copy(this.targetPos()); act.dir.copy(flat(act.tp.clone().sub(e.pos)).normalize()); if (this.tele?.track) this.tele.track(e.pos, act.dir, act.tp); }
      e.facing = angleLerp(e.facing, Math.atan2(act.dir.x, act.dir.z), Math.min(1, dt * (lock ? 2 : 9)));
      e.collide(); e.root.rotation.y = e.facing;
      // sinal da janela de defesa (pisca branco pouco antes do golpe)
      if (!this.cue && act.wind - act.t < 0.24 && a.bloqueavel !== false) { this.cue = true; this.mgr.tele.cue(e); g.audio.play('janela'); }
      this.animate(dt, 0, { wind: act.t / act.wind, a });
      if (act.t >= act.wind) { act.phase = 'golpe'; act.t = 0; this.hideIcons(); this.strike(); }
      return;
    }
    if (act.phase === 'golpe') {
      if (a.tipo === 'investida') {
        const step = a.velocidade * diff(g).vel * dt;
        const before = e.pos.clone();
        e.pos.addScaledVector(act.dir, step); e.collide(); e.root.rotation.y = e.facing;
        act.run = (act.run || 0) + step;
        if (Math.random() < 0.8) g.particles.spawn(e.pos.x, e.pos.y + 0.4, e.pos.z, { life: 0.35, size: 0.6, color: DANGER_HEX[a.perigo] });
        if (!act.hit && h2(e.pos, g.player.pos) < e.type.raio + 0.9 && Math.abs(e.pos.y - g.player.pos.y) < 1.6) {
          act.hit = true;
          const r = this.hitPlayer(a, e.pos.clone().addScaledVector(act.dir, -1));
          if (r === 'escudo' || r === 'perfeito' || r === 'quebrou') act.run = a.alcance;
          else if (r === 'dano') g.player.vel.addScaledVector(act.dir, 9).setY(4);
        }
        const blocked = before.distanceTo(e.pos) < step * 0.3;
        this.animate(dt, 9, { charge: true });
        if (act.run >= a.alcance || blocked) { act.phase = 'recupera'; act.t = 0; if (blocked) { g.camRig.shake(0.15); g.particles.burst(e.pos.x, 1, e.pos.z, 16, { speed: 4, color: 0x9a8fb0, size: 0.4 }); } }
        return;
      }
      if (a.tipo === 'disparo' && act.shots > 0) {
        act.shotT -= dt;
        if (act.shotT <= 0) { this.fireShot(a); act.shots--; act.shotT = 0.13; }
        this.animate(dt, 0, { aim: true });
        if (act.shots <= 0) { act.phase = 'recupera'; act.t = 0; }
        return;
      }
      act.phase = 'recupera'; act.t = 0;
    }
    if (act.phase === 'recupera') {
      this.animate(dt, 0, { recover: act.t / (a.recupera || 0.5), a });
      if (act.t >= (a.recupera || 0.5)) {
        this.act = null; if (this.tele) { this.tele.kill(); this.tele = null; }
        const D = diff(g);
        this.atkCd = (e.type.ataque?.intervalo || 1.4) * D.cooldown * rand(0.85, 1.25) / Math.max(0.5, D.agress);
        this.mgr.release(e, a.tipo === 'corpo' || a.tipo === 'investida' ? 'corpo' : 'disparo');
      }
    }
  }

  strike() {
    const e = this.e, g = this.g, a = this.act.a, act = this.act, pl = g.player;
    if (a.tipo === 'corpo') {
      e.pos.addScaledVector(act.dir, 0.55); e.collide();
      const d = h2(e.pos, pl.pos), to = flat(pl.pos.clone().sub(e.pos)).normalize();
      const fwd = new THREE.Vector3(Math.sin(e.facing), 0, Math.cos(e.facing));
      g.audio.play(a.perigo === 'pesado' ? 'impactoPesado' : 'golpeInimigo');
      if (d < a.alcance + 0.55 && to.dot(fwd) > 0.25 && Math.abs(e.pos.y - pl.pos.y) < 1.8) {
        const r = this.hitPlayer(a, e.pos.clone());
        if (r === 'escudo' && a.perigo !== 'pesado') { e.stun = 0.45; e.knock.copy(to).multiplyScalar(-4); }
      }
      const wp = e.pos.clone().addScaledVector(fwd, 1.2).setY(e.pos.y + 1.1);
      g.particles.burst(wp.x, wp.y, wp.z, a.perigo === 'pesado' ? 22 : 8, { speed: 4, color: DANGER_HEX[a.perigo] === 0xffffff ? (e.type.cor ? new THREE.Color(e.type.cor).getHex() : 0x4ff7e6) : DANGER_HEX[a.perigo], size: 0.35, life: 0.35 });
      if (a.perigo === 'pesado') { g.fx.groundRing(wp.clone().setY(e.pos.y), 2.2, 0xff9a3c, 0.4); g.camRig.shake(0.2); }
    } else if (a.tipo === 'onda') {
      g.audio.play('pisao'); g.camRig.shake(0.35);
      g.fx.shockwave(e.pos.clone().setY(e.pos.y + 0.4), a.raio, 0xff8a4c, 0.45);
      g.fx.groundRing(e.pos, a.raio, 0xff3d6e, 0.6);
      g.particles.ring(e.pos.x, e.pos.y + 0.2, e.pos.z, a.raio, 50, { color: 0xffb08a, speed: a.raio * 2.3, life: 0.5 });
      const d = h2(e.pos, pl.pos);
      const airborne = pl.pos.y - g.colliders.groundAt(pl.pos.x, pl.pos.z, pl.pos.y + 0.2, 0.3, 0.4) > 0.55;
      if (d < a.raio && !airborne) { const r = this.hitPlayer(a, e.pos.clone()); if (r === 'dano') pl.vel.add(flat(pl.pos.clone().sub(e.pos)).normalize().multiplyScalar(8)).setY(6); }
      if (this.tele) { this.tele.kill(); this.tele = null; }
    } else if (a.tipo === 'area') {
      const from = e.pos.clone().setY(e.pos.y + 1.8);
      this.mgr.lob(from, act.tp.clone(), 0.55, (pos) => {
        g.audio.play('explosao'); g.camRig.shake(0.25);
        g.fx.shockwave(pos.clone().setY(pos.y + 0.6), a.raio, 0xff9a3c, 0.5); g.fx.groundRing(pos, a.raio, 0xff3d6e, 0.5);
        g.particles.burst(pos.x, pos.y + 0.6, pos.z, 40, { speed: 6, color: 0xffb08a, size: 0.5, life: 0.6, up: 2 });
        if (h2(pos, pl.pos) < a.raio && Math.abs(pl.pos.y - pos.y) < 2.5) this.hitPlayer(a, pos.clone());
      }, 0xff9a3c);
      g.audio.play('arremessoInimigo');
      const tl = this.tele; this.tele = null; if (tl) setTimeout(() => tl.kill(), 600);
    } else if (a.tipo === 'armadilha') {
      const spot = this.trapSpot(a);
      const from = e.pos.clone().setY(e.pos.y + 1.6);
      const dirPerp = flat(g.player.pos.clone().sub(e.pos)).normalize();
      this.mgr.lob(from, spot, 0.5, (pos) => this.mgr.traps.add(a.modo, pos, e, a, dirPerp), 0xffd23f);
      this.trapCd[a.modo] = a.modo === 'grade' ? 9 : a.modo === 'mina' ? 6 : 7;
      g.audio.play('arremessoInimigo');
      const tl = this.tele; this.tele = null; if (tl) setTimeout(() => tl.kill(), 500);
    }
  }

  fireShot(a) {
    const e = this.e, g = this.g, pl = g.player, D = diff(g);
    const from = e.type.voa ? e.pos.clone().add(new THREE.Vector3(Math.sin(e.facing) * 0.5, -0.05, Math.cos(e.facing) * 0.5))
      : (e.rig.muzzle ? e.rig.muzzle.getWorldPosition(new THREE.Vector3()) : e.pos.clone().add(new THREE.Vector3(Math.sin(e.facing) * 0.6, 1.45, Math.cos(e.facing) * 0.6)));
    // drones que miram civis continuam dividindo a atenção
    const civ = e.miraCivis ? g.npcs.nearestCivilian(e.pos, 30) : null;
    let tgt;
    if (civ && Math.random() < 0.45) tgt = civ.center();
    else {
      tgt = this.targetPos().clone().setY(this.targetPos().y + 1);
      const lead = Math.min(1, D.intel * 0.6) * (from.distanceTo(tgt) / (a.velocidadeProjetil || 20));
      tgt.addScaledVector(flat(pl.vel), lead);
    }
    const spread = (a.perigo === 'pesado' ? 0.1 : 0.45 / Math.max(0.6, D.intel)) + (g.powers?.spreadBonus() ?? 0); // + Distorção Visual
    tgt.add(new THREE.Vector3(rand(-spread, spread), rand(-0.2, 0.25), rand(-spread, spread)));
    this.mgr.fire(from, tgt, a.velocidadeProjetil || 20, a.dano * D.dano, { atk: a, enemy: e, bloqueavel: a.bloqueavel, impacto: a.impacto, perigo: a.perigo, cor: a.perigo === 'pesado' ? 0xff9a3c : null, civ: civ && tgt === civ.center() ? civ : null });
    g.audio.play(a.perigo === 'pesado' ? 'tiroCarregado' : 'disparo');
  }

  hitPlayer(a, from) {
    const g = this.g, D = diff(g);
    const tipo = a.tipo === 'area' || a.tipo === 'onda' ? 'explosao' : a.tipo === 'disparo' ? 'disparo' : 'corpo';
    const r = g.player.damage(a.dano * D.dano, from, tipo, { atk: a, enemy: this.e, bloqueavel: a.bloqueavel, impacto: a.impacto, perigo: a.perigo });
    return r;
  }

  // ---------------- Reações ----------------
  // Projétil ou pulso vindo na direção do inimigo: pode esquivar (ou levantar a guarda).
  threat(origin, dir, kind) {
    const e = this.e, g = this.g, D = diff(g);
    if (!e.alive || e.trapped > 0 || e.stun > 0 || e.state !== 'combate' || e.boss || e.cineHeld) return;
    if (this.act && !(this.act.kind === 'atk' && this.act.phase === 'aviso' && this.act.a.perigo === 'normal')) return;
    const to = e.center().sub(origin); const along = to.dot(dir);
    if (along < 0 || along > 26) return;
    const perp = to.clone().addScaledVector(dir, -along).length();
    if (perp > 1.6) return;
    if (e.type.escudoFrontal && Math.random() < this.P.bloqueia * Math.min(1.3, D.intel)) { this.cancelAct(); this.raiseGuard(1.1); return; }
    if (this.dodgeCd > 0) return;
    if (Math.random() > this.P.esquiva * D.esquivaChance * (kind === 'pulso' ? 0.7 : 1)) return;
    this.cancelAct();
    const side = Math.random() < 0.5 ? 1 : -1;
    const sideV = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(side);
    this.act = { kind: 'esquiva', t: 0, dur: 0.32, dir: sideV, speed: 9, side };
    this.evadeT = 0.34; this.dodgeCd = rand(2.6, 4.2) / Math.max(0.6, D.intel);
    g.audio.play('esquivaInimigo');
  }
  raiseGuard(t) { this.blockT = Math.max(this.blockT, t); }
  // soldado bloqueia golpes vindos da frente
  blocks(dir, src) {
    const e = this.e;
    if (!e.type.escudoFrontal || this.blockT <= 0 || BLOCK_PROOF.has(src) || !dir) return false;
    const fwd = new THREE.Vector3(Math.sin(e.facing), 0, Math.cos(e.facing));
    if (flat(dir).normalize().dot(fwd) > -0.35) return false; // golpe pela lateral ou pelas costas
    this.guard--;
    const g = this.g;
    if (this.guard <= 0) {
      this.guard = 3; this.blockT = 0; e.stun = 1.6; this.down = 0;
      g.combat?.num(e.center().setY(e.headY + 0.3), 'Guarda quebrada!', 'critico');
      g.audio.play('quebraGuarda'); g.particles.burst(e.pos.x, e.pos.y + 1.1, e.pos.z, 26, { speed: 5, color: 0xff6b8b, size: 0.4 });
      return false;
    }
    if (e.rig.shieldGlow) e.rig.shieldGlow.color.setRGB(3, 3, 3);
    g.audio.play('bloqueioInimigo');
    g.particles.burst(e.pos.x + fwd.x * 0.6, e.pos.y + 1.1, e.pos.z + fwd.z * 0.6, 10, { speed: 4, color: 0xff6b8b, size: 0.3, life: 0.3 });
    return true;
  }
  // golpe recebido: animação de impacto e derrubada
  onHit(stun, src) {
    this.hitT = 0.25;
    if (stun >= 1.3 && !this.e.type.voa && (this.e.type.poise || 0) < 0.8) { this.down = Math.min(1.6, stun); this.getUp = 0; }
    if (AREA_SRC.has(src)) this.blockT = 0;
  }
  // aturdido por bloqueio perfeito
  stagger(t) {
    this.cancelAct();
    const e = this.e;
    e.stun = Math.max(e.stun, t * (1 - (e.type.poise || 0) * 0.6));
    this.g.combat?.num(e.center().setY(e.headY + 0.3), 'Atordoado', 'atordoado');
  }

  // ---------------- Animações ----------------
  animate(dt, speed, o = {}) {
    const e = this.e, r = e.rig;
    if (e.type.voa) {
      e.pos.y = e.type.altura + Math.sin(e.t * 2.2) * 0.25;
      r.rotors?.forEach(x => x.rotation.y += dt * 30);
      if (r.ring) r.ring.rotation.z += dt * (o.wind ? 12 : 2);
      if (r.eyeMat) r.eyeMat.color.set(e.state === 'combate' ? 0xff3d6e : e.state === 'busca' ? 0xffd23f : 0x4ff7e6).multiplyScalar(1.6 + e.flash * 3 + (o.wind || 0) * 3);
      e.root.rotation.y = e.facing;
      return;
    }
    animateCharacter(r, dt, { speed, grounded: true });
    const a = o.a, w = o.wind;
    r.body.rotation.x = 0; r.body.rotation.z = 0; r.body.position.z = 0;
    if (w !== undefined && a) {
      if (a.tipo === 'corpo') {
        if (a.perigo === 'pesado') { r.armL.rotation.x = r.armR.rotation.x = -2.9 * Math.min(1, w * 1.4); r.body.rotation.x = -0.25 * w; }
        else { r.armR.rotation.x = -2.6 * Math.min(1, w * 1.6); r.armR.rotation.z = -0.4; r.body.rotation.x = -0.18 * w; }
      } else if (a.tipo === 'investida') { r.body.position.y -= 0.18 * w; r.body.rotation.x = 0.5 * w; r.armL.rotation.x = r.armR.rotation.x = 0.6; }
      else if (a.tipo === 'onda') { r.legR.rotation.x = -1.3 * Math.min(1, w * 1.5); r.armL.rotation.z = 1.2; r.armR.rotation.z = -1.2; r.body.position.y += 0.15 * w; }
      else if (a.tipo === 'disparo') { r.armR.rotation.x = -1.55; r.armL.rotation.x = -1.45; r.armL.rotation.z = -0.5; }
      else { r.armR.rotation.x = -2.8 * w; r.body.rotation.x = -0.15 * w; }
      // arma brilha durante o aviso (cor do perigo)
      if (r.weaponMat) r.weaponMat.color.setHex(DANGER_HEX[a.perigo] === 0xffffff ? 0xffffff : DANGER_HEX[a.perigo]).multiplyScalar(1.5 + w * 2.5 + (this.cue ? Math.abs(Math.sin(e.t * 40)) * 3 : 0));
    } else if (o.recover !== undefined && a) {
      const k = 1 - Math.min(1, o.recover);
      if (a.tipo === 'corpo') { r.armR.rotation.x = -0.2 * k; r.body.rotation.x = 0.25 * k; if (a.perigo === 'pesado') r.armL.rotation.x = r.armR.rotation.x = 0.3 * k; }
      if (a.tipo === 'onda') { r.body.position.y -= 0.1 * k; }
      if (r.weaponMat && r.weaponBase) r.weaponMat.color.copy(r.weaponBase).multiplyScalar(1.6);
    } else if (o.aim) { r.armR.rotation.x = -1.55; r.armL.rotation.x = -1.45; r.armL.rotation.z = -0.5; }
    else if (o.charge) { r.body.rotation.x = 0.55; r.armL.rotation.x = r.armR.rotation.x = 0.9; }
    else if (r.weaponMat && r.weaponBase) r.weaponMat.color.copy(r.weaponBase).multiplyScalar(1.6);
    if (this.blockT > 0) { r.armL.rotation.x = -1.35; r.armL.rotation.z = -0.75; if (r.shieldGlow) r.shieldGlow.color.lerp(new THREE.Color(0xff6b8b).multiplyScalar(1.6), Math.min(1, dt * 6)); }
    if (this.hitT > 0) { r.body.rotation.x -= 0.35 * this.hitT / 0.25; r.head.rotation.x = -0.3 * this.hitT / 0.25; }
    if (r.visorMat && r.visorBase) r.visorMat.color.copy(e.state === 'combate' ? r.visorBase : e.state === 'busca' ? new THREE.Color(0xffd23f) : new THREE.Color(0x4ff7e6)).multiplyScalar(1.3 + e.flash * 3);
    if (r.scanMat) r.scanMat.color.setRGB(1, 0.6, 0.24).multiplyScalar(1.5 + Math.max(0, Math.sin(e.t * 6)) * 2 + this.trace * 2);
  }
  // pose de atordoado / derrubado (chamada no ramo de stun do inimigo)
  stunPose(dt) {
    const e = this.e, r = e.rig;
    if (e.type.voa) return;
    if (this.down > 0) {
      this.down -= dt;
      const lie = this.down > 0.55 ? 1 : Math.max(0, this.down / 0.55);
      e.root.rotation.x = -Math.PI / 2 * 0.92 * lie; e.root.rotation.z = 0;
      animateCharacter(r, dt, { speed: 0, grounded: true });
      r.armL.rotation.z = 1.2 * lie; r.armR.rotation.z = -1.2 * lie;
      if (this.down <= 0) { e.root.rotation.x = 0; this.g.particles.burst(e.pos.x, e.pos.y + 0.2, e.pos.z, 10, { speed: 2, color: 0x9a8fb0, size: 0.4 }); }
      return;
    }
    e.root.rotation.x = 0;
    animateCharacter(r, dt, { speed: 0, grounded: true });
    r.head.rotation.z = Math.sin(e.t * 6) * 0.25; r.body.rotation.z = Math.sin(e.t * 3) * 0.08;
    r.armL.rotation.z = 0.4; r.armR.rotation.z = -0.4;
  }
  updateIcons() {
    const e = this.e;
    for (const k in this.icons) {
      const s = this.icons[k]; if (!s.visible) continue;
      this.iconT = (this.iconT || 0) + 0.016;
      s.position.set(e.pos.x, e.headY + 0.95, e.pos.z);
      s.scale.setScalar(0.75 + Math.abs(Math.sin(this.iconT * 9)) * 0.25);
    }
  }
  dispose() { for (const k in this.icons) this.g.scene.remove(this.icons[k]); if (this.tele) this.tele.kill(); if (this.perch) this.perch.busy = null; }
}

// ===================== Avisos no chão (telegraphs) =====================
export class Telegraphs {
  constructor(game) {
    this.g = game; this.list = [];
    this.ringGeo = new THREE.RingGeometry(0.93, 1, 56); this.discGeo = new THREE.CircleGeometry(1, 48); this.planeGeo = new THREE.PlaneGeometry(1, 1);
    this.planeGeo.translate(0, 0.5, 0);
    this.lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]);
  }
  mat(hex, op) { return new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending }); }
  push(o) { this.list.push(o); return o; }
  circle(pos, r, perigo, dur) {
    const hex = DANGER_HEX[perigo] === 0xffffff ? 0xffd23f : DANGER_HEX[perigo];
    const ring = new THREE.Mesh(this.ringGeo, this.mat(hex, 0.9)), fill = new THREE.Mesh(this.discGeo, this.mat(hex, 0.22));
    [ring, fill].forEach(m => { m.rotation.x = -Math.PI / 2; this.g.scene.add(m); });
    const y = this.g.colliders.groundAt(pos.x, pos.z, pos.y + 3, 0.2, 0.5) + 0.07;
    const o = { t: 0, dur, objs: [ring, fill], dead: false,
      place: (p) => { ring.position.set(p.x, y, p.z); fill.position.set(p.x, y + 0.01, p.z); },
      fn: (t) => { ring.scale.setScalar(r); fill.scale.setScalar(Math.max(0.05, r * Math.min(1, t))); ring.material.opacity = 0.55 + Math.abs(Math.sin(o.t * 12)) * 0.4; },
      kill: () => { o.dead = true; } };
    o.track = (from, dir, tp) => o.place(tp);
    o.place(pos); return this.push(o);
  }
  line(from, dir, len, w, perigo, dur) {
    const hex = DANGER_HEX[perigo] === 0xffffff ? 0xffd23f : DANGER_HEX[perigo];
    const m = new THREE.Mesh(this.planeGeo, this.mat(hex, 0.3)), edge = new THREE.Mesh(this.planeGeo, this.mat(hex, 0.8));
    [m, edge].forEach(x => { x.rotation.order = 'YXZ'; this.g.scene.add(x); });
    const o = { t: 0, dur, objs: [m, edge], dead: false,
      track: (p, d) => { const ang = Math.atan2(d.x, d.z); [m, edge].forEach(x => { x.position.set(p.x, p.y + 0.08, p.z); x.rotation.set(-Math.PI / 2, ang + Math.PI, 0); }); },
      fn: (t) => { m.scale.set(w, len, 1); edge.scale.set(w * 1.05, len * Math.min(1, t), 1); m.material.opacity = 0.18 + Math.abs(Math.sin(o.t * 10)) * 0.2; },
      kill: () => { o.dead = true; } };
    o.track(from, dir); return this.push(o);
  }
  // mira laser do tiro carregado
  laser(e, perigo, dur) {
    const hex = DANGER_HEX[perigo];
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.8, toneMapped: false }));
    this.g.scene.add(ln);
    const o = { t: 0, dur, objs: [ln], dead: false,
      fn: () => {
        const from = e.rig.muzzle ? e.rig.muzzle.getWorldPosition(new THREE.Vector3()) : e.pos.clone().setY(e.pos.y + 1.4);
        const to = e.ai.targetPos().clone().setY(e.ai.targetPos().y + 1.1);
        ln.geometry.setFromPoints([from, to]); ln.material.opacity = 0.35 + Math.abs(Math.sin(o.t * 20)) * 0.6;
      },
      kill: () => { o.dead = true; ln.geometry.dispose(); } };
    return this.push(o);
  }
  // pisca o inimigo: hora de defender
  cue(e) {
    const c = e.center();
    const m = new THREE.Mesh(this.ringGeo, this.mat(0xffffff, 1));
    m.position.copy(c); this.g.scene.add(m);
    const cam = this.g.stage.camera;
    const o = { t: 0, dur: 0.28, objs: [m], dead: false, fn: (t) => { m.quaternion.copy(cam.quaternion); m.position.copy(e.center()); m.scale.setScalar(1.8 - t * 1.2); m.material.opacity = 1 - t * 0.6; }, kill: () => { o.dead = true; } };
    this.g.particles.burst(c.x, c.y + 0.3, c.z, 10, { speed: 3, color: 0xffffff, size: 0.3, life: 0.25 });
    return this.push(o);
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i]; o.t += dt;
      if (!o.dead) o.fn?.(Math.min(1, o.t / o.dur));
      if (o.dead || o.t > o.dur + 0.15) {
        o.objs.forEach(m => { this.g.scene.remove(m); m.material?.dispose?.(); });
        this.list.splice(i, 1);
      }
    }
  }
  clear() { this.list.forEach(o => o.dead = true); this.update(0); }
}

// ===================== Armadilhas do Especialista em Contenção =====================
export class Traps {
  constructor(game) { this.g = game; this.list = []; this.discGeo = new THREE.CircleGeometry(1, 40); }
  countBy(e) { return this.list.filter(t => t.owner === e).length; }
  add(modo, pos, owner, a, dir) {
    const g = this.g;
    pos.y = g.colliders.groundAt(pos.x, pos.z, pos.y + 3, 0.2, 0.5);
    const t = { modo, pos: pos.clone(), owner, a, t: 0, hp: 2, objs: [] };
    if (modo === 'lentidao') {
      t.r = 3.1; t.dur = 7;
      const mat = energyMaterial({ color: 0xffd23f, opacity: 0.7, density: 10 });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.5, 40, 1, true), mat); m.scale.set(t.r, 1, t.r); m.position.copy(pos).setY(pos.y + 0.25);
      const d = new THREE.Mesh(this.discGeo, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false }));
      d.rotation.x = -Math.PI / 2; d.scale.setScalar(t.r); d.position.copy(pos).setY(pos.y + 0.05);
      t.objs.push(m, d); t.mat = mat;
    } else if (modo === 'grade') {
      t.dur = 6.5; t.w = 6.5; t.h = 2.6;
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
      const ang = Math.atan2(perp.x, perp.z);
      const mat = energyMaterial({ color: 0xffd23f, opacity: 0.9, density: 22 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, t.h, t.w), mat); m.position.copy(pos).setY(pos.y + t.h / 2); m.rotation.y = ang;
      t.objs.push(m); t.mat = mat;
      [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, t.h + 0.2, 8), new THREE.MeshBasicMaterial({ color: 0x3a3520 })); p.position.copy(pos).addScaledVector(perp, s * t.w / 2).setY(pos.y + t.h / 2); t.objs.push(p); });
      // colisor: caixas pequenas ao longo da grade (aproxima a rotação)
      t.boxes = [];
      for (let k = -3; k <= 3; k++) { const c = pos.clone().addScaledVector(perp, k * (t.w / 7)); t.boxes.push(g.colliders.add(c.x - 0.45, pos.y, c.z - 0.45, c.x + 0.45, pos.y + t.h, c.z + 0.45, 'grade')); }
      g.audio.play('grade');
    } else {
      t.dur = 14; t.armed = 0.6;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.14, 14), new THREE.MeshToonMaterial({ color: 0x2f2c1e }));
      m.position.copy(pos).setY(pos.y + 0.07);
      const lm = new THREE.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false });
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), lm); l.position.copy(pos).setY(pos.y + 0.18);
      t.objs.push(m, l); t.light = lm;
    }
    t.objs.forEach(o => g.scene.add(o));
    g.particles.burst(pos.x, pos.y + 0.3, pos.z, 16, { speed: 3, color: 0xffd23f, size: 0.35, life: 0.4 });
    g.audio.play('armadilha');
    this.list.push(t);
    return t;
  }
  remove(i, burst = true) {
    const t = this.list[i], g = this.g;
    if (burst) g.particles.burst(t.pos.x, t.pos.y + 0.5, t.pos.z, 20, { speed: 4, color: 0xffd23f, size: 0.35, life: 0.45 });
    t.objs.forEach(o => { g.scene.remove(o); o.geometry !== this.discGeo && o.geometry?.dispose(); });
    t.mat?.disposeEnergy?.();
    t.boxes?.forEach(b => g.colliders.remove(b));
    this.list.splice(i, 1);
  }
  // poderes da Violeta destroem armadilhas
  destroyWhere(pred) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const t = this.list[i];
      if (pred(t.pos.clone().setY(t.pos.y + 1))) { if (--t.hp <= 0 || t.modo !== 'grade') { this.remove(i); this.g.combat?.num(t.pos.clone().setY(t.pos.y + 1.5), 'Armadilha destruída', 'resiste'); } else if (t.mat) t.mat.uniforms.uHit.value = 1; }
    }
  }
  update(dt) {
    const g = this.g, pl = g.player;
    pl.slowMult = 1;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const t = this.list[i]; t.t += dt;
      const left = t.dur - t.t;
      if (t.mat) { t.mat.uniforms.uHit.value = Math.max(0, t.mat.uniforms.uHit.value - dt * 3); t.mat.uniforms.uFade.value = left < 1.2 ? (Math.sin(t.t * 22) > 0 ? 1 : 0.4) : 1; }
      if (t.modo === 'lentidao') {
        t.objs[0].rotation.y += dt * 0.6;
        if (h2(pl.pos, t.pos) < t.r && pl.pos.y - t.pos.y < 1.5) {
          pl.slowMult = Math.min(pl.slowMult, 0.45); pl.vigor = Math.max(0, pl.vigor - 10 * dt);
          if (Math.random() < 0.3) g.particles.spawn(pl.pos.x, pl.pos.y + 0.3, pl.pos.z, { vy: 1, life: 0.5, size: 0.3, color: 0xffd23f });
          if (!g.combat?.slowWarned) { g.combat && (g.combat.slowWarned = true); g.ui.toast('Campo de lentidão! Saia dele ou destrua com o Campo de Força.', 'ruim'); }
        }
      } else if (t.modo === 'mina') {
        t.armed -= dt;
        t.light.color.setHex(t.armed > 0 ? 0x666666 : (Math.sin(t.t * 10) > 0 ? 0xffd23f : 0xff3d6e));
        if (t.armed <= 0 && h2(pl.pos, t.pos) < 1.5 && Math.abs(pl.pos.y - t.pos.y) < 1.2) {
          g.audio.play('choque'); g.fx.shockwave(t.pos.clone().setY(t.pos.y + 0.5), 2.2, 0xffd23f, 0.35);
          const r = pl.damage(t.a.dano * diff(g).dano, t.pos.clone(), 'explosao', { atk: t.a, enemy: t.owner, bloqueavel: false, perigo: 'normal' });
          if (r === 'dano') pl.stagger = Math.max(pl.stagger || 0, 0.6);
          this.remove(i); continue;
        }
      }
      if (t.t >= t.dur) this.remove(i);
    }
  }
  clear() { while (this.list.length) this.remove(0, false); }
}
