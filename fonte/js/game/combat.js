// Atualização 4: combate avançado do lado da Violeta.
// Esquivas, estabilidade do escudo (bloqueio perfeito, consecutivos, sobrecarga e ruptura), contra-ataque,
// combos entre poderes, barra de Sincronia, finalizações cinematográficas, câmera lenta, números de dano e HUD de chefe.
import { clampRegiao } from '../world/limites.js';
import { THREE, clamp, rand, damp } from '../core/util.js';
import { energyMaterial, tint } from '../core/fx.js';
import { DODGE, SHIELD, SYNC, COMBO_BY_ID, FINISHERS } from '../data/combat.js';
import { diff } from './ai.js';

const $ = (s) => document.getElementById(s);
const flat = (v) => new THREE.Vector3(v.x, 0, v.z);
const h2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const VIOLET = 0xa66bff, LILAC = 0xd2b4ff, GOLD = 0xffd58a;
const ATTACK_SRC = new Set(['pulso', 'disparo', 'campo', 'explosao', 'arremesso', 'impulso', 'salto', 'contra', 'emboscada', 'infiltracao', 'investida_aerea', 'reflexao', 'barreira']);

export class Combat {
  constructor(game) {
    this.g = game;
    this.hitStopT = 0; this.slowT = 0; this.slowScale = 1;
    this.sync = 0; this.counterT = 0; this.counterTarget = null;
    this.stability = SHIELD.estabilidade; this.stabDelay = 0; this.consecutive = 0; this.lastBlockT = -9; this.wobble = 0;
    this.weakT = 0; this.dodgeCd = 0; this.postDodgeT = 0; this.postDodgeUsed = false; this.lastDashEnd = -9; this.wasDashing = false;
    this.footprints = []; this.lastFoot = null; this.fpMeshes = [];
    this.numbers = []; this.comboStamp = {}; this.seq = null; this.dive = null; this.fin = null;
    this.lastHurtT = -9; this.overloadWarned = false; this.invisSince = 0;
    const layer = $('dmg-layer');
    this.layer = layer;
    this.pool = [];
    if (layer) for (let i = 0; i < 32; i++) { const s = document.createElement('span'); s.className = 'dmg'; s.hidden = true; layer.appendChild(s); this.pool.push(s); }
    // pegadas de energia (só aparecem quando um Caçador as encontra)
    const fpGeo = new THREE.CircleGeometry(0.22, 12);
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(fpGeo, new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false; game.scene.add(m); this.fpMeshes.push(m);
    }
  }
  get D() { return diff(this.g); }
  get timeScale() { return this.hitStopT > 0 ? 0.06 : this.slowT > 0 ? this.slowScale : 1; }
  hitStop(t) { this.hitStopT = Math.max(this.hitStopT, t); }
  slowMo(t, scale = 0.4) { this.slowT = Math.max(this.slowT, t); this.slowScale = Math.min(this.slowT > 0 ? this.slowScale : 1, scale); }
  get stabMax() { return SHIELD.estabilidade * (this.weakT > 0 ? 0.5 : 1) * (this.g.powers?.stabMult() ?? 1); }
  tal(id) { return this.g.abilities.tal(id); }

  playerVulnerable() {
    const g = this.g, pl = g.player, st = g.state.player;
    return (pl.stagger > 0) || (pl.slowMult < 0.9) || (pl.cast > 0.2) || st.energia < 12 || (g.time - this.lastHurtT < 0.8) || (this.g.abilities.cd.escudo > 0.5 && this.stability < 40);
  }

  // ======================= Quadro =======================
  update(dt) {
    const g = this.g, pl = g.player, ab = g.abilities, inp = g.input;
    this.hitStopT = Math.max(0, this.hitStopT - dt);
    this.slowT = Math.max(0, this.slowT - dt); if (this.slowT <= 0) this.slowScale = 1;
    const sdt = dt * this.timeScale;
    this.counterT = Math.max(0, this.counterT - sdt);
    this.postDodgeT = Math.max(0, this.postDodgeT - sdt);
    this.dodgeCd = Math.max(0, this.dodgeCd - sdt);
    this.weakT = Math.max(0, this.weakT - sdt);
    this.wobble = Math.max(0, this.wobble - sdt * 3);
    pl.stagger = Math.max(0, (pl.stagger || 0) - sdt);
    // fim do impulso (para o combo Cometa)
    if (this.wasDashing && pl.dashT <= 0) this.lastDashEnd = g.time;
    this.wasDashing = pl.dashT > 0;
    if (ab.invisible) { if (!this.invisSince) this.invisSince = g.time; } else this.invisSince = 0;

    // esquiva (B)
    if (g.controlsEnabled && pl.canAct() && (inp.hit('KeyB') || inp.virtual.has('Dodge'))) { inp.virtual.delete('Dodge'); this.tryDodge(); }

    // estabilidade do escudo
    this.stabDelay = Math.max(0, this.stabDelay - sdt);
    if (this.stabDelay <= 0) this.stability = Math.min(this.stabMax, this.stability + SHIELD.regen * (this.weakT > 0 ? 0.5 : 1) * (g.powers?.stabRegen() ?? 1) * sdt);
    this.stability = Math.min(this.stability, this.stabMax);
    this.shieldVisual(sdt);

    this.updateFootprints(sdt);
    this.updateSeq(sdt);
    this.updateDive(sdt);
    this.updateFinisher(sdt);
    this.updateNumbers(dt);
    this.updateHud(dt);
  }

  // ======================= Esquiva =======================
  tryDodge() {
    const g = this.g, pl = g.player, inp = g.input, cam = g.camRig;
    if (this.dodgeCd > 0 || pl.dodge || this.fin || this.seq) return;
    if (pl.vigor < DODGE.folego * (this.tal('esquivas_especiais') ? 0.7 : 1)) { g.audio.play('semEnergia'); g.ui.flashEnergy?.(); return; }
    let mx = 0, mz = 0;
    if (inp.down('KeyW', 'ArrowUp')) mz += 1; if (inp.down('KeyS', 'ArrowDown')) mz -= 1;
    if (inp.down('KeyA')) mx -= 1; if (inp.down('KeyD')) mx += 1;
    if (g.touch?.move) { mx += g.touch.move.x; mz += g.touch.move.y; }
    let kind = 'tras';
    if (Math.abs(mx) > 0.3 && Math.abs(mx) >= Math.abs(mz)) kind = mx > 0 ? 'direita' : 'esquerda';
    else if (mz > 0.3) kind = 'frente';
    else if (mz < -0.3) kind = 'tras';
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const dir = new THREE.Vector3();
    if (kind === 'frente') dir.set(fx, 0, fz); else if (kind === 'tras') dir.set(-fx, 0, -fz);
    else if (kind === 'direita') dir.set(rx, 0, rz); else dir.set(-rx, 0, -rz);
    if (kind !== 'frente') pl.rot = Math.atan2(fx, fz); // continua de frente para a luta
    if (g.abilities.shieldUp) g.abilities.lowerShield();
    pl.dodge = { t: 0, dur: DODGE.duracao, dir: dir.normalize(), kind, speed: DODGE.distancia / DODGE.duracao, perfect: false, from: pl.pos.clone() };
    pl.invuln = Math.max(pl.invuln, DODGE.invuln);
    pl.vigor -= DODGE.folego * (this.tal('esquivas_especiais') ? 0.7 : 1); // Esquivas especiais this.dodgeCd = DODGE.recarga + DODGE.duracao;
    g.audio.play('esquiva');
    g.particles.burst(pl.pos.x, pl.pos.y + 0.9, pl.pos.z, 10, { speed: 2, color: LILAC, size: 0.35, life: 0.35 });
    g.fx.groundRing(pl.pos, 1, LILAC, 0.3);
  }
  onDodgeEnd() { this.postDodgeT = DODGE.janelaCombo; this.postDodgeUsed = false; }

