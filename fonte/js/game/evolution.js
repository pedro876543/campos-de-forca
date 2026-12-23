// Atualização 7 (partes 4, 6, 7 e 9): energia avançada, modificadores, personalização visual e XP de combos.
// Tudo aqui se pendura nos sistemas que já existem (abilities.p, abilities.spend, player.rig) sem trocá-los.
import { MODIFIERS, MODIFIER_BY_ID, modifierSlots, MODIFIER_PRESETS } from '../data/modifiers.js';
import { OUTFITS, HAIRSTYLES, HAIR_COLORS, OUTFIT_TINTS, ACCESSORIES, ENERGY_COLORS, DEFAULT_LOOK } from '../data/customization.js';
import { CHARACTERS } from '../data/characters.js';
import { ABILITY_BY_ID } from '../data/abilities.js';
import { buildCharacter } from '../world/models.js';
import { setEnergyColor } from '../core/fx.js';
import { GFX_RIGS } from '../render/graficos.js';
import { CIVIL_GROUPS } from '../data/missions.js';

// Poderes básicos/de manutenção não sofrem fadiga (o resto fica mais caro se repetido sem parar)
const NO_FATIGUE = new Set(['pulso', 'escudo', 'flutuacao', 'invisibilidade', 'distorcao', 'escudo_expansivo']);
const MULT_KEYS = new Set(['custo', 'custoAtivar', 'dreno', 'dano', 'alcance', 'raio', 'duracao', 'resistencia', 'recarga', 'distancia', 'forca', 'maximo']);
const INT_KEYS = new Set(['custo', 'custoAtivar']);
const FATIGUE_WINDOW = 8, FATIGUE_FREE = 2, FATIGUE_STEP = 0.15, FATIGUE_MAX = 1.6;
export const OVERLOAD_TIME = 2.5;
export const LOW_ENERGY = 0.2;

export class Evolution {
  constructor(game) {
    this.game = game;
    this.cache = new Map(); this.active = [];
    this.uses = {}; this.overloadT = 0; this.empty = false; this.lowWarned = false;
    this.fightT = 0; this.aliveStart = 0; this.comboXpT = -99;
  }
  get s() { return this.game.state; }

  // chamado quando um jogo começa ou é carregado
  init() {
    const s = this.s;
    if (!Array.isArray(s.modificadores)) s.modificadores = [];
    s.visual = { ...DEFAULT_LOOK, ...(s.visual || {}) };
    if (!Array.isArray(s.visual.acessorios)) s.visual.acessorios = [];
    s.melhoriasEnergia ||= 0;
    this.uses = {}; this.overloadT = 0; this.empty = false; this.fightT = 0;
    this.invalidate();
    this.applyLook();
  }

  // ======================= Condições de desbloqueio =======================
  meets(c) {
    if (!c) return true;
    const s = this.s;
    if (c.nivel && s.player.nivel < c.nivel) return false;
    if (c.missao && s.missoes[c.missao]?.estado !== 'concluida') return false;
    if (c.desafio && s.missoes[c.desafio]?.estado !== 'concluida') return false;
    if (c.desafios && (s.estatisticas.desafios || 0) < c.desafios) return false;
    if (c.combinacoes && Object.keys(s.combinacoes || {}).length < c.combinacoes) return false;
    if (c.segredos && (s.segredos || []).length < c.segredos) return false;
    return true;
  }
  condText(c) {
    if (!c) return '';
    const MB = this.game.missions;
    if (c.nivel) return `Nível ${c.nivel}`;
    if (c.missao) return `Conclua "${MB.get(c.missao)?.titulo ?? c.missao}"`;
    if (c.desafio) return `Vença o desafio "${MB.get(c.desafio)?.titulo ?? c.desafio}"`;
    if (c.desafios) return `Vença ${c.desafios} desafio${c.desafios > 1 ? 's' : ''}`;
    if (c.combinacoes) return `Descubra ${c.combinacoes} combinaç${c.combinacoes > 1 ? 'ões' : 'ão'}`;
    if (c.segredos) return `Encontre ${c.segredos} locais secretos`;
    return '';
  }

