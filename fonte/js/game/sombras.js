// Atualização 8 (Capítulo 3): poderes de sombra da Violeta.
// Teleporte Sombrio, Correntes de Sombra, Clone de Sombra e Onda de Escuridão.
// Seguem as mesmas regras dos outros poderes: energia e recarga (powers.begin), fadiga, modificadores (abilities.p),
// barulho, poses e sons. O visual mistura fumaça escura (mistura normal) com bordas de energia violeta (aditivas),
// para ler como "sombra" mesmo sem pós-processamento (celular).
import { THREE, clamp, rand } from '../core/util.js';
import { energyMaterial } from '../core/fx.js';
import { buildCharacter, animateCharacter } from '../world/models.js';
import { CHARACTERS } from '../data/characters.js';
import { Enemy } from './enemies.js';
import { CombatAI } from './ai.js';

export const SHADOW_POWERS = ['teleporte_sombrio', 'correntes_sombra', 'clone_sombra', 'onda_escuridao'];
const SHADOW_SET = new Set(SHADOW_POWERS);
const CORE = 0x0b0314, EDGE = 0x9a5cff, HOT = 0xd59bff, DEEP = 0x4a1d8a;
const flat = (v) => new THREE.Vector3(v.x, 0, v.z);
const h2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const WALL = (b) => ['predio', 'caixote', 'movel', 'muro', 'porta', 'poste'].includes(b.tag);

