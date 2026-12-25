// Atualização 7: evolução da protagonista.
// - 7 poderes novos (Projeção, Prisão Energética, Pulso de Repulsão, Plataforma Energética, Escudo Expansivo, Distorção Visual, Investida)
// - efeitos das habilidades novas da árvore (data/skilltree.js) que não cabem nos sistemas antigos
// - combinações de poderes (data/combinations.js)
// Os poderes usam as mesmas regras dos antigos: energia (abilities.spend), recarga (abilities.cd), barulho, poses e sons.
import { THREE, clamp, rand } from '../core/util.js';
import { energyMaterial } from '../core/fx.js';
import { ABILITY_BY_ID } from '../data/abilities.js';
import { COMBINATIONS, COMBINATION_BY_ID } from '../data/combinations.js';
import { COMBO_BY_ID } from '../data/combat.js';

const VIOLET = 0xa66bff, LILAC = 0xd2b4ff, GOLD = 0xffd58a, TEAL = 0x7ee0c3;
const UP = new THREE.Vector3(0, 1, 0);
const flat = (v) => new THREE.Vector3(v.x, 0, v.z);
const h2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const WALLS = (b) => ['predio', 'caixote', 'movel', 'muro', 'porta', 'poste'].includes(b.tag);
const DEFENSIVE = new Set(['escudo', 'barreira', 'grupo', 'reflexao', 'escudo_expansivo', 'repulsao']);
const ATTACKS = new Set(['pulso', 'disparo', 'campo', 'explosao', 'arremesso', 'impulso', 'salto', 'projecao', 'investida', 'repulsao', 'contra', 'emboscada', 'infiltracao', 'investida_aerea']);
const NEW_POWERS = ['projecao', 'prisao_energetica', 'repulsao', 'plataforma_energetica', 'escudo_expansivo', 'distorcao', 'investida'];
const NEW_POWER_SET = new Set([...NEW_POWERS, 'catapulta', 'trampolim', 'estilhaco', 'teleporte_sombrio', 'correntes_sombra', 'clone_sombra', 'onda_escuridao', 'clarao', 'fio_luz', 'vagalumes']); // Atualização 8: sombras também
const MAX_MULT = 3; // Atualização 7 (equilíbrio): teto dos multiplicadores somados

// As combinações aparecem com nome e efeito no HUD pelo mesmo caminho dos combos da Atualização 4.
for (const c of COMBINATIONS) COMBO_BY_ID[c.id] ||= { id: c.id, nome: c.nome, bonus: c.efeito.split('. ')[0], combinacao: true };