  // ======================= Modificadores (parte 7) =======================
  slots() { return modifierSlots(this.s.player.nivel); }
  invalidate() {
    this.cache.clear();
    this.active = (this.s?.modificadores || []).map(id => MODIFIER_BY_ID[id]).filter(m => m && this.meets(m.cond));
  }
  extra(k) { let v = 1; for (const m of this.active) if (m.extra?.[k]) v *= m.extra[k]; return v; }
  // parâmetros do poder com os modificadores aplicados (abilities.p)
  mod(id, base) {
    if (!this.active.length || ABILITY_BY_ID[id]?.passivo) return base;
    let d = this.cache.get(base); if (d) return d;
    d = { ...base };
    for (const m of this.active) for (const k in m.mult || {}) if (MULT_KEYS.has(k) && typeof d[k] === 'number') d[k] *= m.mult[k];
    if (id === 'invisibilidade' && typeof d.dreno === 'number') d.dreno *= this.extra('drenoInvis');
    if ((id === 'investida' || id === 'impulso') && typeof d.distancia === 'number') d.distancia *= this.extra('investida');
    if (id === 'investida' && typeof d.alcance === 'number') d.alcance *= this.extra('investida');
    for (const k in d) if (MULT_KEYS.has(k) && typeof d[k] === 'number') d[k] = INT_KEYS.has(k) ? Math.round(d[k]) : Math.round(d[k] * 100) / 100;
    this.cache.set(base, d);
    return d;
  }
  toggleMod(id) {
    const s = this.s, m = MODIFIER_BY_ID[id]; if (!m) return false;
    const i = s.modificadores.indexOf(id);
    if (i >= 0) s.modificadores.splice(i, 1);
    else {
      if (!this.meets(m.cond)) { this.game.ui.toast(`Bloqueado: ${this.condText(m.cond)}`, 'ruim'); return false; }
      if (s.modificadores.length >= this.slots()) { this.game.ui.toast(`Só cabem ${this.slots()} modificadores agora. Tire um antes.`, 'ruim'); return false; }
      s.modificadores.push(id);
    }
    this.invalidate(); this.game.audio.play('ui');
    return true;
  }
  applyPreset(pid) {
    const p = MODIFIER_PRESETS.find(x => x.id === pid); if (!p) return;
    const ok = p.mods.filter(id => this.meets(MODIFIER_BY_ID[id]?.cond)).slice(0, this.slots());
    this.s.modificadores = ok; this.invalidate(); this.game.audio.play('ui');
    const falta = p.mods.length - ok.length;
    this.game.ui.toast(`Predefinição ${p.nome}: ${ok.length} modificador${ok.length !== 1 ? 'es' : ''}${falta ? ` (${falta} ainda bloqueado${falta > 1 ? 's' : ''} ou sem espaço)` : ''}`, 'info');
  }