  // golpe que acertaria, mas a Violeta estava imune (esquiva, impulso...)
  onAvoided(info) {
    const g = this.g, pl = g.player;
    if (!pl.dodge || pl.dodge.perfect || !info?.enemy) return;
    if (pl.dodge.t > DODGE.janelaPerfeita * (this.tal('esquivas_especiais') ? 1.5 : 1)) return;
    pl.dodge.perfect = true;
    if (this.tal('esquivas_especiais') >= 2 && pl.dodge.from) g.powers?.addAfterimage(pl.dodge.from); // imagem que explode
    this.slowMo(0.55, 0.3);
    this.gainSync(SYNC.ganho.esquivaPerfeita);
    this.postDodgeT = DODGE.janelaCombo + 0.5; this.postDodgeUsed = false;
    g.audio.play('esquivaPerfeita');
    this.num(pl.pos.clone().setY(pl.pos.y + 2.2), 'Esquiva perfeita!', 'esquiva');
    g.particles.ring(pl.pos.x, pl.pos.y + 0.8, pl.pos.z, 2, 30, { color: 0x9ff3ff, speed: 4, life: 0.5 });
  }

  // ======================= Escudo =======================
  // Chamado quando o Escudo segura um golpe (game/player.js). Devolve 'perfeito', 'escudo' ou 'quebrou'.
  onBlock(info, from, amount) {
    const g = this.g, ab = g.abilities, pl = g.player, st = g.state.player;
    const now = g.time, D = this.D;
    const impacto = info?.impacto ?? 12;
    const perfect = now - (ab.shieldRaisedAt ?? -9) <= D.janelaPerfeita;
    this.wobble = 1;
    if (perfect) {
      st.energia = Math.min(st.energiaMax, st.energia + SHIELD.reembolsoPerfeito);
      this.stability = Math.min(this.stabMax, this.stability + 15);
      this.consecutive = 0;
      ab.shieldMat.uniforms.uHit.value = 1.6;
      g.audio.play('bloqueioPerfeito'); this.hitStop(0.08); this.slowMo(0.4, 0.4);
      this.gainSync(SYNC.ganho.perfeito);
      this.num(pl.pos.clone().setY(pl.pos.y + 2.3), 'Bloqueio perfeito!', 'perfeito');
      const fwd = new THREE.Vector3(Math.sin(pl.rot), 0, Math.cos(pl.rot));
      const hp = pl.pos.clone().addScaledVector(fwd, 1.3).setY(pl.pos.y + 1.1);
      g.particles.burst(hp.x, hp.y, hp.z, 30, { speed: 7, color: GOLD, size: 0.45, life: 0.45 });
      // Contra-ataque defensivo: o impacto vira uma onda de repulsão
      this.repulse();
      this.counterT = SHIELD.janelaContra + (this.tal('contra_aprimorado') ? 0.6 : 0); this.counterTarget = info?.enemy || null;
      if (info?.enemy?.alive) { if (info.enemy.boss) info.enemy.boss.stagger(1.2); else info.enemy.ai?.stagger(1.4); }
      g.ui.hint?.('Contra-ataque! Aperte F agora.');
      g.missions.notify('bloqueioPerfeito'); // Atualização 7: desafio de bloqueios
      return 'perfeito';
    }
    this.consecutive = now - this.lastBlockT < SHIELD.janelaConsecutivo ? this.consecutive + 1 : 0;
    this.lastBlockT = now;
    const cost = (SHIELD.custoBloqueio * (1 + SHIELD.multConsecutivo * this.consecutive) + impacto * 0.06) * (this.weakT > 0 ? 1.5 : 1);
    if (!g.infiniteEnergy) st.energia = Math.max(0, st.energia - cost);
    this.stability -= impacto * (1 + 0.12 * this.consecutive) * (this.weakT > 0 ? 1.5 : 1);
    this.stabDelay = SHIELD.atrasoRegen;
    if (impacto >= 40) { g.camRig.shake(0.25); g.audio.play('impactoPesado'); }
    if (this.stability <= 0 || st.energia <= 0) { this.breakShield(); return 'quebrou'; }
    if (this.stability < this.stabMax * SHIELD.sobrecarga && !this.overloadWarned) { this.overloadWarned = true; g.audio.play('sobrecarga'); this.num(pl.pos.clone().setY(pl.pos.y + 2.2), 'Escudo sobrecarregado', 'interrompido'); }
    return 'escudo';
  }
  breakShield() {
    const g = this.g, ab = g.abilities, pl = g.player;
    const rq = SHIELD.quebraRecarga * [1, 0.85, 0.7][this.tal('recomposicao')]; // Recomposição
    ab.lowerShield(); ab.cd.escudo = rq;
    this.stability = this.stabMax * 0.35; this.stabDelay = rq; this.overloadWarned = false;
    pl.stagger = Math.max(pl.stagger || 0, SHIELD.atordoaQuebra);
    const c = pl.pos.clone().setY(pl.pos.y + 1.1);
    g.particles.burst(c.x, c.y, c.z, 50, { speed: 7, color: LILAC, size: 0.45, life: 0.6, grav: 6 });
    g.fx.shockwave(c, 1.8, 0xff6b8b, 0.35);
    g.audio.play('quebraEscudo'); g.camRig.shake(0.35);
    this.num(pl.pos.clone().setY(pl.pos.y + 2.3), 'Escudo rompido!', 'quebra');
    g.ui.toast?.('Seu escudo rompeu! Espere a recarga ou esquive (B).', 'ruim');
  }
  // Pulso disruptor do chefe: campos de força ficam mais fracos por alguns segundos
  weaken(t) {
    const g = this.g;
    this.weakT = Math.max(this.weakT, t);
    this.stability = Math.min(this.stability, this.stabMax);
    g.ui.toast?.('Campos de força enfraquecidos! O escudo aguenta menos por alguns segundos.', 'ruim');
    if (!g.infiniteEnergy) g.state.player.energia = Math.max(0, g.state.player.energia - 15);
  }
  shieldVisual(dt) {
    const g = this.g, ab = g.abilities;
    const crack = clamp(1 - this.stability / SHIELD.estabilidade, 0, 1);
    const low = this.stability < this.stabMax * SHIELD.sobrecarga;
    if (this.stability > this.stabMax * 0.6) this.overloadWarned = false;
    for (const m of [ab.shieldMat, ab.shieldMat2]) {
      if (!m) continue;
      m.uniforms.uCrack.value = crack;
      m.uniforms.uColor.value.setHex(this.weakT > 0 ? 0x6fe0ff : tint(VIOLET));
      if (low && ab.shieldUp) m.uniforms.uFade.value = 0.55 + Math.abs(Math.sin(g.time * 23)) * 0.45; else m.uniforms.uFade.value = 1;
    }
    if (ab.shieldUp) {
      // pequenas deformações do campo ao receber impacto
      const w = this.wobble, s = ab.shield.scale.x;
      if (w > 0) ab.shield.scale.set(s * (1 + Math.sin(g.time * 47) * 0.07 * w), s * (1 - Math.sin(g.time * 47) * 0.05 * w), s);
      if (low && Math.random() < 0.5) { const p = ab.shield.position; g.particles.spawn(p.x + rand(-0.8, 0.8), p.y + rand(-0.6, 0.8), p.z + rand(-0.8, 0.8), { vy: rand(-1, 2), life: 0.3, size: 0.25, color: Math.random() < 0.5 ? 0xff6b8b : 0xffffff }); }
    }
  }
  // onda de repulsão (bloqueio perfeito)
  repulse() {
    const g = this.g, pl = g.player, c = pl.pos.clone().setY(pl.pos.y + 1);
    const rs = g.powers?.resonance() ?? { r: 4.5, dano: 9, stun: 0.9, lv: 0 }, R = rs.r; // Atualização 7: Ressonância
    g.fx.shockwave(c, R, GOLD, 0.45); g.fx.groundRing(pl.pos, R, GOLD, 0.5);
    if (rs.lv) { g.fx.shockwave(c, R * 0.6, 0xffffff, 0.3); g.particles.burst(c.x, c.y, c.z, 30 * rs.lv, { speed: 9, color: GOLD, size: 0.4, life: 0.5 }); }
    g.particles.ring(c.x, pl.pos.y + 0.3, c.z, R, 40, { color: GOLD, speed: R * 2.2, life: 0.45 });
    g.audio.play('campo');
    let n = 0;
    for (const e of g.enemies.alive()) {
      const to = e.center().sub(c); const d = to.length();
      if (d > R + 0.3) continue;
      e.damage(rs.dano, flat(to).normalize(), rs.stun, 11, 'contra_onda'); n++;
    }
    if (rs.lv >= 2) { const st = g.state.player; st.energia = Math.min(st.energiaMax, st.energia + 15); g.abilities.cd.repulsao = 0; }
    this.combo('contra_defensivo');
  }