export class Powers {
  constructor(game) {
    this.game = game;
    this.waves = []; this.cages = new Map(); this.flying = []; this.shards = [];
    this.stairs = null; this.lastOnPlatformT = -9;
    this.exp = null; this.distort = false;
    this.charge = null; this.comboWindowT = 0;
    this.revealAt = 0; this.fadeT = 0; this.folegoT = 0; this.wasInvisible = false;
    this.shell = { hp: 0, cd: 0, flash: 0 };
    this.afterimages = [];
    // Escudo Expansivo
    this.expMat = energyMaterial({ jogador: true, color: 0xb48cff, opacity: 0.7, density: 16 });
    this.expMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), this.expMat);
    this.expMesh.visible = false; game.scene.add(this.expMesh);
    // Campo corporal
    this.shellMat = energyMaterial({ jogador: true, color: TEAL, opacity: 0.55, density: 20 });
    this.shellMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), this.shellMat);
    this.shellMesh.scale.set(0.72, 1.1, 0.72); this.shellMesh.visible = false; game.scene.add(this.shellMesh);
    // geometrias reaproveitadas
    this.waveGeo = new THREE.TorusGeometry(1, 0.16, 8, 28, Math.PI);
    this.barGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
    this.ringGeo = new THREE.TorusGeometry(1, 0.06, 6, 28);
    this.shardGeo = new THREE.OctahedronGeometry(0.22, 0);
  }
  get ab() { return this.game.abilities; }
  get st() { return this.game.state.player; }
  tal(id) { return this.ab.tal(id); }

  // ======================= Multiplicadores da árvore =======================
  costMult(id) { return DEFENSIVE.has(id) ? [1, 0.8, 0.65][this.tal('fluxo_eficiente')] : 1; }
  cdMult(id) { return ['barreira', 'grupo', 'reflexao', 'escudo_expansivo'].includes(id) ? [1, 0.85, 0.7][this.tal('recomposicao')] : 1; }
  barrierHp() { return [1, 1.5, 2][this.tal('barreiras_reforcadas')]; }
  stabMult() { return [1, 1.2, 1.4][this.tal('barreiras_reforcadas')] * (this.game.evolution?.extra('estabilidade') ?? 1); }
  stabRegen() { return [1, 1.4, 1.8][this.tal('recomposicao')]; }
  sizeBarrier() { return [1, 1.25, 1.5][this.tal('barreiras_amplas')]; }
  sizeDome() { return [1, 1.15, 1.3][this.tal('barreiras_amplas')]; }
  sizeShield() { return [1, 1.1, 1.2][this.tal('barreiras_amplas')]; }
  shieldArc() { return [0, 0.1, 0.2][this.tal('barreiras_amplas')]; }
  jumpMult() { return [1, 1.2, 1.35][this.tal('salto_potente')] * (this.game.evolution?.extra('pulo') ?? 1); }
  runMult() { return [1, 1.12, 1.22][this.tal('deslocamento_rapido')] * (this.game.evolution?.extra('corrida') ?? 1); }
  vigorMult() { return [1, 0.75, 0.55][this.tal('deslocamento_rapido')]; }
  comboMult() { return this.tal('combos_adicionais') >= 2 ? 1.3 : 1; }
  // percepção dos inimigos (abilities.detectMult / detectRateMult)
  detectMult() {
    let k = 1;
    if (this.distort) k *= this.ab.p('distorcao').visao;
    if (this.fadeT > 0) k *= 0.5;
    return k;
  }
  detectRateMult() {
    let k = 1;
    if (this.distort) k *= this.ab.p('distorcao').alerta;
    if (this.fadeT > 0) k *= 0.3;
    return k;
  }
  spreadBonus() { return this.distort ? this.ab.p('distorcao').mira : 0; }
  regenMult() { return this.folegoT > 0 ? [1, 2, 3][this.tal('folego_sombra')] : 1; }
  inCombat() { return this.game.enemies.alive().some(e => e.state === 'combate'); }

  // ======================= Ativação =======================
  activate(id) {
    switch (id) {
      case 'projecao': return this.projection();
      case 'prisao_energetica': return this.cage();
      case 'repulsao': return this.repulse();
      case 'plataforma_energetica': return this.buildStairs();
      case 'escudo_expansivo': return this.toggleExpansive();
      case 'distorcao': return this.toggleDistort();
      case 'investida': return this.startCharge();
      default: return this.game.luz?.handles(id) ? this.game.luz.activate(id) : this.game.sombras?.activate(id); // Atualizações 8 e 9: poderes de sombra e de luz
    }
  }
  begin(id) {
    const ab = this.ab;
    if (!ab.ready(id)) { ab.notReady(id); return null; }
    const pr = ab.p(id);
    ab.curId = id; const ok = ab.spend((pr.custo ?? pr.custoAtivar ?? 0) * this.costMult(id)); ab.curId = null;
    if (!ok) return null;
    ab.cd[id] = (pr.recarga || 0) * this.cdMult(id);
    ab.used(id);
    return pr;
  }
  // Bote sombrio: invisível há meio segundo (ou 0,2 s com Ataques surpresa)
  surprise() {
    const g = this.game, ab = this.ab, since = g.combat?.invisSince;
    return ab.invisible && since && g.time - since >= (this.tal('golpe_sombras') ? 0.2 : 0.5);
  }
  takeCounter() { const c = this.game.combat; if (c && c.counterT > 0) { c.counterT = 0; c.counterTarget = null; return true; } return false; }
  attackReveal(surpresa) {
    if (surpresa) { this.revealAt = this.game.time + 1; return; }
    this.ab.revealOnAttack(false);
  }

  // ======================= Combinações =======================
  combination(id, extra) {
    const g = this.game, def = COMBINATION_BY_ID[id];
    if (!def) return;
    if (def.avancada && this.tal('combos_adicionais') < 1) return;
    const before = g.combat?.comboStamp?.[id] ?? -9;
    if (g.time - before < 0.35) return;
    this.combT = g.time;
    g.combat?.combo(id, extra);
    if (this.tal('combos_adicionais') >= 2) g.combat?.gainSync(12);
    const s = g.state; s.combinacoes ||= {};
    const first = !s.combinacoes[id];
    s.combinacoes[id] = (s.combinacoes[id] || 0) + 1;
    g.audio.play('combinacao');
    if (first) { g.ui.toast(`Combinação descoberta: ${def.nome}`, 'especial'); g.progress.gain(15, 'Nova combinação'); }
  }

  // ======================= 1. Projeção energética =======================
  projection() {
    const pr = this.begin('projecao'); if (!pr) return;
    const g = this.game, ab = this.ab, pl = g.player;
    const surpresa = this.surprise(), retrib = this.takeCounter();
    const eco = this.distort && this.tal('combos_adicionais') >= 1;
    pl.cast = 0.45; ab.setPose('projecao', 0.45);
    this.attackReveal(surpresa);
    let dir = ab.aimDir().setY(0);
    if (dir.lengthSq() < 0.01 || dir.normalize().dot(pl.forward()) < 0.2) dir = pl.forward();
    const origin = pl.pos.clone().setY(pl.pos.y + 1.1).addScaledVector(dir, 0.8);
    const tgt = ab.aimTarget(origin, dir, pr.alcance, 0.93);
    if (tgt) { const d2 = flat(tgt.center().sub(origin)); if (d2.lengthSq() > 0.01) dir = d2.normalize(); }
    const dirs = eco ? [-0.32, 0, 0.32].map(a => dir.clone().applyAxisAngle(UP, a)) : [dir];
    let mult = (surpresa ? 2 : 1) * (retrib ? 2.5 : 1);
    if (surpresa || retrib || eco) mult *= this.comboMult();
    mult = Math.min(mult, MAX_MULT); // equilíbrio: sem golpes que apagam tudo
    for (const d of dirs) this.spawnWave(origin, d, pr, { gold: retrib, mult, surpresa });
    g.audio.play('projecao'); g.camRig.shake(0.12);
    g.enemies.threat?.(origin, dir, 'disparo');
    ab.noise(pl.pos, surpresa ? 0 : 10);
    if (retrib) this.combination('retribuicao');
    if (eco) this.combination('eco_luz');
    if (surpresa) this.combination('bote_sombrio');
  }
  spawnWave(origin, dir, pr, o) {
    const g = this.game, color = o.gold ? GOLD : VIOLET;
    const grp = new THREE.Group();
    const lv = this.ab.lvl('projecao'); // Atualização 7: o visual evolui com o nível
    const mat = energyMaterial({ jogador: true, color, opacity: 1, density: 8 + (lv - 1) * 4 });
    const m = new THREE.Mesh(this.waveGeo, mat); m.rotation.x = Math.PI / 2; m.scale.set(1, 1, 2.2);
    grp.add(m);
    if (lv >= 2) { const inner = new THREE.Mesh(this.waveGeo, mat); inner.rotation.x = Math.PI / 2; inner.scale.set(0.58, 0.58, 1.6); inner.position.z = -0.35; grp.add(inner); }
    o.trail = lv >= 3;
    const w = pr.largura * (o.gold ? 1.3 : 1);
    grp.scale.set(w / 2, 1, w / 2 * 0.7);
    grp.position.copy(origin); grp.rotation.y = Math.atan2(dir.x, dir.z);
    g.scene.add(grp);
    this.waves.push({ grp, mat, pos: origin.clone(), dir: dir.clone(), speed: 26, life: pr.alcance / 26, t: 0, pr, w, hits: new Set(), ...o });
    g.particles.burst(origin.x, origin.y, origin.z, 16, { speed: 4, color: o.gold ? GOLD : LILAC, size: 0.35, life: 0.35 });
  }
  updateWaves(dt) {
    const g = this.game;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wv = this.waves[i], prev = wv.pos.clone();
      wv.t += dt; wv.pos.addScaledVector(wv.dir, wv.speed * dt);
      wv.grp.position.copy(wv.pos);
      if (wv.trail && Math.random() < 0.7) g.particles.spawn(wv.pos.x + rand(-0.5, 0.5) * wv.w * 0.5, wv.pos.y + rand(-0.2, 0.2), wv.pos.z + rand(-0.5, 0.5) * wv.w * 0.5, { life: 0.3, size: 0.2, color: wv.gold ? GOLD : LILAC });
      wv.mat.uniforms.uFade.value = 1 - Math.max(0, wv.t / wv.life - 0.6) * 2;
      const side = new THREE.Vector3(-wv.dir.z, 0, wv.dir.x);
      for (let q = 0; q < 3; q++) { const k = rand(-1, 1) * wv.w / 2; g.particles.spawn(wv.pos.x + side.x * k, wv.pos.y + rand(-0.3, 0.3), wv.pos.z + side.z * k, { life: 0.35, size: 0.35, color: wv.gold ? GOLD : LILAC }); }
      let dead = wv.t >= wv.life;
      if (!dead && g.colliders.raycast(prev.x, prev.y, prev.z, wv.pos.x, wv.pos.y, wv.pos.z, b => b.tag === 'predio' || b.tag === 'muro')) dead = true;
      if (!dead) for (const e of g.enemies.alive()) {
        if (wv.hits.has(e)) continue;
        const to = e.center().sub(wv.pos);
        const along = to.dot(wv.dir), lat = Math.abs(to.x * side.x + to.z * side.z);
        if (Math.abs(along) > 1.3 || lat > wv.w / 2 + 0.5 || Math.abs(to.y) > 2.6) continue;
        wv.hits.add(e);
        this.waveHit(e, wv);
      }
      if (!dead) g.props?.hitPoint?.(wv.pos, wv.w / 2, wv.dir);
      if (dead) {
        g.particles.burst(wv.pos.x, wv.pos.y, wv.pos.z, 14, { speed: 4, color: wv.gold ? GOLD : LILAC, size: 0.3, life: 0.35 });
        g.scene.remove(wv.grp); wv.mat.disposeEnergy(); this.waves.splice(i, 1);
      }
    }
  }
  waveHit(e, wv) {
    const g = this.game, heavy = e.boss || ['pesado', 'contencao'].includes(e.tipo);
    let mult = wv.mult;
    const caged = this.cages.has(e);
    if (caged) { mult *= 2 * this.comboMult(); this.shatter(e); }
    mult = Math.min(mult, MAX_MULT + 0.5);
    const stun = heavy ? 0.3 : wv.pr.derrubar * (wv.surpresa ? 1.6 : 1);
    e.damage(wv.pr.dano * mult, wv.dir.clone(), stun, heavy ? 4 : 13, 'projecao');
    if (!heavy && e.alive && !e.boss) g.combat?.num(e.center().setY(e.headY + 0.5), 'Derrubado!', 'interrompido');
    if (wv.surpresa) e._noHelpUntil = g.time + 4;
    g.fx.shockwave(e.center(), 1.6, wv.gold ? GOLD : VIOLET, 0.3);
  }

  // ======================= 2. Prisão energética =======================
  pickTarget(range, minDot, filter = () => true) {
    const g = this.game, pl = g.player, f = pl.forward();
    const origin = pl.pos.clone().setY(pl.pos.y + 1.2);
    let best = null, bs = -Infinity;
    for (const e of g.enemies.alive()) {
      if (!filter(e)) continue;
      const to = e.center().sub(origin), d = to.length();
      if (d > range) continue;
      const dot = flat(to).normalize().dot(f);
      if (dot < minDot) continue;
      if (g.colliders.raycast(origin.x, origin.y, origin.z, origin.x + to.x, origin.y + to.y, origin.z + to.z, b => b.tag === 'predio')) continue;
      const sc = dot * 2 - d / range;
      if (sc > bs) { bs = sc; best = e; }
    }
    return best;
  }
  cage() {
    const g = this.game, ab = this.ab;
    if (!ab.ready('prisao_energetica')) { ab.notReady('prisao_energetica'); return; }
    const pr0 = ab.p('prisao_energetica');
    const target = this.pickTarget(pr0.alcance, 0.35, e => !this.cages.has(e) && e.trapped <= 0);
    if (!target) { g.ui.toast('Nenhum alvo à frente para a Prisão Energética', 'info'); g.audio.play('semEnergia'); return; }
    const pr = this.begin('prisao_energetica'); if (!pr) return;
    const surpresa = this.surprise();
    g.player.cast = 0.5; ab.setPose('gaiola', 0.5);
    this.attackReveal(surpresa);
    g.audio.play('prisaoE');
    const c = target.center();
    g.particles.burst(c.x, c.y, c.z, 30, { speed: 4, color: LILAC, size: 0.4, life: 0.5 });
    if (target.boss) {
      // Chefes resistem: as barras só seguram por um instante e cancelam o golpe em preparação.
      if ((target._cageImmune || 0) > g.time) { g.combat?.num(target.center().setY(target.headY + 0.3), 'Resistente', 'resiste'); return; }
      target._cageImmune = g.time + 12;
      this.makeCage(target, 0.9, 0.9, pr, true);
      target.boss.cancel?.();
      g.combat?.num(target.center().setY(target.headY + 0.3), 'Resistência especial', 'resiste');
      return;
    }
    const strong = (target.type.poise || 0) >= 0.4 || ['pesado', 'contencao'].includes(target.tipo);
    const dur = pr.duracao * (surpresa ? 1.5 : 1);
    const escape = strong ? Math.min(dur, dur * 0.35 * pr.forca) : dur;
    this.makeCage(target, dur, escape, pr, false, strong);
    if (surpresa) { this.combination('bote_sombrio'); target._noHelpUntil = g.time + 5; }
    g.ui.toast(strong ? 'Inimigo forte: ele vai forçar as barras!' : 'Inimigo preso na Prisão Energética', 'info');
  }
  makeCage(e, dur, escape, pr, boss = false, strong = false) {
    const g = this.game;
    const lv = this.ab.lvl('prisao_energetica'); // Atualização 7: mais barras e anéis nos níveis altos
    const mat = energyMaterial({ jogador: true, color: LILAC, opacity: 1, density: 10 + (lv - 1) * 3 });
    const grp = new THREE.Group();
    const r = (e.type.raio || 0.5) + (boss ? 1 : 0.55), h = e.type.voa ? 2 : (e.tipo === 'pesado' || boss ? 3.4 : 2.5);
    const n = 8 + lv * 2;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      const b = new THREE.Mesh(this.barGeo, mat); b.scale.set(1.6, h, 1.6); b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); grp.add(b);
    }
    for (const y of lv >= 3 ? [0.05, h * 0.25, h * 0.5, h * 0.75, h] : [0.05, h * 0.5, h]) { const ring = new THREE.Mesh(this.ringGeo, mat); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(r); ring.position.y = y; grp.add(ring); }
    grp.scale.set(1, 0.01, 1);
    g.scene.add(grp);
    this.cages.set(e, { grp, mat, t: 0, dur, escape, strong, boss, h });
    e.ai?.cancelAct(); e.knock.set(0, 0, 0);
  }
  isCaged(e) { return this.cages.has(e); }
  // chamado por Enemy.update: true = o inimigo está preso e não age neste quadro
  cageUpdate(e, dt) {
    if (this.game.sombras?.chainUpdate(e, dt)) return true; // Atualização 8: Correntes de Sombra
    const c = this.cages.get(e); if (!c) return false;
    const g = this.game;
    c.t += dt;
    e.ai?.cancelAct(); e.knock.set(0, 0, 0); e.stun = Math.max(e.stun, 0.15);
    const base = e.type.voa ? e.pos.clone().setY(e.pos.y - 1) : e.pos;
    c.grp.position.copy(base);
    c.grp.scale.y = Math.min(1, c.grp.scale.y + dt * 6);
    c.grp.rotation.y += dt * 0.6;
    if (c.strong || c.boss) {
      const k = c.t / c.escape;
      c.mat.uniforms.uCrack.value = clamp(k, 0, 1);
      c.grp.position.x += Math.sin(c.t * 40) * 0.05 * k; c.grp.position.z += Math.cos(c.t * 37) * 0.05 * k;
      if (e.root) e.root.rotation.z = Math.sin(c.t * 18) * 0.12 * k;
      if (Math.random() < 0.15 * k) { const p = e.center(); g.particles.spawn(p.x + rand(-1, 1), p.y + rand(-1, 1), p.z + rand(-1, 1), { life: 0.3, size: 0.3, color: 0xffffff }); }
    }
    const left = c.escape - c.t;
    c.mat.uniforms.uFade.value = left < 1.2 && !c.strong ? (Math.sin(c.t * 20) > 0 ? 1 : 0.4) : 1;
    if (c.t >= c.escape) { this.releaseCage(e, c.strong && !c.boss ? 'escape' : 'fim'); }
    return true;
  }
  releaseCage(e, why = 'fim') {
    const c = this.cages.get(e); if (!c) return;
    const g = this.game, p = e.center();
    this.cages.delete(e);
    g.scene.remove(c.grp); c.mat.disposeEnergy();
    if (e.root) e.root.rotation.z = 0;
    g.particles.burst(p.x, p.y, p.z, why === 'escape' ? 40 : 24, { speed: why === 'escape' ? 8 : 5, color: LILAC, size: 0.35, grav: 5, life: 0.5 });
    if (why === 'escape') { g.combat?.num(e.center().setY(e.headY + 0.3), 'Escapou!', 'interrompido'); g.audio.play('quebraGuarda'); }
    if (e.alive && why !== 'morte') { e.state = 'combate'; e.detect = 1; e.lastSeen.copy(g.player.pos); }
  }
  // Estilhaço prismático (Prisão + Projeção)
  shatter(e) {
    const g = this.game, c = e.center();
    this.releaseCage(e, 'combo');
    const others = g.enemies.alive().filter(o => o !== e && o.center().distanceTo(c) < 11).sort((a, b) => a.center().distanceTo(c) - b.center().distanceTo(c)).slice(0, 5);
    g.fx.shockwave(c, 3, 0xffffff, 0.3); g.audio.play('estilhaco'); g.combat?.hitStop(0.06);
    for (let i = 0; i < Math.max(5, others.length); i++) {
      const tgt = others[i % Math.max(1, others.length)] || null;
      const mat = energyMaterial({ jogador: true, color: i % 2 ? LILAC : 0x9ff3ff, opacity: 1, density: 4 });
      const m = new THREE.Mesh(this.shardGeo, mat); m.position.copy(c); g.scene.add(m);
      const vel = new THREE.Vector3(rand(-1, 1), rand(0.4, 1.2), rand(-1, 1)).normalize().multiplyScalar(9);
      this.shards.push({ m, mat, vel, tgt: i < others.length ? tgt : null, t: 0 });
    }
    e.stun = Math.max(e.stun, 1.5);
    this.combination('estilhaco_prismatico');
  }
  updateShards(dt) {
    const g = this.game;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i]; s.t += dt;
      if (s.tgt && s.tgt.alive) { const want = s.tgt.center().sub(s.m.position).normalize().multiplyScalar(22); s.vel.lerp(want, Math.min(1, dt * 6)); }
      else s.vel.y -= 14 * dt;
      s.m.position.addScaledVector(s.vel, dt); s.m.rotation.x += dt * 9; s.m.rotation.y += dt * 7;
      if (Math.random() < 0.6) g.particles.spawn(s.m.position.x, s.m.position.y, s.m.position.z, { life: 0.25, size: 0.25, color: 0x9ff3ff });
      let done = s.t > 1.6 || s.m.position.y < 0;
      if (!done && s.tgt && s.tgt.alive && s.tgt.center().distanceTo(s.m.position) < 0.9) {
        s.tgt.damage(18 * this.comboMult(), s.vel.clone().normalize(), 0.6, 5, 'estilhaco'); done = true;
      }
      if (done) { g.scene.remove(s.m); s.mat.disposeEnergy(); this.shards.splice(i, 1); }
    }
  }

  // ======================= 3. Pulso de repulsão =======================
  repulse() {
    const pr = this.begin('repulsao'); if (!pr) return;
    const g = this.game, ab = this.ab, pl = g.player;
    const c = pl.pos.clone().setY(pl.pos.y + 1);
    let R = pr.raio, dano = pr.dano, stun = 0.9, knock = pr.empurrao, color = VIOLET;
    const nova = !!this.exp;
    if (nova) {
      R *= 2; dano = (pr.dano + Math.min(60, this.exp.absorbed * 0.6)) * this.comboMult(); stun = 2.5; knock *= 1.3; color = 0xb48cff;
      this.exp.hp = this.exp.max; this.exp.absorbed = 0; this.expMat.uniforms.uHit.value = 2;
    }
    pl.cast = 0.35; pl.invuln = Math.max(pl.invuln, 0.35); ab.setPose('repulsao', 0.35);
    g.fx.shockwave(c, R, color, 0.4); g.fx.shockwave(c, R * 0.55, 0xffffff, 0.25);
    g.fx.groundRing(pl.pos, R, LILAC, 0.45);
    g.particles.ring(c.x, pl.pos.y + 0.3, c.z, R, 50, { color: LILAC, speed: R * 2.6, life: 0.4 });
    // Atualização 7: ondas extras e padrão geométrico conforme o nível
    const rl = ab.lvl('repulsao');
    if (rl >= 2) g.fx.groundRing(pl.pos, R * 0.6, 0xffffff, 0.35);
    if (rl >= 3) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.particles.burst(c.x + Math.cos(a) * R * 0.5, pl.pos.y + 0.4, c.z + Math.sin(a) * R * 0.5, 5, { speed: 2, color: 0xe8d8ff, size: 0.28, life: 0.4 }); }
    g.audio.play(nova ? 'explosao' : 'repulsao'); g.camRig.shake(nova ? 0.4 : 0.2);
    let caught = null;
    for (const e of g.enemies.alive()) {
      const to = e.center().sub(c), d = to.length();
      if (d > R + 0.5) continue;
      if (this.cages.has(e) && this.tal('combos_adicionais') >= 1 && !caught) { caught = e; continue; }
      // interrompe ataques em preparação (inclusive de quem tem armadura)
      if (e.ai?.act?.phase === 'aviso' && !e.boss) { e.ai.cancelAct(); g.combat?.num(e.center().setY(e.headY + 0.3), 'Interrompido!', 'interrompido'); }
      e.damage(dano, flat(to).normalize(), stun, knock * (1 - d / (R + 1) * 0.4), 'repulsao');
    }
    if (caught) this.catapult(caught);
    if (nova) this.combination('supernova');
    g.props?.hitRadius(c, R); // objetos frágeis
    g.enemies.destroyProjectiles((p) => p.distanceTo(c) < R + 1);
    ab.revealOnAttack(false);
    ab.noise(pl.pos, 9);
  }
  // Catapulta de prisão (Prisão + Repulsão)
  catapult(e) {
    const g = this.game, pl = g.player;
    const c = this.cages.get(e);
    const dir = flat(e.pos.clone().sub(pl.pos)); if (dir.lengthSq() < 0.01) dir.copy(pl.forward()); dir.normalize();
    if (c) { c.t = 0; c.escape = 0.9; c.dur = 0.9; }
    this.flying.push({ e, dir, t: 0, hits: new Set([e]) });
    e.knock.copy(dir).multiplyScalar(26); e.stun = Math.max(e.stun, 1.5);
    this.combination('catapulta_prisao');
  }
  updateFlying(dt) {
    const g = this.game;
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i]; f.t += dt;
      const e = f.e;
      if (!e.alive || f.t > 0.8) { if (this.cages.has(e)) this.releaseCage(e, 'combo'); if (e.alive) e.damage(20, f.dir, 1.2, 2, 'catapulta'); this.flying.splice(i, 1); continue; }
      // a gaiola voa: o inimigo é empurrado mesmo preso
      e.pos.addScaledVector(f.dir, 26 * (1 - f.t) * dt);
      e.collide?.();
      const p = e.center();
      g.particles.spawn(p.x, p.y, p.z, { life: 0.4, size: 0.6, color: LILAC });
      for (const o of g.enemies.alive()) {
        if (f.hits.has(o) || o.center().distanceTo(p) > 1.7) continue;
        f.hits.add(o); o.damage(35 * this.comboMult(), f.dir.clone(), 1.2, 12, 'catapulta');
      }
    }
  }

  // ======================= 4. Plataforma energética (escada) =======================
  buildStairs() {
    const g = this.game, ab = this.ab, pl = g.player;
    if (!ab.ready('plataforma_energetica')) { ab.notReady('plataforma_energetica'); return; }
    const pr0 = ab.p('plataforma_energetica');
    const dir = pl.forward(), y0 = pl.pos.y;
    // procura o telhado mais alto à frente que dá para alcançar
    let roof = -1;
    for (let d = 2; d <= 3 + pr0.degraus * 1.5; d += 0.75) {
      const x = pl.pos.x + dir.x * d, z = pl.pos.z + dir.z * d;
      const h = g.colliders.groundAt(x, z, y0 + pr0.alturaMax + 0.5, 0.3, 0.5);
      if (h > roof && h <= y0 + pr0.alturaMax) roof = h;
    }
    const target = roof > y0 + 1.2 ? roof + 0.05 : y0 + Math.min(pr0.alturaMax, 1.2 * pr0.degraus * (g.camRig.pitch < 0.35 ? 0.9 : 0.6));
    let n = clamp(Math.ceil((target - y0) / 1.2), 1, pr0.degraus);
    const rise = Math.min(1.3, (target - y0) / n);
    const spots = [];
    for (let i = 0; i < n; i++) {
      const d = 1.7 + i * 1.5, x = pl.pos.x + dir.x * d, z = pl.pos.z + dir.z * d, top = y0 + rise * (i + 1);
      if (g.colliders.pointInside(x, top - 0.15, z, b => b.tag !== 'plataforma')) break;
      spots.push({ x, z, top });
    }
    if (!spots.length) { g.ui.toast('Sem espaço para a Plataforma Energética aqui', 'info'); g.audio.play('semEnergia'); return; }
    const pr = this.begin('plataforma_energetica'); if (!pr) return;
    this.clearStairs();
    pl.cast = 0.4; ab.setPose('varrer', 0.45);
    const steps = spots.map((s, i) => {
      const mat = energyMaterial({ jogador: true, color: VIOLET, opacity: 0.95, density: 9 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.25, 1.45), mat);
      m.position.set(s.x, s.top - 0.125, s.z); m.scale.setScalar(0.01); // alinhado à caixa de colisão
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0xe8d8ff, transparent: true, opacity: 0.9 }));
      m.add(edge); g.scene.add(m);
      const box = g.colliders.add(s.x - 0.72, s.top - 0.25, s.z - 0.72, s.x + 0.72, s.top, s.z + 0.72, 'plataforma');
      return { m, mat, edge, box, delay: i * 0.07, ...s };
    });
    this.stairs = { steps, t: 0, dur: pr.duracao, lifted: new Set() };
    // Atualização 7: degraus mais brilhantes e faíscas nos níveis altos
    const sl = ab.lvl('plataforma_energetica');
    if (sl >= 2) steps.forEach(st => { st.mat.uniforms.uDensity.value = 9 + sl * 3; g.particles.burst(st.x, st.top, st.z, sl >= 3 ? 10 : 5, { speed: 1.5, color: 0xe8d8ff, size: 0.22, life: 0.5 }); });
    g.audio.play('escadaE');
    // os degraus que surgem levantam inimigos (uso em combate)
    for (const e of g.enemies.alive()) {
      if (e.type.voa) continue;
      if (spots.some(s => h2(e.pos, s) < 1.3)) { e.damage(6, UP.clone().add(dir).normalize(), 0.9, 7, 'plataforma_energetica'); e.lift = 0.8; }
    }
  }
  clearStairs() {
    const st = this.stairs; if (!st) return;
    const g = this.game;
    for (const s of st.steps) { g.particles.burst(s.x, s.top, s.z, 8, { speed: 3, color: LILAC, size: 0.3, grav: 5, life: 0.5 }); g.scene.remove(s.m); s.m.geometry.dispose(); s.mat.disposeEnergy(); s.edge.geometry.dispose(); g.colliders.remove(s.box); }
    this.stairs = null;
  }
  updateStairs(dt) {
    const st = this.stairs; if (!st) return;
    st.t += dt;
    const left = st.dur - st.t;
    for (const s of st.steps) {
      const k = clamp((st.t - s.delay) * 8, 0.01, 1);
      s.m.scale.setScalar(k);
      const blink = left < 2 ? (Math.sin(st.t * 18) > 0 ? 1 : 0.35) : 1;
      s.mat.uniforms.uFade.value = blink; s.edge.material.opacity = 0.9 * blink;
    }
    if (st.t >= st.dur) this.clearStairs();
  }
  // Violeta está em pé numa plataforma de energia (nova ou antiga)?
  onEnergyPlatform() {
    const pl = this.game.player; if (!pl.grounded) return false;
    const boxes = [...(this.stairs?.steps.map(s => s.box) || []), ...this.ab.platforms.map(p => p.box)];
    return boxes.some(b => pl.pos.x > b.min.x - 0.3 && pl.pos.x < b.max.x + 0.3 && pl.pos.z > b.min.z - 0.3 && pl.pos.z < b.max.z + 0.3 && Math.abs(pl.pos.y - b.max.y) < 0.15);
  }
  // Trampolim de energia (Plataforma + Impulso aéreo): chamado no fim de abilities.dash()
  onDash() {
    const g = this.game, pl = g.player;
    if (pl.grounded) return;
    if (this.tal('impulso_aereo') >= 1) pl.vel.y = Math.max(pl.vel.y, 5);
    if (this.tal('impulso_aereo') >= 2) this.ab.hoverT = 0;
    if (g.time - this.lastOnPlatformT < 1.4 && this.ab.unlocked('plataforma_energetica')) {
      this.lastOnPlatformT = -9;
      pl.vel.y = 13; pl.dashDir.multiplyScalar(1.3); this.ab.hoverT = 0;
      const p = pl.pos;
      g.fx.shockwave(p.clone().setY(p.y - 0.5), 3.5, VIOLET, 0.35);
      g.particles.ring(p.x, p.y - 0.3, p.z, 2.5, 30, { color: LILAC, speed: 6, life: 0.45 });
      for (const e of g.enemies.alive()) if (h2(e.pos, p) < 4.5 && e.pos.y < p.y) e.damage(10 * this.comboMult(), flat(e.pos.clone().sub(p)).normalize(), 0.9, 10, 'trampolim');
      this.combination('trampolim');
    }
  }

  // ======================= 5. Escudo expansivo =======================
  toggleExpansive() {
    const g = this.game, ab = this.ab;
    if (this.exp) { this.endExpansive(false); return; }
    if (!ab.ready('escudo_expansivo')) { ab.notReady('escudo_expansivo'); return; }
    const pr = ab.p('escudo_expansivo');
    if (!ab.spend(pr.custoAtivar * this.costMult('escudo_expansivo'))) return;
    ab.used('escudo_expansivo');
    const max = pr.resistencia * [1, 1.25, 1.5][this.tal('barreiras_reforcadas')];
    this.exp = { hp: max, max, absorbed: 0, r: pr.raio * this.sizeDome(), grow: 0 };
    this.expMesh.visible = true; this.expMesh.scale.setScalar(0.1);
    // Atualização 7: hexágonos mais densos e camada interna nos níveis altos
    const lv = ab.lvl('escudo_expansivo');
    this.expMat.uniforms.uDensity.value = 16 + (lv - 1) * 6;
    if (lv >= 3 && !this.expInner) { this.expInner = new THREE.Mesh(this.expMesh.geometry, this.expMat); this.expInner.scale.setScalar(0.9); this.expInner.rotation.y = 0.5; this.expMesh.add(this.expInner); }
    if (this.expInner) this.expInner.visible = lv >= 3;
    g.player.cast = 0.5; ab.setPose('expandir', 0.5);
    g.audio.play('expansivo');
    const n = g.npcs.civiliansInside(g.player.pos, this.exp.r);
    if (n) g.ui.toast(`${n} ${n > 1 ? 'vizinhos protegidos' : 'vizinho protegido'} pelo Escudo Expansivo`, 'bom');
  }
  endExpansive(broken) {
    const g = this.game, ab = this.ab; if (!this.exp) return;
    const p = this.expMesh.position;
    g.particles.burst(p.x, p.y, p.z, broken ? 60 : 25, { speed: broken ? 8 : 4, color: LILAC, size: 0.4, grav: 4, life: 0.6 });
    if (broken) { g.audio.play('quebraEscudo'); g.ui.toast('O Escudo Expansivo estourou!', 'ruim'); }
    ab.cd.escudo_expansivo = broken ? ab.p('escudo_expansivo').recarga * this.cdMult('escudo_expansivo') : 1;
    this.exp = null; this.expMesh.visible = false;
  }
  expansiveInside(pos, pad = 0) { return !!this.exp && this.expMesh.position.distanceTo(pos) < this.exp.r + pad; }
  hitExpansive(amount) {
    const e = this.exp; if (!e) return;
    e.hp -= amount; e.absorbed += amount; this.expMat.uniforms.uHit.value = 1;
    this.game.audio.play('bloqueio');
    if (e.hp <= 0) this.endExpansive(true);
  }
  // projétil inimigo atravessando a borda da esfera (enemies.js)
  shotBlocked(prev, s) {
    if (!this.exp || s.refletido) return false;
    const c = this.expMesh.position, r = this.exp.r;
    if (prev.distanceTo(c) > r && s.pos.distanceTo(c) <= r) {
      this.hitExpansive(s.dano);
      this.game.particles.burst(s.pos.x, s.pos.y, s.pos.z, 10, { speed: 4, color: LILAC, size: 0.3, life: 0.35 });
      return true;
    }
    return false;
  }
  // inimigos não entram na esfera (enemies.js -> collide)
  pushOut(p, r) {
    if (!this.exp) return;
    const c = this.expMesh.position, dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = this.exp.r + r;
    if (d < R && d > 0.01) { p.x = c.x + dx / d * R; p.z = c.z + dz / d * R; }
  }
  updateExpansive(dt) {
    const g = this.game, ab = this.ab, e = this.exp;
    if (!e) return;
    const pr = ab.p('escudo_expansivo'), pp = g.player.pos;
    if (!g.infiniteEnergy) this.st.energia -= pr.dreno * this.costMult('escudo_expansivo') * dt;
    ab.regenDelay = Math.max(ab.regenDelay, 0.3);
    if (this.st.energia <= 0) { this.st.energia = 0; this.endExpansive(false); g.ui.toast('Sem energia para manter o Escudo Expansivo', 'ruim'); return; }
    e.grow = Math.min(1, e.grow + dt * 4);
    this.expMesh.position.set(pp.x, pp.y + 1, pp.z);
    this.expMesh.scale.setScalar(e.r * (1 - Math.pow(1 - e.grow, 3)));
    this.expMesh.rotation.y += dt * 0.5;
    this.expMat.uniforms.uHit.value = Math.max(0, this.expMat.uniforms.uHit.value - dt * 3);
    this.expMat.uniforms.uCrack.value = clamp(1 - e.hp / e.max, 0, 1);
    this.expMat.uniforms.uFade.value = e.hp / e.max < 0.25 ? 0.55 + Math.abs(Math.sin(g.time * 20)) * 0.45 : 1;
    if (Math.random() < 0.3) { const a = rand(0, 6.28); g.particles.spawn(pp.x + Math.cos(a) * e.r, pp.y + 0.1, pp.z + Math.sin(a) * e.r, { vy: 1.5, life: 0.6, size: 0.25, color: LILAC }); }
  }

  // ======================= 6. Distorção visual =======================
  toggleDistort() {
    const g = this.game, ab = this.ab;
    if (this.distort) { this.setDistort(false); return; }
    const pr = ab.p('distorcao');
    if (!ab.spend(pr.custoAtivar)) return;
    if (ab.invisible) ab.setInvisible(false);
    ab.used('distorcao');
    this.setDistort(true);
    ab.setPose('distorcer', 0.45); g.player.cast = 0.3;
  }
  setDistort(on) {
    if (on === this.distort) return;
    const g = this.game, pp = g.player.pos;
    this.distort = on;
    g.audio.play(on ? 'distorcao' : 'visivel');
    g.particles.burst(pp.x, pp.y + 1, pp.z, 24, { speed: 2.5, color: 0x9ff3ff, size: 0.3, life: 0.6 });
    document.body.classList.toggle('distorted', on);
  }
  updateDistort(dt) {
    if (!this.distort) return;
    const g = this.game, ab = this.ab, pr = ab.p('distorcao');
    if (!g.infiniteEnergy) this.st.energia -= pr.dreno * dt;
    ab.regenDelay = Math.max(ab.regenDelay, 0.3);
    if (this.st.energia <= 0) { this.st.energia = 0; this.setDistort(false); g.ui.toast('Energia esgotada: a distorção acabou', 'ruim'); return; }
    // Atualização 7: ondulações no chão nos níveis altos
    this.rippleT = (this.rippleT || 0) - dt;
    if (ab.lvl('distorcao') >= 2 && this.rippleT <= 0) { this.rippleT = 0.9; g.fx.groundRing(g.player.pos, 1.6, 0x9ff3ff, 0.5); }
    if (Math.random() < 0.25) { const p = g.player.pos; g.particles.spawn(p.x + rand(-0.4, 0.4), p.y + rand(0.2, 1.8), p.z + rand(-0.4, 0.4), { vy: 0.4, life: 0.5, size: 0.16, color: 0x9ff3ff }); }
  }

  // ======================= 7. Investida energética =======================
  startCharge() {
    const g = this.game, ab = this.ab, pl = g.player;
    if (this.charge) return;
    if (!ab.ready('investida')) { ab.notReady('investida'); return; }
    const pr0 = ab.p('investida');
    const phantom = !!pl.dodge || (g.combat?.postDodgeT || 0) > 0;
    const range = pr0.alcance * (phantom ? 1.5 : 1);
    const target = this.pickTarget(range, 0.55);
    const cost = pr0.custo;
    const pr = this.begin('investida'); if (!pr) return;
    if (phantom && !g.infiniteEnergy) this.st.energia = Math.min(this.st.energiaMax, this.st.energia + cost);
    const surpresa = this.surprise(), retrib = this.takeCounter();
    let dir, dist;
    if (target) { const to = flat(target.pos.clone().sub(pl.pos)); dist = to.length(); dir = to.normalize(); }
    else { dir = pl.forward(); dist = 8 * (phantom ? 1.5 : 1); }
    if (phantom) dist += 3;
    pl.dodge = null;
    pl.rot = Math.atan2(dir.x, dir.z);
    const speed = phantom ? 46 : 38;
    let mult = (surpresa ? 2 : 1) * (retrib ? 2.5 : 1);
    if (surpresa || retrib || phantom) mult *= this.comboMult();
    mult = Math.min(mult, MAX_MULT);
    this.charge = { dir, speed, t: 0, dur: Math.min(0.6, dist / speed + 0.05), target: phantom ? null : target, phantom, surpresa, retrib, mult, pr, hits: new Set(), last: pl.pos.clone(), stuck: 0 };
    pl.invuln = Math.max(pl.invuln, phantom ? this.charge.dur + 0.2 : 0.25);
    ab.setPose('investida', this.charge.dur + 0.1);
    g.audio.play('investidaV');
    g.fx.groundRing(pl.pos, 1.3, retrib ? GOLD : LILAC, 0.3);
    if (!surpresa) ab.revealOnAttack(false); else this.revealAt = g.time + 1;
    if (phantom) this.combination('relampago_fantasma');
    if (surpresa) this.combination('bote_sombrio');
    if (retrib) this.combination('retribuicao');
  }
  // chamado em Player.update antes de mover (assim a investida respeita colisões e obstáculos)
  applyCharge(pl, dt) {
    const c = this.charge; if (!c) return;
    pl.vel.x = c.dir.x * c.speed; pl.vel.z = c.dir.z * c.speed; pl.vel.y = Math.max(pl.vel.y, 0);
  }
  updateCharge(dt) {
    const c = this.charge; if (!c) return;
    const g = this.game, pl = g.player, pp = pl.pos;
    c.t += dt;
    g.particles.spawn(pp.x, pp.y + 1, pp.z, { life: 0.4, size: 0.9, color: c.retrib ? GOLD : c.phantom ? 0x9ff3ff : LILAC });
    const il = this.ab.lvl('investida'); // Atualização 7: rastro mais rico nos níveis altos
    if (il >= 2) g.particles.spawn(pp.x - c.dir.x * 0.6, pp.y + 0.5 + Math.random(), pp.z - c.dir.z * 0.6, { life: 0.3, size: 0.35, color: 0xe8d8ff });
    if (il >= 3 && Math.random() < 0.5) g.particles.spawn(pp.x + rand(-0.4, 0.4), pp.y + 0.15, pp.z + rand(-0.4, 0.4), { life: 0.5, size: 0.5, color: c.phantom ? 0x9ff3ff : VIOLET });
    const moved = h2(pp, c.last); c.last.copy(pp);
    if (c.t > 0.06 && moved < c.speed * dt * 0.3) c.stuck++;
    // fantasma: atravessa e acerta todos no caminho
    if (c.phantom) {
      for (const e of g.enemies.alive()) {
        if (c.hits.has(e) || e.center().distanceTo(pp.clone().setY(pp.y + 1)) > 1.6) continue;
        c.hits.add(e); e.damage(c.pr.dano * c.mult, c.dir.clone(), 1, 8, 'investida');
        g.fx.shockwave(e.center(), 1.4, 0x9ff3ff, 0.25);
      }
    }
    const tgt = c.target;
    const arrived = tgt && tgt.alive && h2(tgt.pos, pp) < 1.5 + (tgt.type.raio || 0.4);
    if (arrived || c.t >= c.dur || c.stuck >= 2) {
      if (arrived) {
        const heavy = tgt.boss || tgt.tipo === 'pesado';
        tgt.damage(c.pr.dano * c.mult, c.dir.clone(), heavy ? 0.4 : 0.9, heavy ? 3 : 8, 'investida');
        g.fx.shockwave(tgt.center(), 1.8, c.retrib ? GOLD : VIOLET, 0.3);
        g.audio.play(c.retrib ? 'contra' : 'golpe'); g.combat?.hitStop(0.05); g.camRig.shake(0.18);
        if (c.surpresa) tgt._noHelpUntil = g.time + 5;
      } else if (c.stuck >= 2) { g.particles.burst(pp.x, pp.y + 1, pp.z, 12, { speed: 3, color: LILAC, size: 0.3, life: 0.35 }); }
      this.comboWindowT = c.pr.janela;
      pl.vel.x *= 0.15; pl.vel.z *= 0.15;
      this.charge = null;
      this.ab.noise(pp, c.surpresa ? 0 : 7);
    }
  }

  // ======================= Ganchos no dano dos inimigos (enemies.js) =======================
  preHit(e, amount, src) {
    const g = this.game;
    if (this.cages.has(e)) amount *= 1.3;
    // investida: o próximo ataque abre combo
    if (this.comboWindowT > 0 && src !== 'investida' && ATTACKS.has(src)) {
      this.comboWindowT = 0; amount *= 1.5;
      g.combat?.num(e.center().setY(e.headY + 0.6), 'Combo!', 'perfeito'); g.combat?.gainSync(8);
    }
    // posição elevada sobre a Plataforma Energética
    if (ATTACKS.has(src) && g.time - this.lastOnPlatformT < 0.25) amount *= 1.15;
    // modificador Sinergia: golpes logo depois de uma combinação
    if (g.time - (this.combT ?? -9) < 0.6) amount *= g.evolution?.extra('combinacao') ?? 1;
    // equilíbrio: chefes resistem um pouco aos poderes novos (continuam exigindo estratégia)
    if (e.boss && NEW_POWER_SET.has(src)) amount *= 0.8;
    if (g.sombras) amount = g.sombras.preHit(e, amount, src); // Atualização 8
    return amount;
  }
  postHit(e, amount, src) {
    const g = this.game, n = [0, 1, 2][this.tal('golpes_multiplos')];
    if (n && ['pulso', 'disparo', 'projecao'].includes(src) && amount > 1) {
      const c = e.center();
      const near = g.enemies.alive().filter(o => o !== e && o.center().distanceTo(c) < 6).sort((a, b) => a.center().distanceTo(c) - b.center().distanceTo(c)).slice(0, n);
      const k = n >= 2 ? 0.65 : 0.5;
      for (const o of near) {
        const oc = o.center();
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([c, oc]), new THREE.LineBasicMaterial({ color: LILAC, transparent: true, opacity: 1 }));
        g.fx.add(line, 0.25, (t) => { line.material.opacity = 1 - t; }, () => { line.geometry.dispose(); line.material.dispose(); });
        g.particles.burst(oc.x, oc.y, oc.z, 8, { speed: 3, color: LILAC, size: 0.25, life: 0.3 });
        o.damage(amount * k, flat(oc.clone().sub(c)).normalize(), 0.3, 3, 'cadeia');
      }
    }
    if (!e.alive && this.cages.has(e)) this.releaseCage(e, 'morte');
  }
  // armadura (poise) contra Quebra-armaduras
  poiseMult() { return [1, 0.5, 0][this.tal('contra_pesados')]; }
  heavyMult(e) { return (e.boss || ['pesado', 'contencao'].includes(e.tipo)) ? [1, 1.25, 1.5][this.tal('contra_pesados')] : 1; }

  // ======================= Ganchos na Violeta (player.js) =======================
  // Devolve um texto (golpe absorvido) ou o novo valor do dano.
  guard(amount, from, tipo, info) {
    const g = this.game, ab = this.ab;
    const area = tipo === 'explosao' || info?.bloqueavel === false;
    if (area) {
      if (info?.perigo === 'imbloqueavel') return amount;
      const cont = this.tal('contencao_area');
      if (cont && (ab.shieldUp || this.exp)) {
        if (cont >= 2) { g.audio.play('bloqueio'); g.combat?.num(g.player.pos.clone().setY(g.player.pos.y + 2.2), 'Contido', 'perfeito'); if (this.exp) this.expMat.uniforms.uHit.value = 1; else ab.shieldMat.uniforms.uHit.value = 1; return 'contencao'; }
        amount *= 0.4;
      }
    } else if (this.exp) { this.hitExpansive(amount); return 'expansivo'; }
    // Campo corporal
    if (this.shell.hp > 0 && amount > 0) {
      const a = Math.min(this.shell.hp, amount);
      this.shell.hp -= a; amount -= a; this.shell.flash = 1;
      g.audio.play('bloqueio');
      if (this.shell.hp <= 0) this.breakShell();
      if (amount <= 0) return 'corporal';
    }
    return amount;
  }
  breakShell() {
    const g = this.game, pp = g.player.pos, lv = this.tal('campo_corporal');
    this.shell.cd = lv >= 2 ? 8 : 12;
    const c = pp.clone().setY(pp.y + 1);
    g.particles.burst(c.x, c.y, c.z, 30, { speed: 5, color: TEAL, size: 0.35, grav: 4, life: 0.5 });
    if (lv >= 2) {
      g.fx.shockwave(c, 3, TEAL, 0.35);
      for (const e of g.enemies.alive()) { const to = e.center().sub(c); if (to.length() < 3.2) e.damage(6, flat(to).normalize(), 0.6, 12, 'corporal'); }
    }
  }
  // Queda amortecida (player.js, ao tocar o chão vindo rápido). Devolve true se a queda foi amortecida.
  onHardLanding(p) {
    const lv = this.tal('queda_amortecida'); if (!lv) return false;
    const g = this.game;
    g.fx.groundRing(p, 1.4, LILAC, 0.3);
    if (lv >= 2) {
      const c = p.clone().setY(p.y + 0.5);
      g.fx.shockwave(c, 3.5, VIOLET, 0.35); g.audio.play('campo');
      for (const e of g.enemies.alive()) { const to = e.center().sub(c); if (to.length() < 3.8) e.damage(12, flat(to).normalize(), 0.8, 10, 'queda'); }
    }
    return true;
  }
  // Guardiã e Escudo Expansivo protegem civis (npcs.js)
  protectsCivilian(cv) {
    const g = this.game, ab = this.ab;
    let ok = this.expansiveInside(cv.center(), 0.3);
    if (!ok && this.tal('guardia') >= 1 && ab.shieldUp && h2(cv.pos, g.player.pos) < 4) ok = true;
    if (!ok && (cv._miniShield || 0) > g.time) ok = true;
    if (ok) {
      g.particles.burst(cv.pos.x, 1.2, cv.pos.z, 8, { speed: 2, color: LILAC, size: 0.3, life: 0.35 });
      if (this.tal('guardia') >= 2 && !((cv._miniShield || 0) > g.time)) { cv._miniShield = g.time + 6; g.ui.toast(`${cv.nome || 'Vizinho'} ganhou um mini-escudo`, 'bom'); }
    }
    return ok;
  }
  // energia de exploração (progression.js: locais secretos e fragmentos)
  onExploreReward() { if (this.tal('energia_exploracao') >= 2) this.st.energia = Math.min(this.st.energiaMax, this.st.energia + 30); }
  // Ativação rápida: liga a invisibilidade de graça durante esquiva/impulso (nível 2)
  invisCostMult() {
    const lv = this.tal('ativacao_rapida'), pl = this.game.player;
    if (lv >= 2 && (pl.dodge || pl.dashT > 0)) return 0;
    return lv >= 1 ? 0.5 : 1;
  }
  onVanish() {
    const g = this.game, lv = this.tal('ativacao_rapida'); if (!lv) return;
    for (const e of g.enemies.alive()) {
      if (e.state === 'combate' || e.state === 'busca') { e.state = 'busca'; e.searchT = Math.min(e.searchT || 6, 3); e.detect = Math.min(e.detect, 0.4); }
      if (lv >= 2 && h2(e.pos, g.player.pos) < 15) e.detect = 0;
    }
  }
  // Reserva sombria: primeiros segundos invisível sem gasto
  freeInvis() { const t = [0, 3, 6][this.tal('reserva_sombria')]; return t && this.game.time - (this.ab.invisStart ?? -99) < t; }
  // Ressonância (bloqueio perfeito)
  resonance() { const lv = this.tal('ressonancia'); return { r: [4.5, 6.75, 9][lv], dano: [9, 22, 35][lv], stun: lv ? 2 : 0.9, lv }; }

  // ======================= Quadro =======================
  update(dt) {
    const g = this.game, ab = this.ab, pl = g.player;
    this.comboWindowT = Math.max(0, this.comboWindowT - dt);
    if (this.onEnergyPlatform()) this.lastOnPlatformT = g.time;
    // invisibilidade: desativação gradual e fôlego da sombra
    if (this.wasInvisible && !ab.invisible) {
      const fl = this.tal('desvanecer'); if (fl) this.fadeT = [0, 1.5, 3][fl];
      const fo = this.tal('folego_sombra'); if (fo) this.folegoT = [0, 4, 6][fo];
    }
    if (!this.wasInvisible && ab.invisible) { this.fadeT = 0; }
    this.wasInvisible = ab.invisible;
    this.fadeT = Math.max(0, this.fadeT - dt);
    this.folegoT = Math.max(0, this.folegoT - dt);
    if (this.folegoT > 0 && !ab.invisible) ab.regenDelay = Math.min(ab.regenDelay, 0);
    if (this.revealAt && g.time >= this.revealAt) { this.revealAt = 0; if (ab.invisible) { ab.setInvisible(false); ab.revealT = 1; } }
    pl.setVisualDistort?.(this.distort || (this.fadeT > 0 && !ab.invisible));
    // energia da exploração
    const ex = this.tal('energia_exploracao');
    if (ex && (pl.speed > 1 || !pl.grounded) && !ab.invisible && !this.exp && !this.distort) {
      this.exploreT = (this.exploreT || 0) - dt;
      if (this.exploreT <= 0) { this.exploreT = 0.5; this.exploring = !this.inCombat(); }
      if (this.exploring) this.st.energia = Math.min(this.st.energiaMax, this.st.energia + [0, 3, 6][ex] * dt);
    }
    // Campo corporal
    const cl = this.tal('campo_corporal');
    if (cl) {
      const max = [0, 20, 40][cl];
      if (this.shell.cd > 0) { this.shell.cd -= dt; if (this.shell.cd <= 0) { this.shell.hp = max; this.shell.flash = 0.6; } }
      else if (this.shell.hp <= 0 && !this.shell.init) { this.shell.hp = max; }
      this.shell.init = true;
      this.shell.flash = Math.max(0, this.shell.flash - dt * 2.5);
      const vis = this.shell.hp > 0 && !ab.invisible;
      this.shellMesh.visible = vis;
      if (vis) {
        const p = pl.pos; this.shellMesh.position.set(p.x, p.y + 0.95, p.z); this.shellMesh.rotation.y += dt * 0.8;
        this.shellMat.uniforms.uFade.value = 0.18 + this.shell.flash * 0.8; this.shellMat.uniforms.uHit.value = this.shell.flash;
      }
    }
    // Guardiã nível 2: civis protegidos se recuperam
    if (this.tal('guardia') >= 2) for (const cv of g.npcs.activeCivilians()) {
      if ((cv._miniShield || 0) > g.time || this.expansiveInside(cv.center(), 0.3)) {
        cv.hp = Math.min(cv.maxHp, cv.hp + 6 * dt);
        if (Math.random() < 0.15) g.particles.spawn(cv.pos.x + rand(-0.5, 0.5), rand(0.3, 1.8), cv.pos.z + rand(-0.5, 0.5), { vy: 1, life: 0.5, size: 0.22, color: LILAC });
      }
    }
    // imagens residuais (Esquivas especiais 2)
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const a = this.afterimages[i]; a.t -= dt;
      if (Math.random() < 0.5) g.particles.spawn(a.p.x + rand(-0.3, 0.3), a.p.y + rand(0.2, 1.7), a.p.z + rand(-0.3, 0.3), { life: 0.3, size: 0.3, color: 0xc9a2ff });
      if (a.t <= 0) {
        const c = a.p.clone().setY(a.p.y + 1);
        g.fx.shockwave(c, 3, 0xc9a2ff, 0.3); g.audio.play('golpe');
        for (const e of g.enemies.alive()) { const to = e.center().sub(c); if (to.length() < 3.2) e.damage(18, flat(to).normalize(), 0.8, 8, 'esquiva'); }
        this.afterimages.splice(i, 1);
      }
    }
    // poderes
    for (const [e] of this.cages) if (!e.alive) this.releaseCage(e, 'morte');
    this.updateWaves(dt);
    this.updateShards(dt);
    this.updateFlying(dt);
    this.updateStairs(dt);
    this.updateExpansive(dt);
    this.updateDistort(dt);
    this.updateCharge(dt);
    this.game.sombras?.update(dt); // Atualização 8
    this.game.luz?.update(dt); // Atualização 9
  }
  addAfterimage(p) { this.afterimages.push({ p: p.clone(), t: 0.35 }); }

  isActive(id) {
    if (id === 'escudo_expansivo') return !!this.exp;
    if (id === 'distorcao') return this.distort;
    if (id === 'investida') return !!this.charge;
    if (id === 'plataforma_energetica') return !!this.stairs;
    if (id === 'prisao_energetica') return this.cages.size > 0;
    if (id === 'projecao') return this.waves.length > 0;
    return this.game.sombras?.isActive(id) || this.game.luz?.isActive(id) || false; // Atualizações 8 e 9
  }
  cancelAll() {
    const g = this.game;
    this.waves.forEach(w => { g.scene.remove(w.grp); w.mat.disposeEnergy(); }); this.waves = [];
    this.shards.forEach(s => { g.scene.remove(s.m); s.mat.disposeEnergy(); }); this.shards = [];
    for (const [e] of [...this.cages]) this.releaseCage(e, 'morte');
    this.flying = []; this.afterimages = [];
    this.clearStairs();
    if (this.exp) { this.exp = null; this.expMesh.visible = false; }
    this.setDistort(false);
    this.charge = null; this.comboWindowT = 0; this.revealAt = 0; this.fadeT = 0;
    this.game.sombras?.cancelAll(); // Atualização 8
    this.game.luz?.cancelAll(); // Atualização 9
  }
  // Novo poder liberado pela árvore: vai para a segunda barra (tecla Y)
  grant(id) {
    const g = this.game, s = g.state, a = ABILITY_BY_ID[id];
    if (!s.desbloqueados.includes(id)) s.desbloqueados.push(id);
    s.loadoutAlt ||= Array(9).fill(null);
    const bar2 = s.barraAlt ? s.loadout : s.loadoutAlt;
    if (!s.loadout.includes(id) && !s.loadoutAlt.includes(id)) {
      const i = bar2.indexOf(null);
      if (i >= 0) bar2[i] = id;
    }
    const i2 = bar2.indexOf(id), i1 = (s.barraAlt ? s.loadoutAlt : s.loadout).indexOf(id);
    const where = i2 >= 0 ? `barra 2 (aperte Y), tecla ${i2 + 1}` : i1 >= 0 ? `barra 1, tecla ${i1 + 1}` : 'escolha uma tecla no menu Poderes (K)';
    g.ui.toast(`Novo poder: ${a.nome} · ${where}`, 'especial');
  }
}
export { NEW_POWERS };
