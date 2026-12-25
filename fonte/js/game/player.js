import { THREE, clamp, damp, angleLerp } from '../core/util.js';
import { buildCharacter, animateCharacter } from '../world/models.js';
import { invisMaterial } from '../core/fx.js';
import { gfxStyled } from '../render/graficos.js';
import { CHARACTERS } from '../data/characters.js';

const GRAV = 22, JUMP = 8.2, WALK = 4.4, RUN = 7.8, RADIUS = 0.38, HEIGHT = 1.7;

export class Player {
  constructor(game) {
    this.game = game;
    this.rig = buildCharacter(CHARACTERS.violeta.visual);
    game.scene.add(this.rig.root);
    this.pos = this.rig.root.position;
    this.vel = new THREE.Vector3();
    this.rot = Math.PI; this.grounded = true; this.coyote = 0;
    this.vigor = 100; this.cast = 0; this.hurt = 0; this.invuln = 0; this.regenDelay = 0;
    this.speed = 0; this.running = false; this.dashT = 0; this.dashDir = new THREE.Vector3();
    this.origMats = this.rig.meshes.map(m => m.material);
    this.invMat = invisMaterial();
    this.invisVisual = false;
    // luz violeta que acompanha a heroína
    this.aura = new THREE.PointLight(0xa66bff, 0, 5, 2);
    this.aura.position.y = 1.2; this.rig.root.add(this.aura);
    // Atualização 4: esquiva, atordoamento (escudo rompido) e lentidão de armadilhas
    this.dodge = null; this.stagger = 0; this.slowMult = 1;
  }
  canAct() { return !(this.stagger > 0) && !this.game.cinematic; }

  setVisualInvisible(on) {
    if (on === this.invisVisual) return;
    this.invisVisual = on; this.distortVisual = false;
    this.rig.meshes.forEach((m, i) => { m.material = on ? this.invMat : this.origMats[i]; m.castShadow = !on; });
    this.rig.blob.visible = !on;
  }

  // Atualização 7: Distorção Visual (e desativação gradual da invisibilidade): corpo translúcido
  setVisualDistort(on) {
    if (this.invisVisual || this.invK > 0 || on === !!this.distortVisual) return; // a invisibilidade completa tem prioridade
    this.distortVisual = on;
    // Atualização 5: usa o material no estilo gráfico atual (estilizado ou realista)
    this.distMats ||= this.origMats.map(m => { const c = gfxStyled(m).clone(); c.transparent = true; c.opacity = 0.32; c.depthWrite = false; return c; });
    this.rig.meshes.forEach((m, i) => { m.material = on ? this.distMats[i] : gfxStyled(this.origMats[i]); m.castShadow = !on; });
    this.rig.blob.visible = !on;
  }
  get headPos() { return new THREE.Vector3(this.pos.x, this.pos.y + 1.5, this.pos.z); }