  // ======================= Danos na Violeta =======================
  onPlayerHurt(amount, info) {
    this.lastHurtT = this.g.time;
    this.sync = Math.max(0, this.sync - SYNC.perdaDano);
    if (this.fin || this.seq) return;
    const pl = this.g.player;
    if (info?.perigo === 'pesado' || info?.perigo === 'imbloqueavel') pl.stagger = Math.max(pl.stagger || 0, 0.35);
  }

  // ======================= Golpes da Violeta =======================
  // Modifica o dano de qualquer golpe da Violeta num inimigo (game/enemies.js -> damage).
  modifyHit(e, amount, src, dir, stun, knock) {
    const g = this.g, T = e.type;
    let mult = 1, crit = false, tag = null;
    if (e.boss) {
      if (e.boss.invul > 0 || !e.boss.introDone) return { amount: 0, immune: true, stun: 0, knock: 0 };
      const B = e.boss.def;
      if (B.imune.includes(src)) return { amount: 0, immune: true, stun: 0, knock: 0 };
      mult *= B.resistencias[src] ?? 1;
      if (e.boss.overheat > 0) { mult *= B.vulneravel.sobrecarga; tag = 'Sobreaquecido'; }
      if (src === 'contra') mult *= B.vulneravel.contra;
      stun = 0; knock *= 0.12;
      if (mult < 0.9) tag = 'Resistente';
    }
    if (e.ai?.blocks(dir, src)) return { amount: amount * 0.15, blocked: true, stun: 0.1, knock: knock * 0.3 };
    const fwd = new THREE.Vector3(Math.sin(e.facing), 0, Math.cos(e.facing));
    mult *= g.powers?.heavyMult(e) ?? 1; // Atualização 7: Quebra-armaduras
    if (dir && !['campo', 'explosao', 'grupo', 'contra_onda', 'onda'].includes(src) && flat(dir).normalize().dot(fwd) > 0.55 && e.state === 'combate') { mult *= 1.5; crit = true; tag = tag || 'Pelas costas'; }
    if (e.stun > 0.2 && e.trapped <= 0) mult *= 1.2;
    if (this.postDodgeT > 0 && !this.postDodgeUsed && ATTACK_SRC.has(src)) { mult *= 1.6; crit = true; stun = Math.max(stun, 1.3); this.postDodgeUsed = true; this.combo('contragolpe'); }
    if (src === 'campo' && g.time - this.lastDashEnd < 0.6) { mult *= 1.5; knock *= 1.6; this.combo('cometa', () => { const p = g.player; g.fx.shockwave(p.pos.clone().addScaledVector(p.forward(), 2).setY(p.pos.y + 1), 5, LILAC, 0.4); }); }
    if (src === 'arremesso' && this.nearBarrier(e.pos)) { mult *= 2; stun = Math.max(stun, 2.2); this.combo('muralha'); }
    if (['contra', 'emboscada', 'infiltracao', 'investida_aerea'].includes(src)) crit = true;
    if (!crit && (src === 'pulso' || src === 'disparo') && Math.random() < 0.07) { crit = true; mult *= 1.5; }
    return { amount: amount * mult, crit, stun, knock, tag };
  }
  nearBarrier(p) { return this.g.abilities.barriers.some(b => { const l = this.g.abilities.toBarrierLocal(b, p); return Math.abs(l.x) < b.w / 2 + 1.5 && Math.abs(l.z) < 2.2; }); }
  // depois do dano aplicado
  onEnemyHit(e, amount, mod, src) {
    const c = e.center().setY(e.headY + 0.15);
    if (mod?.immune) { this.num(c, 'Imune', 'resiste'); return; }
    if (mod?.blocked) { this.num(c, 'Bloqueou', 'bloqueado'); return; }
    const kind = mod?.crit ? 'critico' : amount >= 30 ? 'forte' : 'dano';
    this.num(c, Math.max(1, Math.round(amount)), kind, amount, mod?.tag);
    if (src !== 'finalizacao' && !this.fin) this.gainSync(SYNC.ganho.golpe + (mod?.crit ? SYNC.ganho.critico : 0));
    if (mod?.crit && amount > 25) this.hitStop(0.05);
  }
  // Prisão energética: inimigo preso acertado por outro poder explode a esfera nos vizinhos
  detonatePrison(e) {
    const g = this.g, c = e.center();
    const others = g.enemies.alive().filter(o => o !== e && o.center().distanceTo(c) < 5.5);
    if (!others.length) return false;
    e.release();
    g.fx.shockwave(c, 5, VIOLET, 0.55); g.fx.shockwave(c, 3, 0xffffff, 0.3);
    g.particles.burst(c.x, c.y, c.z, 60, { speed: 9, color: LILAC, size: 0.5, life: 0.6 });
    g.audio.play('explosao'); g.camRig.shake(0.3); this.hitStop(0.07);
    for (const o of others) o.damage(30, flat(o.center().sub(c)).normalize(), 1.4, 11, 'prisao_energetica');
    e.stun = 1.5;
    this.combo('prisao_energetica');
    return true;
  }

