import { THREE, clamp } from '../core/util.js';
import { energyMaterial } from '../core/fx.js';
import { ABILITY_BY_ID, ABILITIES, FIXED_LABEL, SLOT_COUNT } from '../data/abilities.js';

const VIOLET = 0xa66bff, LILAC = 0xd2b4ff;

// Sistema de poderes. Cada poder: custo, efeito visual, limitação e parâmetros por nível (data/abilities.js).
export class Abilities {
  constructor(game) {
    this.game = game;
    this.cd = {};
    this.invisible = false; this.shieldUp = false;
    this.barriers = []; this.platforms = []; this.domes = [];
    this.regenDelay = 0; this.revealT = 0;

    this.shieldMat = energyMaterial({ jogador: true, color: VIOLET, opacity: 0.95, density: 14 });
    this.shield = new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 16, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.18, Math.PI * 0.58), this.shieldMat);
    this.shield.visible = false; game.scene.add(this.shield);
    // camada externa que aparece com o Escudo reforçado (visual evolui com o nível)
    this.shieldMat2 = energyMaterial({ jogador: true, color: 0xd2b4ff, opacity: 0.55, density: 7 });
    this.shield2 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 16, -Math.PI * 0.4, Math.PI * 0.8, Math.PI * 0.15, Math.PI * 0.64), this.shieldMat2);
    this.shield2.visible = false; game.scene.add(this.shield2);
    this.auraT = 0;

    this.ghostMat = energyMaterial({ jogador: true, color: LILAC, opacity: 0.35, density: 8 });
    this.ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 1), this.ghostMat);
    this.ghost.visible = false; game.scene.add(this.ghost);
    this.placing = false;

    // novos poderes
    this.bolts = []; this.boltGeo = new THREE.SphereGeometry(0.22, 12, 8);
    this.aimingBlast = false; this.blasts = [];
    this.blastGhost = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: 0xff7a95, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    this.blastGhost.rotation.x = -Math.PI / 2; this.blastGhost.visible = false; game.scene.add(this.blastGhost);
    this.thrown = null;
    this.reflectT = 0;
    this.reflectMat = energyMaterial({ jogador: true, color: 0x9ff3ff, opacity: 0.75, density: 18 });
    this.reflectMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 3), this.reflectMat);
    this.reflectMesh.visible = false; game.scene.add(this.reflectMesh);
    this.sphereMat = energyMaterial({ jogador: true, color: VIOLET, opacity: 0.8, density: 12 });
    this.sphereMesh = new THREE.Mesh(new THREE.SphereGeometry(1.25, 28, 18), this.sphereMat);
    this.sphereMesh.visible = false; game.scene.add(this.sphereMesh);
    this.sphereJump = false; this.airDashUsed = 0;
    this.hoverT = 0; this.hovering = false;
    this.hoverDisc = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.85, 32), new THREE.MeshBasicMaterial({ color: LILAC, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    this.hoverDisc.rotation.x = -Math.PI / 2; this.hoverDisc.visible = false; game.scene.add(this.hoverDisc);
    this.noiseT = 0; this.pose = null; this.poseT = 0;
  }

  // ---------- Teclas e barra de atalhos ----------
  get loadout() { return this.game.state.loadout; }
  slotOf(id) { return this.loadout.indexOf(id); }
  keyLabel(id) {
    const a = ABILITY_BY_ID[id];
    if (a.passivo) return 'Passivo';
    if (id === 'pulso') return 'F / Clique';
    if (id === 'escudo') return 'Q / Botão direito';
    if (id === 'flutuacao') return 'Segurar Espaço no ar';
    if (a.fixo) return FIXED_LABEL[a.fixo];
    const i = this.slotOf(id);
    if (i >= 0) return String(i + 1);
    const j = (this.game.state.loadoutAlt || []).indexOf(id);
    return j >= 0 ? `Barra ${this.game.state.barraAlt ? 1 : 2} (Y) · ${j + 1}` : 'Sem atalho';
  }
  // coloca um poder num atalho (troca com o que estava lá)
  equip(id, slot) {
    const alt = this.game.state.loadoutAlt; if (alt) { const k = alt.indexOf(id); if (k >= 0) alt[k] = null; }
    const lo = this.loadout, prev = lo.indexOf(id), other = lo[slot];
    lo[slot] = id;
    if (prev >= 0 && prev !== slot) lo[prev] = other ?? null;
  }
  // estado mostrado no menu e na barra
  availability(id) {
    const a = ABILITY_BY_ID[id], st = this.game.state.player;
    if (!this.unlocked(id)) return { k: 'bloqueado', txt: 'Bloqueado' };
    if (a.passivo) return this.lvl(id) > 0 ? { k: 'ativo', txt: 'Aprendido' } : { k: 'aprender', txt: 'Não aprendido' };
    if (this.isActive(id)) return { k: 'ativo', txt: 'Em uso' };
    if ((this.cd[id] || 0) > 0) return { k: 'recarga', txt: `Recarga ${this.cd[id].toFixed(1)}s` };
    if (st.energia < this.costOf(id)) return { k: 'energia', txt: 'Sem energia' };
    return { k: 'pronto', txt: 'Pronto' };
  }

  // Atualização 7: troca a barra 1–9 pela segunda barra (Y)
  swapBar() {
    const s = this.game.state;
    s.loadoutAlt ||= Array(SLOT_COUNT).fill(null);
    [s.loadout, s.loadoutAlt] = [s.loadoutAlt, s.loadout];
    s.barraAlt = !s.barraAlt;
    this.game.audio.play('ui');
    this.game.ui.toast(`Barra de poderes ${s.barraAlt ? 2 : 1} ativa (Y troca)`, 'info');
  }
  unlocked(id) { return this.game.state.desbloqueados?.includes(id) ?? true; }
  use(id, fn, warn = true) {
    if (this.unlocked(id)) { this.curId = id; try { fn(); } finally { this.curId = null; } return; }
    const now = performance.now();
    if (warn && now - (this.lockMsgT || 0) > 1500) {
      this.lockMsgT = now;
      const a = ABILITY_BY_ID[id], m = this.game.missions.get(a.desbloqueio);
      this.game.ui.toast(a.desbloqueio === 'arvore' ? `${a.nome} ainda não foi aprendido: desbloqueie na árvore de habilidades (U).` : `${a.nome} ainda não despertou${m ? `: desbloqueia em "${m.titulo}"` : ''}.`, 'ruim');
      this.game.audio.play('semEnergia');
    }
  }
  used(id) {
    this.lastUsed = id; this.lastUseT = this.game.time;
    this.game.evolution?.noteUse(id); // Atualização 7: fadiga de repetição
    this.game.missions.notify('poder', { id });
    const loud = { pulso: 11, disparo: 9, campo: 14, arremesso: 10, impulso: 6, barreira: 6, salto: 7 }[id];
    if (loud) this.noise(this.game.player.pos, loud);
  }

  lvl(id) { return this.game.state.habilidades[id] ?? 1; }
  p(id) { const a = ABILITY_BY_ID[id], b = a.niveis[clamp(this.lvl(id), 1, a.niveis.length) - 1]; return this.game.evolution ? this.game.evolution.mod(id, b) : b; }
  // talento passivo aprendido (ou null)
  pas(id) { const l = this.lvl(id); return l > 0 && this.unlocked(id) ? ABILITY_BY_ID[id].niveis[Math.min(l, ABILITY_BY_ID[id].niveis.length) - 1] : null; }

  // Barulho: inimigos por perto vão investigar. Silêncio reduz.
  noise(pos, r) {
    const sil = this.pas('silencio');
    const k = sil ? (this.invisible ? sil.invisivel : sil.visivel) : 1;
    const rr = r * k;
    if (rr < 0.5) return 0;
    const heard = this.game.enemies.hearNoise(pos, rr);
    if (heard) this.game.fx.groundRing(pos, rr * 0.6, 0xffd23f, 0.5);
    return heard;
  }
  ready(id) { return (this.cd[id] || 0) <= 0; }

  // ---------- Talentos da árvore (game/progression.js) ----------
  tal(id) { return this.game.progress?.talent(id) || 0; }
  detectMult() { return [1, 0.8, 0.65][this.tal('menor_deteccao')] * (this.game.powers?.detectMult() ?? 1) * (this.game.evolution?.extra('deteccao') ?? 1); }
  detectRateMult() { return [1, 0.75, 0.55][this.tal('menor_deteccao')] * (this.game.powers?.detectRateMult() ?? 1); }
  // Atualização 7: Fluxo eficiente / Recomposição (game/powers.js)
  cm(id) { return this.game.powers?.costMult(id) ?? 1; }
  rm(id) { return this.game.powers?.cdMult(id) ?? 1; }
  blastResist() { return [1, 0.7, 0.5][this.tal('resistencia_explosoes')]; }
  // a ação mantém a invisibilidade? (regras antigas + Invisibilidade durante ações)
  keeps(id) {
    const t = this.tal('invisibilidade_acoes');
    if (t >= 1 && ['prisao', 'arremesso', 'campo'].includes(id)) return true;
    if (t >= 2 && ['pulso', 'disparo', 'explosao'].includes(id)) return true;
    if (id === 'pulso' || id === 'disparo') return !!this.p(id).mantemInvisivel;
    if (id === 'campo' || id === 'prisao') return this.lvl('pulso') >= 3;
    return false;
  }

  spend(cost) {
    const st = this.game.state.player;
    if (this.game.infiniteEnergy) return true;
    // Atualização 7: sobrecarga (energia zerada) e fadiga por repetir o mesmo poder
    const ev = this.game.evolution;
    if (ev && cost > 0 && ev.overloaded()) {
      const now = performance.now();
      if (now - (this.ovMsgT || 0) > 900) { this.ovMsgT = now; this.game.ui.toast(`Sobrecarga: espere ${Math.ceil(ev.overloadT)}s`, 'ruim'); }
      this.game.audio.play('semEnergia'); this.game.ui.flashEnergy(); return false;
    }
    if (ev) cost *= ev.fatigue(this.curId);
    if (st.energia < cost) { this.game.audio.play('semEnergia'); this.game.ui.flashEnergy(); return false; }
    st.energia -= cost; this.regenDelay = 1.1;
    return true;
  }

  anyActive() { return this.invisible || this.shieldUp || this.domes.length > 0 || this.reflectT > 0 || this.sphereJump || this.hovering || !!this.game.powers?.exp || !!this.game.powers?.distort; }

  update(dt) {
    const g = this.game, inp = g.input, st = g.state.player;
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    this.revealT = Math.max(0, this.revealT - dt);

    if (g.controlsEnabled && g.player.canAct()) {
      if (inp.hit('KeyF') || inp.mouse.leftPressed) this.use('pulso', () => this.pulse());
      const wantShield = inp.down('KeyQ') || inp.mouse.right || inp.virtual.has('Shield');
      if (wantShield && !this.shieldUp) this.use('escudo', () => this.raiseShield(), inp.hit('KeyQ') || inp.mouse.right); else if (!wantShield && this.shieldUp) this.lowerShield();
      if (inp.hit('KeyR')) this.use('disparo', () => this.shoot());
      if (inp.hit('KeyV')) this.use('impulso', () => this.dash());
      if (inp.hit('KeyX')) this.use('salto', () => this.protectedJump());
      if (inp.hit('KeyY')) this.swapBar(); // Atualização 7: segunda barra de atalhos
      for (let i = 0; i < SLOT_COUNT; i++) {
        const id = this.loadout[i]; if (!id) continue;
        const code = 'Digit' + (i + 1);
        if (inp.hit(code, 'Numpad' + (i + 1))) this.use(id, () => this.activate(id, code));
      }
      if (this.placing && !inp.down(this.placeKey, 'Numpad' + this.placeKey?.slice(-1))) { this.placing = false; this.platform(); }
      if (this.aimingBlast && !inp.down(this.blastKey, 'Numpad' + this.blastKey?.slice(-1))) { this.aimingBlast = false; this.blast(); }
    } else { this.placing = false; this.aimingBlast = false; if (this.shieldUp) this.lowerShield(); }

    // drenos contínuos
    let draining = false;
    if (this.invisible) {
      const pr = this.p('invisibilidade'), manto = this.pas('manto'), passo = this.pas('passo'), respiro = this.pas('respiro');
      const moving = g.player.speed > 0.6;
      let mult = 1;
      if (g.player.running) mult = passo ? passo.multCorrida : pr.multCorrida;
      else if (moving) mult = passo ? passo.multAndar : 1.3;
      let d = pr.dreno * mult * (manto ? 1 - manto.reducaoDreno : 1) * dt;
      if (g.powers?.freeInvis()) d = 0; // Reserva sombria
      if (respiro && !moving && g.player.grounded) d = -respiro.ganho * dt;
      draining = true;
      if (this.lvl('invisibilidade') >= 2 && moving && Math.random() < 0.15) { const p0 = g.player.pos; g.particles.spawn(p0.x + (Math.random() - 0.5) * 0.6, p0.y + Math.random() * 1.8, p0.z + (Math.random() - 0.5) * 0.6, { life: 0.5, size: 0.14, color: 0xc9a2ff }); }
      if (!g.infiniteEnergy) st.energia = Math.min(st.energiaMax, st.energia - d);
      if (st.energia <= 0) { st.energia = 0; this.setInvisible(false); g.ui.toast('Energia esgotada: você ficou visível!', 'ruim'); }
    }
    if (this.shieldUp) {
      draining = true;
      if (!g.infiniteEnergy) st.energia -= this.p('escudo').dreno * this.cm('escudo') * dt;
      if (st.energia <= 0) { st.energia = 0; this.lowerShield(); }
      const pp = g.player.pos;
      this.shield.position.set(pp.x, pp.y + 1.05, pp.z);
      this.shield.rotation.y = g.player.rot + Math.PI / 2;
      this.shieldMat.uniforms.uHit.value = Math.max(0, this.shieldMat.uniforms.uHit.value - dt * 3);
      // visual evolui com o nível: maior, hexágonos mais densos, camada externa e partículas orbitando
      const sl = this.lvl('escudo'), sc = (1 + (sl - 1) * 0.15) * (g.powers?.sizeShield() ?? 1);
      this.shield.scale.setScalar(sc); this.shieldMat.uniforms.uDensity.value = 14 + (sl - 1) * 5;
      this.shield2.visible = sl >= 2;
      if (sl >= 2) {
        this.shield2.position.copy(this.shield.position); this.shield2.rotation.y = this.shield.rotation.y + Math.sin(g.time * 1.7) * 0.06;
        this.shield2.scale.setScalar(sc); this.shieldMat2.uniforms.uHit.value = this.shieldMat.uniforms.uHit.value;
      }
      if (sl >= 3 && Math.random() < 0.6) {
        const a = g.time * 4 + Math.random() * 0.3, f = g.player.rot, r = 1.55 * sc;
        const ox = Math.sin(f + Math.cos(a) * 1.1) * r, oz = Math.cos(f + Math.cos(a) * 1.1) * r;
        g.particles.spawn(pp.x + ox, pp.y + 1.05 + Math.sin(a) * 0.9, pp.z + oz, { life: 0.35, size: 0.22, color: 0xe8d8ff });
      }
    }
    this.updateAura(dt);
    this.regenDelay = Math.max(0, this.regenDelay - dt);
    if (!draining && this.regenDelay <= 0 && !g.evolution?.overloaded()) st.energia = Math.min(st.energiaMax, st.energia + (7 + st.nivel * 0.6) * (this.tal('recuperacao_energia') >= 3 ? 1.3 : 1) * (g.powers?.regenMult() ?? 1) * (g.evolution?.extra('regen') ?? 1) * dt);

    // barulho dos passos correndo e das quedas
    this.noiseT -= dt;
    if (g.player.running && g.player.grounded && this.noiseT <= 0) { this.noiseT = 0.5; this.noise(g.player.pos, 8); }

    this.updatePlacementGhost();
    this.updateBlastGhost();
    this.updateBolts(dt);
    this.updateBlasts(dt);
    this.updateThrown(dt);
    this.updateReflect(dt);
    this.updateMobility(dt);
    this.poseT = Math.max(0, this.poseT - dt); if (this.poseT <= 0) this.pose = null;
    this.updateBarriers(dt);
    this.updatePlatforms(dt);
    this.updateDomes(dt);
  }

  activate(id, code) {
    switch (id) {
      case 'invisibilidade': return this.toggleInvisible();
      case 'campo': return this.forceField();
      case 'barreira': return this.barrier();
      case 'prisao': return this.prison();
      case 'plataforma': this.placing = true; this.placeKey = code; return;
      case 'grupo': return this.groupShield();
      case 'explosao': if (this.ready('explosao')) { this.aimingBlast = true; this.blastKey = code; } else this.notReady('explosao'); return;
      case 'arremesso': return this.grab();
      case 'reflexao': return this.reflect();
      case 'disparo': return this.shoot();
      case 'impulso': return this.dash();
      case 'salto': return this.protectedJump();
      case 'pulso': return this.pulse();
      default: return this.game.powers?.activate(id, code); // Atualização 7: poderes novos

    }
  }
  notReady(id) { if ((this.cd[id] || 0) > 0.3) { this.game.audio.play('semEnergia'); } }

  // ---------- 0. Pulso de força ----------
  pulse() {
    const g = this.game;
    // Atualização 4: o mesmo botão de ataque vira contra-ataque, emboscada invisível ou investida aérea quando cabe
    if (g.combat && (g.combat.tryCounter() || g.combat.tryAmbush() || g.combat.tryDive())) return;
    if (!this.ready('pulso')) return;
    const pr = this.p('pulso');
    if (!this.spend(pr.custo)) return;
    this.cd.pulso = pr.recarga; this.used('pulso');
    g.player.cast = 0.35;
    if (this.invisible && !this.keeps('pulso')) { this.setInvisible(false); this.revealT = 1; }
    const f = g.player.forward();
    const origin = g.player.pos.clone().add(new THREE.Vector3(0, 1.2, 0)).addScaledVector(f, 0.6);
    // auxílio de mira: enemigo mais alinhado no cone
    let aimTarget = null, best = 0.8;
    for (const e of g.enemies.alive()) {
      const to = e.center().sub(origin); const d = to.length();
      if (d > pr.alcance + 1) continue;
      const dot = new THREE.Vector3(to.x, 0, to.z).normalize().dot(f);
      if (dot > best) { best = dot; aimTarget = e; }
    }
    const dir = aimTarget ? aimTarget.center().sub(origin).normalize() : f.clone();
    // projétil visual
    const mat = energyMaterial({ jogador: true, color: VIOLET, opacity: 1, density: 6 });
    const plv = this.lvl('pulso');
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45 * (1 + (plv - 1) * 0.2), 16, 10), mat);
    orb.position.copy(origin);
    if (plv >= 2) g.fx.groundRing(g.player.pos, 1 + plv * 0.4, LILAC, 0.35);
    const speed = 34, life = pr.alcance / speed;
    g.fx.add(orb, life, (t) => {
      orb.position.copy(origin).addScaledVector(dir, t * pr.alcance);
      orb.scale.set(1 + t * 1.6, 1 + t * 1.6, 1 + t * 1.6);
      mat.uniforms.uFade.value = 1 - t * 0.6;
      for (let q = 0; q < plv; q++) if (Math.random() < 0.8) g.particles.spawn(orb.position.x, orb.position.y, orb.position.z, { vx: (Math.random() - 0.5) * 2 * plv, vy: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2 * plv, life: 0.4, size: 0.5, color: q === 2 ? 0xe8d8ff : LILAC });
    }, () => { orb.geometry.dispose(); mat.disposeEnergy(); });
    g.audio.play('pulso');
    g.enemies.threat?.(origin, dir, 'pulso');
    // acerto
    for (const e of g.enemies.alive()) {
      const to = e.center().sub(origin); const d = to.length();
      if (d > pr.alcance) continue;
      const flat = new THREE.Vector3(to.x, 0, to.z).normalize();
      if (flat.dot(dir.clone().setY(0).normalize()) < 0.62) continue;
      if (Math.abs(to.y) > 4.5) continue;
      if (g.colliders.raycast(origin.x, origin.y, origin.z, origin.x + to.x, origin.y + to.y, origin.z + to.z, b => b.tag === 'predio')) continue;
      e.damage(pr.dano * (e.trapped > 0 ? 2 : 1), flat, 0.6, 7);
    }
    g.props?.hitCone(origin, dir, pr.alcance);
    g.enemies.destroyProjectiles((pp) => {
      const to = pp.clone().sub(origin); const d = to.length();
      return d < pr.alcance && to.normalize().dot(dir) > 0.7;
    });
  }

  // ---------- 1. Escudo ----------
  raiseShield() {
    const pr = this.p('escudo');
    if (!this.ready('escudo')) { this.notReady('escudo'); return; } // escudo rompido (Atualização 4)
    if (!this.spend(pr.custoAtivar * this.cm('escudo'))) return;
    this.shieldUp = true; this.shield.visible = true; this.used('escudo'); this.shieldMat.uniforms.uHit.value = 1;
    this.shieldRaisedAt = this.game.time; // para o bloqueio perfeito
    this.game.audio.play('escudo');
  }
  lowerShield() { this.shieldUp = false; this.shield.visible = false; if (this.shield2) this.shield2.visible = false; }
  // Aura de energia: cresce com os pontos gastos e usa a cor do estilo de jogo predominante.
  updateAura(dt) {
    const g = this.game, pr = g.progress; if (!pr) return;
    const spent = pr.totalSpent(); if (spent < 4 || this.invisible) return;
    this.auraT -= dt; if (this.auraT > 0) return;
    this.auraT = Math.max(0.06, 0.5 - spent * 0.02);
    const st = pr.style(), col = st ? new THREE.Color(st.cor).getHex() : LILAC, pp = g.player.pos;
    const a = Math.random() * Math.PI * 2;
    g.particles.spawn(pp.x + Math.cos(a) * 0.5, pp.y + 0.2 + Math.random() * 1.4, pp.z + Math.sin(a) * 0.5, { vy: 0.9, life: 0.9, size: 0.18 + Math.min(0.2, spent * 0.01), color: col });
  }
  shieldBlocks(pos, from) {
    if (!this.shieldUp) return false;
    const pr = this.p('escudo'), g = this.game;
    const to = new THREE.Vector3(from.x - pos.x, 0, from.z - pos.z).normalize();
    const fwd = new THREE.Vector3(Math.sin(g.player.rot), 0, Math.cos(g.player.rot));
    if (to.dot(fwd) < pr.arco - (g.powers?.shieldArc() ?? 0)) return false;
    this.shieldMat.uniforms.uHit.value = 1;
    g.audio.play('bloqueio'); g.missions.notify('bloqueio', { id: 'escudo' });
    const hp = pos.clone().addScaledVector(fwd, 1.3).setY(pos.y + 1.1);
    g.particles.burst(hp.x, hp.y, hp.z, 12, { speed: 5, color: LILAC, size: 0.35, life: 0.4 });
    return true;
  }

  // ---------- 2. Invisibilidade ----------
  toggleInvisible() {
    if (this.invisible) { this.setInvisible(false); return; }
    if (!this.spend(this.p('invisibilidade').custoAtivar * (this.game.powers?.invisCostMult() ?? 1))) return;
    this.setInvisible(true); this.used('invisibilidade');
  }
  setInvisible(on) {
    const g = this.game;
    if (on === this.invisible) return;
    this.invisible = on;
    const pp = g.player.pos;
    g.particles.burst(pp.x, pp.y + 1, pp.z, 40, { speed: 3, color: on ? LILAC : 0xffffff, size: 0.35, life: 0.8 });
    g.audio.play(on ? 'invisivel' : 'visivel');
    g.ui.setInvisible(on);
    if (on) { this.invisStart = g.time; g.powers?.setDistort(false); g.enemies.onPlayerVanish(); g.powers?.onVanish(); }
  }

  // ---------- 3. Campo de força (explosão radial) ----------
  forceField() {
    if (!this.ready('campo')) return;
    const pr = this.p('campo'), g = this.game;
    if (!this.spend(pr.custo)) return;
    this.cd.campo = pr.recarga; this.used('campo');
    g.player.cast = 0.5; g.player.invuln = 0.6;
    const c = g.player.pos.clone().add(new THREE.Vector3(0, 1, 0));
    g.fx.shockwave(c, pr.raio, VIOLET, 0.6);
    const clv = this.lvl('campo');
    if (clv >= 2) g.fx.shockwave(c, pr.raio * 0.65, LILAC, 0.45);
    if (clv >= 3) g.fx.shockwave(c, pr.raio * 1.15, 0xe8d8ff, 0.8);
    g.fx.groundRing(g.player.pos, pr.raio, LILAC, 0.7);
    g.particles.ring(c.x, g.player.pos.y + 0.3, c.z, pr.raio, 60, { color: LILAC, speed: pr.raio * 2.2, life: 0.6 });
    g.audio.play('campo'); g.camRig.shake(0.35);
    for (const e of g.enemies.alive()) {
      const to = e.center().sub(c); const d = to.length();
      if (d > pr.raio + 0.5) continue;
      const dir = new THREE.Vector3(to.x, 0, to.z).normalize();
      e.damage(pr.dano * (e.trapped > 0 ? 2 : 1), dir, 1.2, pr.empurrao * (1 - d / (pr.raio + 1) * 0.5));
    }
    g.props?.hitRadius(c, pr.raio);
    g.enemies.destroyProjectiles((pp) => pp.distanceTo(c) < pr.raio + 1);
    if (this.invisible && !this.keeps('campo')) { this.setInvisible(false); }
  }

  // ---------- 4. Barreira ----------
  barrier() {
    if (!this.ready('barreira')) return;
    const pr = this.p('barreira'), g = this.game;
    if (!this.spend(pr.custo * this.cm('barreira'))) return;
    this.cd.barreira = pr.recarga * this.rm('barreira'); this.used('barreira');
    g.player.cast = 0.4;
    let f = g.player.forward();
    let center = g.player.pos.clone().addScaledVector(f, 3.2);
    center.y = g.player.pos.y;
    // Atualização 7: Barreira direcional (surge no ponto mirado, virada para você)
    if (this.tal('barreira_direcional') >= 1) {
      const k = clamp((1.15 - g.camRig.pitch) / 1.3, 0.12, 1), dist = Math.max(3.2, 14 * k);
      const pl = g.player.pos, hit = g.colliders.raycast(pl.x, pl.y + 1, pl.z, pl.x + f.x * dist, pl.y + 1, pl.z + f.z * dist, x => x.tag === 'predio' || x.tag === 'muro');
      const dd = hit ? Math.max(2, dist * hit.t - 0.8) : dist;
      center = pl.clone().addScaledVector(f, dd);
      center.y = g.colliders.groundAt(center.x, center.z, pl.y + 3, 0.3, 0.5);
      this.setPose('disparo', 0.35);
      g.particles.burst(center.x, center.y + 1, center.z, 20, { speed: 3, color: LILAC, size: 0.3, life: 0.4 });
    }
    const sz = g.powers?.sizeBarrier() ?? 1, W = pr.largura * sz, H = pr.altura * sz, HP = Math.round(pr.resistencia * (g.powers?.barrierHp() ?? 1));
    const mat = energyMaterial({ jogador: true, color: VIOLET, opacity: 0.9, density: 10 + (HP > pr.resistencia ? 5 : 0) });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.25), mat);
    const ang = Math.atan2(f.x, f.z);
    mesh.position.set(center.x, center.y + H / 2, center.z); mesh.rotation.y = ang;
    mesh.scale.y = 0.01;
    g.scene.add(mesh);
    const b = { mesh, mat, center, ang, normal: f.clone(), w: W, h: H, t: 0, dur: pr.duracao, hp: HP, maxHp: HP };
    this.barriers.push(b);
    g.audio.play('barreira');
    g.particles.burst(center.x, center.y + 0.2, center.z, 30, { speed: 4, color: LILAC, up: 2, size: 0.4 });
    // empurra quem estiver no caminho
    for (const e of g.enemies.alive()) {
      const loc = this.toBarrierLocal(b, e.pos);
      if (Math.abs(loc.x) < b.w / 2 + 0.8 && Math.abs(loc.z) < 1.6) e.damage(6, f, 0.8, 10, 'barreira');
    }
  }
  toBarrierLocal(b, p) {
    const dx = p.x - b.center.x, dz = p.z - b.center.z, c = Math.cos(-b.ang), s = Math.sin(-b.ang);
    return { x: dx * c + dz * s, z: -dx * s + dz * c, y: p.y - b.center.y };
  }
  // Barreira bloqueia projétil? (segmento a->b atravessa o plano dentro da largura)
  barrierBlocks(a, bPos) {
    for (const br of this.barriers) {
      const la = this.toBarrierLocal(br, a), lb = this.toBarrierLocal(br, bPos);
      if (Math.sign(la.z) === Math.sign(lb.z) && Math.abs(lb.z) > 0.2) continue;
      const t = la.z / ((la.z - lb.z) || 1e-6);
      const x = la.x + (lb.x - la.x) * t, y = la.y + (lb.y - la.y) * t;
      if (Math.abs(x) <= br.w / 2 && y >= -0.2 && y <= br.h) { this.hitBarrier(br); return true; }
    }
    return false;
  }
  hitBarrier(br) {
    br.hp--; br.mat.uniforms.uHit.value = 1;
    br.mat.uniforms.uCrack.value = 1 - br.hp / br.maxHp;
    this.game.audio.play('bloqueio'); this.game.missions.notify('bloqueio', { id: 'barreira' });
    if (br.hp <= 0) br.t = br.dur;
  }
  // Inimigos não atravessam barreiras.
  pushFromBarriers(p, r) {
    for (const br of this.barriers) {
      const l = this.toBarrierLocal(br, p);
      if (Math.abs(l.x) > br.w / 2 + r || Math.abs(l.z) > r + 0.15 || l.y > br.h) continue;
      const push = (r + 0.15 - Math.abs(l.z)) * Math.sign(l.z || 1);
      p.x += br.normal.x * push; p.z += br.normal.z * push;
    }
  }
  updateBarriers(dt) {
    for (let i = this.barriers.length - 1; i >= 0; i--) {
      const b = this.barriers[i];
      b.t += dt;
      b.mesh.scale.y = Math.min(1, b.mesh.scale.y + dt * 6);
      b.mat.uniforms.uHit.value = Math.max(0, b.mat.uniforms.uHit.value - dt * 3);
      const left = b.dur - b.t;
      b.mat.uniforms.uFade.value = left < 1.5 ? (Math.sin(b.t * 20) > 0 ? 0.9 : 0.4) * clamp(left / 1.5, 0.3, 1) : 1;
      if (b.t >= b.dur) {
        const c = b.mesh.position;
        this.game.particles.burst(c.x, c.y, c.z, 40, { speed: 6, color: LILAC, size: 0.4, grav: 6 });
        this.game.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mat.disposeEnergy();
        this.barriers.splice(i, 1);
      }
    }
  }

  // ---------- 5. Esfera-prisão ----------
  prison() {
    if (!this.ready('prisao')) return;
    const pr = this.p('prisao'), g = this.game;
    const f = g.player.forward();
    const origin = g.player.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
    let target = null, bestScore = -Infinity;
    for (const e of g.enemies.alive()) {
      if (e.trapped > 0) continue;
      const to = e.center().sub(origin); const d = to.length();
      if (d > pr.alcance) continue;
      const dot = new THREE.Vector3(to.x, 0, to.z).normalize().dot(f);
      if (dot < 0.35) continue;
      const score = dot * 2 - d / pr.alcance;
      if (score > bestScore) { bestScore = score; target = e; }
    }
    if (!target) { g.ui.toast('Nenhum alvo à frente para a Esfera-Prisão', 'info'); g.audio.play('semEnergia'); return; }
    if (!this.spend(pr.custo)) return;
    this.cd.prisao = pr.recarga; this.used('prisao');
    g.player.cast = 0.45;
    if (this.invisible && !this.keeps('prisao')) this.setInvisible(false);
    const mat = energyMaterial({ jogador: true, color: LILAC, opacity: 1, density: 6 });
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), mat);
    const start = origin.clone();
    g.audio.play('prisao');
    const dur = Math.max(0.15, start.distanceTo(target.center()) / 32);
    g.fx.add(orb, dur, (t) => {
      orb.position.lerpVectors(start, target.center(), t);
      orb.rotation.y += 0.3;
      g.particles.spawn(orb.position.x, orb.position.y, orb.position.z, { life: 0.35, size: 0.4, color: VIOLET });
    }, () => { orb.geometry.dispose(); mat.disposeEnergy(); if (target.alive) target.trap(pr.duracao); });
  }

  // ---------- 6. Plataforma ----------
  placementSpot() {
    const g = this.game, pr = this.p('plataforma');
    const f = g.player.forward();
    const pitch = g.camRig.pitch;
    let dy = 0;
    if (pitch < 0.16) dy = 1.3; else if (pitch > 0.85) dy = -1.3;
    const top = Math.max(0.3, g.player.pos.y + dy);
    const c = g.player.pos.clone().addScaledVector(f, pr.tamanho / 2 + 0.75);
    return { x: c.x, z: c.z, top, size: pr.tamanho, dy };
  }
  updatePlacementGhost() {
    if (!this.placing) { this.ghost.visible = false; return; }
    const s = this.placementSpot();
    this.ghost.visible = true;
    this.ghost.scale.set(s.size, 1, s.size);
    this.ghost.position.set(s.x, s.top - 0.15, s.z);
    this.game.ui.setPlacementHint(s.dy > 0 ? 'Degrau para cima' : s.dy < 0 ? 'Degrau para baixo' : 'Ponte reta');
  }
  platform() {
    const g = this.game, pr = this.p('plataforma');
    g.ui.setPlacementHint(null);
    const s = this.placementSpot();
    if (g.colliders.pointInside(s.x, s.top - 0.15, s.z, b => b.tag !== 'plataforma')) { g.ui.toast('Sem espaço para a plataforma aqui', 'info'); return; }
    if (!this.spend(pr.custo)) return;
    g.player.cast = 0.3; this.used('plataforma');
    const mat = energyMaterial({ jogador: true, color: VIOLET, opacity: 0.95, density: 7 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.size, 0.3, s.size), mat);
    mesh.position.set(s.x, s.top - 0.15, s.z);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0xe8d8ff, transparent: true, opacity: 0.9 }));
    mesh.add(edge);
    g.scene.add(mesh);
    const box = g.colliders.add(s.x - s.size / 2, s.top - 0.3, s.z - s.size / 2, s.x + s.size / 2, s.top, s.z + s.size / 2, 'plataforma');
    this.platforms.push({ mesh, mat, edge, box, t: 0, dur: pr.duracao, lv: this.lvl('plataforma'), size: s.size });
    while (this.platforms.length > pr.maximo) this.removePlatform(0);
    g.audio.play('plataforma');
    g.particles.burst(s.x, s.top, s.z, 16, { speed: 3, color: LILAC, size: 0.3, life: 0.5 });
  }
  removePlatform(i) {
    const p = this.platforms[i];
    const c = p.mesh.position;
    this.game.particles.burst(c.x, c.y, c.z, 14, { speed: 3, color: LILAC, size: 0.3, grav: 5, life: 0.6 });
    this.game.scene.remove(p.mesh); p.mesh.geometry.dispose(); p.mat.disposeEnergy(); p.edge.geometry.dispose();
    this.game.colliders.remove(p.box);
    this.platforms.splice(i, 1);
  }
  updatePlatforms(dt) {
    for (let i = this.platforms.length - 1; i >= 0; i--) {
      const p = this.platforms[i]; p.t += dt;
      const left = p.dur - p.t;
      const blink = left < 2.5 ? (Math.sin(p.t * 18) > 0 ? 1 : 0.35) : 1;
      p.mat.uniforms.uFade.value = blink; p.edge.material.opacity = 0.9 * blink;
      if (p.lv >= 3 && Math.random() < 0.25) { const c = p.mesh.position, h = p.size / 2; this.game.particles.spawn(c.x + (Math.random() - 0.5) * 2 * h, c.y - 0.2, c.z + (Math.random() - 0.5) * 2 * h, { vy: -1, life: 0.6, size: 0.25, color: LILAC }); }
      if (p.t >= p.dur) this.removePlatform(i);
    }
  }

  // ---------- 7. Proteção de grupo ----------
  groupShield() {
    if (!this.ready('grupo')) return;
    const pr = this.p('grupo'), g = this.game;
    if (!this.spend(pr.custo * this.cm('grupo'))) return;
    this.cd.grupo = pr.recarga * this.rm('grupo'); this.used('grupo');
    g.player.cast = 0.8;
    const c = g.player.pos.clone(); c.y = Math.max(0, c.y);
    const mat = energyMaterial({ jogador: true, color: VIOLET, opacity: 0.85, density: 22 });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    mesh.position.copy(c); mesh.scale.setScalar(0.01);
    g.scene.add(mesh);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 64), new THREE.MeshBasicMaterial({ color: 0xd2b4ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(c.x, c.y + 0.05, c.z); g.scene.add(ring);
    let inner = null;
    if (this.lvl('grupo') >= 3) {
      inner = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), energyMaterial({ jogador: true, color: 0xd2b4ff, opacity: 0.4, density: 9 }));
      inner.position.copy(c); inner.scale.setScalar(0.01); g.scene.add(inner);
    }
    this.domes.push({ mesh, mat, ring, inner, c, r: pr.raio * (g.powers?.sizeDome() ?? 1), t: 0, dur: pr.duracao, lv: this.lvl('grupo'), shockT: 0 });
    g.audio.play('grupo');
    g.particles.ring(c.x, c.y + 0.3, c.z, pr.raio, 70, { color: LILAC, speed: pr.raio * 1.6, life: 0.7 });
    const saved = g.npcs.civiliansInside(c, pr.raio);
    if (saved > 0) g.ui.toast(`${saved} ${saved > 1 ? 'vizinhos protegidos' : 'vizinho protegido'}`, 'bom');
  }
  domeProtects(pos) { return this.domes.some(d => Math.hypot(pos.x - d.c.x, pos.z - d.c.z) < d.r && pos.y < d.c.y + d.r); }
  // projétil que entra numa cúpula some
  domeBlocks(a, b) {
    for (const d of this.domes) {
      const da = a.distanceTo(d.c), db = b.distanceTo(d.c);
      if ((da > d.r && db <= d.r) || (da <= d.r && db <= d.r && b.y >= d.c.y)) {
        d.mat.uniforms.uHit.value = 1; this.game.audio.play('bloqueio'); this.game.missions.notify('bloqueio', { id: 'grupo' });
        this.game.particles.burst(b.x, b.y, b.z, 10, { speed: 4, color: LILAC, size: 0.35, life: 0.4 });
        return true;
      }
    }
    return false;
  }
  pushFromDomes(p, r) {
    for (const d of this.domes) {
      const dx = p.x - d.c.x, dz = p.z - d.c.z, dd = Math.hypot(dx, dz);
      if (dd < d.r + r && dd > d.r - 1.6) { const k = (d.r + r) / (dd || 1); p.x = d.c.x + dx * k; p.z = d.c.z + dz * k; }
    }
  }
  updateDomes(dt) {
    for (let i = this.domes.length - 1; i >= 0; i--) {
      const d = this.domes[i]; d.t += dt;
      const grow = Math.min(1, d.t * 3);
      d.mesh.scale.setScalar(d.r * (1 - Math.pow(1 - grow, 3)));
      d.ring.scale.setScalar(d.r);
      if (d.inner) { d.inner.scale.set(d.r * 0.92 * (1 - Math.pow(1 - grow, 3)), d.r * 0.5 * (1 - Math.pow(1 - grow, 3)), d.r * 0.92 * (1 - Math.pow(1 - grow, 3))); d.inner.rotation.y -= dt * 0.4; }
      if (d.lv >= 2 && Math.random() < 0.5) { const a = Math.random() * Math.PI * 2; this.game.particles.spawn(d.c.x + Math.cos(a) * d.r, d.c.y + 0.1, d.c.z + Math.sin(a) * d.r, { vy: 2.5, life: 0.9, size: 0.3, color: LILAC }); }
      // Proteção de aliados: cura dentro da cúpula e choque na borda
      const al = this.tal('protecao_aliados');
      if (al) {
        const heal = (al >= 2 ? 9 : 5) * dt, st = this.game.state.player;
        if (this.domeProtects(this.game.player.pos) && st.vida < st.vidaMax) { st.vida = Math.min(st.vidaMax, st.vida + heal); if (Math.random() < 0.2) { const p0 = this.game.player.pos; this.game.particles.spawn(p0.x, p0.y + 0.5, p0.z, { vy: 2, life: 0.6, size: 0.3, color: 0x7ee0c3 }); } }
        for (const cv of this.game.npcs.activeCivilians()) if (Math.hypot(cv.pos.x - d.c.x, cv.pos.z - d.c.z) < d.r) cv.hp = Math.min(cv.maxHp, cv.hp + heal);
        if (al >= 2) {
          d.shockT -= dt;
          if (d.shockT <= 0) {
            d.shockT = 0.6;
            for (const e of this.game.enemies.alive()) {
              const dd = Math.hypot(e.pos.x - d.c.x, e.pos.z - d.c.z);
              if (dd < d.r + 1 && dd > d.r - 2) { e.damage(5, new THREE.Vector3(e.pos.x - d.c.x, 0, e.pos.z - d.c.z).normalize(), 0.6, 8, 'grupo'); d.mat.uniforms.uHit.value = 1; }
            }
          }
        }
      }
      d.mat.uniforms.uHit.value = Math.max(0, d.mat.uniforms.uHit.value - dt * 2.5);
      const left = d.dur - d.t;
      const f = left < 2 ? (Math.sin(d.t * 16) > 0 ? 1 : 0.45) : 1;
      d.mat.uniforms.uFade.value = f; d.ring.material.opacity = 0.8 * f;
      if (d.t >= d.dur) {
        this.game.scene.remove(d.mesh); this.game.scene.remove(d.ring);
        d.mesh.geometry.dispose(); d.mat.disposeEnergy(); d.ring.geometry.dispose(); d.ring.material.dispose();
        if (d.inner) { this.game.scene.remove(d.inner); d.inner.geometry.dispose(); d.inner.material.disposeEnergy(); }
        this.domes.splice(i, 1);
      }
    }
  }

  // ======================= NOVOS PODERES =======================
  setPose(name, t) { this.pose = name; this.poseT = t; }
  // direção da mira: para onde a câmera olha (com inclinação)
  aimDir() {
    const cam = this.game.stage.camera, d = new THREE.Vector3();
    cam.getWorldDirection(d);
    return d;
  }
  // inimigo mais alinhado com a mira (auxílio leve)
  aimTarget(origin, dir, range, minDot) {
    let best = null, bd = minDot;
    for (const e of this.game.enemies.alive()) {
      const to = e.center().sub(origin); const d = to.length();
      if (d > range) continue;
      const dot = to.normalize().dot(dir);
      if (dot > bd) { bd = dot; best = e; }
    }
    return best;
  }
  revealOnAttack(keep) { if (this.invisible && !keep) { this.setInvisible(false); this.revealT = 1; } }

  // ---------- Disparo energético ----------
  shoot() {
    if (!this.ready('disparo')) return;
    const pr = this.p('disparo'), g = this.game;
    if (!this.spend(pr.custo)) return;
    this.cd.disparo = pr.recarga; this.used('disparo');
    g.player.cast = 0.25; this.setPose('disparo', 0.25);
    this.revealOnAttack(this.keeps('disparo'));
    const f = g.player.forward();
    const origin = g.player.pos.clone().add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(f, 0.7);
    let dir = this.aimDir();
    if (dir.dot(f) < 0.2) dir = f.clone();
    const tgt = this.aimTarget(origin, dir, pr.alcance, 0.94);
    if (tgt) dir = tgt.center().sub(origin).normalize();
    const lv = this.lvl('disparo'), k = [1, 1.3, 1.6][lv - 1] || 1;
    const mat = energyMaterial({ jogador: true, color: VIOLET, opacity: 1, density: 4 });
    const mesh = new THREE.Mesh(this.boltGeo, mat); mesh.position.copy(origin); g.scene.add(mesh);
    let halo = null;
    if (lv >= 2) { halo = new THREE.Mesh(this.boltGeo, energyMaterial({ jogador: true, color: 0xe8d8ff, opacity: 0.45, density: 10 })); halo.scale.setScalar(1.9); mesh.add(halo); }
    g.enemies.threat?.(origin, dir, 'disparo');
    this.bolts.push({ pos: origin.clone(), vel: dir.multiplyScalar(pr.velocidade), life: pr.alcance / pr.velocidade, mesh, mat, halo, dano: pr.dano, k, lv });
    g.audio.play('pulso');
    g.particles.burst(origin.x, origin.y, origin.z, 8, { speed: 3, color: LILAC, size: 0.3, life: 0.3 });
  }
  updateBolts(dt) {
    const g = this.game;
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i], prev = b.pos.clone();
      b.pos.addScaledVector(b.vel, dt); b.life -= dt; b.mesh.position.copy(b.pos);
      b.mesh.scale.setScalar((b.k || 1) * (1 + Math.sin(b.life * 40) * 0.15));
      if (b.halo) b.halo.rotation.y += dt * 8;
      g.particles.spawn(b.pos.x, b.pos.y, b.pos.z, { life: 0.3, size: 0.35 * (b.k || 1), color: LILAC });
      if (b.lv >= 3) { // rastro em espiral
        const a = b.life * 30, side = new THREE.Vector3(-b.vel.z, 0, b.vel.x).normalize();
        for (const sg of [1, -1]) g.particles.spawn(b.pos.x + side.x * Math.cos(a) * 0.35 * sg, b.pos.y + Math.sin(a) * 0.35 * sg, b.pos.z + side.z * Math.cos(a) * 0.35 * sg, { life: 0.35, size: 0.22, color: 0xe8d8ff });
      }
      let dead = b.life <= 0 || b.pos.y < 0.05;
      if (!dead) {
        const hit = g.colliders.raycast(prev.x, prev.y, prev.z, b.pos.x, b.pos.y, b.pos.z, x => ['predio', 'caixote', 'movel', 'muro', 'porta', 'poste'].includes(x.tag));
        if (hit) dead = true;
      }
      if (!dead) for (const e of g.enemies.alive()) {
        if (e.center().distanceTo(b.pos) < (e.type.voa ? 0.9 : 1.0)) { e.damage(b.dano * (e.trapped > 0 ? 2 : 1), b.vel.clone().normalize(), 0.35, 3.5, 'disparo'); dead = true; break; }
      }
      if (!dead && g.props?.hitPoint(b.pos, 0.5, b.vel)) dead = true;
      if (dead) {
        g.particles.burst(b.pos.x, b.pos.y, b.pos.z, 12, { speed: 4, color: LILAC, size: 0.3, life: 0.35 });
        g.scene.remove(b.mesh); b.mat.disposeEnergy(); b.halo?.material.disposeEnergy(); this.bolts.splice(i, 1);
      }
    }
  }

  // ---------- Explosão concentrada ----------
  blastSpot() {
    const g = this.game, pr = this.p('explosao'), pl = g.player.pos;
    const k = clamp((1.15 - g.camRig.pitch) / 1.3, 0.12, 1);
    const f = g.player.forward();
    const x = pl.x + f.x * pr.alcance * k, z = pl.z + f.z * pr.alcance * k;
    const y = g.colliders.groundAt(x, z, pl.y + 4, 0.2, 0.5);
    return new THREE.Vector3(x, y, z);
  }
  updateBlastGhost() {
    if (!this.aimingBlast) { this.blastGhost.visible = false; return; }
    const c = this.blastSpot(), r = this.p('explosao').raio;
    this.blastGhost.visible = true; this.blastGhost.position.set(c.x, c.y + 0.08, c.z);
    this.blastGhost.scale.setScalar(r * (1 + Math.sin(performance.now() / 120) * 0.04));
    this.setPose('explosao', 0.1);
    this.game.ui.setPlacementHint('Explosão: mire com a câmera');
  }
  blast() {
    const g = this.game, pr = this.p('explosao');
    g.ui.setPlacementHint(null);
    if (!this.ready('explosao')) return;
    if (!this.spend(pr.custo)) return;
    this.cd.explosao = pr.recarga; this.used('explosao');
    g.player.cast = 0.6; this.setPose('lancar', 0.4);
    this.revealOnAttack(this.keeps('explosao'));
    const c = this.blastSpot();
    const mat = energyMaterial({ jogador: true, color: 0xff7aa8, opacity: 1, density: 5 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 10), mat);
    const from = g.player.pos.clone().add(new THREE.Vector3(0, 2, 0));
    orb.position.copy(from); g.scene.add(orb);
    const mark = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0xff3d6e, transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false }));
    mark.rotation.x = -Math.PI / 2; mark.position.set(c.x, c.y + 0.06, c.z); mark.scale.setScalar(pr.raio); g.scene.add(mark);
    this.blasts.push({ c, from, orb, mat, mark, t: 0, dur: pr.atraso, pr });
    g.audio.play('prisao');
  }
  updateBlasts(dt) {
    const g = this.game;
    for (let i = this.blasts.length - 1; i >= 0; i--) {
      const b = this.blasts[i]; b.t += dt;
      const k = Math.min(1, b.t / b.dur);
      b.orb.position.lerpVectors(b.from, b.c, k); b.orb.position.y += Math.sin(k * Math.PI) * 3;
      b.orb.scale.setScalar(1 + k * 1.5);
      b.mark.material.opacity = 0.15 + Math.abs(Math.sin(b.t * 18)) * 0.3;
      if (k < 1) continue;
      const { c, pr } = b, center = c.clone().setY(c.y + 1);
      g.scene.remove(b.orb); b.mat.disposeEnergy(); g.scene.remove(b.mark); b.mark.geometry.dispose();
      g.fx.shockwave(center, pr.raio, 0xff7aa8, 0.7);
      g.fx.groundRing(c, pr.raio, 0xffb0cc, 0.8);
      g.particles.burst(center.x, center.y, center.z, 80, { speed: pr.raio * 2.4, color: 0xffb0cc, size: 0.6, life: 0.7, up: 2 });
      g.audio.play('explosao'); g.camRig.shake(0.5);
      for (const e of g.enemies.alive()) {
        const to = e.center().sub(center); const d = to.length();
        if (d > pr.raio + 0.6) continue;
        e.damage(pr.dano * (1 - d / (pr.raio + 1) * 0.5) * (e.trapped > 0 ? 1.5 : 1), new THREE.Vector3(to.x, 0, to.z).normalize(), 1.4, 12, 'explosao');
      }
      g.props?.hitRadius(center, pr.raio);
      g.enemies.destroyProjectiles((pp) => pp.distanceTo(center) < pr.raio + 1);
      this.noise(c, 18);
      if (g.player.pos.distanceTo(c) < pr.raio * 0.6) {
        const rocket = this.tal('resistencia_explosoes') >= 2;
        g.player.vel.add(g.player.pos.clone().sub(c).setY(0).normalize().multiplyScalar(rocket ? 3 : 6)).setY(rocket ? 15 : 5);
        if (rocket) { g.player.grounded = false; g.particles.ring(g.player.pos.x, g.player.pos.y + 0.2, g.player.pos.z, 1.5, 30, { color: 0xffb0cc, speed: 4, life: 0.5 }); }
      }
      this.blasts.splice(i, 1);
    }
  }

  // ---------- Arremesso energético ----------
  grab() {
    if (!this.ready('arremesso')) return;
    if (this.thrown) return;
    const pr = this.p('arremesso'), g = this.game;
    const origin = g.player.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
    const dir = g.player.forward();
    let target = null, best = -Infinity;
    for (const e of g.enemies.alive()) {
      if (e.type.chefe || e.tipo === 'pesado') continue; // pesados demais para arremessar
      const to = e.center().sub(origin); const d = to.length();
      if (d > pr.alcance) continue;
      const dot = new THREE.Vector3(to.x, 0, to.z).normalize().dot(dir);
      if (dot < 0.45) continue;
      if (g.colliders.raycast(origin.x, origin.y, origin.z, origin.x + to.x, origin.y + to.y, origin.z + to.z, b => b.tag === 'predio')) continue;
      const sc = dot * 2 - d / pr.alcance;
      if (sc > best) { best = sc; target = e; }
    }
    if (!target) { g.ui.toast('Nenhum alvo à frente para o Arremesso', 'info'); g.audio.play('semEnergia'); return; }
    if (!this.spend(pr.custo)) return;
    this.cd.arremesso = pr.recarga; this.used('arremesso');
    this.revealOnAttack(this.keeps('arremesso'));
    if (target.trapped > 0) { target.trapped = 0; if (target.trapMesh) target.trapMesh.visible = false; }
    target.stun = 5; target.knock.set(0, 0, 0);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([origin, target.center()]), new THREE.LineBasicMaterial({ color: LILAC, transparent: true, opacity: 0.9 }));
    g.scene.add(line);
    const ringMat = energyMaterial({ jogador: true, color: LILAC, opacity: 0.9, density: 6 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 8, 28), ringMat); g.scene.add(ring);
    this.thrown = { e: target, t: 0, phase: 'segurar', line, ring, ringMat, pr, hitSet: new Set([target]) };
    this.setPose('segurar', 0.6);
    g.audio.play('prisao');
  }
  updateThrown(dt) {
    const th = this.thrown; if (!th) return;
    const g = this.game, e = th.e;
    th.t += dt;
    const end = () => { g.scene.remove(th.line); th.line.geometry.dispose(); g.scene.remove(th.ring); th.ringMat.disposeEnergy(); e.lift = 0; this.thrown = null; };
    if (!e.alive) { end(); return; }
    const c = e.center();
    th.ring.position.copy(c); th.ring.rotation.x += dt * 6; th.ring.rotation.y += dt * 4;
    if (th.phase === 'segurar') {
      e.lift = Math.min(1.6, th.t * 3.5);
      e.stun = 5; e.knock.set(0, 0, 0);
      // puxa para perto da Violeta
      const want = g.player.pos.clone().addScaledVector(g.player.forward(), 3.2);
      e.pos.x += (want.x - e.pos.x) * Math.min(1, dt * 4); e.pos.z += (want.z - e.pos.z) * Math.min(1, dt * 4);
      const hand = g.player.pos.clone().add(new THREE.Vector3(0, 1.9, 0));
      th.line.geometry.setFromPoints([hand, c]);
      this.setPose('segurar', 0.1);
      if (th.t > 0.55) {
        th.phase = 'voo'; th.t = 0; th.line.visible = false;
        const dir = this.aimDir().setY(0).normalize();
        e.knock.copy(dir).multiplyScalar(th.pr.forca); e.stun = 1.1;
        th.dir = dir; th.last = e.pos.clone();
        this.setPose('lancar', 0.35); g.player.cast = 0.4;
        g.audio.play('campo'); g.camRig.shake(0.2);
      }
      return;
    }
    // em voo
    e.lift = Math.max(0, 1.6 - th.t * 2.4);
    g.particles.spawn(c.x, c.y, c.z, { life: 0.4, size: 0.5, color: LILAC });
    const moved = e.pos.distanceTo(th.last), expected = e.knock.length() * dt;
    th.last.copy(e.pos);
    let impact = false;
    for (const o of g.enemies.alive()) {
      if (th.hitSet.has(o)) continue;
      if (o.center().distanceTo(c) < 1.5) { th.hitSet.add(o); o.damage(th.pr.dano * 0.8, th.dir, 1, 10, 'arremesso'); impact = true; }
    }
    if (th.t > 0.08 && expected > 0.12 && moved < expected * 0.35) impact = true; // bateu numa parede
    if (impact || th.t > 0.9) {
      e.damage(th.pr.dano * (impact ? 1 : 0.6), th.dir, 1, 2, 'arremesso');
      g.particles.burst(c.x, c.y, c.z, 24, { speed: 5, color: LILAC, size: 0.4, life: 0.5 });
      if (impact) { g.audio.play('explosao'); g.camRig.shake(0.2); }
      this.noise(e.pos, 10);
      end();
    }
  }

  // ---------- Reflexão ----------
  reflect() {
    if (!this.ready('reflexao')) return;
    const pr = this.p('reflexao'), g = this.game;
    if (!this.spend(pr.custo * this.cm('reflexao'))) return;
    this.cd.reflexao = pr.recarga * this.rm('reflexao'); this.used('reflexao');
    this.reflectT = pr.duracao; this.reflectMesh.visible = true; this.reflectMesh.scale.setScalar(0.1);
    this.setPose('cruzar', 0.5);
    g.audio.play('escudo');
    const pp = g.player.pos;
    g.particles.burst(pp.x, pp.y + 1, pp.z, 30, { speed: 4, color: 0x9ff3ff, size: 0.35, life: 0.5 });
  }
  updateReflect(dt) {
    if (this.reflectT <= 0) { this.reflectMesh.visible = false; return; }
    this.reflectT -= dt;
    const pp = this.game.player.pos;
    this.reflectMesh.position.set(pp.x, pp.y + 1, pp.z);
    this.reflectMesh.rotation.y += dt * 1.5;
    const rlv = this.lvl('reflexao'), rk = 1 + (rlv - 1) * 0.1;
    this.reflectMesh.scale.setScalar(Math.min(rk, this.reflectMesh.scale.x + dt * 6));
    this.reflectMat.uniforms.uDensity.value = 18 + (rlv - 1) * 6;
    if (rlv >= 3 && Math.random() < 0.5) { const a = Math.random() * 6.3, b2 = Math.random() * 3.1; this.game.particles.spawn(pp.x + Math.sin(b2) * Math.cos(a) * 1.6, pp.y + 1 + Math.cos(b2) * 1.6, pp.z + Math.sin(b2) * Math.sin(a) * 1.6, { life: 0.3, size: 0.2, color: 0x9ff3ff }); }
    this.reflectMat.uniforms.uHit.value = Math.max(0, this.reflectMat.uniforms.uHit.value - dt * 3);
    this.reflectMat.uniforms.uFade.value = this.reflectT < 1 ? (Math.sin(this.reflectT * 30) > 0 ? 1 : 0.4) : 1;
  }
  // chamado para cada disparo inimigo e bolinha do treino
  reflects(pos) {
    if (this.reflectT <= 0) return false;
    const pc = this.game.player.pos.clone().setY(this.game.player.pos.y + 1);
    if (pos.distanceTo(pc) > 1.7 * (1 + (this.lvl('reflexao') - 1) * 0.1)) return false;
    this.reflectMat.uniforms.uHit.value = 1;
    this.game.audio.play('bloqueio'); this.game.missions.notify('bloqueio', { id: 'reflexao' });
    this.game.particles.burst(pos.x, pos.y, pos.z, 10, { speed: 4, color: 0x9ff3ff, size: 0.3, life: 0.35 });
    return true;
  }

  // ---------- Mobilidade: impulso, salto protegido, flutuação ----------
  dash() {
    const g = this.game, pl = g.player;
    if (!this.ready('impulso')) return;
    if (!pl.grounded && this.airDashUsed >= (this.tal('aerea_avancada') >= 2 ? 2 : 1) + (this.tal('impulso_aereo') >= 1 ? 1 : 0)) return;
    const pr = this.p('impulso');
    if (!this.spend(pr.custo)) return;
    this.cd.impulso = pr.recarga; this.used('impulso');
    let dir = new THREE.Vector3(pl.vel.x, 0, pl.vel.z);
    if (dir.length() < 1) dir = pl.forward();
    dir.normalize();
    const speed = 30;
    pl.dashT = pr.distancia / speed; pl.dashDir = dir.multiplyScalar(speed); pl.invuln = Math.max(pl.invuln, pl.dashT + 0.1);
    if (!pl.grounded) this.airDashUsed = (this.airDashUsed || 0) + 1;
    this.dashHits = new Set();
    g.audio.play('invisivel');
    g.fx.groundRing(pl.pos, 1.2, LILAC, 0.3);
    g.powers?.onDash(); // Atualização 7: Impulso aéreo e Trampolim de energia
  }
  protectedJump() {
    const g = this.game, pl = g.player;
    if (this.sphereJump && g.combat?.tryDive(true)) return; // Investida aérea: X de novo durante o salto
    if (!this.ready('salto') || this.sphereJump) return;
    const pr = this.p('salto');
    if (!this.spend(pr.custo)) return;
    this.cd.salto = pr.recarga; this.used('salto');
    pl.vel.y = Math.sqrt(2 * 22 * pr.altura); pl.grounded = false; pl.coyote = 0;
    const f = new THREE.Vector3(pl.vel.x, 0, pl.vel.z);
    if (f.length() > 1) { pl.vel.x *= 1.4; pl.vel.z *= 1.4; }
    this.sphereJump = true; this.sphereT = 0;
    this.sphereMesh.visible = true; this.sphereMesh.scale.setScalar(0.2);
    g.audio.play('plataforma'); g.camRig.shake(0.15);
    g.particles.ring(pl.pos.x, pl.pos.y + 0.2, pl.pos.z, 2, 30, { color: LILAC, speed: 5, life: 0.5 });
  }
  hover(dt) {
    if (!this.unlocked('flutuacao') || this.sphereJump) return false;
    const pr = this.p('flutuacao'), st = this.game.state.player;
    if (this.hoverT >= pr.maximo) return false;
    if (this.hoverT === 0) { if (!this.spend(pr.custoAtivar)) { this.hoverT = pr.maximo; return false; } this.used('flutuacao'); }
    if (st.energia <= 0) return false;
    this.hoverT += dt;
    if (!this.game.infiniteEnergy) st.energia = Math.max(0, st.energia - pr.dreno * dt);
    this.regenDelay = 0.8;
    return true;
  }
  updateMobility(dt) {
    const g = this.game, pl = g.player, pp = pl.pos;
    if (pl.grounded) { this.hoverT = 0; this.airDashUsed = 0; }
    // impulso: empurra quem estiver no caminho
    if (pl.dashT > 0) {
      g.particles.spawn(pp.x, pp.y + 1, pp.z, { life: 0.35, size: 0.9, color: LILAC });
      const pr = this.p('impulso');
      for (const e of g.enemies.alive()) {
        if (this.dashHits.has(e) || e.center().distanceTo(pp.clone().setY(pp.y + 1)) > 1.6) continue;
        this.dashHits.add(e); e.damage(6, pl.dashDir.clone().normalize(), 0.8, pr.empurrao, 'impulso');
      }
      g.enemies.destroyProjectiles((p) => p.distanceTo(pp.clone().setY(pp.y + 1)) < 1.3);
    }
    // flutuação: disco de luz
    this.hoverDisc.visible = this.hovering;
    if (this.hovering) {
      this.hoverDisc.position.set(pp.x, pp.y + 0.05, pp.z);
      this.hoverDisc.scale.setScalar(1 + (this.lvl('flutuacao') - 1) * 0.25);
      this.hoverDisc.rotation.z += dt * 3;
      this.hoverDisc.material.opacity = 0.5 + Math.sin(performance.now() / 90) * 0.25;
      if (Math.random() < 0.6) g.particles.spawn(pp.x + (Math.random() - 0.5) * 1.2, pp.y, pp.z + (Math.random() - 0.5) * 1.2, { vy: -1.5, life: 0.5, size: 0.3, color: LILAC });
    }
    // salto protegido
    if (this.sphereJump) {
      this.sphereT += dt;
      this.sphereMesh.position.set(pp.x, pp.y + 0.95, pp.z);
      this.sphereMesh.scale.setScalar(Math.min(1, this.sphereMesh.scale.x + dt * 5));
      this.sphereMesh.rotation.y += dt * 4;
      if (pl.grounded && this.sphereT > 0.15) {
        const pr = this.p('salto');
        this.sphereJump = false; this.sphereMesh.visible = false;
        const c = pp.clone().setY(pp.y + 0.6);
        g.fx.shockwave(c, pr.raio, VIOLET, 0.45); g.fx.groundRing(pp, pr.raio, LILAC, 0.5);
        g.particles.ring(c.x, pp.y + 0.2, c.z, pr.raio, 40, { color: LILAC, speed: pr.raio * 2, life: 0.5 });
        g.audio.play('campo'); g.camRig.shake(0.25);
        for (const e of g.enemies.alive()) {
          const to = e.center().sub(c); const d = to.length();
          if (d < pr.raio + 0.5) e.damage(pr.dano, new THREE.Vector3(to.x, 0, to.z).normalize(), 0.9, 9, 'salto');
        }
        g.props?.hitRadius(c, pr.raio);
        this.noise(pp, 7);
      }
    }
  }
  // dentro da esfera do salto nada atinge a Violeta
  sphereProtects() { return this.sphereJump; }

  cancelAll() {
    this.setInvisible(false); this.lowerShield();
    this.aimingBlast = false; this.reflectT = 0; this.sphereJump = false; this.sphereMesh.visible = false; this.hovering = false;
    this.bolts.forEach(b => { this.game.scene.remove(b.mesh); b.mat.disposeEnergy(); b.halo?.material.disposeEnergy(); }); this.bolts = [];
    this.blasts.forEach(b => { this.game.scene.remove(b.orb); this.game.scene.remove(b.mark); }); this.blasts = [];
    if (this.thrown) { this.game.scene.remove(this.thrown.line); this.game.scene.remove(this.thrown.ring); this.thrown.e.lift = 0; this.thrown = null; }
    if (this.game.player) { this.game.player.dashT = 0; }
    this.barriers.forEach(b => { b.t = b.dur; }); this.domes.forEach(d => { d.t = d.dur; });
    while (this.platforms.length) this.removePlatform(0);
    this.game.powers?.cancelAll();
  }

  cooldownFrac(id) {
    const a = ABILITY_BY_ID[id]; const pr = this.p(id);
    const tot = pr.recarga || 0; if (!tot) return 0;
    return clamp((this.cd[id] || 0) / tot, 0, 1);
  }
  isActive(id) {
    if (id === 'invisibilidade') return this.invisible;
    if (id === 'reflexao') return this.reflectT > 0;
    if (id === 'salto') return this.sphereJump;
    if (id === 'flutuacao') return this.hovering;
    if (id === 'explosao') return this.aimingBlast || this.blasts.length > 0;
    if (id === 'arremesso') return !!this.thrown;
    if (id === 'impulso') return this.game.player.dashT > 0;
    if (ABILITY_BY_ID[id]?.passivo) return this.lvl(id) > 0;
    if (id === 'escudo') return this.shieldUp;
    if (id === 'grupo') return this.domes.length > 0;
    if (id === 'barreira') return this.barriers.length > 0;
    if (id === 'plataforma') return this.placing || this.platforms.length > 0;
    return this.game.powers?.isActive(id) || false;
  }
  costOf(id) { if (ABILITY_BY_ID[id]?.passivo) return 0; const pr = this.p(id); return Math.round((pr.custo ?? pr.custoAtivar ?? 0) * (this.game.evolution?.fatigue(id) ?? 1)); }
}
