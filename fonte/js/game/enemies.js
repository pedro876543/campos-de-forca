import { THREE, rand, damp, angleLerp } from '../core/util.js';
import { buildDrone, buildAgent, buildCharacter, animateCharacter, buildEnemyModel } from '../world/models.js';
import { energyMaterial, labelSprite, glow } from '../core/fx.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { SPAWN_GROUPS } from '../data/missions.js';
import { addXP } from './effects.js';
import { CombatAI, Telegraphs, Traps } from './ai.js';
import { BossBrain } from './boss.js';
import { DIFFICULTY } from '../data/combat.js';

const diffOf = (g) => DIFFICULTY[g.settings?.dificuldade] || DIFFICULTY.normal;
const SIGHT_BLOCK = b => b.tag === 'predio' || b.tag === 'caixote' || b.tag === 'movel' || b.tag === 'muro' || b.tag === 'porta';

export class Enemy {
  constructor(mgr, def, grupo) {
    this.mgr = mgr; this.game = mgr.game; this.grupo = grupo;
    this.type = ENEMY_TYPES[def.tipo]; this.tipo = def.tipo;
    this.hp = this.maxHp = this.type.vida;
    this.alive = true; this.state = 'patrulha'; this.detect = 0; this.lostT = 0;
    this.patrol = (def.patrulha || [def.pos]).map(([x, z]) => new THREE.Vector3(x, 0, z)); this.wp = 0;
    this.miraCivis = !!def.miraCivis;
    this.stun = 0; this.trapped = 0; this.attackCd = rand(0.5, 1.5); this.knock = new THREE.Vector3();
    this.lastSeen = new THREE.Vector3(); this.facing = rand(0, 6.28); this.t = rand(0, 10); this.dying = 0;
    this.fugaEvento = def.fugaEvento || null;
    if (this.type.voa) { this.rig = buildDrone(); }
    else if (this.type.modelo) { this.rig = buildEnemyModel(this.type.modelo); }
    else if (this.type.visual) { this.rig = buildCharacter(this.type.visual); }
    else { this.rig = buildAgent(); }
    this.root = this.rig.root;
    this.pos = this.root.position;
    this.pos.set(def.pos[0], this.type.voa ? this.type.altura : 0, def.pos[1]);
    this.game.scene.add(this.root);
    this.alert = labelSprite('!', '#ff4d6d', 0.9); this.alert.visible = false; this.game.scene.add(this.alert);
    this.query = labelSprite('?', '#ffd23f', 0.9); this.query.visible = false; this.game.scene.add(this.query);
    // barra de vida
    this.bar = new THREE.Group();
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.12), new THREE.MeshBasicMaterial({ color: 0x110c1c, depthTest: false, transparent: true, opacity: 0.8 }));
    this.barFg = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.08), new THREE.MeshBasicMaterial({ color: 0x4ff7e6, depthTest: false }));
    this.barFg.position.z = 0.001; bg.renderOrder = 11; this.barFg.renderOrder = 12;
    this.bar.add(bg, this.barFg); this.bar.visible = false; this.game.scene.add(this.bar);
    this.flash = 0;
    // Atualização 4: barra com rastro de dano, estrelas de atordoamento, IA de combate e chefe
    this.barTrail = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.7 }));
    this.barTrail.position.z = 0.0005; this.barTrail.renderOrder = 11.5; this.bar.add(this.barTrail); this.trailF = 1;
    if (this.type.cor) this.barFg.material.color.set(this.type.cor);
    this.stars = labelSprite('✦ ✦', '#ffd23f', 0.8); this.stars.visible = false; this.game.scene.add(this.stars);
    if (this.type.ia) this.ai = new CombatAI(this);
    if (this.type.chefe) { this.bar.scale.setScalar(0.001); this.boss = new BossBrain(this); }
  }
  get aiState() { return this.ai ? this.ai.state : this.state; }

  center() { return this.pos.clone().add(new THREE.Vector3(0, this.type.voa ? 0 : 1.0, 0)); }
  get headY() { return this.type.voa ? this.pos.y + 0.9 : this.pos.y + 2.35; }

  canSeePlayer() {
    const g = this.game, pl = g.player;
    if (g.abilities.invisible) return false;
    const eye = this.type.voa ? this.pos.clone() : this.pos.clone().setY(this.pos.y + 1.7);
    const tgt = pl.pos.clone().setY(pl.pos.y + 1.2);
    const to = tgt.clone().sub(eye); const d = to.length();
    if (d > this.type.visao * g.abilities.detectMult()) return false;
    const fwd = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
    const flat = new THREE.Vector3(to.x, 0, to.z).normalize();
    if (d > 4 && flat.dot(fwd) < this.type.cone && this.state === 'patrulha') return false;
    return !g.colliders.raycast(eye.x, eye.y, eye.z, tgt.x, tgt.y, tgt.z, SIGHT_BLOCK);
  }

  update(dt) {
    const g = this.game, pl = g.player;
    this.t += dt;
    if (!this.alive) { if (this.boss?.dying) this.boss.updateDeath(dt); else this.updateDeath(dt); return; }
    if (this.cineHeld) { this.flash = Math.max(0, this.flash - dt * 4); this.updateUI(); return; }
    this.flash = Math.max(0, this.flash - dt * 4);

    // presa na esfera
    if (this.trapped > 0) {
      this.ai?.cancelAct();
      this.trapped -= dt;
      const c = this.center();
      this.trapMesh.position.copy(c);
      this.trapMesh.rotation.y += dt;
      this.trapMat.uniforms.uFade.value = this.trapped < 1.5 ? (Math.sin(this.t * 20) > 0 ? 1 : 0.4) : 1;
      if (this.type.voa) this.rig.rotors.forEach(r => r.rotation.y += dt * 4);
      else animateCharacter(this.rig, dt, { speed: 0, grounded: true, scared: false });
      if (this.trapped <= 0) this.release();
      this.updateUI(); return;
    }
    // Atualização 7: preso na Prisão Energética (gaiola)
    if (g.powers?.cageUpdate(this, dt)) { this.updateUI(); return; }

    // percepção
    const see = this.canSeePlayer();
    const dist = this.pos.distanceTo(pl.pos);
    if (see) {
      const rate = (1.4 + Math.max(0, 1 - dist / this.type.visao) * 3.5 + (pl.running ? 1 : 0)) * g.abilities.detectRateMult();
      this.detect = Math.min(1, this.detect + rate * dt);
      this.lastSeen.copy(pl.pos);
      this.lostT = 0;
    } else {
      this.detect = Math.max(0, this.detect - dt * (this.state === 'combate' ? 0.15 : 0.5));
      this.lostT += dt;
    }
    if (this.state !== 'combate' && this.detect >= 1) this.enterCombat();
    if (this.state === 'combate' && this.lostT > 3.5) { this.state = 'busca'; this.searchT = 7; }
    if (this.state === 'busca') { this.searchT -= dt; if (see && this.detect > 0.5) this.enterCombat(); if (this.searchT <= 0) { this.state = 'patrulha'; this.detect = 0; } }

    // atordoado / empurrado
    if (this.stun > 0) {
      this.stun -= dt;
      this.pos.addScaledVector(this.knock, dt);
      this.knock.multiplyScalar(Math.exp(-5 * dt));
      this.collide();
      if (this.type.voa) { this.root.rotation.z = Math.sin(this.t * 30) * 0.3; this.pos.y = damp(this.pos.y, this.type.altura, 3, dt); }
      else if (this.lift) { this.pos.y += this.lift; this.root.rotation.z = Math.sin(this.t * 14) * 0.4; }
      else if (this.ai) this.ai.stunPose(dt);
      this.updateUI(); return;
    }
    this.root.rotation.z = 0;
    if (this.ai?.down > 0) { this.ai.stunPose(dt); this.updateUI(); return; }

    // ladrões fogem pela rota em vez de lutar
    if (this.type.foge) {
      // espera parado (de costas, mexendo na bolsa) até a Violeta chegar perto
      if (!this.fleeing) {
        if (dist < 15) { this.fleeing = true; this.alert.visible = true; setTimeout(() => { this.alert.visible = false; }, 1200); g.ui.toast('O ladrão te viu chegando e disparou!', 'info'); g.audio.play('alerta'); }
        else { animateCharacter(this.rig, dt, { speed: 0, grounded: true }); this.updateUI(); return; }
      }
      const goal = this.patrol[this.wp];
      const to = goal.clone().sub(this.pos); to.y = 0; const d = to.length();
      if (d < 0.8) { this.wp++; if (this.wp >= this.patrol.length) { this.mgr.onEscape(this); return; } }
      else { to.normalize(); this.pos.addScaledVector(to, Math.min(d, this.type.velocidade * dt)); this.facing = angleLerp(this.facing, Math.atan2(to.x, to.z), Math.min(1, dt * 8)); }
      this.collide(); this.root.rotation.y = this.facing;
      animateCharacter(this.rig, dt, { speed: this.type.velocidade, grounded: true });
      if (Math.random() < 0.3) g.particles.spawn(this.pos.x, 0.2, this.pos.z, { life: 0.4, size: 0.4, color: 0x8a7a6a });
      this.updateUI(); return;
    }

    // Atualização 4: combate e busca com a IA tática (o Caçador procura rastros até patrulhando)
    if (this.ai && this.type.rastreia && this.state === 'patrulha') this.ai.track(dt);
    if (this.ai && (this.state === 'combate' || this.state === 'busca' || this.boss)) { this.ai.update(dt, see, dist); this.updateUI(); return; }

    // alvo atual
    let goal = null, speed = this.type.velocidade, faceTarget = null;
    const civ = this.miraCivis ? g.npcs.nearestCivilian(this.pos, 30) : null;
    if (this.state === 'combate') {
      faceTarget = pl.pos;
      if (this.type.voa) {
        const to = this.pos.clone().sub(pl.pos).setY(0); const d = to.length();
        const want = 11;
        goal = pl.pos.clone().add(to.normalize().multiplyScalar(want)).add(new THREE.Vector3(Math.cos(this.t * 0.6) * 4, 0, Math.sin(this.t * 0.6) * 4));
        if (d < 6) speed *= 1.3;
      } else {
        goal = pl.pos.clone(); speed = this.type.velocidadePerseguir;
        if (dist < this.type.ataque.alcance * 0.85) goal = null;
      }
      this.attackCd -= dt;
      if (this.attackCd <= 0) {
        // drones dividem atenção com os civis
        if (this.type.voa && civ && Math.random() < 0.45) this.attack(civ.center(), civ);
        else if (this.type.ataque.tipo === 'corpo' ? dist < this.type.ataque.alcance + 0.3 : (dist < this.type.ataque.alcance && see)) this.attack(pl.pos.clone().setY(pl.pos.y + 1), null);
        this.attackCd = this.type.ataque.intervalo * rand(0.85, 1.2);
      }
    } else if (this.state === 'busca') {
      goal = this.lastSeen; speed *= 0.9;
      if (this.pos.distanceTo(goal) < 1.2) { goal = null; this.facing += dt * 1.5; }
    } else {
      if (civ) {
        // drones atacando vizinhos antes de verem a Violeta
        faceTarget = civ.pos;
        const to = this.pos.clone().sub(civ.pos).setY(0);
        goal = civ.pos.clone().add(to.normalize().multiplyScalar(9)).add(new THREE.Vector3(Math.cos(this.t * 0.5 + this.wp) * 3, 0, Math.sin(this.t * 0.5) * 3));
        this.attackCd -= dt;
        if (this.attackCd <= 0) { this.attack(civ.center(), civ); this.attackCd = this.type.ataque.intervalo * rand(1.1, 1.6); }
      } else {
        goal = this.patrol[this.wp];
        if (this.pos.clone().setY(0).distanceTo(goal) < 0.8) { this.wp = (this.wp + 1) % this.patrol.length; }
      }
      speed *= 0.75;
    }

    if (goal) {
      const to = goal.clone().sub(this.pos); to.y = 0;
      const d = to.length();
      if (d > 0.1) {
        to.normalize();
        this.pos.addScaledVector(to, Math.min(d, speed * dt));
        if (!faceTarget) this.facing = angleLerp(this.facing, Math.atan2(to.x, to.z), Math.min(1, dt * 6));
      }
    }
    if (faceTarget) { const f = faceTarget.clone().sub(this.pos); this.facing = angleLerp(this.facing, Math.atan2(f.x, f.z), Math.min(1, dt * 8)); }
    this.collide();
    this.root.rotation.y = this.facing;

    if (this.type.voa) {
      this.pos.y = this.type.altura + Math.sin(this.t * 2.2) * 0.25;
      this.rig.rotors.forEach(r => r.rotation.y += dt * 30);
      this.rig.ring.rotation.z += dt * 2;
      this.rig.eyeMat.color.set(this.state === 'combate' ? 0xff3d6e : this.state === 'busca' ? 0xffd23f : 0x4ff7e6).multiplyScalar(1.6 + this.flash * 3);
    } else {
      animateCharacter(this.rig, dt, { speed: goal ? speed : 0, grounded: true, cast: this.attackAnim > 0 ? 1 : 0 });
      this.attackAnim = Math.max(0, (this.attackAnim || 0) - dt);
      if (this.rig.visorMat) this.rig.visorMat.color.set(this.state === 'combate' ? 0xff3d6e : this.state === 'busca' ? 0xffd23f : 0x4ff7e6).multiplyScalar(1.3 + this.flash * 3);
    }
    this.updateUI();
  }

  collide() {
    const g = this.game;
    if (!this.type.voa) {
      g.colliders.pushOut(this.pos, this.type.raio, 1.8, 0.3);
      this.pos.y = g.colliders.groundAt(this.pos.x, this.pos.z, this.pos.y + 0.3, 0.3, 0.4);
    }
    g.abilities.pushFromBarriers(this.pos, this.type.raio + 0.2);
    g.abilities.pushFromDomes(this.pos, this.type.raio + 0.3);
    g.powers?.pushOut(this.pos, this.type.raio + 0.3); // Escudo Expansivo
    const cx = this.pos.x > 91; // Atualização 8: o Centro fica a leste da vila (x até 198)
    this.pos.x = Math.max(-90, Math.min(cx ? 198 : 90, this.pos.x)); this.pos.z = Math.max(cx ? -40 : -90, Math.min(cx ? 40 : 90, this.pos.z));
  }

  enterCombat() {
    if (this.state !== 'combate') { this.game.audio.play('alerta'); this.alertPop = 1; this.game.missions.notify('detectada', { fonte: 'inimigo' }); }
    this.state = 'combate'; this.detect = 1; this.lostT = 0;
    this.lastSeen.copy(this.game.player.pos);
    // alerta os aliados próximos
    for (const e of this.mgr.alive()) if (e !== this && e.state === 'patrulha' && e.pos.distanceTo(this.pos) < 14) { e.state = 'busca'; e.searchT = 8; e.lastSeen.copy(this.game.player.pos); }
  }

  attack(target, civ) {
    const g = this.game, a = this.type.ataque;
    if (a.tipo === 'disparo') {
      const from = this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * 0.5, -0.05, Math.cos(this.facing) * 0.5));
      const aim = target.clone().add(new THREE.Vector3(rand(-0.4, 0.4), rand(-0.2, 0.3), rand(-0.4, 0.4)));
      this.mgr.fire(from, aim, a.velocidadeProjetil, a.dano);
      g.audio.play('disparo');
    } else {
      this.attackAnim = 0.35;
      setTimeout(() => {
        if (!this.alive || this.trapped > 0 || this.stun > 0) return;
        if (this.pos.distanceTo(g.player.pos) < a.alcance + 0.6) {
          const r = g.player.damage(a.dano, this.pos.clone());
          if (r === 'escudo') { this.stun = 0.6; this.knock.copy(this.pos.clone().sub(g.player.pos).setY(0).normalize().multiplyScalar(5)); }
          g.particles.burst(g.player.pos.x, g.player.pos.y + 1.1, g.player.pos.z, 8, { speed: 4, color: 0x4ff7e6, size: 0.3, life: 0.3 });
        }
      }, 220);
    }
  }

  damage(amount, dir, stun = 0.5, knock = 5, src = null) {
    if (!this.alive) return;
    const g = this.game;
    if (this.cineHeld && src !== 'finalizacao') return;
    src = src || g.abilities.lastUsed;
    // Atualização 4: esquiva da IA (golpes em área não dá para esquivar)
    if (this.ai?.evadeT > 0 && !['campo', 'explosao', 'finalizacao', 'grupo', 'prisao_energetica', 'contra_onda', 'investida_aerea', 'onda_escuridao', 'correntes_sombra', 'clone_sombra'].includes(src)) { g.combat?.num(this.center().setY(this.headY + 0.2), 'Esquivou', 'esquiva'); return; }
    // Combos especiais (árvore de Ataque): poderes diferentes no mesmo alvo em até 3 s
    const cl = g.progress?.talent('combos') || 0;
    if (cl && src) {
      const now = g.time;
      if (!this.combo || now - this.combo.t > 3) this.combo = { ids: new Set(), t: now, ruptura: false };
      const novo = !this.combo.ids.has(src);
      if (novo && this.combo.ids.size >= 1) { amount *= 1.4; g.ui.combo(this.combo.ids.size + 1); }
      this.combo.ids.add(src); this.combo.t = now;
      if (cl >= 2 && this.combo.ids.size >= 3 && !this.combo.ruptura) {
        this.combo.ruptura = true; amount += 25; stun = Math.max(stun, 2.5);
        const c0 = this.center();
        g.fx.shockwave(c0, 2.6, 0xffc977, 0.5);
        g.particles.burst(c0.x, c0.y, c0.z, 40, { speed: 6, color: 0xffd58a, size: 0.45, life: 0.6 });
        g.ui.combo(0); g.audio.play('explosao');
        g.progress.gain(10, 'Combo especial');
      }
    }
    // Atualização 7: gaiola (+30%), janela de combo da Investida, posição elevada
    if (g.powers) amount = g.powers.preHit(this, amount, src);
    // Atualização 4: costas, contragolpe, resistências do chefe, bloqueio do soldado...
    const mod = g.combat ? g.combat.modifyHit(this, amount, src, dir, stun, knock) : null;
    if (mod) { amount = mod.amount; stun = mod.stun; knock = mod.knock; }
    if (mod?.immune) { g.combat.onEnemyHit(this, 0, mod, src); g.audio.play('bloqueioInimigo'); return; }
    // reações físicas: armadura reduz atordoamento e empurrão
    const poise = (this.type.poise || 0) * (g.powers?.poiseMult() ?? 1), res = this.type.resiste;
    const heavy = ['finalizacao', 'contra', 'emboscada', 'explosao', 'arremesso', 'muralha', 'prisao_energetica', 'investida_aerea', 'infiltracao'].includes(src);
    if (!heavy) stun *= (1 - poise);
    if (res) { knock *= res.empurrao ?? 1; stun *= heavy ? 1 : (res.atordoar ?? 1); }
    this.hp -= amount; this.flash = 1;
    const c = this.center();
    g.particles.burst(c.x, c.y, c.z, mod?.crit ? 26 : 14, { speed: mod?.crit ? 7 : 5, color: mod?.crit ? 0xffd58a : 0xd2b4ff, size: 0.35, life: 0.45 });
    g.audio.play(mod?.blocked ? 'bloqueioInimigo' : mod?.crit ? 'critico' : 'inimigoDano');
    if (this.trapped <= 0) { this.stun = this.boss ? 0 : stun; this.knock.copy(dir).setY(0).normalize().multiplyScalar(knock); }
    if (this.ai) { if (stun >= 0.3) this.ai.interrupt(stun); this.ai.onHit(stun, src); }
    this.boss?.onDamage(amount);
    if (this.state !== 'combate') { this.state = 'busca'; this.searchT = 8; this.lastSeen.copy(g.player.pos); this.detect = 0.7; }
    g.combat?.onEnemyHit(this, amount, mod, src);
    // Prisão energética: a esfera explode nos inimigos em volta
    if (this.trapped > 0 && ['campo', 'explosao', 'pulso', 'disparo'].includes(src) && g.combat?.detonatePrison(this)) { /* combo */ }
    if (this.hp <= 0) this.defeat(false);
    g.powers?.postHit(this, amount, src); // Atualização 7: Ataques em cadeia
  }

  trap(dur) {
    if (!this.alive) return;
    if (this.type.chefe) { this.game.combat?.num(this.center().setY(this.headY + 0.3), 'Imune', 'resiste'); return; }
    this.trapped = dur;
    if (!this.trapMesh) {
      this.trapMat = energyMaterial({ color: 0xb27cff, opacity: 1, density: 9 });
      this.trapMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(this.type.voa ? 1.25 : 1.35, 2), this.trapMat);
      this.game.scene.add(this.trapMesh);
    }
    this.trapMesh.visible = true;
    const c = this.center();
    this.game.particles.burst(c.x, c.y, c.z, 30, { speed: 4, color: 0xd2b4ff, size: 0.4 });
    this.game.ui.toast('Inimigo preso! Aproxime-se e aperte E para neutralizar', 'info');
  }
  release() {
    this.trapped = 0;
    if (this.trapMesh) this.trapMesh.visible = false;
    const c = this.center();
    this.game.particles.burst(c.x, c.y, c.z, 30, { speed: 6, color: 0xd2b4ff, size: 0.35, grav: 4 });
    this.state = 'combate'; this.detect = 1; this.lastSeen.copy(this.game.player.pos);
  }
  neutralize() {
    const c = this.center();
    this.game.fx.shockwave(c, 1.6, 0xd2b4ff, 0.4);
    this.game.audio.play('neutraliza');
    this.defeat(true);
  }

  defeat(neutralized) {
    if (!this.alive) return;
    const g = this.game;
    this.alive = false; this.dying = 0;
    this.ai?.cancelAct(); this.ai?.hideIcons(); this.stars.visible = false; this.root.rotation.z = 0;
    if (this.boss) { this.boss.defeatStart(); g.state.player.moedas += this.boss.def.moedas; }
    if (this.trapMesh) this.trapMesh.visible = false;
    this.alert.visible = this.query.visible = this.bar.visible = false;
    const c = this.center();
    if (this.type.voa) { g.audio.play('explosao'); g.particles.burst(c.x, c.y, c.z, 50, { speed: 8, color: 0x4ff7e6, size: 0.5, grav: 8 }); g.particles.burst(c.x, c.y, c.z, 30, { speed: 5, color: 0xffa060, size: 0.6, life: 0.6 }); }
    else g.particles.burst(c.x, c.y, c.z, 24, { speed: 3, color: 0xd2b4ff, size: 0.4 });
    g.state.estatisticas.neutralizados++;
    addXP(g, Math.round(this.type.xp * (neutralized ? 1.25 : 1)), neutralized ? 'Inimigo neutralizado' : 'Inimigo derrotado');
    if (Math.random() < 0.35) { g.state.player.moedas += 3; }
    this.mgr.onDefeated(this);
  }
  updateDeath(dt) {
    this.dying += dt;
    if (this.type.voa) {
      this.pos.y = Math.max(0.3, this.pos.y - dt * 6);
      this.root.rotation.x += dt * 4;
    } else {
      this.root.rotation.x = Math.max(-Math.PI / 2, -this.dying * 4);
      this.pos.y = Math.max(0.1, this.pos.y);
    }
    if (this.dying > 2.5) { this.root.scale.multiplyScalar(Math.exp(-dt * 6)); }
    if (this.dying > 3.2) this.dispose();
  }
  dispose() {
    const s = this.game.scene;
    s.remove(this.root); s.remove(this.alert); s.remove(this.query); s.remove(this.bar); s.remove(this.stars);
    this.ai?.dispose();
    if (this.boss && this.mgr.boss === this) this.mgr.boss = null;
    if (this.trapMesh) { s.remove(this.trapMesh); this.trapMat.disposeEnergy(); }
    this.disposed = true;
  }

  updateUI() {
    const cam = this.game.stage.camera;
    const y = this.headY;
    this.alert.position.set(this.pos.x, y + 0.5, this.pos.z);
    this.query.position.copy(this.alert.position);
    this.alertPop = Math.max(0, (this.alertPop || 0) - 0.03);
    this.alert.visible = this.state === 'combate' || (this.state === 'patrulha' && this.detect > 0.05);
    this.alert.material.opacity = this.state === 'combate' ? 1 : 0.25 + this.detect * 0.75;
    this.alert.scale.setScalar(0.6 + this.detect * 0.4 + this.alertPop * 0.6);
    this.query.visible = this.state === 'busca';
    this.bar.visible = (this.hp < this.maxHp || this.state === 'combate') && !this.boss && this.alive;
    this.bar.position.set(this.pos.x, y + 0.05, this.pos.z);
    this.bar.quaternion.copy(cam.quaternion);
    const f = Math.max(0, this.hp / this.maxHp);
    this.barFg.scale.x = f; this.barFg.position.x = -0.53 * (1 - f);
    // rastro branco que desce devagar (animação de redução da vida)
    this.trailF = this.trailF > f ? Math.max(f, this.trailF - 0.012) : f;
    this.barTrail.scale.x = Math.max(0.001, this.trailF); this.barTrail.position.x = -0.53 * (1 - this.trailF);
    // inimigo enfraquecido pisca dourado quando a finalização está disponível
    const weak = this.game.combat && this.game.combat.sync >= 100 && f <= 0.3;
    this.barFg.material.color.set(weak && Math.sin(this.game.time * 10) > 0 ? '#ffd58a' : (this.type.cor || '#4ff7e6'));
    if (this.ai && this.state === 'combate' && this.alert.visible) this.alert.visible = !this.ai.act;
    if (this.boss) this.alert.visible = this.query.visible = false;
    this.stars.visible = this.alive && (this.stun > 0.6 || (this.boss?.overheat > 0)) && !this.cineHeld;
    if (this.stars.visible) { this.stars.position.set(this.pos.x, y + 0.45, this.pos.z); this.stars.material.rotation = this.t * 3; }
    this.ai?.updateIcons();
  }
}