  // ======================= Energia avançada (parte 4) =======================
  noteUse(id) {
    if (NO_FATIGUE.has(id)) return;
    const t = this.game.time, arr = (this.uses[id] ||= []);
    arr.push(t); while (arr.length && t - arr[0] > FATIGUE_WINDOW) arr.shift();
  }
  // repetir o mesmo poder várias vezes seguidas custa mais (não recompensa spam)
  fatigue(id) {
    if (!id || NO_FATIGUE.has(id)) return 1;
    const arr = this.uses[id]; if (!arr) return 1;
    const t = this.game.time; let n = 0; for (const x of arr) if (t - x < FATIGUE_WINDOW) n++;
    return n <= FATIGUE_FREE ? 1 : Math.min(FATIGUE_MAX, 1 + (n - FATIGUE_FREE) * FATIGUE_STEP);
  }
  overloaded() { return this.overloadT > 0; }
  update(dt) {
    const g = this.game, st = this.s.player, body = document.body;
    if (this.overloadT > 0) {
      this.overloadT -= dt;
      const p = g.player.pos;
      if (Math.random() < 0.5) g.particles.spawn(p.x + (Math.random() - 0.5) * 0.8, p.y + 0.4 + Math.random() * 1.4, p.z + (Math.random() - 0.5) * 0.8, { vy: 1.2, life: 0.35, size: 0.16, color: 0xff7a95 });
      if (this.overloadT <= 0) { g.ui.toast('Energia estabilizada: os poderes voltaram.', 'info'); g.audio.play('ui'); }
    }
    if (!g.infiniteEnergy && st.energia <= 0.5 && !this.empty) {
      this.empty = true; this.overloadT = OVERLOAD_TIME;
      g.ui.toast('Sobrecarga! A energia acabou: os poderes ficam fora por alguns segundos.', 'ruim');
      g.audio.play('semEnergia'); g.ui.flashEnergy();
      const p = g.player.pos; g.particles.burst(p.x, p.y + 1.1, p.z, 22, { speed: 3, color: 0xff7a95, size: 0.3, life: 0.5 });
    }
    if (st.energia > st.energiaMax * 0.25) this.empty = false;
    const low = st.energia < st.energiaMax * LOW_ENERGY;
    if (low && !this.lowWarned && !g.infiniteEnergy && this.overloadT <= 0) { this.lowWarned = true; g.ui.toast('Energia baixa: economize ou recue para recuperar.', 'ruim'); }
    if (st.energia > st.energiaMax * 0.35) this.lowWarned = false;
    body.classList.toggle('low-energy', low && !g.infiniteEnergy);
    body.classList.toggle('overload', this.overloadT > 0);

    this.updateRescue();
    // recuperação depois de uma luta vencida
    const fight = g.enemies.alive().some(e => e.state === 'combate');
    if (fight) { if (this.fightT === 0) this.aliveStart = g.enemies.alive().length; this.fightT += dt; }
    else if (this.fightT > 0) {
      const venceu = g.enemies.alive().length < this.aliveStart;
      if (this.fightT > 4 && venceu) {
        const v = Math.round(st.energiaMax * 0.3 * this.extra('regen'));
        st.energia = Math.min(st.energiaMax, st.energia + v); this.overloadT = 0;
        g.ui.toast(`Fôlego pós-combate: +${v} energia`, 'bom');
        const p = g.player.pos; g.particles.ring(p.x, p.y + 0.2, p.z, 1.4, 24, { color: 0xc9a2ff, speed: 2, life: 0.5 });
      }
      this.fightT = 0;
    }
  }
  // melhoria permanente (recompensa de desafios)
  raiseEnergy(v) {
    const st = this.s.player;
    st.energiaMax += v; st.energia = Math.min(st.energiaMax, st.energia + v);
    this.s.melhoriasEnergia = (this.s.melhoriasEnergia || 0) + v;
    this.game.ui.toast(`Melhoria permanente: +${v} energia máxima`, 'especial');
  }

  // ======================= Desafio Resgate Relâmpago (parte 10) =======================
  rescueGroup(name) {
    const npcs = this.game.npcs;
    if (this.rescue?.length) { npcs.removeCivilians(this.rescue); this.rescue = null; }
    if (!name) return;
    this.rescue = (CIVIL_GROUPS[name] || []).map(d => npcs.addCivilian(d));
  }
  updateRescue() {
    const g = this.game; if (!this.rescue?.length) return;
    const p = g.player.pos;
    for (const c of this.rescue) {
      if (c.safe || c.fainted || Math.hypot(c.pos.x - p.x, c.pos.z - p.z) > 1.8) continue;
      c.safe = true;
      g.particles.ring(c.pos.x, 0.3, c.pos.z, 1, 20, { color: 0xc9a2ff, speed: 2.5, life: 0.5 });
      g.audio.play('item'); g.ui.toast(`${c.nome} está a salvo!`, 'bom');
      g.missions.notify('resgateDesafio');
    }
  }

  // ======================= XP de combos (parte 9) =======================
  comboXP() {
    const g = this.game;
    if (g.time - this.comboXpT < 4) return;
    this.comboXpT = g.time;
    g.progress.gain(5, 'Combo');
  }