  combo(id, extra) {
    const g = this.g, last = this.comboStamp[id] || -9;
    if (g.time - last < 0.35) return;
    this.comboStamp[id] = g.time;
    extra?.();
    const c = COMBO_BY_ID[id]; if (!c) return;
    g.ui.comboName?.(c.nome, c.bonus);
    g.audio.play('combo');
    this.gainSync(SYNC.ganho.combo);
    g.state.estatisticas.combos = (g.state.estatisticas.combos || 0) + 1;
    g.missions.notify('combo', { id });
    g.evolution?.comboXP(); // Atualização 7: XP por combos (no máximo a cada 4 s)
  }
  gainSync(v) {
    const was = this.sync >= SYNC.max;
    this.sync = Math.min(SYNC.max, this.sync + v);
    if (!was && this.sync >= SYNC.max) { this.g.audio.play('sincronia'); this.g.ui.hint?.('Sincronia cheia! Aperte E perto de um inimigo enfraquecido para uma finalização.'); }
  }

  // ======================= Contra-ataque =======================
  tryCounter() {
    const g = this.g, pl = g.player;
    if (this.counterT <= 0) return false;
    let t = this.counterTarget;
    if (!t || !t.alive || t.pos.distanceTo(pl.pos) > 8) {
      t = null; let bd = 6;
      for (const e of g.enemies.alive()) { const d = e.pos.distanceTo(pl.pos); if (d < bd) { bd = d; t = e; } }
    }
    if (!t) return false;
    this.counterT = 0; this.counterTarget = null;
    const extra = this.tal('contra_aprimorado') >= 2 ? g.enemies.alive().filter(o => o !== t && !o.boss && o.pos.distanceTo(t.pos) < 6).slice(0, 2) : [];
    this.seq = { kind: 'contra', targets: [t, ...extra], i: 0, t: 0, step: 0.2, from: pl.pos.clone() };
    g.abilities.used('pulso');
    g.audio.play('contra');
    return true;
  }

  // ======================= Emboscadas (Impacto invisível / Infiltração) =======================
  tryAmbush() {
    const g = this.g, pl = g.player, ab = g.abilities;
    if (!ab.invisible || !this.invisSince || g.time - this.invisSince < (this.tal('golpe_sombras') ? 0.2 : 0.5)) return false;
    const near = g.enemies.alive().filter(e => !e.boss && e.trapped <= 0 && e.pos.distanceTo(pl.pos) < 7.5).sort((a, b) => a.pos.distanceTo(pl.pos) - b.pos.distanceTo(pl.pos));
    if (!near.length || near[0].pos.distanceTo(pl.pos) > 4.8) return false;
    const st = g.state.player;
    if (near.length >= 2) {
      const cost = 22;
      if (st.energia < cost && !g.infiniteEnergy) return false;
      if (!g.infiniteEnergy) st.energia -= cost;
      this.seq = { kind: 'infiltracao', targets: near.slice(0, 5), i: 0, t: 0, step: 0.24, from: pl.pos.clone() };
      g.abilities.used('pulso');
      this.slowMo(0.3 + near.length * 0.24, 0.55);
      this.combo('infiltracao');
      return true;
    }
    const cost = 14;
    if (st.energia < cost && !g.infiniteEnergy) return false;
    if (!g.infiniteEnergy) st.energia -= cost;
    this.seq = { kind: 'emboscada', targets: [near[0]], i: 0, t: 0, step: 0.3, from: pl.pos.clone() };
    g.abilities.used('pulso');
    this.combo('impacto_invisivel');
    return true;
  }
  // Sequências de golpes rápidos (contra-ataque, emboscada, infiltração e finalização Sombra)
  updateSeq(dt) {
    const s = this.seq; if (!s) return;
    const g = this.g, pl = g.player;
    s.t += dt;
    pl.invuln = Math.max(pl.invuln, 0.3);
    const tgt = s.targets[s.i];
    if (!tgt || s.t >= s.step) {
      if (tgt) this.seqStrike(s, tgt);
      s.i++; s.t = 0;
      if (s.i >= s.targets.length) { this.endSeq(s); return; }
    }
    const nt = s.targets[s.i];
    if (!nt || !nt.alive) return;
    // desliza até as costas do alvo (rastro de energia)
    const fwd = new THREE.Vector3(Math.sin(nt.facing), 0, Math.cos(nt.facing));
    const want = nt.pos.clone().addScaledVector(s.kind === 'contra' ? flat(pl.pos.clone().sub(nt.pos)).normalize().negate().multiplyScalar(-1) : fwd, s.kind === 'contra' ? 1.2 : -1.15);
    want.y = pl.pos.y;
    const k = Math.min(1, s.t / (s.step * 0.6));
    pl.pos.lerp(want, k * 0.6);
    g.colliders.pushOut(pl.pos, 0.38, 1.7, 0.5);
    pl.vel.set(0, Math.min(0, pl.vel.y), 0);
    const f = flat(nt.pos.clone().sub(pl.pos)); pl.rot = Math.atan2(f.x, f.z);
    g.abilities.setPose('lancar', 0.2); pl.cast = 0.2;
    g.particles.spawn(pl.pos.x, pl.pos.y + 1, pl.pos.z, { life: 0.35, size: 0.7, color: s.kind === 'infiltracao' || s.kind === 'sombra' ? 0xc9a2ff : LILAC });
  }
  seqStrike(s, e) {
    const g = this.g, pl = g.player;
    if (!e.alive) return;
    const dir = flat(e.pos.clone().sub(pl.pos)).normalize();
    const c = e.center();
    let base = { contra: 36, emboscada: 46, infiltracao: 26, sombra: 30 }[s.kind] + g.state.player.nivel * 1.2;
    // Atualização 7: Contra-ataques aprimorados e Ataques surpresa
    if (s.kind === 'contra' && this.tal('contra_aprimorado')) base *= 1.4;
    if (s.kind === 'emboscada' || s.kind === 'infiltracao') base *= [1, 1.35, 1.7][this.tal('golpe_sombras')];
    if (s.kind === 'emboscada' && this.tal('golpe_sombras') >= 2) { e._noHelpUntil = g.time + 5; }
    const src = s.kind === 'sombra' ? 'finalizacao' : s.kind;
    if (s.kind === 'emboscada' || s.kind === 'infiltracao') { if (s.i === 0 || s.kind === 'emboscada') g.abilities.setInvisible(false); }
    e.damage(s.kind === 'sombra' ? (s.final === s.i ? 9999 : base) : base * (s.kind === 'emboscada' ? 2.5 / 1.5 : 1), dir, s.kind === 'contra' ? 2.2 : (s.kind === 'emboscada' && this.tal('golpe_sombras') >= 2) ? 3 : 1.6, s.kind === 'emboscada' ? 13 : 9, src);
    g.fx.shockwave(c, s.kind === 'emboscada' ? 2.6 : 1.6, s.kind === 'contra' ? GOLD : VIOLET, 0.35);
    g.particles.burst(c.x, c.y, c.z, 24, { speed: 7, color: s.kind === 'contra' ? GOLD : LILAC, size: 0.4, life: 0.4 });
    g.audio.play(s.kind === 'contra' ? 'contra' : 'golpe'); this.hitStop(s.kind === 'emboscada' ? 0.1 : 0.05); g.camRig.shake(0.2);
    g.abilities.setPose('lancar', 0.25);
  }
  endSeq(s) {
    const g = this.g, pl = g.player;
    this.seq = null; pl.invuln = Math.max(pl.invuln, 0.35);
    this.safePlayer();
    if (s.kind === 'sombra') this.endFinisher();
  }
  safePlayer() {
    const g = this.g, p = g.player.pos;
    g.colliders.pushOut(p, 0.38, 1.7, 0.5);
    const gy = g.colliders.groundAt(p.x, p.z, p.y + 1, 0.38, 0.5);
    if (p.y < gy) p.y = gy;
    clampRegiao(p); // Atualização 9: no Centro e no parque, não puxa mais a Violeta de volta para a vila
  }