export class Enemies {
  constructor(game) {
    this.game = game; this.list = []; this.shots = [];
    this.boltGeo = new THREE.CapsuleGeometry(0.09, 0.5, 4, 8); this.boltGeo.rotateX(Math.PI / 2);
    this.boltMat = glow('#4ff7e6', 2.2);
    this.reflMat = glow('#d2b4ff', 2.2);
    // Atualização 4: avisos no chão, armadilhas, granadas, vez de atacar (tokens) e pontos altos para atiradores
    this.tele = new Telegraphs(game); this.traps = new Traps(game); this.lobs = [];
    this.tokens = { corpo: new Set(), disparo: new Set() };
    this.perches = []; this.boss = null; this.shotMats = {};
  }
  // Só alguns atacam ao mesmo tempo (combates desafiadores, mas justos)
  token(e, kind = 'corpo', vulnerable = false) {
    const D = diffOf(this.game), set = this.tokens[kind];
    for (const o of set) if (!o.alive || o.state !== 'combate' || o.disposed) set.delete(o);
    if (set.has(e)) return true;
    const cap = (kind === 'corpo' ? D.atacantes : D.atiradores) + (vulnerable ? 1 : 0);
    if (set.size < cap) { set.add(e); return true; }
    return false;
  }
  release(e, kind) { if (!kind || kind === 'corpo') this.tokens.corpo.delete(e); if (!kind || kind === 'disparo') this.tokens.disparo.delete(e); }
  packIndex(e) {
    const same = this.alive().filter(o => o.tipo === e.tipo && o.state === 'combate');
    return { i: Math.max(0, same.indexOf(e)), n: same.length };
  }
  // pede ajuda: aliados num raio maior vêm investigar
  callHelp(e) {
    if ((e._noHelpUntil || 0) > this.game.time) return; // Atualização 7: ataque surpresa não deixa pedir ajuda
    for (const o of this.alive()) if (o !== e && o.state === 'patrulha' && o.pos.distanceTo(e.pos) < 22) { o.state = 'busca'; o.searchT = 9; o.lastSeen.copy(e.lastSeen); }
  }
  // projétil que avisa: mira, perigo e se dá para bloquear
  threat(origin, dir, kind) { for (const e of this.alive()) e.ai?.threat(origin, dir, kind); }
  // granada / dispositivo em arco
  lob(from, to, dur, onLand, color = 0xff9a3c) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), glow(new THREE.Color(color).getStyle(), 2));
    m.position.copy(from); this.game.scene.add(m);
    this.lobs.push({ m, from: from.clone(), to: to.clone(), t: 0, dur, onLand, color });
  }
  alive() { return this.list.filter(e => e.alive); }
  spawnGroup(name) {
    const defs = SPAWN_GROUPS[name]; if (!defs) return;
    if (this.list.some(e => e.grupo === name && e.alive)) return; // já existe
    defs.forEach(d => this.list.push(new Enemy(this, d, name)));
  }
  spawnDefs(name, defs) { defs.forEach(d => this.list.push(new Enemy(this, d, name))); }
  despawnGroup(name) { this.list.filter(e => e.grupo === name).forEach(e => { e.alive = false; e.dispose(); }); this.list = this.list.filter(e => !e.disposed); }
  onEscape(e) {
    e.alive = false; e.dispose();
    this.game.ui.toast('O ladrão sumiu numa esquina...', 'ruim');
    if (e.fugaEvento) this.game.missions.notify(e.fugaEvento);
  }
  // Barulho da Violeta: quem ouve vai investigar o lugar (não entra em combate direto).
  hearNoise(pos, r) {
    let n = 0;
    for (const e of this.alive()) {
      if (e.type.foge || e.state === 'combate' || e.trapped > 0) continue;
      if (Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) > r) continue;
      e.state = 'busca'; e.searchT = 6; e.lastSeen.copy(pos); e.lastSeen.y = 0; e.detect = Math.max(e.detect, 0.3);
      n++;
    }
    return n;
  }
  groupAlive(name) { return this.list.filter(e => e.grupo === name && e.alive).length; }
  onDefeated(e) {
    if (this.groupAlive(e.grupo) === 0) this.game.missions.notify('grupoDerrotado', { grupo: e.grupo });
  }
  clear() {
    this.list.forEach(e => e.dispose()); this.list = []; this.shots.forEach(s => this.game.scene.remove(s.mesh)); this.shots = [];
    this.traps.clear(); this.tele.clear(); this.lobs.forEach(l => this.game.scene.remove(l.m)); this.lobs = []; this.boss = null;
    this.tokens.corpo.clear(); this.tokens.disparo.clear();
  }
  resetAggro() { this.list.forEach(e => { if (e.boss) return; e.ai?.cancelAct(); e.state = 'patrulha'; e.detect = 0; }); this.shots.forEach(s => s.life = 0); this.traps.clear(); }
  onPlayerVanish() {
    for (const e of this.alive()) if (e.state === 'combate') { e.state = 'busca'; e.searchT = 6; e.lostT = 4; e.lastSeen.copy(this.game.player.pos); }
  }
  trappedNear(pos, r = 2.6) {
    let best = null, bd = r;
    for (const e of this.alive()) if (e.trapped > 0) { const d = e.center().distanceTo(pos.clone().setY(pos.y + 1)); if (d < bd) { bd = d; best = e; } }
    return best;
  }

  fire(from, to, speed, dano, info = null) {
    const dir = to.clone().sub(from).normalize();
    let mat = this.boltMat;
    if (info?.cor) { mat = this.shotMats[info.cor] || (this.shotMats[info.cor] = glow(new THREE.Color(info.cor).getStyle(), 2.2)); }
    const mesh = new THREE.Mesh(this.boltGeo, mat);
    mesh.position.copy(from); mesh.lookAt(to);
    if (info?.perigo === 'pesado') mesh.scale.setScalar(1.6);
    this.game.scene.add(mesh);
    this.shots.push({ pos: from.clone(), vel: dir.multiplyScalar(speed), dano, life: 2.2, mesh, refletido: false, info, cor: info?.cor || 0x4ff7e6 });
  }
  destroyProjectiles(pred) {
    this.traps?.destroyWhere(pred);
    for (const s of this.shots) if (!s.refletido && pred(s.pos)) { s.life = 0; this.game.particles.burst(s.pos.x, s.pos.y, s.pos.z, 6, { speed: 3, color: 0x4ff7e6, size: 0.3, life: 0.3 }); }
  }

  update(dt) {
    const g = this.game;
    for (const e of this.list) e.update(dt);
    this.list = this.list.filter(e => !e.disposed);
    this.tele.update(dt); this.traps.update(dt);
    for (let i = this.lobs.length - 1; i >= 0; i--) {
      const l = this.lobs[i]; l.t += dt; const k = Math.min(1, l.t / l.dur);
      l.m.position.lerpVectors(l.from, l.to, k); l.m.position.y += Math.sin(k * Math.PI) * 3;
      if (Math.random() < 0.6) g.particles.spawn(l.m.position.x, l.m.position.y, l.m.position.z, { life: 0.3, size: 0.25, color: l.color });
      if (k >= 1) { g.scene.remove(l.m); l.m.geometry.dispose(); this.lobs.splice(i, 1); l.onLand(l.to.clone()); }
    }

    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      const prev = s.pos.clone();
      s.pos.addScaledVector(s.vel, dt); s.life -= dt;
      s.mesh.position.copy(s.pos);
      if (Math.random() < 0.5) g.particles.spawn(s.pos.x, s.pos.y, s.pos.z, { life: 0.25, size: 0.25, color: s.refletido ? 0xd2b4ff : (s.cor || 0x4ff7e6) });
      let dead = s.life <= 0 || s.pos.y < 0;
      if (!dead && g.abilities.barrierBlocks(prev, s.pos)) {
        // Atualização 7: Barreira direcional 2 devolve o disparo para quem atirou
        if (!s.refletido && g.abilities.tal('barreira_direcional') >= 2) {
          const src = s.info?.enemy?.alive ? s.info.enemy : null;
          const sp = s.vel.length() * 1.3;
          if (src) s.vel.copy(src.center().sub(s.pos).normalize().multiplyScalar(sp)); else s.vel.multiplyScalar(-1.3);
          s.pos.addScaledVector(s.vel, dt * 2);
          s.refletido = true; s.mesh.material = this.reflMat; s.life = 1.8;
        } else dead = true;
      }
      if (!dead && g.powers?.shotBlocked(prev, s)) dead = true;
      if (!dead && !s.refletido && g.abilities.domeBlocks(prev, s.pos)) dead = true;
      if (!dead) {
        const hit = g.colliders.raycast(prev.x, prev.y, prev.z, s.pos.x, s.pos.y, s.pos.z, SIGHT_BLOCK);
        if (hit) { dead = true; g.particles.burst(s.pos.x, s.pos.y, s.pos.z, 6, { speed: 3, color: 0x4ff7e6, size: 0.3, life: 0.3 }); }
      }
      if (!dead && !s.refletido && g.abilities.reflects(s.pos)) {
        // volta para o inimigo mais próximo (normalmente quem atirou)
        let tgt = null, bd = 32;
        for (const e of this.alive()) { const d = e.center().distanceTo(s.pos); if (d < bd) { bd = d; tgt = e; } }
        const sp = s.vel.length() * 1.4;
        if (tgt) s.vel.copy(tgt.center().sub(s.pos).normalize().multiplyScalar(sp)); else s.vel.multiplyScalar(-1.4);
        s.refletido = true; s.mesh.material = this.reflMat; s.life = 1.8;
      }
      if (!dead && s.refletido) {
        for (const e of this.alive()) if (e.center().distanceTo(s.pos) < 1.3) { e.damage(s.dano * 2, s.vel.clone().normalize(), 0.6, 4, 'reflexao'); dead = true; break; }
      } else if (!dead) {
        const pc = g.player.pos.clone().setY(g.player.pos.y + 1);
        if (pc.distanceTo(s.pos) < 0.75) {
          const r = g.player.damage(s.dano, prev, 'disparo', s.info);
          if (r === 'perfeito' || (r === 'escudo' && g.abilities.p('escudo').reflete)) {
            s.vel.multiplyScalar(-1.3); s.refletido = true; s.mesh.material = this.reflMat; s.life = 1.5;
          } else dead = true;
        } else {
          const civ = (!s.info || s.info.civ || s.info.enemy?.miraCivis) ? g.npcs.civilianAt(s.pos) : null;
          if (civ) { civ.damage(s.dano); dead = true; }
        }
      }
      if (dead) { g.scene.remove(s.mesh); this.shots.splice(i, 1); }
    }
  }
}