// Material de sombra: núcleo quase preto com borda violeta que escorre para cima.
function shadowMaterial({ opacity = 0.92, rim = EDGE, core = CORE } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uRim: { value: new THREE.Color(rim) }, uCore: { value: new THREE.Color(core) }, uOpacity: { value: opacity }, uFlash: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uRim; uniform vec3 uCore; uniform float uOpacity; uniform float uFlash; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 V = normalize(cameraPosition - vW);
        float f = pow(1.0 - abs(dot(normalize(vN), V)), 2.0);
        float flow = sin(vW.y * 8.0 - uTime * 5.0 + sin(vW.x * 3.1 + vW.z * 2.3 + uTime * 1.3) * 2.0) * 0.5 + 0.5;
        float vein = smoothstep(0.82, 1.0, flow);
        vec3 c = mix(uCore, uRim, clamp(f * 0.95 + vein * 0.35, 0.0, 1.0)) * (1.0 + f * 1.8) + uRim * uFlash;
        gl_FragColor = vec4(c, uOpacity * (0.7 + f * 0.3));
      }`,
    transparent: true, depthWrite: true, toneMapped: false,
  });
}

export class Sombras {
  constructor(game) {
    this.game = game;
    this.puffs = []; this.chains = new Map(); this.waves = []; this.clone = null;
    this.puffGeo = new THREE.IcosahedronGeometry(1, 1);
    this.linkGeo = new THREE.TorusGeometry(0.2, 0.055, 6, 12);
    this.ringGeo = new THREE.RingGeometry(0.9, 1, 64);
    this.discGeo = new THREE.RingGeometry(0.35, 0.92, 64);
    this.sealGeo = new THREE.RingGeometry(0.7, 1, 6, 1);
    this.chainMat = shadowMaterial({ opacity: 1, rim: 0xd2a6ff, core: 0x2a0f52 });
    this.cloneMat = shadowMaterial({ opacity: 0.88 });
    this.sealMat = new THREE.MeshBasicMaterial({ color: HOT, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3();
    this.patchEnemies();
  }
  get ab() { return this.game.abilities; }
  get pw() { return this.game.powers; }

  // ======================= Ganchos =======================
  // Inimigos distraídos pelo clone ou cegos pela onda deixam de enxergar a Violeta.
  patchEnemies() {
    const self = this;
    if (!Enemy.prototype.__sombras) {
      const see = Enemy.prototype.canSeePlayer;
      Enemy.prototype.canSeePlayer = function () {
        const S = this.game.sombras;
        if (S && !this.boss) {
          if ((this._cegoAte || 0) > this.game.time) return false;
          if (S.clone && this._isca === S.clone && h2(this.pos, this.game.player.pos) > 3.2) return false;
        }
        return see.call(this);
      };
      Enemy.prototype.__sombras = true;
    }
    if (!CombatAI.prototype.__sombras) {
      const tp = CombatAI.prototype.targetPos;
      CombatAI.prototype.targetPos = function () {
        const S = this.g.sombras, e = this.e;
        if (S?.clone && e._isca === S.clone && !e.boss) return S.clone.pos;
        return tp.call(this);
      };
      CombatAI.prototype.__sombras = true;
    }
    void self;
  }
  // Chamado por powers.preHit: golpe pelas costas depois do teleporte.
  preHit(e, amount, src) {
    const g = this.game;
    if ((e._costasAte || 0) > g.time && src !== 'teleporte_sombrio') {
      e._costasAte = 0; amount *= e._costasBonus || 1.5;
      g.combat?.num(e.center().setY(e.headY + 0.6), 'Pelas costas!', 'perfeito');
      this.burstShadow(e.center(), 6, 0.9);
    }
    if (this.chains.has(e)) amount *= 1.15;
    return amount;
  }
  // Recompensa de missão / save: libera o poder e põe na barra 2.
  awaken(id, silent = false) {
    const g = this.game;
    const had = g.state.desbloqueados.includes(id);
    g.powers.grant(id);
    if (!had && !silent) {
      const a = this.ab; g.audio.play('nivel');
      const pp = g.player.pos;
      this.burstShadow(pp.clone().setY(pp.y + 1), 14, 1.4);
      g.particles.ring(pp.x, pp.y + 0.2, pp.z, 2.4, 40, { color: EDGE, speed: 5, life: 0.8 });
      g.ui.banner(`Novo poder de sombra: ${(a && this.name(id)) || id}`, this.desc(id));
    }
  }
  name(id) { return { teleporte_sombrio: 'Teleporte Sombrio', correntes_sombra: 'Correntes de Sombra', clone_sombra: 'Clone de Sombra', onda_escuridao: 'Onda de Escuridão' }[id]; }
  desc(id) {
    return {
      teleporte_sombrio: 'Mire num inimigo e use para reaparecer atrás dele. O próximo golpe nas costas causa mais dano. Fica na barra 2 (Y).',
      correntes_sombra: 'Mire num inimigo: correntes prendem ele e quem estiver perto. Fica na barra 2 (Y).',
      clone_sombra: 'Deixa uma cópia de sombra que atrai os inimigos. Use para passar sem ser vista. Fica na barra 2 (Y).',
      onda_escuridao: 'Golpe em área: empurra, causa dano e cega os inimigos por um momento. Fica na barra 2 (Y).',
    }[id];
  }

  activate(id) {
    switch (id) {
      case 'teleporte_sombrio': return this.teleport();
      case 'correntes_sombra': return this.chain();
      case 'clone_sombra': return this.makeClone();
      case 'onda_escuridao': return this.wave();
      default: return undefined;
    }
  }
  isActive(id) {
    if (id === 'clone_sombra') return !!this.clone;
    if (id === 'correntes_sombra') return this.chains.size > 0;
    if (id === 'onda_escuridao') return this.waves.length > 0;
    return false;
  }
  handles(id) { return SHADOW_SET.has(id); }

  // ======================= Fumaça de sombra =======================
  puff(pos, size = 0.6, life = 0.8, vel = null, color = 0x160725) {
    if (this.puffs.length > 90) { const o = this.puffs.shift(); this.game.scene.remove(o.m); o.m.material.dispose(); }
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false, fog: true });
    const m = new THREE.Mesh(this.puffGeo, mat);
    m.position.copy(pos); m.scale.setScalar(size * 0.4); m.rotation.set(rand(0, 6), rand(0, 6), 0);
    this.game.scene.add(m);
    this.puffs.push({ m, t: 0, life, size, vel: vel || new THREE.Vector3(rand(-0.6, 0.6), rand(0.4, 1.2), rand(-0.6, 0.6)) });
  }
  burstShadow(c, n = 10, spread = 1, color) {
    const g = this.game, k = g.gfx?.eff?.efeitos === 0 ? 0.5 : 1;
    for (let i = 0; i < Math.round(n * k); i++) {
      const v = new THREE.Vector3(rand(-1, 1), rand(-0.3, 1), rand(-1, 1)).normalize().multiplyScalar(rand(1, 3) * spread);
      this.puff(c.clone().addScaledVector(v, 0.15), rand(0.45, 0.85) * spread, rand(0.6, 1.0), v, color);
    }
    g.particles.burst(c.x, c.y, c.z, Math.round(n * 1.6), { speed: 4 * spread, color: EDGE, size: 0.32, life: 0.5 });
  }
  updatePuffs(dt) {
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const p = this.puffs[i]; p.t += dt;
      const k = p.t / p.life;
      if (k >= 1) { this.game.scene.remove(p.m); p.m.material.dispose(); this.puffs.splice(i, 1); continue; }
      p.m.position.addScaledVector(p.vel, dt); p.vel.multiplyScalar(Math.exp(-2.5 * dt)); p.vel.y += 0.6 * dt;
      p.m.scale.setScalar(p.size * (0.4 + k * 0.9));
      p.m.material.opacity = 0.75 * (1 - k) * (1 - k);
      p.m.rotation.y += dt * 0.8;
    }
  }

  // ======================= 1. Teleporte Sombrio =======================
  freeSpot(x, y, z) {
    const c = this.game.colliders;
    return !c.pointInside(x, y + 0.9, z, WALL) && !c.pointInside(x + 0.3, y + 0.9, z, WALL) && !c.pointInside(x - 0.3, y + 0.9, z, WALL) && !c.pointInside(x, y + 0.9, z + 0.3, WALL) && !c.pointInside(x, y + 0.9, z - 0.3, WALL);
  }
  teleport() {
    const g = this.game, ab = this.ab, pl = g.player, id = 'teleporte_sombrio';
    if (!ab.ready(id)) { ab.notReady(id); return; }
    const pr0 = ab.p(id);
    const target = this.pw.pickTarget(pr0.alcance, 0.3);
    const from = pl.pos.clone();
    let dest = null, look = null;
    if (target) {
      const dir = flat(target.pos.clone().sub(pl.pos)); if (dir.lengthSq() < 0.01) dir.copy(pl.forward()); dir.normalize();
      const off = (target.type.raio || 0.5) + 1.2;
      const tries = [0, 0.7, -0.7, 1.4, -1.4, Math.PI];
      for (const a of tries) {
        const d = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
        const x = target.pos.x + d.x * off, z = target.pos.z + d.z * off;
        const tc = target.center();
        const blocked = g.colliders.raycast(tc.x, tc.y, tc.z, x, tc.y, z, WALL);
        const y = g.colliders.groundAt(x, z, Math.max(0, (target.type.voa ? pl.pos.y : target.pos.y)) + 1.2);
        if (!blocked && this.freeSpot(x, y, z)) { dest = new THREE.Vector3(x, y, z); break; }
      }
      look = target.pos;
    }
    if (!dest) {
      const f = pl.forward(); let dist = pr0.semAlvo;
      const o = pl.pos.clone().setY(pl.pos.y + 1);
      const hit = g.colliders.raycast(o.x, o.y, o.z, o.x + f.x * dist, o.y, o.z + f.z * dist, WALL);
      if (hit) dist = hit.t * dist - 0.7;
      if (dist < 1.5) { g.ui.toast('Sem espaço para o Teleporte Sombrio', 'info'); g.audio.play('semEnergia'); return; }
      const x = pl.pos.x + f.x * dist, z = pl.pos.z + f.z * dist;
      dest = new THREE.Vector3(x, g.colliders.groundAt(x, z, pl.pos.y + 1.2), z);
      if (!this.freeSpot(dest.x, dest.y, dest.z)) { g.ui.toast('Sem espaço para o Teleporte Sombrio', 'info'); g.audio.play('semEnergia'); return; }
    }
    const pr = this.pw.begin(id); if (!pr) return;
    // saída: a silhueta implode numa nuvem
    this.burstShadow(from.clone().setY(from.y + 1), 12, 1);
    g.fx.groundRing(from, 1.6, EDGE, 0.4);
    this.trail(from, dest);
    pl.pos.copy(dest); pl.vel.set(0, 0, 0);
    if (look) {
      const d = flat(look.clone().sub(dest)).normalize();
      pl.rot = Math.atan2(d.x, d.z);
      g.camRig.yaw = Math.atan2(-d.x, -d.z);
    }
    pl.invuln = Math.max(pl.invuln, 0.4); pl.cast = 0.3; ab.setPose('teleporte', 0.4);
    // chegada
    const c = dest.clone().setY(dest.y + 1);
    this.burstShadow(c, 14, 1.2);
    g.fx.shockwave(c, 2.2, EDGE, 0.35); g.fx.groundRing(dest, 2.4, HOT, 0.45);
    g.gfx?.ripple?.(c, 3, 0.5);
    g.audio.play('sombraTeleporte'); g.camRig.shake(0.12);
    if (target && target.alive) {
      target._costasAte = g.time + 1.6; target._costasBonus = pr.bonus;
      if (target.boss) target.stun = Math.max(target.stun, 0.25);
      else { target.stun = Math.max(target.stun, pr.desorienta); target.ai?.cancelAct(); target.knock.set(0, 0, 0); }
      g.combat?.num(target.center().setY(target.headY + 0.3), 'Desorientado', 'interrompido');
    }
    if (!ab.invisible) ab.noise(dest, 3);
    g.missions.notify('sombra', { id });
  }
  trail(a, b) {
    const g = this.game, n = Math.min(10, Math.ceil(a.distanceTo(b) / 1.2));
    for (let i = 1; i < n; i++) {
      const p = a.clone().lerp(b, i / n).setY(a.y + 1 + Math.sin(i / n * Math.PI) * 0.8);
      this.puff(p, 0.45, 0.45 + i * 0.03, new THREE.Vector3(0, 0.5, 0));
      g.particles.spawn(p.x, p.y, p.z, { life: 0.35, size: 0.4, color: HOT });
    }
  }

  // ======================= 2. Correntes de Sombra =======================
  chain() {
    const g = this.game, ab = this.ab, pl = g.player, id = 'correntes_sombra';
    if (!ab.ready(id)) { ab.notReady(id); return; }
    const pr0 = ab.p(id);
    const free = (e) => !this.chains.has(e) && !(e.trapped > 0) && !this.pw.isCaged(e);
    const main = this.pw.pickTarget(pr0.alcance, 0.35, free);
    if (!main) { g.ui.toast('Nenhum alvo à frente para as Correntes de Sombra', 'info'); g.audio.play('semEnergia'); return; }
    const pr = this.pw.begin(id); if (!pr) return;
    pl.cast = 0.5; ab.setPose('correntes', 0.55);
    if (!this.pw.surprise()) ab.revealOnAttack(false);
    const mc = main.center();
    const list = [main, ...g.enemies.alive().filter(e => e !== main && free(e) && e.center().distanceTo(mc) < pr.raio).sort((a, b) => a.center().distanceTo(mc) - b.center().distanceTo(mc))].slice(0, pr.alvos);
    for (const e of list) this.bind(e, pr);
    // feixe da mão até o alvo principal
    const hand = pl.pos.clone().setY(pl.pos.y + 1.3);
    this.trail(hand, mc);
    g.fx.groundRing(main.pos, pr.raio, EDGE, 0.5);
    g.audio.play('sombraCorrente'); g.camRig.shake(0.1);
    g.ui.toast(list.length > 1 ? `${list.length} inimigos acorrentados` : 'Inimigo acorrentado', 'info');
    g.missions.notify('sombra', { id, n: list.length });
    for (let i = 0; i < list.length; i++) g.missions.notify('acorrentado', { id });
  }
  bind(e, pr) {
    const g = this.game;
    const boss = !!e.boss;
    if (boss && (e._chainImmune || 0) > g.time) { g.combat?.num(e.center().setY(e.headY + 0.3), 'Resistente', 'resiste'); return; }
    if (boss) e._chainImmune = g.time + 10;
    const strong = !boss && ((e.type.poise || 0) >= 0.4 || ['pesado', 'contencao'].includes(e.tipo));
    const dur = boss ? 0.8 : pr.duracao;
    const escape = strong ? dur * 0.45 : dur;
    const strands = 4, links = 8;
    const inst = new THREE.InstancedMesh(this.linkGeo, this.chainMat, strands * links);
    inst.frustumCulled = false; inst.castShadow = false;
    const seal = new THREE.Mesh(this.sealGeo, this.sealMat); seal.rotation.x = -Math.PI / 2;
    const r = (e.type.raio || 0.5) + 1.1;
    seal.scale.setScalar(r);
    g.scene.add(inst); g.scene.add(seal);
    const anchors = [];
    for (let i = 0; i < strands; i++) { const a = i / strands * Math.PI * 2 + rand(-0.3, 0.3); anchors.push([Math.cos(a) * r, Math.sin(a) * r]); }
    this.chains.set(e, { inst, seal, anchors, strands, links, t: 0, dur, escape, strong, boss, tick: 0, dps: pr.dps });
    e.ai?.cancelAct(); e.knock.set(0, 0, 0);
    if (boss) e.boss?.cancel?.();
    const c = e.center();
    this.burstShadow(new THREE.Vector3(c.x, e.pos.y + 0.2, c.z), 6, 0.8);
  }
  // chamado por Enemy.update (via powers.cageUpdate): true = preso, não age neste quadro
  chainUpdate(e, dt) {
    const ch = this.chains.get(e); if (!ch) return false;
    const g = this.game;
    if (!e.alive) { this.release(e, 'morte'); return false; }
    ch.t += dt;
    e.ai?.cancelAct(); e.knock.set(0, 0, 0); e.stun = Math.max(e.stun, 0.15);
    // dano contínuo em pulsos de meio segundo
    ch.tick += dt;
    if (ch.tick >= 0.5) { ch.tick = 0; if (ch.dps > 0) e.damage(ch.dps * 0.5, new THREE.Vector3(0, 0, 0), 0, 0, 'correntes_sombra'); }
    if (!this.chains.has(e)) return false; // pode ter morrido no dano
    const base = e.type.voa ? e.pos.clone().setY(Math.max(0, e.pos.y - 2)) : e.pos.clone();
    const grow = clamp(ch.t / 0.3, 0, 1);
    const top = e.center();
    const shake = ch.strong ? Math.sin(ch.t * 38) * 0.06 * (ch.t / ch.escape) : 0;
    let k = 0;
    for (let s = 0; s < ch.strands; s++) {
      const [ax, az] = ch.anchors[s];
      const a = this._p.set(base.x + ax, base.y + 0.02, base.z + az);
      for (let l = 0; l < ch.links; l++) {
        const u = (l / (ch.links - 1)) * grow;
        const x = a.x + (top.x - a.x) * u + shake, z = a.z + (top.z - a.z) * u;
        const y = a.y + (top.y - 0.15 - a.y) * u - Math.sin(u * Math.PI) * 0.25;
        const dir = new THREE.Vector3(top.x - a.x, top.y - a.y, top.z - a.z).normalize();
        this._q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        if (l % 2) this._q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2));
        this._s.setScalar(grow > 0.05 ? 1 : 0.01);
        this._m.compose(new THREE.Vector3(x, y, z), this._q, this._s);
        ch.inst.setMatrixAt(k++, this._m);
      }
    }
    ch.inst.instanceMatrix.needsUpdate = true;
    if (Math.random() < dt * 14) { const [ax, az] = ch.anchors[Math.floor(Math.random() * ch.strands)]; const u = Math.random() * grow; g.particles.spawn(base.x + ax + (top.x - base.x - ax) * u, base.y + (top.y - base.y) * u, base.z + az + (top.z - base.z - az) * u, { life: 0.35, size: 0.3, color: HOT }); }
    ch.seal.position.set(base.x, base.y + 0.05, base.z); ch.seal.rotation.z += dt * 1.4;
    const left = ch.escape - ch.t;
    this.sealMat.opacity = 0.85;
    ch.seal.visible = left > 1 || Math.sin(ch.t * 22) > 0;
    if (e.root) e.root.rotation.z = ch.strong ? Math.sin(ch.t * 18) * 0.1 : 0;
    if (Math.random() < dt * 6) this.puff(new THREE.Vector3(base.x + rand(-0.8, 0.8), base.y + 0.1, base.z + rand(-0.8, 0.8)), 0.35, 0.6, new THREE.Vector3(0, 0.8, 0));
    if (ch.t >= ch.escape) this.release(e, ch.strong ? 'escape' : 'fim');
    return true;
  }
  release(e, why = 'fim') {
    const ch = this.chains.get(e); if (!ch) return;
    const g = this.game;
    this.chains.delete(e);
    g.scene.remove(ch.inst); g.scene.remove(ch.seal); ch.inst.dispose();
    if (e.root) e.root.rotation.z = 0;
    const c = e.center();
    g.particles.burst(c.x, c.y, c.z, why === 'escape' ? 30 : 16, { speed: why === 'escape' ? 7 : 4, color: EDGE, size: 0.3, grav: 5, life: 0.5 });
    if (why === 'escape') { g.combat?.num(c.setY(e.headY + 0.3), 'Arrebentou!', 'interrompido'); g.audio.play('quebraGuarda'); }
    if (e.alive && why !== 'morte') { e.state = 'combate'; e.detect = 1; e.lastSeen.copy(g.player.pos); }
  }

  // ======================= 3. Clone de Sombra =======================
  makeClone() {
    const g = this.game, ab = this.ab, pl = g.player, id = 'clone_sombra';
    if (this.clone) { this.endClone(false); }
    const pr = this.pw.begin(id); if (!pr) return;
    if (!this.cloneRig) {
      const v = { ...CHARACTERS.violeta.visual, ...(g.evolution?.lookVisual?.() || {}) };
      this.cloneRig = buildCharacter(v);
      this.cloneRig.root.traverse(o => { if (o.isMesh) { o.material = this.cloneMat; o.castShadow = false; o.receiveShadow = false; } });
      if (this.cloneRig.blob) this.cloneRig.blob.visible = false;
    }
    const rig = this.cloneRig;
    rig.root.position.copy(pl.pos); rig.root.rotation.y = pl.rig.root.rotation.y;
    rig.root.scale.setScalar(0.01);
    g.scene.add(rig.root);
    this.clone = { pos: rig.root.position, t: 0, dur: pr.duracao, hp: pr.vida, max: pr.vida, pr, scan: 0, hitFlash: 0 };
    // a Violeta desliza para o lado e deixa a sombra no lugar
    const side = new THREE.Vector3(-pl.forward().z, 0, pl.forward().x);
    pl.vel.x += side.x * 7; pl.vel.z += side.z * 7;
    ab.setPose('clone', 0.4); pl.cast = 0.2;
    this.burstShadow(pl.pos.clone().setY(pl.pos.y + 1), 10, 0.9);
    g.fx.groundRing(pl.pos, 1.8, EDGE, 0.5);
    g.audio.play('sombraClone');
    // chama a atenção de quem está por perto
    ab.noise(rig.root.position, pr.raio);
    this.lure(true);
    g.missions.notify('sombra', { id });
  }
  lure(first = false) {
    const g = this.game, cl = this.clone; if (!cl) return 0;
    let n = 0;
    for (const e of g.enemies.alive()) {
      if (e.boss || e.type.foge || e.trapped > 0) continue;
      if (h2(e.pos, cl.pos) > cl.pr.raio) continue;
      if (e._isca !== cl) { e._isca = cl; n++; }
      e.lastSeen.copy(cl.pos); e.lastSeen.y = 0;
      if (e.state !== 'combate') { e.state = 'busca'; e.searchT = Math.max(e.searchT || 0, 4); e.detect = Math.max(e.detect, 0.5); }
    }
    if (n && !first) g.missions.notify('distraido', { n });
    if (first && n) { g.missions.notify('distraido', { n }); g.ui.toast(n > 1 ? `${n} inimigos foram atrás do clone` : 'Um inimigo foi atrás do clone', 'info'); }
    return n;
  }
  updateClone(dt) {
    const cl = this.clone; if (!cl) return;
    const g = this.game, rig = this.cloneRig;
    cl.t += dt;
    const sIn = clamp(cl.t / 0.25, 0, 1);
    rig.root.scale.setScalar(Math.max(0.01, sIn));
    animateCharacter(rig, dt, { speed: 0, grounded: true });
    this.cloneMat.uniforms.uOpacity.value = 0.88 * (cl.dur - cl.t < 1 ? (Math.sin(cl.t * 24) > 0 ? 1 : 0.45) : 1);
    cl.hitFlash = Math.max(0, cl.hitFlash - dt * 3); this.cloneMat.uniforms.uFlash.value = cl.hitFlash;
    // vira para o inimigo mais próximo
    let near = null, nd = 1e9;
    for (const e of g.enemies.alive()) { const d = h2(e.pos, cl.pos); if (d < nd) { nd = d; near = e; } }
    if (near) { const d = flat(near.pos.clone().sub(cl.pos)); rig.root.rotation.y = Math.atan2(d.x, d.z); }
    cl.scan -= dt;
    if (cl.scan <= 0) { cl.scan = 0.6; this.lure(); }
    // apanha de quem chega perto (e um pouco dos atiradores)
    for (const e of g.enemies.alive()) {
      if (e._isca !== cl || e.stun > 0 || this.chains.has(e)) continue;
      const d = h2(e.pos, cl.pos);
      const ranged = ['atirador', 'sentinela'].includes(e.tipo) || e.type.voa;
      if (d < 2.6) { cl.hp -= 12 * dt; cl.hitFlash = 0.6; }
      else if (ranged && e.state === 'combate' && d < cl.pr.raio) cl.hp -= 3.5 * dt;
    }
    if (Math.random() < dt * 8) this.puff(cl.pos.clone().add(new THREE.Vector3(rand(-0.3, 0.3), rand(0.2, 1.6), rand(-0.3, 0.3))), 0.3, 0.7, new THREE.Vector3(rand(-0.2, 0.2), 0.9, rand(-0.2, 0.2)));
    if (cl.t >= cl.dur || cl.hp <= 0) this.endClone(true);
  }
  endClone(burst = true) {
    const cl = this.clone; if (!cl) return;
    const g = this.game;
    const c = cl.pos.clone().setY(cl.pos.y + 1);
    for (const e of g.enemies.list || g.enemies.alive()) if (e._isca === cl) e._isca = null;
    g.scene.remove(this.cloneRig.root);
    this.clone = null;
    this.burstShadow(c, 14, 1.1);
    if (burst && cl.pr.explosao > 0) {
      g.fx.shockwave(c, 3.5, EDGE, 0.35); g.audio.play('sombraOnda');
      for (const e of g.enemies.alive()) {
        const to = e.center().sub(c); const d = to.length(); if (d > 3.8) continue;
        e.damage(cl.pr.explosao, flat(to).normalize(), 1, 7, 'clone_sombra');
      }
    }
  }

  // ======================= 4. Onda de Escuridão =======================
  wave() {
    const g = this.game, ab = this.ab, pl = g.player, id = 'onda_escuridao';
    const pr = this.pw.begin(id); if (!pr) return;
    pl.cast = 0.45; pl.invuln = Math.max(pl.invuln, 0.3); ab.setPose('onda', 0.5);
    const c = pl.pos.clone();
    const disc = new THREE.Mesh(this.discGeo, new THREE.MeshBasicMaterial({ color: 0x12041f, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    const edge = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ color: HOT, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.4, 48, 1, true), energyMaterial({ jogador: true, color: DEEP, opacity: 0.8, density: 14 }));
    [disc, edge].forEach(m => { m.rotation.x = -Math.PI / 2; m.position.set(c.x, c.y + 0.06, c.z); g.scene.add(m); });
    wall.position.set(c.x, c.y + 0.7, c.z); g.scene.add(wall);
    this.waves.push({ c, R: pr.raio, pr, t: 0, dur: 0.6, hit: new Set(), disc, edge, wall });
    g.fx.shockwave(c.clone().setY(c.y + 0.5), 1.8, HOT, 0.3);
    g.gfx?.ripple?.(c.clone().setY(c.y + 0.6), pr.raio, 0.7);
    g.audio.play('sombraOnda'); g.camRig.shake(0.35); g.combat?.hitStop?.(0.04);
    this.burstShadow(c.clone().setY(c.y + 0.4), 10, 1.2);
    ab.revealOnAttack(false);
    ab.noise(c, 10);
    g.enemies.destroyProjectiles?.((p) => p.distanceTo(c) < pr.raio * 0.6);
    g.missions.notify('sombra', { id });
  }
  updateWaves(dt) {
    const g = this.game;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i]; w.t += dt;
      const k = clamp(w.t / w.dur, 0, 1), ease = 1 - Math.pow(1 - k, 3), r = Math.max(0.3, w.R * ease);
      w.disc.scale.setScalar(r); w.edge.scale.setScalar(r); w.wall.scale.set(r, 1 - k * 0.7, r);
      w.disc.material.opacity = 0.8 * (1 - k); w.edge.material.opacity = 1 - k * 0.8; w.wall.material.uniforms.uFade.value = 1 - k;
      // fumaça na frente da onda
      const n = Math.random() < 0.5 ? 2 : 1;
      for (let j = 0; j < n; j++) { const a = rand(0, Math.PI * 2); this.puff(new THREE.Vector3(w.c.x + Math.cos(a) * r, w.c.y + 0.3, w.c.z + Math.sin(a) * r), 0.55, 0.7, new THREE.Vector3(Math.cos(a) * 1.5, 0.8, Math.sin(a) * 1.5)); }
      for (const e of g.enemies.alive()) {
        if (w.hit.has(e)) continue;
        const to = e.pos.clone().sub(w.c); const d = Math.hypot(to.x, to.z);
        if (d > r + (e.type.raio || 0.5)) continue;
        w.hit.add(e);
        const heavy = e.boss || e.tipo === 'pesado';
        e.ai?.cancelAct?.();
        e.damage(w.pr.dano, flat(to).normalize(), heavy ? 0.3 : 1, (heavy ? 0.25 : 1) * w.pr.empurrao * (1 - d / (w.R + 1) * 0.4), 'onda_escuridao');
        if (!e.boss) {
          e._cegoAte = g.time + w.pr.cegueira;
          if (e.state === 'combate') { e.state = 'busca'; e.searchT = w.pr.cegueira + 2; e.lostT = 4; }
          e.detect = Math.min(e.detect, 0.2);
          g.combat?.num(e.center().setY(e.headY + 0.3), 'Cego', 'interrompido');
          g.missions.notify('cegado');
        }
      }
      if (k >= 1) {
        [w.disc, w.edge].forEach(m => { g.scene.remove(m); m.material.dispose(); });
        g.scene.remove(w.wall); w.wall.geometry.dispose(); w.wall.material.disposeEnergy();
        this.waves.splice(i, 1);
      }
    }
  }
  // névoa sobre a cabeça de quem está cego
  updateBlind(dt) {
    const g = this.game;
    if (Math.random() > dt * 10) return;
    for (const e of g.enemies.alive()) if ((e._cegoAte || 0) > g.time) this.puff(new THREE.Vector3(e.pos.x + rand(-0.3, 0.3), e.headY + 0.1, e.pos.z + rand(-0.3, 0.3)), 0.35, 0.6, new THREE.Vector3(0, 0.5, 0));
  }

  // ======================= Loop =======================
  update(dt) {
    const t = this.game.time;
    this.chainMat.uniforms.uTime.value = t; this.cloneMat.uniforms.uTime.value = t;
    for (const [e] of this.chains) if (!e.alive) this.release(e, 'morte');
    this.updateWaves(dt);
    this.updateClone(dt);
    this.updateBlind(dt);
    this.updatePuffs(dt);
  }
  cancelAll() {
    const g = this.game;
    for (const [e] of [...this.chains]) this.release(e, 'morte');
    if (this.clone) this.endClone(false);
    for (const w of this.waves) { [w.disc, w.edge].forEach(m => { g.scene.remove(m); m.material.dispose(); }); g.scene.remove(w.wall); w.wall.geometry.dispose(); w.wall.material.disposeEnergy(); }
    this.waves = [];
    for (const p of this.puffs) { g.scene.remove(p.m); p.m.material.dispose(); }
    this.puffs = [];
  }
}