  update(dt) {
    const g = this.game, inp = g.input, cam = g.camRig, st = g.state.player;
    const ab = g.abilities;
    let mx = 0, mz = 0;
    if (g.controlsEnabled && !(this.stagger > 0)) {
      if (inp.down('KeyW', 'ArrowUp')) mz += 1;
      if (inp.down('KeyS', 'ArrowDown')) mz -= 1;
      if (inp.down('KeyA')) mx -= 1;
      if (inp.down('KeyD')) mx += 1;
      if (g.touch?.move) { mx += g.touch.move.x; mz += g.touch.move.y; }
    }
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    let dx = fx * mz + rx * mx, dz = fz * mz + rz * mx;

    const wantRun = g.controlsEnabled && inp.down('ShiftLeft', 'ShiftRight') && len > 0.1 && !ab.shieldUp;
    this.running = wantRun && this.vigor > 1;
    if (this.running) this.vigor = Math.max(0, this.vigor - 22 * (g.powers?.vigorMult() ?? 1) * dt);
    else this.vigor = Math.min(100, this.vigor + 16 * dt);

    let target = this.running ? RUN * (g.powers?.runMult() ?? 1) : WALK;
    if (ab.shieldUp) target = 2.6;
    target *= this.slowMult ?? 1;
    const spd = len > 0.05 ? target * Math.min(1, len) : 0;
    const aerea = g.progress?.talent('aerea_avancada') || 0;
    const k = this.grounded ? 12 : (g.progress?.talent('controle_aereo') ? 11 : aerea ? 8 : 4);
    this.vel.x = damp(this.vel.x, dx * spd, k, dt);
    this.vel.z = damp(this.vel.z, dz * spd, k, dt);

    // pulo com "tempo de coiote"
    this.coyote = this.grounded ? 0.12 : this.coyote - dt;
    if (g.controlsEnabled && inp.hit('Space') && this.coyote > 0) {
      this.vel.y = JUMP * (g.powers?.jumpMult() ?? 1); this.grounded = false; this.coyote = 0; g.audio.play('pulo');
      if (this.running && g.progress?.talent('salto_potente') >= 2) { this.vel.x *= 1.2; this.vel.z *= 1.2; } // Salto aprimorado 2
    } else if (g.controlsEnabled && inp.hit('Space') && !this.grounded && aerea && !this.doubleJumped && this.dashT <= 0 && ab.spend(6)) {
      // Mobilidade aérea avançada: pulo duplo
      this.vel.y = JUMP * 0.95; this.doubleJumped = true; g.audio.play('pulo');
      g.particles.ring(this.pos.x, this.pos.y, this.pos.z, 1.2, 24, { color: 0x6fc3ff, speed: 3, life: 0.4 });
    }
    if (this.grounded) this.doubleJumped = false;
    // Controle no ar 2: gravidade menor segurando o pulo
    this.vel.y -= GRAV * (!this.grounded && g.progress?.talent('controle_aereo') >= 2 && g.controlsEnabled && (inp.down('Space') || inp.virtual.has('Space')) ? 0.85 : 1) * dt;
    // Flutuação: segurar Espaço no ar
    const holdJump = g.controlsEnabled && (inp.down('Space') || inp.virtual.has('Space'));
    ab.hovering = !this.grounded && holdJump && this.vel.y < 1.5 && this.dashT <= 0 && ab.hover(dt);
    if (ab.hovering) { this.vel.y = Math.max(this.vel.y, -0.25); if (aerea >= 2) { this.vel.x = damp(this.vel.x, dx * spd * 1.4, 8, dt); this.vel.z = damp(this.vel.z, dz * spd * 1.4, 8, dt); } }
    // Impulso: arrancada
    if (this.dashT > 0) { this.dashT -= dt; this.vel.x = this.dashDir.x; this.vel.z = this.dashDir.z; this.vel.y = Math.max(this.vel.y, 0); }
    // Atualização 4: esquiva (rápida no começo, freia no fim)
    if (this.dodge) {
      const d = this.dodge; d.t += dt;
      const k = Math.max(0, 1 - d.t / d.dur), sp = d.speed * (0.45 + 1.1 * k) * (this.slowMult ?? 1);
      this.vel.x = d.dir.x * sp; this.vel.z = d.dir.z * sp;
      if (Math.random() < 0.6) g.particles.spawn(this.pos.x, this.pos.y + 0.9, this.pos.z, { life: 0.3, size: 0.6, color: 0xc9a2ff });
      if (d.t >= d.dur) { this.dodge = null; g.combat?.onDodgeEnd(); }
    }
    // Atualização 7: Investida energética (usa o mesmo movimento com colisão)
    g.powers?.applyCharge(this, dt);

    // movimento horizontal + colisão
    const p = this.pos;
    p.x += this.vel.x * dt; p.z += this.vel.z * dt;
    g.colliders.pushOut(p, RADIUS, HEIGHT, 0.5);
    // vertical
    const prevY = p.y;
    p.y += this.vel.y * dt;
    if (this.vel.y > 0) {
      const ceil = g.colliders.boxes.find(b => b.ativo && p.x > b.min.x - 0.2 && p.x < b.max.x + 0.2 && p.z > b.min.z - 0.2 && p.z < b.max.z + 0.2 && prevY + HEIGHT <= b.min.y + 0.01 && p.y + HEIGHT > b.min.y);
      if (ceil) { p.y = ceil.min.y - HEIGHT; this.vel.y = 0; }
    }
    const ground = g.colliders.groundAt(p.x, p.z, Math.max(p.y, prevY), RADIUS, 0.5);
    if (p.y <= ground) {
      if (!this.grounded && this.vel.y < -14 && !g.powers?.onHardLanding(p)) { g.particles.burst(p.x, p.y + 0.1, p.z, 10, { speed: 3, color: 0x9a8fb0, size: 0.5, life: 0.5 }); ab.noise(p, 9); }
      p.y = ground; this.vel.y = 0; this.grounded = true;
    } else if (p.y > ground + 0.05) {
      this.grounded = false;
    }
    if (p.y < -5) { p.set(-26, 0, -8); this.vel.set(0, 0, 0); }

    // orientação
    const hs = Math.hypot(this.vel.x, this.vel.z);
    this.speed = hs;
    if (this.dodge && this.dodge.kind !== 'frente') { /* esquiva lateral/para trás mantém a frente */ }
    else if (ab.shieldUp || this.cast > 0) this.rot = angleLerp(this.rot, Math.atan2(fx, fz), Math.min(1, dt * 14));
    else if (hs > 0.3) this.rot = angleLerp(this.rot, Math.atan2(this.vel.x, this.vel.z), Math.min(1, dt * 10));
    this.rig.root.rotation.y = this.rot;

    this.cast = Math.max(0, this.cast - dt);
    this.hurt = Math.max(0, this.hurt - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    animateCharacter(this.rig, dt, { speed: hs, grounded: this.grounded, cast: this.cast + (ab.shieldUp ? 1 : 0) });
    this.applyPose(ab);

    // regeneração de vida fora de combate
    this.regenDelay = Math.max(0, this.regenDelay - dt);
    if (this.regenDelay <= 0 && st.vida < st.vidaMax) st.vida = Math.min(st.vidaMax, st.vida + 2.5 * dt);

    // brilho da aura
    const auraTarget = (ab.anyActive() ? 3 : 0) + this.cast * 9;
    this.aura.intensity = damp(this.aura.intensity, auraTarget, 8, dt);
    this.setVisualInvisible(ab.invisible);
    this.invMat.uniforms.uLevel.value = ab.lvl('invisibilidade');
  }

  // Poses dos poderes por cima da animação base.
  applyPose(ab) {
    const r = this.rig;
    r.body.rotation.x = 0; r.body.rotation.z = 0; r.body.position.z = 0; r.body.position.x = 0;
    // Atualização 4: animações de esquiva (uma para cada direção) e de atordoada
    if (this.dodge) {
      const d = this.dodge, t = Math.min(1, d.t / d.dur), h = 0.62;
      if (d.kind === 'frente') { // cambalhota para a frente
        const a = t * Math.PI * 2; r.body.rotation.x = a; r.body.position.y += h - h * Math.cos(a); r.body.position.z = -h * Math.sin(a);
        r.armL.rotation.x = r.armR.rotation.x = -1.2; r.legL.rotation.x = r.legR.rotation.x = -1.4;
      } else if (d.kind === 'tras') { // salto para trás
        const a = -Math.sin(t * Math.PI) * 0.8; r.body.rotation.x = a; r.body.position.y += Math.sin(t * Math.PI) * 0.35;
        r.armL.rotation.x = r.armR.rotation.x = -0.6; r.armL.rotation.z = 0.9; r.armR.rotation.z = -0.9; r.legL.rotation.x = -0.9; r.legR.rotation.x = -0.3;
      } else { // rolamento lateral
        const s = d.kind === 'direita' ? -1 : 1, a = Math.sin(t * Math.PI) * 0.95 * s;
        r.body.rotation.z = a; r.body.position.y -= Math.sin(t * Math.PI) * 0.25; r.body.position.x = -Math.sin(t * Math.PI) * 0.15 * s;
        r.armL.rotation.z = 1.1; r.armR.rotation.z = -1.1; r.legL.rotation.x = -0.7; r.legR.rotation.x = 0.4;
      }
      return;
    }
    if (this.stagger > 0) { r.body.rotation.x = -0.25; r.head.rotation.x = -0.3; r.armL.rotation.z = 0.9 + Math.sin(performance.now() / 60) * 0.2; r.armR.rotation.z = -0.9; return; }
    if (this.game.combat?.dive) { r.body.rotation.x = 0.9; r.armL.rotation.x = r.armR.rotation.x = -2.9; r.legL.rotation.x = r.legR.rotation.x = 0.3; return; }
    if (this.dashT > 0) { r.body.rotation.x = 0.55; r.armL.rotation.x = r.armR.rotation.x = 1.1; r.legL.rotation.x = 0.6; r.legR.rotation.x = -0.5; return; }
    if (ab.sphereJump) { r.legL.rotation.x = r.legR.rotation.x = -1.3; r.armL.rotation.x = r.armR.rotation.x = -0.9; r.armL.rotation.z = -0.5; r.armR.rotation.z = 0.5; return; }
    if (ab.hovering) { r.armL.rotation.z = 1.25; r.armR.rotation.z = -1.25; r.armL.rotation.x = r.armR.rotation.x = 0; r.legL.rotation.x = 0.15; r.legR.rotation.x = -0.1; r.body.position.y += Math.sin(performance.now() / 300) * 0.05; return; }
    switch (ab.pose) {
      case 'disparo': r.armR.rotation.x = -1.6; r.armR.rotation.z = 0; break;
      case 'explosao': r.armL.rotation.x = r.armR.rotation.x = -2.9; r.armL.rotation.z = -0.25; r.armR.rotation.z = 0.25; break;
      case 'lancar': r.armL.rotation.x = r.armR.rotation.x = -1.7; r.body.rotation.x = 0.25; break;
      case 'segurar': r.armL.rotation.x = r.armR.rotation.x = -2.5; r.armL.rotation.z = 0.35; r.armR.rotation.z = -0.35; r.body.rotation.x = -0.12; break;
      case 'cruzar': r.armL.rotation.x = r.armR.rotation.x = -1.4; r.armL.rotation.z = -0.9; r.armR.rotation.z = 0.9; break;
      // Atualização 7: poses dos poderes novos
      case 'projecao': { const k = Math.min(1, ab.poseT / 0.45); r.armL.rotation.x = r.armR.rotation.x = -1.55; r.armL.rotation.z = -0.2 * k; r.armR.rotation.z = 0.2 * k; r.body.rotation.x = 0.18 * (1 - k); r.body.position.z = 0.12 * (1 - k); break; }
      case 'gaiola': { const k = Math.min(1, ab.poseT / 0.5); r.armR.rotation.x = -2.8 + k * 0.4; r.armR.rotation.z = 0.15; r.armL.rotation.x = -0.6; r.body.rotation.x = -0.1; break; }
      case 'repulsao': { const k = Math.min(1, ab.poseT / 0.35); r.body.position.y -= 0.25 * k; r.armL.rotation.x = r.armR.rotation.x = -1.2 * k; r.armL.rotation.z = 1.4 * (1 - k) - 0.6 * k; r.armR.rotation.z = -1.4 * (1 - k) + 0.6 * k; r.legL.rotation.x = -0.5 * k; r.legR.rotation.x = 0.3 * k; break; }
      case 'varrer': { const k = Math.min(1, ab.poseT / 0.45); r.armR.rotation.x = -0.4 - (1 - k) * 2.4; r.armR.rotation.z = -0.3; r.body.rotation.x = -0.08; break; }
      case 'expandir': { const k = Math.min(1, ab.poseT / 0.5); r.armL.rotation.x = r.armR.rotation.x = -2.6 * (1 - k * 0.3); r.armL.rotation.z = 0.7; r.armR.rotation.z = -0.7; r.head.rotation.x = -0.2; break; }
      case 'distorcer': r.armR.rotation.x = -1.9; r.armR.rotation.z = 0.7; r.head.rotation.x = 0.15; r.body.position.x = Math.sin(performance.now() / 50) * 0.03; break;
      // Atualização 8: poses dos poderes de sombra
      case 'teleporte': { const k = Math.min(1, ab.poseT / 0.4); r.body.position.y -= 0.2 * k; r.body.rotation.x = 0.3 * k; r.armR.rotation.x = -1.4 * (1 - k) - 0.5; r.armL.rotation.x = 0.6; r.armL.rotation.z = 0.5 * k; break; }
      case 'correntes': { const k = Math.min(1, ab.poseT / 0.55); r.armL.rotation.x = r.armR.rotation.x = -1.5 + (1 - k) * 0.9; r.armL.rotation.z = -0.25; r.armR.rotation.z = 0.25; r.body.rotation.x = -0.2 * (1 - k); r.legL.rotation.x = -0.4; r.legR.rotation.x = 0.3; break; }
      case 'clone': r.armR.rotation.x = -1.2; r.armR.rotation.z = 0.9; r.body.rotation.z = 0.15; r.head.rotation.y = 0.5; break;
      case 'onda': { const k = Math.min(1, ab.poseT / 0.5); r.body.position.y -= 0.45 * k; r.body.rotation.x = 0.45 * k; r.armR.rotation.x = -0.4 - 0.9 * k; r.armR.rotation.z = 0.2; r.armL.rotation.x = 0.5; r.legL.rotation.x = -0.9 * k; r.legR.rotation.x = 0.6 * k; break; }
      // Atualização 9: poses dos poderes de luz
      case 'clarao': { const k = Math.min(1, ab.poseT / 0.45); r.armL.rotation.x = r.armR.rotation.x = -1.6; r.armL.rotation.z = 0.2 + (1 - k) * 0.7; r.armR.rotation.z = -0.2 - (1 - k) * 0.7; r.body.rotation.x = -0.15 * (1 - k); break; }
      case 'fio': r.armR.rotation.x = -2.5; r.armR.rotation.z = -0.1; r.armL.rotation.x = 0.5; r.body.rotation.x = 0.2; r.legL.rotation.x = 0.5; r.legR.rotation.x = -0.4; break;
      case 'aurora': { const k = Math.min(1, ab.poseT / 0.7); r.armL.rotation.x = r.armR.rotation.x = -0.5; r.armL.rotation.z = 1.5 * (1 - k * 0.6); r.armR.rotation.z = -1.5 * (1 - k * 0.6); r.head.rotation.x = -0.25; break; }
      case 'bolha': { const k = Math.min(1, ab.poseT / 0.5); r.armR.rotation.x = -1.6; r.armL.rotation.x = -1.2; r.armL.rotation.z = -0.5 * k; r.armR.rotation.z = 0.5 * k; break; }
      case 'vagalumes': r.armR.rotation.x = -2.9; r.armR.rotation.z = 0.25; r.head.rotation.x = -0.35; break;
      case 'investida': r.body.rotation.x = 0.7; r.armR.rotation.x = -1.6; r.armL.rotation.x = 0.9; r.legL.rotation.x = 0.8; r.legR.rotation.x = -0.6; break;
      default: break;
    }
  }

  forward() { const y = this.game.camRig.yaw; return new THREE.Vector3(-Math.sin(y), 0, -Math.cos(y)); }

  // Dano com checagem de cúpulas, escudo e invulnerabilidade.
  // info (Atualização 4): { bloqueavel, impacto, perigo, enemy } vindo dos ataques dos inimigos
  damage(amount, from, tipo = 'corpo', info = null) {
    const g = this.game, st = g.state.player;
    const res = (tipo === 'disparo' || tipo === 'explosao') ? g.abilities.blastResist() : 1;
    amount *= res;
    if (this.invuln > 0 || g.godMode) { g.combat?.onAvoided(info); return 'imune'; }
    if (g.abilities.domeProtects(this.pos)) return 'cupula';
    if (g.abilities.sphereProtects()) { g.abilities.sphereMat.uniforms.uHit.value = 1; g.audio.play('bloqueio'); return 'esfera'; }
    // golpes vermelhos (imbloqueáveis) e explosões em área passam pelo escudo
    const blockable = !info || info.bloqueavel !== false;
    if (from && blockable && g.abilities.shieldBlocks(this.pos, from)) return g.combat ? g.combat.onBlock(info, from, amount) : 'escudo';
    // Atualização 7: Escudo Expansivo, Contenção de impacto e Campo corporal
    if (g.powers) { const r = g.powers.guard(amount, from, tipo, info); if (typeof r === 'string') return r; amount = r; }
    st.vida -= amount; this.hurt = 0.35; this.regenDelay = 5;
    g.audio.play('dano'); g.ui.flashDamage();
    g.combat?.onPlayerHurt(amount, info);
    g.camRig.shake(0.25 * res * (info?.perigo && info.perigo !== 'normal' ? 1.6 : 1));
    if (st.vida <= 0) this.faint();
    return 'dano';
  }

  faint() {
    const g = this.game, st = g.state.player;
    st.vida = st.vidaMax * 0.6; st.energia = st.energiaMax * 0.5;
    const lost = Math.min(st.moedas, 5); st.moedas -= lost;
    this.pos.set(-26, 0, -8); this.vel.set(0, 0, 0);
    g.abilities.cancelAll(); g.combat?.cancelAll();
    g.ui.banner('Você desmaiou', `Acordou em casa, com dor de cabeça. ${lost ? `Perdeu ${lost} moedas no caminho.` : ''}`);
    g.enemies.resetAggro();
  }
}

// Câmera em terceira pessoa com colisão e tremor.
export const CAM_DEFAULTS = { sensH: 1, sensV: 1, invertY: false, camDist: 6.2, suavidade: 55, fov: 60 };
export const CAM_LIMITS = { sensH: [0.2, 3, 0.05], sensV: [0.2, 3, 0.05], camDist: [3, 12, 0.1], suavidade: [0, 100, 1], fov: [45, 95, 1] };

export class CameraRig {
  constructor(game) {
    this.game = game; this.yaw = 0; this.pitch = 0.32;
    this.dist = this.targetDist = game.settings.camDist ?? 6.2;
    this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.shakeT = 0;
    this.cine = null; this.cineW = 0; this.lastCine = null; // câmera cinematográfica (finalizações e chefe)
    // roda do mouse ajusta a mesma distância das configurações (e salva)
    addEventListener('wheel', e => {
      if (!game.controlsEnabled) return;
      this.targetDist = clamp(this.targetDist + Math.sign(e.deltaY) * 0.5, CAM_LIMITS.camDist[0], CAM_LIMITS.camDist[1]);
      game.setSetting?.('camDist', Math.round(this.targetDist * 10) / 10, true);
    }, { passive: true });
  }
  shake(t) { this.shakeT = Math.max(this.shakeT, t); }
  update(dt) {
    const g = this.game, inp = g.input;
    if (g.controlsEnabled) {
      const S = g.settings, sh = S.sensH ?? 1, sv = S.sensV ?? 1, inv = S.invertY ? -1 : 1;
      this.yaw -= inp.mouse.dx * 0.0028 * sh;
      this.pitch = clamp(this.pitch + inp.mouse.dy * 0.0028 * sv * inv, -0.45, 1.15);
      if (inp.down('ArrowLeft', 'KeyZ')) this.yaw += dt * 2.2 * sh;
      if (inp.down('ArrowRight', 'KeyC')) this.yaw -= dt * 2.2 * sh;
      if (g.touch?.look) { this.yaw -= g.touch.look.x * 0.006 * sh; this.pitch = clamp(this.pitch + g.touch.look.y * 0.006 * sv * inv, -0.45, 1.15); g.touch.look.x = g.touch.look.y = 0; }
    }
    this.dist = damp(this.dist, this.targetDist, 6, dt);
    const p = g.player.pos;
    const target = new THREE.Vector3(p.x, p.y + 1.55, p.z);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const off = new THREE.Vector3(Math.sin(this.yaw) * cp, sp, Math.cos(this.yaw) * cp);
    // pequeno deslocamento sobre o ombro
    const side = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(0.45);
    const t2 = target.clone().add(side);
    let d = this.dist;
    const want = t2.clone().addScaledVector(off, d);
    const hit = g.colliders.raycast(t2.x, t2.y, t2.z, want.x, want.y, want.z, b => b.tag !== 'arvore' && b.tag !== 'poste' && b.tag !== 'limite' && b.tag !== 'barreira' && b.tag !== 'grade');
    if (hit) d = Math.max(1.2, d * hit.t - 0.3);
    let desired = t2.clone().addScaledVector(off, d);
    desired.y = Math.max(desired.y, 0.4);
    // Atualização 4: mistura com a câmera cinematográfica sem perder a Violeta de vista
    let lookAt = t2;
    if (this.cine) this.lastCine = this.cine;
    this.cineW = clamp(this.cineW + (this.cine ? dt * 3 : -dt * 2.5), 0, 1);
    if (this.cineW > 0 && this.lastCine) {
      const c = this.lastCine, f = c.focus(), w = this.cineW * this.cineW * (3 - 2 * this.cineW);
      c.yaw += dt * 0.25;
      const cpc = Math.cos(c.pitch ?? 0.25), cps = Math.sin(c.pitch ?? 0.25);
      let cd = c.dist ?? 8;
      const cdir = new THREE.Vector3(Math.sin(c.yaw) * cpc, cps, Math.cos(c.yaw) * cpc);
      const ch = g.colliders.raycast(f.x, f.y, f.z, f.x + cdir.x * cd, f.y + cdir.y * cd, f.z + cdir.z * cd, b => b.tag !== 'arvore' && b.tag !== 'poste' && b.tag !== 'limite' && b.tag !== 'barreira' && b.tag !== 'grade');
      if (ch) cd = Math.max(2, cd * ch.t - 0.3);
      const cpos = f.clone().addScaledVector(cdir, cd); cpos.y = Math.max(cpos.y, 0.6);
      desired = desired.clone().lerp(cpos, w);
      lookAt = t2.clone().lerp(f, w);
      if (!this.cine && this.cineW <= 0) this.lastCine = null;
    }
    // suavidade 0 = câmera presa, 100 = bem macia
    const smooth = clamp((g.settings.suavidade ?? 55) / 100, 0, 1);
    const rate = 40 - smooth * 36;
    this.pos.lerp(desired, 1 - Math.exp(-rate * dt));
    if (this.pos.distanceTo(desired) > 8) this.pos.copy(desired);
    this.look.lerp(lookAt, 1 - Math.exp(-(rate * 1.5) * dt));
    const cam = g.stage.camera;
    cam.position.copy(this.pos);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      cam.position.x += (Math.random() - 0.5) * this.shakeT * 0.6;
      cam.position.y += (Math.random() - 0.5) * this.shakeT * 0.6;
    }
    cam.lookAt(this.look);
  }
}