  // ======================= Personalização visual (parte 6) =======================
  look() {
    const v = this.s.visual, base = { ...CHARACTERS.violeta.visual };
    const o = OUTFITS.find(x => x.id === v.traje) || OUTFITS[0];
    // limpa as peças do traje original antes de aplicar o novo
    const out = { ...base, destaque: null, capuz: false, ...o.v };
    const tom = OUTFIT_TINTS.find(x => x.id === v.tom);
    if (tom?.cor) { if (out.jaqueta) out.jaqueta = tom.cor; else if (out.colete) out.colete = tom.cor; else out.blusa = tom.cor; }
    out.estiloCabelo = v.cabelo || 'curto';
    out.cabelo = (HAIR_COLORS.find(x => x.id === v.corCabelo) || HAIR_COLORS[0]).cor;
    for (const id of v.acessorios || []) { const a = ACCESSORIES.find(x => x.id === id); if (a) Object.assign(out, a.v); }
    // capuz e boné/fones não convivem (o capuz ficaria atravessado)
    if (out.bone || out.fones) out.capuz = false;
    return out;
  }
  energyHex() { return (ENERGY_COLORS.find(x => x.id === this.s.visual?.energia) || ENERGY_COLORS[0]).cor; }
  applyLook() {
    const g = this.game, pl = g.player; if (!pl?.rig) return;
    // volta ao material normal antes de trocar o corpo
    pl.setVisualInvisible(false); if (pl.distortVisual) pl.setVisualDistort(false);
    const fresh = buildCharacter(this.look());
    const old = pl.rig, root = old.root;
    root.remove(old.body); root.remove(old.blob);
    old.body.traverse(o => { if (o.isMesh && !o.geometry?.userData?.shared) o.geometry?.dispose?.(); }); // geometrias compartilhadas ficam
    fresh.root.remove(fresh.body); fresh.root.remove(fresh.blob);
    GFX_RIGS.delete(fresh); GFX_RIGS.delete(old); // a Violeta é animada à parte pelos gráficos (Atualização 5)
    root.add(fresh.body); root.add(fresh.blob);
    Object.assign(old, { body: fresh.body, legL: fresh.legL, legR: fresh.legR, armL: fresh.armL, armR: fresh.armR, torso: fresh.torso, head: fresh.head, meshes: fresh.meshes, blob: fresh.blob, s: fresh.s });
    pl.origMats = old.meshes.map(m => m.material);
    pl.distMats = null;
    if (g.gfx) { pl.invStage = -1; old._sm = null; old._smInit = false; } // gráficos reaplicam o material (normal, dissolve ou invisível) no próximo quadro
    const hex = this.energyHex();
    setEnergyColor(hex === ENERGY_COLORS[0].cor ? null : hex);
    pl.aura.color.set(hex);
    if (!g.gfx) pl.setVisualInvisible(!!g.abilities?.invisible);
  }
  setLook(k, val) {
    const v = this.s.visual;
    if (k === 'acessorio') {
      const a = ACCESSORIES.find(x => x.id === val); if (!a || !this.meets(a.cond)) return;
      const i = v.acessorios.indexOf(val);
      if (i >= 0) v.acessorios.splice(i, 1);
      else { v.acessorios = v.acessorios.filter(id => ACCESSORIES.find(x => x.id === id)?.slot !== a.slot); v.acessorios.push(val); }
    } else {
      const list = { traje: OUTFITS, cabelo: HAIRSTYLES, corCabelo: HAIR_COLORS, tom: OUTFIT_TINTS, energia: ENERGY_COLORS }[k];
      const it = list?.find(x => x.id === val); if (!it || !this.meets(it.cond)) return;
      v[k] = val;
    }
    this.game.audio.play('ui');
    this.applyLook();
  }
}

export { MODIFIERS, MODIFIER_PRESETS, OUTFITS, HAIRSTYLES, HAIR_COLORS, OUTFIT_TINTS, ACCESSORIES, ENERGY_COLORS };
