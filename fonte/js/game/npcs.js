import { THREE, angleLerp } from '../core/util.js';
import { buildCharacter, animateCharacter } from '../world/models.js';
import { labelSprite } from '../core/fx.js';
import { CHARACTERS, EXTRAS } from '../data/characters.js';
import { CIVIL_GROUPS } from '../data/missions.js';
import { check } from './effects.js';

class StoryNPC {
  constructor(game, id) {
    this.game = game; this.id = id; this.def = CHARACTERS[id];
    this.rig = buildCharacter(this.def.visual);
    this.pos = this.rig.root.position;
    this.pos.set(this.def.pos[0], 0, this.def.pos[1]);
    this.baseRot = this.def.rot ?? 0; this.rot = this.baseRot;
    game.scene.add(this.rig.root);
    this.marker = labelSprite('!', '#ffd23f', 0.85); this.marker.visible = false; game.scene.add(this.marker);
    this.chat = labelSprite('…', '#ffffff', 0.7); this.chat.visible = false; game.scene.add(this.chat);
    this.box = game.colliders.addCentered(this.pos.x, 0, this.pos.z, 0.7, 1.7, 0.7, 'npc');
  }
  // Atualização 9: "postos" muda o personagem de lugar conforme a história (o primeiro cujo "se" valer; sem nenhum, volta ao lugar de sempre)
  checkPosto() {
    const d = this.def, po = d.postos.find(p => check(this.game, p.se)) || d;
    if (this.posto === po) return;
    this.posto = po; this.pos.set(po.pos[0], 0, po.pos[1]); this.baseRot = this.rot = po.rot ?? 0;
    Object.assign(this.box.min, { x: this.pos.x - 0.35, z: this.pos.z - 0.35 }); Object.assign(this.box.max, { x: this.pos.x + 0.35, z: this.pos.z + 0.35 });
  }
  update(dt, t) {
    if (this.def.postos) this.checkPosto();
    const pl = this.game.player;
    const d = this.pos.distanceTo(pl.pos);
    let targetRot = this.baseRot;
    if (d < 6) { const to = pl.pos.clone().sub(this.pos); targetRot = Math.atan2(to.x, to.z); }
    this.rot = angleLerp(this.rot, targetRot, Math.min(1, dt * 4));
    this.rig.root.rotation.y = this.rot;
    animateCharacter(this.rig, dt, { speed: 0, grounded: true });
    const hasObjective = !!this.game.missions.dialogueFor(this.id) || this.offersMission();
    this.marker.visible = hasObjective;
    this.marker.position.set(this.pos.x, 2.5 + Math.sin(t * 3) * 0.1, this.pos.z);
    this.chat.visible = !hasObjective && d < 5;
    this.chat.position.set(this.pos.x, 2.35, this.pos.z);
  }
  offersMission() {
    const ms = this.game.missions;
    for (const m of ms.all()) if (m.inicio === 'dialogo' && m.oferecidaPor === this.id && ms.status(m.id) === 'disponivel') return true;
    return false;
  }
}

class Civilian {
  constructor(game, def) {
    this.game = game;
    const v = (def.extra ? EXTRAS[def.extra] : CHARACTERS[def.npc]);
    this.nome = v.nome;
    this.rig = buildCharacter(v.visual);
    this.pos = this.rig.root.position; this.pos.set(def.pos[0], 0, def.pos[1]);
    this.rig.root.rotation.y = Math.random() * 6;
    game.scene.add(this.rig.root);
    this.hp = this.maxHp = 45; this.fainted = false; this.safe = false; this.t = Math.random() * 5;
    this.help = labelSprite('!', '#ff9ecb', 0.6); game.scene.add(this.help);
  }
  center() { return this.pos.clone().setY(1); }
  damage(n) {
    if (this.fainted || this.safe) return;
    if (this.game.abilities.domeProtects(this.pos)) return;
    if (this.game.powers?.protectsCivilian(this)) return; // Atualização 7: Escudo Expansivo e Guardiã
    this.hp -= n;
    this.game.particles.burst(this.pos.x, 1.2, this.pos.z, 8, { speed: 3, color: 0xff9ecb, size: 0.3, life: 0.4 });
    if (this.hp <= 0) {
      this.fainted = true;
      this.game.ui.toast(`${this.nome} desmaiou com o susto!`, 'ruim');
      this.rig.root.rotation.x = -Math.PI / 2; this.pos.y = 0.25;
    }
  }
  update(dt) {
    this.t += dt;
    if (this.fainted) { this.help.visible = false; return; }
    animateCharacter(this.rig, dt, { speed: 0, grounded: true, scared: !this.safe });
    if (this.safe) { this.rig.body.position.y = Math.abs(Math.sin(this.t * 6)) * 0.2; this.rig.armL.rotation.x = this.rig.armR.rotation.x = -2.8; }
    this.help.visible = !this.safe && this.hp < this.maxHp;
    this.help.position.set(this.pos.x, 2.2, this.pos.z);
  }
  dispose() { this.game.scene.remove(this.rig.root); this.game.scene.remove(this.help); }
}

export class NPCs {
  constructor(game) {
    this.game = game;
    this.story = Object.keys(CHARACTERS).filter(id => CHARACTERS[id].pos).map(id => new StoryNPC(game, id));
    this.civilians = [];
  }
  get(id) { return this.story.find(n => n.id === id); }
  spawnCivilians(group) {
    if (this.civilians.length) return;
    (CIVIL_GROUPS[group] || []).forEach(d => this.civilians.push(new Civilian(this.game, d)));
  }
  addCivilian(def) { const c = new Civilian(this.game, def); this.civilians.push(c); return c; }
  removeCivilians(list) { list.forEach(c => c.dispose()); this.civilians = this.civilians.filter(c => !list.includes(c)); }
  activeCivilians() { return this.civilians.filter(c => !c.fainted && !c.safe); }
  nearestCivilian(pos, r) {
    let best = null, bd = r;
    for (const c of this.activeCivilians()) { const d = c.pos.distanceTo(pos.clone().setY(0)); if (d < bd) { bd = d; best = c; } }
    return best;
  }
  civilianAt(p) { return this.activeCivilians().find(c => c.center().distanceTo(p) < 0.8) || null; }
  civiliansInside(c, r) { return this.activeCivilians().filter(cv => Math.hypot(cv.pos.x - c.x, cv.pos.z - c.z) < r).length; }
  // fim do ataque: quem resistiu comemora e volta pra casa
  releaseCivilians() {
    const ok = this.civilians.filter(c => !c.fainted);
    ok.forEach(c => { c.safe = true; });
    const fainted = this.civilians.length - ok.length;
    setTimeout(() => this.clearCivilians(), 25000);
    return { salvos: ok.length, desmaiados: fainted };
  }
  clearCivilians() { this.civilians.forEach(c => c.dispose()); this.civilians = []; }
  update(dt, t) {
    this.story.forEach(n => n.update(dt, t));
    this.civilians.forEach(c => c.update(dt));
  }
}