  // ======================= Investida aérea =======================
  tryDive(force = false) {
    const g = this.g, pl = g.player;
    if (pl.grounded || this.dive || this.seq || this.fin) return false;
    const gy = g.colliders.groundAt(pl.pos.x, pl.pos.z, pl.pos.y, 0.38, 0.5);
    if (pl.pos.y - gy < 1.2) return false;
    let tgt = null, bd = 10;
    for (const e of g.enemies.alive()) { const d = h2(e.pos, pl.pos); if (d < bd && e.pos.y < pl.pos.y) { bd = d; tgt = e; } }
    if (!tgt && !force) return false;
    const st = g.state.player;
    const diveCost = this.tal('ataques_aereos') >= 2 ? 0 : 12; // Ataques aéreos 2
    if (st.energia < diveCost && !g.infiniteEnergy) { g.audio.play('semEnergia'); return false; }
    if (!g.infiniteEnergy) st.energia -= diveCost;
    const dir = tgt ? flat(tgt.pos.clone().sub(pl.pos)) : pl.forward().multiplyScalar(3);
    const dist = dir.length(); dir.normalize();
    this.dive = { dir, speed: Math.min(16, dist * 2.2 + 2), t: 0 };
    g.abilities.sphereJump = false; g.abilities.sphereMesh.visible = false;
    pl.vel.set(dir.x * this.dive.speed, -24, dir.z * this.dive.speed);
    pl.invuln = Math.max(pl.invuln, 0.6);
    g.audio.play('mergulho');
    g.abilities.used('salto');
    return true;
  }
  updateDive(dt) {
    const d = this.dive; if (!d) return;
    const g = this.g, pl = g.player;
    d.t += dt;
    pl.vel.x = d.dir.x * d.speed; pl.vel.z = d.dir.z * d.speed; pl.vel.y = Math.min(pl.vel.y, -24);
    pl.invuln = Math.max(pl.invuln, 0.15);
    g.particles.spawn(pl.pos.x, pl.pos.y + 1, pl.pos.z, { vy: 3, life: 0.4, size: 0.8, color: LILAC });
    if (pl.grounded || d.t > 1.5) {
      this.dive = null;
      const aa = this.tal('ataques_aereos'), c = pl.pos.clone().setY(pl.pos.y + 0.6), R = aa ? 6 : 4.8;
      g.fx.shockwave(c, R, VIOLET, 0.5); g.fx.shockwave(c, R * 0.6, 0xffffff, 0.3); g.fx.groundRing(pl.pos, R, LILAC, 0.6);
      g.particles.ring(c.x, pl.pos.y + 0.2, c.z, R, 60, { color: LILAC, speed: R * 2.4, life: 0.5 });
      g.audio.play('impactoPesado'); g.audio.play('campo'); g.camRig.shake(0.45); this.hitStop(0.09);
      let n = 0;
      for (const e of g.enemies.alive()) { const to = e.center().sub(c); if (to.length() < R + 0.6) { e.damage((34 + g.state.player.nivel) * (aa ? 1.4 : 1), flat(to).normalize(), aa >= 2 ? 2 : 1.5, 9, 'investida_aerea'); n++; } }
      g.props?.hitRadius?.(c, R);
      g.enemies.destroyProjectiles((p) => p.distanceTo(c) < R);
      if (n) this.combo('investida_aerea');
      g.abilities.noise(pl.pos, 10);
    }
  }

  // ======================= Finalizações =======================
  finisherOption() {
    const g = this.g, pl = g.player;
    if (this.sync < SYNC.max || this.fin || this.seq || g.cinematic) return null;
    let best = null, bd = 6.5;
    for (const e of g.enemies.alive()) {
      if (e.cineHeld) continue;
      const f = e.hp / e.maxHp;
      const ok = e.boss ? (f <= 0.08 && e.boss.phase === 2 && e.boss.introDone) : (f <= (this.tal('finalizacoes_extra') ? 0.4 : SYNC.finisherHp) || (g.powers?.isCaged(e) && f <= SYNC.finisherHpAtordoado) || (e.stun > 0.2 && f <= SYNC.finisherHpAtordoado) || (e.trapped > 0 && f <= SYNC.finisherHpAtordoado));
      if (!ok) continue;
      const d = e.pos.distanceTo(pl.pos); if (d < bd) { bd = d; best = e; }
    }
    if (!best) return null;
    let kind;
    const crowd = g.enemies.alive().filter(e => !e.boss && e.pos.distanceTo(pl.pos) < 8).length;
    if (this.tal('finalizacoes_extra') && !best.boss && (g.powers?.isCaged(best) || g.enemies.alive().filter(o => o !== best && o.pos.distanceTo(best.pos) < 6).length >= 2)) kind = 'colapso'; // Atualização 7
    else if (g.abilities.invisible) kind = 'sombra';
    else if (crowd >= 3 && !best.boss) kind = 'onda';
    else if (best.type.voa) kind = 'queda';
    else if (best.trapped > 0 || best.tipo === 'pesado' || best.boss) kind = 'compressao';
    else kind = Math.random() < 0.5 ? 'orbital' : 'queda';
    this.finChoice = this.finChoice?.e === best ? this.finChoice : { e: best, kind };
    return { texto: `Finalização: ${FINISHERS[this.finChoice.kind].nome}`, run: () => this.startFinisher(this.finChoice.kind, best) };
  }
  startFinisher(kind, e) {
    const g = this.g, pl = g.player;
    if (!e.alive || this.fin) return;
    this.sync = 0; this.finChoice = null;
    g.abilities.lowerShield();
    if (e.trapped > 0) { e.trapped = 0; if (e.trapMesh) e.trapMesh.visible = false; }
    if (g.powers?.isCaged(e)) g.powers.releaseCage(e, 'combo');
    e.ai?.cancelAct(); e.boss?.cancel();
    e.cineHeld = true; e.stun = 0; e.knock.set(0, 0, 0);
    g.cinematic = true;
    pl.vel.set(0, 0, 0); pl.invuln = 99;
    const side = Math.random() < 0.5 ? 1 : -1;
    const v = flat(e.pos.clone().sub(pl.pos)); const yaw = Math.atan2(v.x, v.z) + Math.PI + side * 1.25;
    const span = h2(e.pos, pl.pos);
    g.camRig.cine = { focus: () => pl.pos.clone().setY(pl.pos.y + 1.3).lerp(e.pos.clone().setY(e.pos.y + 1.2), 0.5), yaw, dist: Math.max(6.5, span * 1.1 + 4.5), pitch: kind === 'onda' ? 0.6 : 0.25 };
    this.fin = { kind, e, t: 0, start: e.pos.clone(), sphere: null, dur: { orbital: 1.9, compressao: 1.9, onda: 1.6, sombra: 0, queda: 1.7, colapso: 1.9 }[kind] };
    g.audio.play('finalizacaoInicio');
    g.ui.comboName?.(FINISHERS[kind].nome, 'Finalização');
    const f = pl.forward(); this.fin.throwDir = flat(e.pos.clone().sub(pl.pos)).normalize(); if (this.fin.throwDir.length() < 0.5) this.fin.throwDir = f;
    pl.rot = Math.atan2(this.fin.throwDir.x, this.fin.throwDir.z);
    if (kind === 'sombra') {
      const near = g.enemies.alive().filter(o => o !== e && !o.boss && o.pos.distanceTo(e.pos) < 7).slice(0, 3);
      const targets = [e, ...near, e, e];
      this.seq = { kind: 'sombra', targets, i: 0, t: 0, step: 0.22, from: pl.pos.clone(), final: targets.length - 1 };
      this.slowMo(1.5, 0.5);
    }
    if (kind === 'orbital' || kind === 'queda' || kind === 'compressao' || kind === 'colapso') {
      const mat = energyMaterial({ color: kind === 'compressao' ? 0xffd58a : kind === 'colapso' ? 0x9ff3ff : VIOLET, opacity: 1, density: 10 });
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(e.type.voa ? 1.3 : 1.5 * (e.tipo === 'pesado' ? 1.4 : 1) * (e.boss ? 1.6 : 1), 2), mat);
      g.scene.add(m); this.fin.sphere = m; this.fin.mat = mat;
    }
  }
  updateFinisher(dt) {
    const F = this.fin; if (!F) return;
    const g = this.g, pl = g.player, e = F.e;
    F.t += dt;
    pl.vel.x = pl.vel.z = 0;
    if (F.kind === 'sombra') { if (!this.seq) this.endFinisher(); return; }
    const c = () => e.pos.clone().setY(e.pos.y + (e.type.voa ? 0 : 1));
    if (F.sphere) { F.sphere.position.copy(c()); F.sphere.rotation.y += dt * 3; F.mat.uniforms.uHit.value = Math.max(0, F.mat.uniforms.uHit.value - dt * 2); }
    if (F.kind === 'orbital') {
      if (F.t < 0.8) { g.abilities.setPose('segurar', 0.2); e.pos.y = damp(e.pos.y, F.start.y + 2.6, 5, dt); e.root.rotation.z += dt * 4; if (F.t > 0.45 && !F.slow) { F.slow = true; this.slowMo(0.35, 0.3); g.audio.play('prisao'); } }
      else if (F.t < 1.25) {
        if (!F.thrown) { F.thrown = true; g.abilities.setPose('lancar', 0.4); g.audio.play('campo'); F.from = e.pos.clone(); F.to = this.safeThrowTarget(F.from, F.throwDir, 14); }
        const k = Math.min(1, (F.t - 0.8) / 0.45);
        e.pos.lerpVectors(F.from, F.to, k); e.pos.y = F.from.y * (1 - k) + Math.sin(k * Math.PI) * 1.5;
        g.particles.spawn(e.pos.x, e.pos.y + 1, e.pos.z, { life: 0.5, size: 0.8, color: LILAC });
      } else if (!F.boom) { F.boom = true; this.finImpact(e, 0xa66bff); }
    } else if (F.kind === 'queda') {
      if (F.t < 0.7) { g.abilities.setPose('segurar', 0.2); e.pos.y = damp(e.pos.y, F.start.y + 5.5, 6, dt); e.root.rotation.x = Math.sin(F.t * 9) * 0.4; }
      else if (F.t < 0.95) { if (!F.slow) { F.slow = true; this.slowMo(0.3, 0.25); } }
      else if (F.t < 1.12) { g.abilities.setPose('lancar', 0.3); e.pos.y = Math.max(F.start.y, e.pos.y - dt * 45); }
      else if (!F.boom) { F.boom = true; e.pos.y = F.start.y; this.finImpact(e, 0xd2b4ff, true); }
    } else if (F.kind === 'compressao') {
      g.abilities.setPose('cruzar', 0.2);
      const k = Math.min(1, F.t / 1.25);
      if (F.sphere) { F.sphere.scale.setScalar(1.25 - k * 0.95); F.mat.uniforms.uHit.value = k; F.mat.uniforms.uDensity.value = 10 + k * 30; }
      e.root.scale.setScalar(Math.max(0.35, 1 - k * 0.6) * (e.rig.s ? 1 : 1));
      if (Math.random() < 0.7) { const p = c(); g.particles.spawn(p.x + rand(-1, 1), p.y + rand(-1, 1), p.z + rand(-1, 1), { vx: 0, vy: 0, life: 0.3, size: 0.3, color: 0xffd58a }); }
      if (F.t > 0.9 && !F.slow) { F.slow = true; this.slowMo(0.35, 0.3); g.audio.play('compressao'); }
      if (F.t >= 1.3 && !F.boom) { F.boom = true; e.root.scale.setScalar(1); this.finImpact(e, 0xffd58a); }
    } else if (F.kind === 'colapso') {
      // Atualização 7: Colapso Estelar — a gaiola comprime o alvo e explode em estrela, atingindo os vizinhos
      g.abilities.setPose('gaiola', 0.2);
      const k = Math.min(1, F.t / 1.2);
      if (F.sphere) { F.sphere.scale.setScalar(1.3 - k * 1.05); F.sphere.rotation.x += dt * 6; F.mat.uniforms.uHit.value = k; F.mat.uniforms.uDensity.value = 10 + k * 40; }
      e.pos.y = damp(e.pos.y, F.start.y + 1.6 * k, 6, dt);
      if (Math.random() < 0.8) { const p = c(), a = rand(0, 6.28); g.particles.spawn(p.x + Math.cos(a) * 2.5, p.y + rand(-1, 1), p.z + Math.sin(a) * 2.5, { vx: -Math.cos(a) * 5, vz: -Math.sin(a) * 5, life: 0.4, size: 0.3, color: 0x9ff3ff }); }
      if (F.t > 0.85 && !F.slow) { F.slow = true; this.slowMo(0.4, 0.3); g.audio.play('compressao'); }
      if (F.t >= 1.3 && !F.boom) {
        F.boom = true; const cc = c(), R = 7;
        g.fx.shockwave(cc, R, 0x9ff3ff, 0.6); g.fx.shockwave(cc, R * 0.5, 0xffffff, 0.35); g.fx.groundRing(F.start, R, LILAC, 0.7);
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.particles.ring(cc.x + Math.cos(a) * 0.1, cc.y, cc.z + Math.sin(a) * 0.1, 0.5, 6, { color: 0x9ff3ff, speed: 14, life: 0.5 }); }
        for (const o of g.enemies.alive()) if (o !== e && o.center().distanceTo(cc) < R) o.damage(45, flat(o.center().sub(cc)).normalize(), 1.8, 13, 'finalizacao');
        e.pos.y = F.start.y; this.finImpact(e, 0x9ff3ff);
      }
    } else if (F.kind === 'onda') {
      g.abilities.setPose('explosao', 0.2);
      if (F.t < 0.7 && Math.random() < 0.9) { const a = rand(0, 6.28); g.particles.spawn(pl.pos.x + Math.cos(a) * 2, pl.pos.y + rand(0.2, 2), pl.pos.z + Math.sin(a) * 2, { vx: -Math.cos(a) * 3, vz: -Math.sin(a) * 3, life: 0.4, size: 0.4, color: GOLD }); }
      if (F.t >= 0.7 && !F.boom) {
        F.boom = true;
        const cc = pl.pos.clone().setY(pl.pos.y + 1), R = 9;
        g.fx.shockwave(cc, R, GOLD, 0.7); g.fx.shockwave(cc, R * 0.6, VIOLET, 0.5); g.fx.groundRing(pl.pos, R, GOLD, 0.8);
        g.particles.ring(cc.x, pl.pos.y + 0.3, cc.z, R, 90, { color: GOLD, speed: R * 2.6, life: 0.7 });
        g.audio.play('finalizacao'); g.camRig.shake(0.6); this.hitStop(0.14); this.slowMo(0.5, 0.35);
        for (const o of g.enemies.alive()) {
          if (o === e) continue;
          const to = o.center().sub(cc); if (to.length() > R) continue;
          const weak = o.hp / o.maxHp <= SYNC.finisherHpAtordoado && !o.boss;
          o.damage(weak ? 9999 : 55, flat(to).normalize(), 2.2, 14, 'finalizacao');
        }
        e.cineHeld = false; e.damage(9999, flat(e.pos.clone().sub(pl.pos)).normalize(), 2, 14, 'finalizacao');
      }
    }
    if (F.t >= F.dur) this.endFinisher();
  }
  safeThrowTarget(from, dir, len) {
    const g = this.g, to = from.clone().addScaledVector(dir, len);
    const hit = g.colliders.raycast(from.x, from.y + 0.5, from.z, to.x, from.y + 0.5, to.z, b => b.tag !== 'arvore' && b.tag !== 'plataforma');
    if (hit) to.copy(from).addScaledVector(dir, Math.max(1.5, len * hit.t - 1.2));
    to.y = g.colliders.groundAt(to.x, to.z, from.y + 2, 0.4, 0.5);
    to.x = clamp(to.x, -88, 88); to.z = clamp(to.z, -88, 88);
    return to;
  }
  finImpact(e, color, ground = false) {
    const g = this.g, c = e.center();
    g.fx.shockwave(c, 4, color, 0.55); g.fx.shockwave(c, 2.2, 0xffffff, 0.3);
    if (ground) { g.fx.groundRing(e.pos, 6, color, 0.7); g.particles.ring(c.x, e.pos.y + 0.2, c.z, 5, 60, { color, speed: 12, life: 0.6 }); }
    g.particles.burst(c.x, c.y, c.z, 70, { speed: 10, color, size: 0.55, life: 0.7, up: 1.5 });
    g.audio.play('finalizacao'); g.camRig.shake(0.55); this.hitStop(0.13);
    if (this.fin?.sphere) { g.scene.remove(this.fin.sphere); this.fin.sphere.geometry.dispose(); this.fin.mat.disposeEnergy(); this.fin.sphere = null; }
    e.cineHeld = false;
    e.damage(9999, flat(e.pos.clone().sub(g.player.pos)).normalize(), 2.5, 2, 'finalizacao');
    for (const o of g.enemies.alive()) if (o !== e && o.center().distanceTo(c) < 3.5) o.damage(25, flat(o.center().sub(c)).normalize(), 1.4, 10, 'finalizacao');
  }
  endFinisher() {
    const g = this.g, F = this.fin, pl = g.player;
    if (F) {
      if (F.sphere) { g.scene.remove(F.sphere); F.sphere.geometry.dispose(); F.mat.disposeEnergy(); }
      if (F.e) { F.e.cineHeld = false; F.e.root.scale.setScalar(1); F.e.root.rotation.z = 0; if (F.e.alive) { F.e.pos.y = Math.max(0, F.e.pos.y); F.e.collide?.(); } }
    }
    this.fin = null;
    // Atualização 7: Finalizações adicionais 2 — cura e devolve Sincronia
    if (F && this.tal('finalizacoes_extra') >= 2) { const st = g.state.player; st.vida = Math.min(st.vidaMax, st.vida + 20); this.sync = Math.max(this.sync, SYNC.max * 0.5); }
    g.cinematic = !!g.enemies.boss?.boss?.dying; // a derrota do chefe tem cinematografia própria
    if (!g.cinematic) g.camRig.cine = null;
    pl.invuln = 0.8;
    this.safePlayer();
    g.state.estatisticas.finalizacoes = (g.state.estatisticas.finalizacoes || 0) + 1;
    g.missions.notify('finalizacao', { id: F?.kind });
  }
  cancelAll() {
    const g = this.g;
    if (this.fin) this.endFinisher();
    this.seq = null; this.dive = null; this.counterT = 0;
    g.cinematic = false; g.camRig.cine = null;
    if (g.player) { g.player.dodge = null; g.player.stagger = 0; }
    this.footprints.length = 0; this.fpMeshes.forEach(m => m.visible = false);
  }

  // ======================= Pegadas (Caçador) =======================
  updateFootprints(dt) {
    const g = this.g, pl = g.player;
    if (g.abilities.invisible && pl.grounded && pl.speed > 0.6) {
      if (!this.lastFoot || this.lastFoot.distanceTo(pl.pos) > (pl.running ? 0.9 : 0.7)) {
        this.lastFoot = pl.pos.clone();
        this.footprints.push({ pos: pl.pos.clone(), t: g.time, mesh: null, side: this.footprints.length % 2 });
        if (this.footprints.length > 40) this.footprints.shift();
      }
    }
    while (this.footprints.length && g.time - this.footprints[0].t > 7) this.footprints.shift();
    for (const m of this.fpMeshes) { if (!m.visible) continue; m.material.opacity -= dt * 0.5; if (m.material.opacity <= 0) m.visible = false; }
  }
  footprintNear(pos, r) {
    for (let i = this.footprints.length - 1; i >= 0; i--) { const f = this.footprints[i]; if (h2(f.pos, pos) < r) return f; }
    return null;
  }
  revealFootprint(fp) {
    if (fp.shown) return; fp.shown = true;
    const m = this.fpMeshes.find(x => !x.visible) || this.fpMeshes[0];
    const off = fp.side ? 0.15 : -0.15;
    m.position.set(fp.pos.x + off, fp.pos.y + 0.04, fp.pos.z); m.material.opacity = 0.9; m.visible = true;
  }
  scanned(e) {
    const g = this.g, pl = g.player;
    if (g.time - (this.scanMsgT || -9) > 6) { this.scanMsgT = g.time; this.num(pl.pos.clone().setY(pl.pos.y + 2.2), 'Detectada pela varredura!', 'interrompido'); g.audio.play('alerta'); }
    g.particles.burst(pl.pos.x, pl.pos.y + 1, pl.pos.z, 18, { speed: 2.5, color: 0xff9a3c, size: 0.3, life: 0.6 });
  }

  // ======================= Números de dano =======================
  num(pos, text, kind = 'dano', amount = 0, tag = null) {
    const s = this.pool.find(x => x.hidden) || this.numbers.shift()?.el;
    if (!s) return;
    s.hidden = false;
    s.className = 'dmg ' + kind;
    s.textContent = typeof text === 'number' ? String(text) : text;
    if (tag && typeof text === 'number') { const t = document.createElement('small'); t.textContent = tag; s.appendChild(t); }
    const size = typeof text === 'number' ? clamp(13 + amount * 0.32, 14, 40) * (kind === 'critico' ? 1.3 : 1) : 15;
    s.style.fontSize = size + 'px';
    this.numbers = this.numbers.filter(n => n.el !== s);
    this.numbers.push({ el: s, pos: pos.clone().add(new THREE.Vector3(rand(-0.3, 0.3), 0, rand(-0.3, 0.3))), t: 0, life: kind === 'critico' ? 1.1 : 0.9, vy: 1.6 });
  }
  updateNumbers(dt) {
    if (!this.numbers.length) return;
    const cam = this.g.stage.camera, W = innerWidth, H = innerHeight, v = new THREE.Vector3();
    for (let i = this.numbers.length - 1; i >= 0; i--) {
      const n = this.numbers[i]; n.t += dt; n.pos.y += n.vy * dt; n.vy *= Math.exp(-2 * dt);
      if (n.t >= n.life) { n.el.hidden = true; this.numbers.splice(i, 1); continue; }
      v.copy(n.pos).project(cam);
      if (v.z > 1) { n.el.style.opacity = 0; continue; }
      const k = n.t / n.life, pop = n.t < 0.12 ? 1 + (1 - n.t / 0.12) * 0.6 : 1;
      n.el.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
      n.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px, ${(-v.y * 0.5 + 0.5) * H}px) translate(-50%, -50%) scale(${pop})`;
    }
  }

  // ======================= HUD (escudo, sincronia, chefe) =======================
  updateHud(dt) {
    const g = this.g, ab = g.abilities;
    const sh = $('bar-sh'), shb = sh?.parentElement;
    if (sh) {
      const f = this.stability / SHIELD.estabilidade;
      sh.style.width = (f * 100) + '%';
      shb.classList.toggle('low', this.stability < this.stabMax * SHIELD.sobrecarga);
      shb.classList.toggle('broken', (ab.cd.escudo || 0) > 0.05);
      shb.classList.toggle('weak', this.weakT > 0);
      const lab = $('val-sh'); if (lab) lab.textContent = (ab.cd.escudo || 0) > 0.05 ? `Rompido ${ab.cd.escudo.toFixed(1)}s` : this.weakT > 0 ? 'Enfraquecido' : this.stability < this.stabMax * SHIELD.sobrecarga ? 'Sobrecarga!' : 'Escudo';
    }
    const sy = $('bar-sync');
    if (sy) {
      sy.style.width = (this.sync / SYNC.max * 100) + '%';
      sy.parentElement.classList.toggle('full', this.sync >= SYNC.max);
      const lab = $('val-sync'); if (lab) lab.textContent = this.sync >= SYNC.max ? 'Sincronia: E finaliza' : 'Sincronia';
    }
    const dg = $('dodge-ind'); if (dg) dg.classList.toggle('ready', this.dodgeCd <= 0 && g.player.vigor >= DODGE.folego);
    const ct = $('counter-ind'); if (ct) ct.hidden = this.counterT <= 0;
    // chefe
    const boss = g.enemies.boss, bb = $('boss-bar');
    if (!bb) return;
    const show = !!boss && boss.boss?.introDone && !boss.boss?.dying && boss.alive;
    bb.hidden = !show;
    if (!show) { this.bossTrail = 1; return; }
    const f = Math.max(0, boss.hp / boss.maxHp);
    this.bossTrail = this.bossTrail == null ? f : (this.bossTrail > f ? Math.max(f, this.bossTrail - dt * 0.35) : f);
    $('boss-fill').style.width = (f * 100) + '%';
    $('boss-trail').style.width = (this.bossTrail * 100) + '%';
    $('boss-name').textContent = boss.boss.def.nome;
    $('boss-phase').textContent = boss.boss.phaseDef.nome + (boss.boss.overheat > 0 ? ' · Sobreaquecido!' : '');
    bb.dataset.fase = boss.boss.phase;
  }
}
