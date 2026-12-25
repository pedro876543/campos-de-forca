import { THREE, clamp } from '../core/util.js';
import { COMBOS } from '../data/combat.js';
import { COMBINATIONS } from '../data/combinations.js';
import { ABILITIES, ABILITY_BY_ID, UPGRADE_COST, POWER_CATEGORIES, SLOT_COUNT } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { CHARACTERS } from '../data/characters.js';
import { MISSIONS, MISSION_BY_ID, CATEGORIES } from '../data/missions.js';
import { rewardLines } from './missions.js';
import { REGIONS, CITY_NAME } from '../data/regions.js';
import { affinityLabel, xpForNext } from './state.js';
import { apply } from './effects.js';
import { MODIFIERS, MODIFIER_PRESETS, OUTFITS, HAIRSTYLES, HAIR_COLORS, OUTFIT_TINTS, ACCESSORIES, ENERGY_COLORS } from './evolution.js';
import { SKILL_TREE, NODE_BY_ID, NODE_FOR_POWER, TREE_CATEGORIES, MAX_LEVEL, SECRETS, FRAGMENTS } from '../data/skilltree.js';

const $ = (s) => document.getElementById(s);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ICONS = {
  pulso: '<path d="M6 12h4M12 6c3 2 3 10 0 12M16 4c5 3 5 13 0 16" />',
  escudo: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M12 8l3 2v3l-3 2-3-2v-3z"/>',
  invisivel: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/>',
  campo: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="3 2.4"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
  barreira: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 10h18M3 14.5h18M9 5v5M15 10v4.5M9 14.5V19"/>',
  prisao: '<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="8" ry="3"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  plataforma: '<path d="M3 19h7M8 14h7M13 9h8"/><path d="M5 19v2M8 19v2M10 14v2M13 14v2M15 9v2M19 9v2"/>',
  disparo: '<circle cx="17" cy="12" r="3.2"/><path d="M2 12h9M4 8h6M4 16h6"/>',
  explosao: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
  arremesso: '<circle cx="7" cy="17" r="3"/><path d="M9.5 14.5L19 5M19 5h-5M19 5v5"/>',
  reflexao: '<circle cx="12" cy="12" r="8"/><path d="M4 7l6 5-6 5M20 7l-6 5 6 5"/>',
  impulso: '<path d="M4 12h12M12 6l6 6-6 6"/><path d="M2 8h4M2 16h4"/>',
  salto: '<circle cx="12" cy="9" r="5.5"/><path d="M7 21h10M12 15v6"/>',
  flutuacao: '<ellipse cx="12" cy="18" rx="8" ry="2.2"/><circle cx="12" cy="6" r="2"/><path d="M12 8v6M7 10l5-1 5 1"/>',
  manto: '<path d="M12 3c4 3 7 6 7 11a7 7 0 0 1-14 0c0-5 3-8 7-11z" stroke-dasharray="3 2"/>',
  passo: '<path d="M7 20c-2 0-3-2-2-5s3-4 4-2-1 7-2 7zM16 12c-2 0-3-2-2-5s3-4 4-2-1 7-2 7z" stroke-dasharray="2.5 2"/>',
  silencio: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l4 6M21 9l-4 6"/>',
  respiro: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>',
  aliados: '<path d="M2 20a10 10 0 0 1 20 0"/><path d="M12 8v6M9 11h6"/><circle cx="6" cy="17" r="1.5"/><circle cx="18" cy="17" r="1.5"/>',
  resistencia: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M12 8v3M9.5 9.5l5 5M14.5 9.5l-5 5"/>',
  combo: '<path d="M4 18l5-6-3-1 6-8M13 20l4-5-3-1 5-6"/>',
  aerea: '<path d="M3 15c3-1 5-4 9-4s6 3 9 4"/><path d="M12 11V4M9 7l3-3 3 3"/><path d="M7 20l2-3M17 20l-2-3"/>',
  deteccao: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="2"/>',
  acoes: '<path d="M12 3c4 3 7 6 7 11a7 7 0 0 1-14 0c0-5 3-8 7-11z" stroke-dasharray="3 2"/><path d="M9 14l2 2 4-5"/>',
  grupo: '<path d="M2 20a10 10 0 0 1 20 0"/><circle cx="9" cy="16" r="1.6"/><circle cx="15" cy="16" r="1.6"/><path d="M7 20c0-1.5 1-2.4 2-2.4s2 .9 2 2.4M13 20c0-1.5 1-2.4 2-2.4s2 .9 2 2.4"/>',
  // Atualização 7: poderes novos e habilidades novas da árvore
  projecao: '<path d="M4 6c5 2 5 10 0 12"/><path d="M9 4c6 3 6 13 0 16"/><path d="M15 9h7M18 6l3 3-3 3"/>',
  gaiola: '<path d="M5 20V8M9 20V5M12 20V4M15 20V5M19 20V8"/><ellipse cx="12" cy="20" rx="8" ry="1.6"/><path d="M5 8c2-3 12-3 14 0"/>',
  repulsao: '<circle cx="12" cy="12" r="2.5"/><path d="M12 6V2M12 22v-4M6 12H2M22 12h-4"/><path d="M7.5 7.5l-2-2M16.5 16.5l2 2M16.5 7.5l2-2M7.5 16.5l-2 2"/><circle cx="12" cy="12" r="6" stroke-dasharray="2 2.5"/>',
  escada: '<path d="M3 20h5v-4h5v-4h5V8h3"/><path d="M8 20v1M13 16v1M18 12v1"/>',
  expansivo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5" stroke-dasharray="2 2"/><circle cx="12" cy="11" r="1.4"/><path d="M10 15.5c.5-1.2 3.5-1.2 4 0"/>',
  distorcao: '<path d="M12 3c4 3 6 6 6 10a6 6 0 0 1-12 0c0-4 2-7 6-10z" stroke-dasharray="1.5 2"/><path d="M2 9c3-2 5 2 8 0M14 15c3-2 5 2 8 0"/>',
  investida: '<path d="M3 12h10M9 7l6 5-6 5"/><path d="M16 6l5 6-5 6"/><path d="M3 8h3M3 16h3"/>',
  fluxo: '<path d="M4 12c3-5 5 5 8 0s5 5 8 0"/><path d="M12 3v3M12 18v3"/>',
  reforco: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 10h18M3 14.5h18M9 5v5M15 10v4.5M9 14.5V19"/><path d="M17 2l2 2 3-3"/>',
  recompor: '<path d="M4 12a8 8 0 1 1 3 6.2"/><path d="M4 19v-5h5"/><path d="M12 8v4l3 2"/>',
  amplas: '<rect x="6" y="7" width="12" height="10" rx="1"/><path d="M2 12h3M19 12h3M4 10l-2 2 2 2M20 10l2 2-2 2"/>',
  direcional: '<rect x="14" y="4" width="3" height="16" rx="1"/><circle cx="5" cy="12" r="2"/><path d="M7 12h5M10 10l2 2-2 2"/>',
  contencao: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><circle cx="12" cy="12" r="2.5"/><path d="M12 6.5v2M12 15.5v2M7.5 12h2M14.5 12h2"/>',
  guardia: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><circle cx="12" cy="10" r="2"/><path d="M8.5 16c.8-2 6.2-2 7 0"/>',
  corporal: '<circle cx="12" cy="5" r="2"/><path d="M12 7v7M8 10h8M12 14l-3 5M12 14l3 5"/><ellipse cx="12" cy="12" rx="8" ry="10" stroke-dasharray="2.5 2"/>',
  ressonancia: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M2 12c1.5-2 1.5 2 3 0M19 12c1.5-2 1.5 2 3 0"/><path d="M10 10l4 4M14 10l-4 4"/>',
  ativacao: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" stroke-dasharray="3 2"/><path d="M13 8l-3 4h4l-3 4"/>',
  reserva: '<path d="M12 3c4 3 7 6 7 11a7 7 0 0 1-14 0c0-5 3-8 7-11z" stroke-dasharray="3 2"/><path d="M12 10v4l2 2"/>',
  desvanecer: '<path d="M6 20V9M10 20V6M14 20V9M18 20V12" stroke-dasharray="1 2"/><circle cx="12" cy="4" r="1.6"/>',
  surpresa: '<path d="M12 3c4 3 7 6 7 11a7 7 0 0 1-14 0c0-5 3-8 7-11z" stroke-dasharray="3 2"/><path d="M8 16l8-8M13 8h3v3"/>',
  folego: '<circle cx="12" cy="12" r="8" stroke-dasharray="3 2"/><path d="M12 8v8M8 12h8"/>',
  esquiva: '<path d="M4 18c4 0 6-12 10-12h6"/><path d="M17 3l3 3-3 3"/><circle cx="5" cy="18" r="1.5" stroke-dasharray="1 1.5"/>',
  contra: '<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M8 13l4-4 4 4M12 9v7"/>',
  aereo: '<path d="M12 3v12M8 11l4 4 4-4"/><path d="M4 20h16"/><path d="M6 17l-2 3M18 17l2 3"/>',
  armadura: '<rect x="5" y="4" width="14" height="16" rx="3"/><path d="M9 4l3 7 3-7M12 11v9"/><path d="M4 20l16-16"/>',
  finalizacao: '<path d="M12 2l2.5 6.5L21 9l-5 4.5L17.5 21 12 17l-5.5 4L8 13.5 3 9l6.5-.5z"/>',
  cadeia: '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 11l3-2-1 3 3-2 5-3M7 13l3 2-1-1 3 2 5 2"/>',
  combinacao: '<circle cx="8" cy="12" r="5"/><circle cx="16" cy="12" r="5"/><path d="M12 9v6"/>',
  saltoP: '<path d="M12 20V6M7 11l5-5 5 5"/><path d="M5 21h14"/><path d="M9 3h6"/>',
  queda: '<path d="M12 3v11M8 10l4 4 4-4"/><ellipse cx="12" cy="19" rx="7" ry="2"/>',
  corrida: '<circle cx="14" cy="4" r="2"/><path d="M8 21l3-6 3 2v4M11 15l2-6 4 3h3M13 9l-4 1-2 3"/><path d="M2 12h4M3 16h3"/>',
  controle: '<path d="M4 16c3-6 13-6 16 0"/><path d="M12 4v6M9 7l3-3 3 3"/><circle cx="12" cy="16" r="1.5"/>',
  impulsoAr: '<path d="M4 18l12-12M10 6h6v6"/><path d="M3 21h4"/>',
  exploracao: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/><path d="M19 3v4M17 5h4"/>',
  // Atualização 9: poderes de luz (Capítulo 2)
  lz_clarao: '<path d="M4 12L20 4M4 12l17-3M4 12h17M4 12l17 3M4 12l16 8"/><circle cx="4" cy="12" r="1.8"/>',
  lz_fio: '<path d="M4 21c1-7 5-12 13-15"/><path d="M14 3l5 2-2 5"/><circle cx="4" cy="21" r="1.5"/><path d="M9 21h12v-7"/>',
  lz_aurora: '<path d="M5 18c0-6 2-6 2-12M10 18c0-6 2-7 2-14M15 18c0-6 2-6 2-12"/><path d="M3 21h18"/>',
  lz_bolha: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/><path d="M6.5 8.5a6.5 6.5 0 0 1 2-2"/>',
  lz_vagalumes: '<circle cx="12" cy="12" r="2.4"/><circle cx="5" cy="7" r="1.5"/><circle cx="19" cy="8" r="1.5"/><circle cx="12" cy="20" r="1.5"/><path d="M5 11a7.5 7.5 0 0 0 4 6.5M19 12a7.5 7.5 0 0 1-4 5.5M8 5.5a7.5 7.5 0 0 1 8 0" stroke-dasharray="1.5 2"/>',
  // Atualização 8: poderes de sombra (Capítulo 3)
  sh_teleporte: '<circle cx="6" cy="16" r="2.5" stroke-dasharray="1.5 1.5"/><circle cx="18" cy="8" r="2.5"/><path d="M8 14c2-4 5-6 8-6"/><path d="M14 6l2 2-2 2"/>',
  sh_correntes: '<ellipse cx="7" cy="12" rx="3" ry="2" transform="rotate(-35 7 12)"/><ellipse cx="12" cy="9" rx="3" ry="2" transform="rotate(-35 12 9)"/><ellipse cx="17" cy="6" rx="3" ry="2" transform="rotate(-35 17 6)"/><path d="M4 21h16"/>',
  sh_clone: '<circle cx="8" cy="6" r="2.3"/><path d="M4 20v-5a4 4 0 0 1 8 0v5"/><circle cx="16" cy="6" r="2.3" stroke-dasharray="1.5 1.5"/><path d="M12 20v-5a4 4 0 0 1 8 0v5" stroke-dasharray="1.5 1.5"/>',
  sh_onda: '<circle cx="12" cy="15" r="2"/><path d="M5 15a7 4 0 0 0 14 0" /><path d="M2 15a10 6 0 0 0 20 0" stroke-dasharray="2 2"/><path d="M12 13V4M9 7l3-3 3 3"/>',
};
// Atualização 7: pequena demonstração animada (só CSS) de cada poder no menu
const DEMO_KIND = { pulso: 'proj', disparo: 'proj', projecao: 'proj', explosao: 'proj', arremesso: 'proj', campo: 'ring', repulsao: 'ring',
  escudo: 'dome', grupo: 'dome', escudo_expansivo: 'dome', reflexao: 'dome', barreira: 'wall', impulso: 'dash', investida: 'dash', salto: 'dash',
  prisao: 'cage', prisao_energetica: 'cage', clarao: 'proj', fio_luz: 'dash', aurora: 'dome', bolha_lenta: 'cage', vagalumes: 'ring', teleporte_sombrio: 'dash', correntes_sombra: 'cage', clone_sombra: 'invis', onda_escuridao: 'ring', plataforma: 'stairs', plataforma_energetica: 'stairs', invisibilidade: 'invis', distorcao: 'invis', flutuacao: 'float' };
const demoFor = (a) => a.passivo ? '' : `<div class="demo demo-${DEMO_KIND[a.id] || 'ring'}" aria-hidden="true"><i class="d-hero"></i><i class="d-fx"></i><i class="d-fx2"></i><i class="d-foe"></i><span>Demonstração</span></div>`;
const icon = (id, size = 26) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[id] || ''}</svg>`;

export class UI {
  constructor(game) {
    this.game = game;
    this.tab = 'missoes'; this.mapMode = 'bairro'; this.mmT = 0;
    this.buildAbilityBar();
    document.querySelectorAll('#menu-tabs button').forEach(b => b.addEventListener('click', () => { game.audio.play('ui'); this.openMenu(b.dataset.tab); }));
    $('menu-close').addEventListener('click', () => this.closeMenu());
    $('hud-points').addEventListener('click', () => { game.audio.play('ui'); this.openMenu('progressao'); });
    this.mm = $('minimap').getContext('2d');
    this.cards = []; this.cardOn = false; this.filter = 'todas'; this.sel = null; this.trackKey = '';
    $('ev-accept').addEventListener('click', () => { game.audio.play('ui'); game.events.accept(); });
    $('ev-ignore').addEventListener('click', () => { game.audio.play('ui'); game.events.ignore(); });
  }

  // ---------- Barra de poderes ----------
  buildAbilityBar() {
    const bar = $('abilitybar'), g = this.game;
    const lo = g.state.loadout || [];
    this.barKey = lo.join(',');
    const fixed = [['pulso', 'KeyF', 'F'], ['escudo', 'Shield', 'Q'], ['disparo', 'KeyR', 'R'], ['impulso', 'KeyV', 'V'], ['salto', 'KeyX', 'X'], ['flutuacao', 'Space', '␣']];
    const entries = [...fixed.map(([id, code, k]) => ({ id, code, k, fixo: true })), ...lo.map((id, i) => ({ id, code: 'Digit' + (i + 1), k: String(i + 1) }))];
    const slot = (e, i) => {
      const a = e.id && ABILITY_BY_ID[e.id];
      if (!a) return `<button class="slot empty" data-i="${i}" title="Atalho ${e.k} vazio: escolha um poder no menu Poderes (K)"><span class="slot-key">${e.k}</span></button>`;
      return `<button class="slot ${e.fixo ? 'fixo' : ''}" data-i="${i}" title="${esc(a.nome)} (${esc(e.k)}): ${esc(a.descricao)}">
        <span class="slot-ico">${icon(a.icone)}</span><span class="slot-key">${e.k}</span>
        <span class="slot-cost"></span><span class="slot-name">${esc(a.nome)}</span></button>`;
    };
    bar.innerHTML = entries.slice(0, fixed.length).map(slot).join('') + '<i class="slot-sep"></i>' + entries.slice(fixed.length).map((e, i) => slot(e, i + fixed.length)).join('')
      + `<button class="slot bar-swap" id="bar-swap" title="Trocar de barra de poderes (Y)"><span class="slot-ico">⇄</span><span class="slot-key">Y</span><span class="slot-name">Barra ${g.state.barraAlt ? 2 : 1}</span></button>`;
    $('bar-swap')?.addEventListener('pointerdown', (ev) => { ev.preventDefault(); g.abilities.swapBar(); });
    this.barEntries = entries;
    this.slotEls = [];
    bar.querySelectorAll('.slot:not(.bar-swap)').forEach(el => {
      const e = entries[+el.dataset.i]; this.slotEls.push([el, e]);
      if (!e.id) { el.addEventListener('click', () => this.openMenu('habilidades')); return; }
      const held = e.code === 'Shield' || e.code === 'Space';
      const down = (ev) => { ev.preventDefault(); g.audio.unlock(); if (held) g.input.virtual.add(e.code); if (e.code !== 'Shield') g.input.press(e.code); };
      const up = () => { if (held) g.input.virtual.delete(e.code); };
      el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
    });
  }

  update(dt) {
    const g = this.game, st = g.state.player;
    $('bar-hp').style.width = (st.vida / st.vidaMax * 100) + '%';
    $('bar-en').style.width = (st.energia / st.energiaMax * 100) + '%';
    $('bar-st').style.width = g.player.vigor + '%';
    $('val-hp').textContent = Math.ceil(st.vida);
    $('val-en').textContent = Math.floor(st.energia);
    $('hud-level').textContent = `Nível ${st.nivel}`;
    const prev = xpForNext(st.nivel - 1) || 0, next = xpForNext(st.nivel);
    $('bar-xp').style.width = (next === Infinity ? 100 : clamp((st.xp - prev) / (next - prev) * 100, 0, 100)) + '%';
    $('hud-xp').textContent = next === Infinity ? 'XP máximo' : `${st.xp - prev}/${next - prev} XP`;
    $('hud-coins').textContent = st.moedas;
    $('hud-points').hidden = st.pontos <= 0;
    $('hud-points').textContent = `${st.pontos} ponto${st.pontos > 1 ? 's' : ''} de habilidade (U)`;
    document.body.classList.toggle('low-hp', st.vida / st.vidaMax < 0.3);

    if ((g.state.loadout || []).join(',') !== this.barKey) this.buildAbilityBar();
    for (const [el, e] of this.slotEls) {
      if (!e.id) continue;
      const cost = g.abilities.costOf(e.id);
      el.querySelector('.slot-cost').textContent = e.id === 'flutuacao' ? '' : cost;
      el.classList.toggle('active', g.abilities.isActive(e.id));
      el.classList.toggle('poor', st.energia < cost && !g.abilities.isActive(e.id));
      el.style.setProperty('--cd', g.abilities.cooldownFrac(e.id));
      el.classList.toggle('locked', !g.abilities.unlocked(e.id));
      // Atualização 7: fadiga (custo subindo por repetição) e sobrecarga
      el.classList.toggle('fatigue', (g.evolution?.fatigue(e.id) ?? 1) > 1);
      el.classList.toggle('overload', !!g.evolution?.overloaded() && !g.abilities.isActive(e.id));
    }
    const ov = $('energy-state');
    if (ov) { const o = g.evolution?.overloaded(), low = document.body.classList.contains('low-energy'); ov.hidden = !o && !low; ov.textContent = o ? `Sobrecarga ${Math.ceil(g.evolution.overloadT)}s` : 'Energia baixa'; ov.classList.toggle('over', !!o); }

    this.updateTracker();
    this.updateWaypoint();
    this.mmT -= dt;
    if (this.mmT <= 0) { this.mmT = 0.08; this.drawMinimap(); }
    if (!$('menu').hidden && this.tab === 'mapa') this.drawBigMap();
  }

  // ---------- Rastreador de missão (HUD) ----------
  updateTracker() {
    const g = this.game, ms = g.missions, box = $('objective');
    const m = ms.tracked();
    const o = m && ms.current(m.id);
    box.hidden = !o;
    if (!o) return;
    const cat = CATEGORIES[m.tipo] || CATEGORIES.secundaria;
    const pr = ms.progress(m), st = g.state.missoes[m.id];
    const left = ms.timeLeft(m);
    box.style.setProperty('--cat', cat.cor);
    $('obj-cat').textContent = m.categoriaEvento || cat.nome;
    $('obj-timer').hidden = left === null;
    if (left !== null) { $('obj-timer').textContent = `⏱ ${Math.ceil(left)}s`; $('obj-timer').classList.toggle('urgente', left < 10); }
    $('obj-title').textContent = m.titulo;
    // lista de objetivos: concluídos, atual (com progresso) e próximos
    const subLabel = (oo) => {
      let t = '';
      const sp = ms.subProgress(m, oo);
      if (sp && sp.label) t = sp.label;
      if (oo.id === 'proteger' && g.npcs.civilians.length) t = `vizinhos de pé: ${g.npcs.civilians.filter(c => !c.fainted).length}/${g.npcs.civilians.length}`;
      return t;
    };
    const key = `${m.id}|${st.obj}|${subLabel(o)}`;
    if (key !== this.trackKey) {
      this.trackKey = key;
      const first = Math.max(0, st.obj - 1), last = Math.min(m.objetivos.length, st.obj + 3);
      const items = [];
      if (first > 0) items.push(`<li class="done more">${first} objetivo${first > 1 ? 's' : ''} concluído${first > 1 ? 's' : ''}</li>`);
      for (let i = first; i < last; i++) {
        const oo = m.objetivos[i];
        const cls = i < st.obj ? 'done' : i === st.obj ? 'cur' : 'todo';
        const lab = i === st.obj ? subLabel(oo) : '';
        items.push(`<li class="${cls}">${esc(oo.texto)}${lab ? ` <b>${esc(lab)}</b>` : ''}</li>`);
      }
      if (last < m.objetivos.length) items.push(`<li class="todo more">+${m.objetivos.length - last} depois</li>`);
      $('obj-list').innerHTML = items.join('');
      const rw = rewardLines(m.recompensas);
      $('obj-rew').textContent = rw.length ? 'Recompensa: ' + rw.slice(0, 3).join(' · ') : '';
    }
    $('obj-bar').style.width = (pr.frac * 100).toFixed(1) + '%';
    $('obj-count').textContent = `${pr.done}/${pr.total}`;
  }

  updateWaypoint() {
    const g = this.game, wp = $('waypoint');
    const p = g.missions.targetPos();
    if (!p || !g.playing) { wp.hidden = true; return; }
    const v = p.clone().project(g.stage.camera);
    const d = Math.round(p.distanceTo(g.player.pos));
    const behind = v.z > 1;
    let x = (v.x * 0.5 + 0.5) * innerWidth, y = (-v.y * 0.5 + 0.5) * innerHeight;
    if (behind) { x = innerWidth - x; y = innerHeight - 60; }
    x = clamp(x, 40, innerWidth - 40); y = clamp(y, 90, innerHeight - 120);
    wp.hidden = d < 7;
    wp.style.transform = `translate(${x}px, ${y}px)`;
    $('wp-dist').textContent = d + ' m';
  }

  // ---------- Mensagens ----------
  toast(text, kind = 'info') {
    const box = $('toasts');
    const el = document.createElement('div'); el.className = 'toast ' + kind; el.textContent = text;
    box.appendChild(el);
    while (box.children.length > 5) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 3800);
    setTimeout(() => el.remove(), 4400);
  }
  // Notificação de XP perto da barra
  xpPop(v, motivo, max = false) {
    const el = $('xp-pop'); if (!el) return;
    el.textContent = max ? 'Nível máximo' : `+${v} XP${motivo ? ' · ' + motivo : ''}`;
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    const bar = $('bar-xp').parentElement; bar.classList.remove('gain'); void bar.offsetWidth; bar.classList.add('gain');
    clearTimeout(this.xpT); this.xpT = setTimeout(() => { el.hidden = true; }, 2200);
  }
  // Subiu de nível: entra na mesma fila dos banners
  levelUp(nivel, linhas, novas) { this.enqueue({ k: 'lv', nivel, linhas, novas }); }
  showLevelUp(c) {
    const el = $('levelup');
    $('banner').hidden = true;
    el.innerHTML = `<div class="lv-rays"></div><div class="lv-kicker">Nível alcançado</div><div class="lv-num">${c.nivel}</div>
      <ul>${c.linhas.map(l => `<li>${esc(l)}</li>`).join('')}</ul>
      ${c.novas.length ? `<p class="lv-new">Agora disponível na árvore: <b>${c.novas.map(esc).join(', ')}</b></p>` : ''}
      <p class="lv-hint">Aperte <kbd>U</kbd> para gastar os pontos</p>`;
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this.ct); this.ct = setTimeout(() => { el.hidden = true; this.nextCard(); }, 4200);
  }
  // Contador de combo no centro da tela
  combo(n) {
    const el = $('combo'); if (!el) return;
    el.textContent = n === 0 ? 'RUPTURA!' : `Combo ×${n}`;
    el.classList.toggle('ruptura', n === 0);
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this.comboT); this.comboT = setTimeout(() => { el.hidden = true; }, 1200);
  }
  // ---------- Atualização 4: combate ----------
  comboName(nome, sub = '') {
    const el = $('combo-name'); if (!el) return;
    el.innerHTML = `<b>${esc(nome)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this.comboNameT); this.comboNameT = setTimeout(() => { el.hidden = true; }, 1700);
  }
  bossIntro(nome, titulo) {
    const el = $('boss-intro'); if (!el) return;
    el.innerHTML = `<small>${esc(titulo)}</small><b>${esc(nome)}</b>`;
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this.bossIntroT); this.bossIntroT = setTimeout(() => { el.hidden = true; }, 3300);
  }
  bossPhase(nome) {
    const el = $('boss-phase-pop'); if (!el) return;
    el.textContent = nome;
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this.bossPhaseT); this.bossPhaseT = setTimeout(() => { el.hidden = true; }, 2200);
  }
  bossDefeated(nome) { setTimeout(() => this.banner(`${nome} neutralizada`, 'O pátio de testes ficou em silêncio.'), 2600); }

  // Banners e cartões de missão dividem uma fila para nunca aparecerem um por cima do outro.
  banner(title, sub = '') { this.enqueue({ k: 'b', title, sub }); }
  enqueue(item) {
    this.cards.push(item);
    if (this.cards.length > 6) this.cards.splice(0, this.cards.length - 6);
    if (!this.cardOn) this.nextCard();
  }
  showBanner(c) {
    const b = $('banner');
    $('levelup').hidden = true;
    $('banner-title').textContent = c.title; $('banner-sub').textContent = c.sub;
    b.hidden = false; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(this.ct); this.ct = setTimeout(() => { b.hidden = true; this.nextCard(); }, 3600);
  }
  clearQueue() { this.cards = []; clearTimeout(this.ct); this.cardOn = false; $('mcard').hidden = true; $('banner').hidden = true; $('levelup').hidden = true; }
  hint(text) {
    const h = $('hint'); h.textContent = text; h.hidden = false;
    h.classList.remove('show'); void h.offsetWidth; h.classList.add('show');
    clearTimeout(this.ht); this.ht = setTimeout(() => { h.hidden = true; }, 9000);
  }
  objectiveFlash(text, m) {
    this.toast('Objetivo atualizado: ' + text, 'objetivo');
    if (m && this.game.state.rastreada !== m.id && m.tipo === 'principal') this.game.state.rastreada = m.id;
    this.trackKey = '';
    $('objective').classList.remove('flash'); void $('objective').offsetWidth; $('objective').classList.add('flash');
  }
  // Cartão de missão: iniciada, concluída, nova disponível. Enfileira para não sobrepor.
  missionCard(label, m, rewards = null) {
    this.trackKey = '';
    this.enqueue({ k: 'c', label, m, rewards });
  }
  nextCard() {
    const c = this.cards.shift(), el = $('mcard');
    el.hidden = true;
    if (!c) { this.cardOn = false; return; }
    this.cardOn = true;
    if (c.k === 'b') { this.showBanner(c); return; }
    if (c.k === 'lv') { this.showLevelUp(c); return; }
    const cat = CATEGORIES[c.m.tipo] || CATEGORIES.secundaria;
    el.style.setProperty('--cat', cat.cor);
    el.className = c.rewards ? 'done' : '';
    const how = !c.rewards && this.game.missions.status(c.m.id) === 'disponivel' ? startHint(c.m, this.game) : '';
    el.innerHTML = `<div class="mc-label">${esc(c.label)}</div><span class="mc-cat">${esc(c.m.categoriaEvento || cat.nome)}</span>
      <h2>${esc(c.m.titulo)}</h2>
      ${c.rewards ? `<ul class="mc-rew">${c.rewards.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : `<p>${esc(c.m.resumo || '')}</p>${how ? `<p class="mc-how">${esc(how)}</p>` : ''}`}`;
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(this.ct); this.ct = setTimeout(() => this.nextCard(), c.rewards ? 5200 : 4400);
  }
  // Chamado de evento dinâmico
  eventOffer(of) {
    const el = $('evoffer');
    if (!of) { el.hidden = true; return; }
    $('ev-cat').textContent = of.tpl.categoria;
    $('ev-title').textContent = of.tpl.titulo;
    $('ev-text').textContent = of.texto;
    const r = rewardLines(of.tpl.montar(of.ctx).recompensas);
    $('ev-rew').textContent = r.length ? 'Recompensa: ' + r.join(' · ') : '';
    el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    this.eventOfferTick(of);
  }
  eventOfferTick(of) { $('ev-time').style.width = Math.max(0, of.t / 20 * 100) + '%'; }
  flashDamage() { const f = $('dmg-flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  flashEnergy() { const e = $('bar-en').parentElement; e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
  setInvisible(on) { document.body.classList.toggle('invisible', on); }
  setPlacementHint(t) { const el = $('placement-hint'); el.hidden = !t; if (t) el.textContent = t + ' · solte a tecla para usar'; }
  prompt(text) { const p = $('prompt'); p.hidden = !text; if (text) $('prompt-text').textContent = text; }

  // ---------- Menu (diário) ----------
  openMenu(tab = this.tab) {
    this.tab = tab;
    $('menu').hidden = false;
    document.querySelectorAll('#menu-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    this.game.input.releaseLock();
    this.renderTab();
  }
  closeMenu() { $('menu').hidden = true; this.mapFocus = null; }
  get menuOpen() { return !$('menu').hidden; }

  renderTab() {
    const g = this.game, s = g.state, el = $('menu-body');
    if (this.tab === 'missoes') {
      const ms = g.missions;
      const all = ms.all().filter(m => !(m.tipo === 'evento' && !s.missoes[m.id]));
      const stOf = (m) => ms.status(m.id);
      const filt = all.filter(m => this.filter === 'todas' || m.tipo === this.filter);
      const groups = [['ativa', 'Em andamento'], ['disponivel', 'Disponíveis'], ['bloqueada', 'Ainda bloqueadas'], ['concluida', 'Concluídas']];
      const visible = filt.filter(m => stOf(m) !== 'bloqueada' || !m.oculta);
      if (!this.sel || !visible.find(m => m.id === this.sel)) this.sel = (ms.tracked() || visible.find(m => stOf(m) === 'disponivel') || visible[0])?.id || null;
      const row = (m) => {
        const stt = stOf(m), cat = CATEGORIES[m.tipo], pr = ms.progress(m);
        return `<button class="mrow ${stt} ${this.sel === m.id ? 'sel' : ''}" data-sel="${m.id}" style="--cat:${cat.cor}">
          <span class="mr-cat">${esc(cat.nome)}</span>${s.rastreada === m.id && stt === 'ativa' ? '<span class="mr-track">Rastreando</span>' : ''}
          <b>${esc(m.titulo)}</b>
          <span class="mr-bar"><i style="width:${pr.frac * 100}%"></i></span></button>`;
      };
      const list = groups.map(([k, lab]) => {
        const ms2 = visible.filter(m => stOf(m) === k);
        return ms2.length ? `<h4 class="grp">${lab} <small>${ms2.length}</small></h4>${ms2.map(row).join('')}` : '';
      }).join('') || '<p class="mute">Nada nesta categoria ainda.</p>';
      const chips = [['todas', 'Todas', '#d2b4ff'], ...Object.entries(CATEGORIES).map(([k, c]) => [k, c.nome, c.cor])]
        .map(([k, n, c]) => `<button class="chip ${this.filter === k ? 'on' : ''}" data-filter="${k}" style="--cat:${c}">${esc(n)} <small>${k === 'todas' ? all.length : all.filter(m => m.tipo === k).length}</small></button>`).join('');
      el.innerHTML = `<div class="chips">${chips}</div><div class="journal"><div class="mlist">${list}</div>
        <section class="mdetail">${this.missionDetail(ms.get(this.sel))}</section>
        <aside class="stats"><h4>Diário da Violeta</h4>
        <dl><dt>Missões concluídas</dt><dd>${Object.values(s.missoes).filter(x => x.estado === 'concluida').length}</dd>
        <dt>Desafios vencidos</dt><dd>${s.estatisticas.desafios}</dd><dt>Chamados atendidos</dt><dd>${s.estatisticas.eventos}</dd>
        <dt>Inimigos neutralizados</dt><dd>${s.estatisticas.neutralizados}</dd><dt>Vizinhos protegidos</dt><dd>${s.estatisticas.civisSalvos}</dd>
        <dt>Ecos de memória</dt><dd>${s.ecos.length}/3</dd><dt>Alarmes disparados</dt><dd>${s.estatisticas.alarmes}</dd>
        <dt>Tempo de jogo</dt><dd>${Math.floor(s.estatisticas.tempoJogo / 60)} min</dd></dl>
        ${s.flags.caio_sabe ? '<p class="note">O Caio sabe do seu segredo.</p>' : s.flags.caio_desconfia ? '<p class="note">O Caio desconfia de alguma coisa.</p>' : ''}
        ${s.flags.bia_sabe ? '<p class="note">A Bia prometeu guardar segredo.</p>' : ''}
        <h4 class="hist-h">Chamados recentes</h4>
        <ul class="hist">${(s.historicoEventos || []).slice(0, 6).map(h => `<li class="${h.resultado}"><span>${esc(h.titulo)}</span><small>${({ ajudou: 'ajudou', falhou: 'não deu tempo', ignorado: 'ignorado' })[h.resultado] || h.resultado}</small></li>`).join('') || '<li class="mute">Nenhum ainda. Eles surgem enquanto você explora.</li>'}</ul>
        </aside></div>`;
      el.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); this.filter = b.dataset.filter; this.sel = null; this.renderTab(); }));
      el.querySelectorAll('[data-sel]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); this.sel = b.dataset.sel; this.renderTab(); }));
      el.querySelectorAll('[data-track]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); s.rastreada = b.dataset.track; this.trackKey = ''; this.renderTab(); }));
      el.querySelectorAll('[data-start]').forEach(b => b.addEventListener('click', () => { g.missions.start(b.dataset.start); this.renderTab(); }));
      el.querySelectorAll('[data-showmap]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); this.mapFocus = b.dataset.showmap; this.mapMode = 'bairro'; this.openMenu('mapa'); }));
    }
    if (this.tab === 'habilidades') {
      const ab = g.abilities;
      this.powCat ||= 'defensivo';
      const cat = POWER_CATEGORIES.find(c => c.id === this.powCat);
      const list = ABILITIES.filter(a => a.categoria === cat.id);
      if (!this.powSel || ABILITY_BY_ID[this.powSel].categoria !== cat.id) this.powSel = list[0].id;
      const chips = POWER_CATEGORIES.map(c => {
        const n = ABILITIES.filter(a => a.categoria === c.id), u = n.filter(a => ab.unlocked(a.id) && (!a.passivo || ab.lvl(a.id) > 0)).length;
        return `<button class="chip ${c.id === cat.id ? 'on' : ''}" data-pcat="${c.id}" style="--cat:${c.cor}">${esc(c.nome)} <small>${u}/${n.length}</small></button>`;
      }).join('');
      const loadout = (s.loadout || []).map((id, i) => `<button class="lo-slot ${id ? '' : 'empty'}" data-lo="${i}" title="${id ? esc(ABILITY_BY_ID[id].nome) : 'Vazio'}"><b>${i + 1}</b>${id ? icon(ABILITY_BY_ID[id].icone, 20) : ''}</button>`).join('');
      const row = (a) => {
        const av = ab.availability(a.id);
        return `<button class="prow ${this.powSel === a.id ? 'sel' : ''} ${av.k}" data-psel="${a.id}" style="--cat:${cat.cor}">
          <span class="prow-ico">${icon(a.icone, 24)}</span>
          <span class="prow-txt"><b>${esc(a.nome)}</b><small>${esc(a.subtitulo || '')}</small></span>
          <span class="prow-side"><span class="pkey">${esc(ab.keyLabel(a.id))}</span><span class="pav ${av.k}">${esc(av.txt)}</span></span></button>`;
      };
      el.innerHTML = `<div class="pow-top"><div class="chips">${chips}</div>
        <div class="loadout"><span>Barra ${s.barraAlt ? 2 : 1} · teclas 1–9</span>${loadout}<button class="btn small ghost" data-swapbar>Trocar barra (Y)</button></div></div>
        <p class="lead">${esc(cat.descricao)} Pontos disponíveis: <b>${s.player.pontos}</b>. Teclas fixas: F/clique Pulso, Q Escudo, R Disparo, V Impulso, X Salto protegido, Espaço no ar Flutuação.</p>
        <div class="powers"><div class="plist">${list.map(row).join('')}</div><section class="pdetail" style="--cat:${cat.cor}">${this.powerDetail(ABILITY_BY_ID[this.powSel])}</section></div>
        <section class="combo-list"><h3>Combos e técnicas de combate</h3>
          <p class="lead">B esquiva (com a direção). Q na hora certa faz bloqueio perfeito; F logo depois contra-ataca. Com a Sincronia cheia, E perto de um inimigo enfraquecido faz uma finalização.</p>
          <div class="combo-grid">${COMBOS.map(c => `<div class="combo-card"><b>${esc(c.nome)}</b><ol>${c.passos.map(p => `<li>${esc(p)}</li>`).join('')}</ol><small>${esc(c.bonus)}</small></div>`).join('')}</div></section>`;
      el.querySelectorAll('[data-pcat]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); this.powCat = b.dataset.pcat; this.powSel = null; this.renderTab(); }));
      el.querySelectorAll('[data-psel]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); this.powSel = b.dataset.psel; this.renderTab(); }));
      el.querySelectorAll('[data-lo]').forEach(b => b.addEventListener('click', () => {
        const id = s.loadout[+b.dataset.lo]; if (!id) return;
        g.audio.play('ui'); this.powCat = ABILITY_BY_ID[id].categoria; this.powSel = id; this.renderTab();
      }));
      el.querySelectorAll('[data-equip]').forEach(sel => sel.addEventListener('change', () => {
        const id = sel.dataset.equip, v = sel.value;
        if (v === '') { const i = s.loadout.indexOf(id); if (i >= 0) s.loadout[i] = null; }
        else ab.equip(id, +v);
        g.audio.play('item'); this.toast(v === '' ? `${ABILITY_BY_ID[id].nome} saiu da barra` : `${ABILITY_BY_ID[id].nome} agora está na tecla ${+v + 1}`, 'info');
        g.autosave(true); this.renderTab();
      }));
      el.querySelectorAll('[data-tree]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); this.treeSel = b.dataset.tree; this.openMenu('progressao'); }));
      el.querySelector('[data-swapbar]')?.addEventListener('click', () => { ab.swapBar(); this.renderTab(); });
    }
    if (this.tab === 'combinacoes') this.renderCombinations(el);
    if (this.tab === 'violeta') this.renderViolet(el);
    if (this.tab === 'progressao') this.renderProgression(el);
    if (this.tab === 'inventario') {
      const items = Object.entries(s.inventario).filter(([, q]) => q > 0);
      el.innerHTML = `<p class="lead">Moedas: <b>${s.player.moedas}</b> · Atalhos: <b>G</b> Barra Turbo, <b>H</b> Curativo.</p>
      <div class="inv">${items.map(([id, q]) => {
        const it = ITEMS[id];
        return `<article class="item"><div class="item-ico" style="--c:${it.cor}"></div><div><h3>${esc(it.nome)} ${q > 1 ? `<small>×${q}</small>` : ''}</h3>
        <p>${esc(it.descricao)}</p>${it.tipo === 'consumivel' ? `<button class="btn small" data-use="${id}">Usar</button>` : '<span class="tag">Item-chave</span>'}</div></article>`;
      }).join('') || '<p>Mochila vazia.</p>'}</div>`;
      el.querySelectorAll('[data-use]').forEach(b => b.addEventListener('click', () => { g.useItem(b.dataset.use); this.renderTab(); }));
    }
    if (this.tab === 'relacoes') {
      el.innerHTML = `<div class="rels">${Object.entries(CHARACTERS).filter(([, c]) => c.relacao).map(([id, c]) => {
        const v = s.afinidade[id] ?? 0;
        return `<article class="rel"><div class="avatar" style="--c:${c.cor}">${esc(c.nome.replace(/^(Dona|Seu) /, '')[0])}</div><div>
        <header><h3>${esc(c.nome)}</h3><span class="tag">${esc(affinityLabel(v))}</span></header>
        <small>${esc(c.papel)}</small><div class="aff"><i style="width:${v}%;background:${c.cor}"></i></div><p>${esc(c.bio)}</p></div></article>`;
      }).join('')}</div>`;
    }
    if (this.tab === 'mapa') {
      el.innerHTML = `<div class="maphead"><div class="seg"><button class="${this.mapMode === 'bairro' ? 'on' : ''}" data-mm="bairro">Vila Jacarandá</button>${this.parqueAberto() ? `<button class="${this.mapMode === 'parque' ? 'on' : ''}" data-mm="parque">Parque</button>` : ''}${this.centroAberto() ? `<button class="${this.mapMode === 'centro' ? 'on' : ''}" data-mm="centro">Centro</button>` : ''}<button class="${this.mapMode === 'cidade' ? 'on' : ''}" data-mm="cidade">${CITY_NAME}</button></div>
      <span class="legend"><i class="lg-you"></i>Você <i class="lg-obj"></i>Objetivo rastreado <i class="lg-mis"></i>Missão disponível <i class="lg-ev"></i>Chamado <i class="lg-npc"></i>Pessoas <i class="lg-enemy"></i>Inimigos</span></div>
      <div class="mapwrap"><canvas id="bigmap"></canvas><div id="region-info"></div></div>`;
      el.querySelectorAll('[data-mm]').forEach(b => b.addEventListener('click', () => { this.mapMode = b.dataset.mm; this.renderTab(); }));
      if (this.mapFocus) { const fm = g.missions.get(this.mapFocus); if (fm) el.querySelector('.maphead').insertAdjacentHTML('beforeend', `<span class="map-focus">Mostrando: <b>${esc(fm.titulo)}</b></span>`); }
      const cv = $('bigmap');
      cv.addEventListener('click', (e) => this.mapClick(e));
      this.drawBigMap();
      this.showRegion(['centro', 'parque'].includes(this.mapMode) ? REGIONS.find(r => r.id === this.mapMode) : REGIONS[0]); // Atualização 8
    }
  }

  missionDetail(m) {
    if (!m) return '<p class="mute">Escolha uma missão.</p>';
    const g = this.game, ms = g.missions, s = g.state, stt = ms.status(m.id), st = s.missoes[m.id];
    const cat = CATEGORIES[m.tipo];
    const stLabel = { ativa: 'Em andamento', disponivel: 'Disponível', concluida: 'Concluída', bloqueada: 'Bloqueada' }[stt];
    const objs = m.objetivos.map((o, i) => {
      const done = stt === 'concluida' || (st && i < st.obj), cur = stt === 'ativa' && i === st.obj;
      const sp = cur ? ms.subProgress(m, o) : null;
      const hidden = !done && !cur && stt !== 'ativa' && i > 0;
      return `<li class="${done ? 'done' : cur ? 'cur' : 'todo'}">${hidden ? '<i>Objetivo revelado durante a missão</i>' : esc(o.texto)}${sp?.label ? ` <b>${esc(sp.label)}</b>` : ''}${o.limite && (cur || !done) && !hidden ? ` <small class="lim">${o.limite}s</small>` : ''}</li>`;
    }).join('');
    const pr = ms.progress(m);
    const rw = rewardLines(m.recompensas);
    let actions = '';
    if (stt === 'ativa') actions += `<button class="btn" data-track="${m.id}" ${s.rastreada === m.id ? 'disabled' : ''}>${s.rastreada === m.id ? 'Rastreando no HUD' : 'Rastrear esta missão'}</button>`;
    if (stt === 'disponivel' && (m.inicio === 'diario' || m.inicio === 'local')) actions += `<button class="btn primary" data-start="${m.id}">Aceitar missão</button>`;
    if ((stt === 'ativa' || stt === 'disponivel') && (m.local || stt === 'ativa')) actions += `<button class="btn ghost" data-showmap="${m.id}">Ver no mapa</button>`;
    let req = '';
    if (stt === 'bloqueada' && m.requer?.missao) req = `<p class="req">Desbloqueia ao concluir <b>${esc(MISSION_BY_ID[m.requer.missao]?.titulo ?? m.requer.missao)}</b>.</p>`;
    if (stt === 'disponivel') req = `<p class="req">${esc(startHint(m, g))}</p>`;
    return `<div class="md-head" style="--cat:${cat.cor}"><span class="mr-cat">${esc(m.categoriaEvento || cat.nome)}</span><span class="md-state ${stt}">${stLabel}</span></div>
      <h3>${esc(m.titulo)}</h3>
      ${m.local ? `<p class="md-loc">📍 ${esc(m.local.nome || 'Marcado no mapa')}</p>` : ''}
      <p class="md-desc">${esc(m.resumo || '')}</p>${req}
      <div class="md-prog" style="--cat:${cat.cor}"><i style="width:${pr.frac * 100}%"></i></div><small class="mute">${pr.done} de ${pr.total} objetivos</small>
      <ul class="objs">${objs}</ul>
      ${rw.length ? `<h4>Recompensas</h4><ul class="rew">${rw.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      <div class="md-actions">${actions}</div>`;
  }

  // ---------- Progressão e árvore de habilidades ----------
  renderProgression(el) {
    const g = this.game, s = g.state, pr = g.progress, p = s.player;
    const prev = xpForNext(p.nivel - 1) || 0, next = xpForNext(p.nivel), maxed = next === Infinity;
    const frac = maxed ? 1 : clamp((p.xp - prev) / (next - prev), 0, 1);
    if (!this.treeSel || !NODE_BY_ID[this.treeSel]) this.treeSel = SKILL_TREE[0].id;
    const st = pr.style();
    const node = (n) => {
      const lv = pr.nodeLevel(n.id), k = pr.state(n.id), cat = TREE_CATEGORIES.find(c => c.id === n.cat);
      const badge = { max: 'Completa', disponivel: lv ? 'Aprimorar' : 'Desbloquear', pontos: 'Sem pontos', 'parcial-pontos': 'Sem pontos', parcial: 'Requisito', bloqueado: 'Bloqueada' }[k];
      const req = (n.requer || []).map(([r, l]) => `${NODE_BY_ID[r].nome} ${l}`).join(' + ');
      return `<button class="tnode ${k} ${this.treeSel === n.id ? 'sel' : ''}" data-node="${n.id}" style="--cat:${cat.cor}">
        <span class="tn-ico">${icon(n.icone, 24)}</span>
        <span class="tn-txt"><b>${esc(n.nome)}</b><span class="pips">${n.niveis.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>
        ${req ? `<small class="tn-req">↳ ${esc(req)}</small>` : ''}</span>
        <span class="tn-badge">${badge}</span></button>`;
    };
    const cols = TREE_CATEGORIES.map(c => {
      const ns = SKILL_TREE.filter(n => n.cat === c.id);
      const tiers = [1, 2, 3, 4, 5].map(t => { const ts = ns.filter(n => n.tier === t); return ts.length ? `<div class="tier"><span class="tier-l">${['I', 'II', 'III', 'IV', 'V'][t - 1]}</span>${ts.map(node).join('')}</div>` : ''; }).join('');
      const got = ns.filter(n => pr.nodeLevel(n.id) > 0).length;
      return `<section class="tcol" style="--cat:${c.cor}"><header><h4>${c.letra ? `${esc(c.letra)} · ` : ''}${esc(c.nome)}</h4><small>${pr.spentIn(c.id)} pts · ${got}/${ns.length}</small></header>${tiers}</section>`;
    }).join('');
    el.innerHTML = `<div class="prog-head">
        <div class="lvbadge"><small>Nível</small><b>${p.nivel}</b><small>de ${MAX_LEVEL}</small></div>
        <div class="prog-xp"><div class="px-top"><b>${maxed ? 'Nível máximo' : `${p.xp - prev} / ${next - prev} XP`}</b><span>${maxed ? '' : `faltam ${next - p.xp} XP para o nível ${p.nivel + 1}`} · total ${p.xp} XP</span></div>
          <div class="px-bar"><i style="width:${frac * 100}%"></i></div>
          <div class="px-meta"><span>Energia máx. <b>${p.energiaMax}</b></span><span>Vida máx. <b>${p.vidaMax}</b></span>
          <span>Locais secretos <b>${s.segredos.length}/${SECRETS.length}</b></span><span>Fragmentos <b>${s.fragmentos.length}/${FRAGMENTS.length}</b></span><span>Áreas <b>${s.areas.length}/${pr.areas().length}</b></span>
          ${st ? `<span>Estilo <b style="color:${st.cor}">${esc(st.estilo)}</b></span>` : ''}</div></div>
        <div class="ptsbox ${p.pontos ? 'has' : ''}"><b>${p.pontos}</b><small>ponto${p.pontos === 1 ? '' : 's'} para gastar</small></div>
      </div>
      <p class="lead">Cada nível dá 1 ponto (2 nos níveis 5, 10, 15 e 20). Missões, desafios e chamados também dão pontos. Ganhe XP com missões, inimigos, civis resgatados, locais secretos, fragmentos de energia e explorando a vila. Não dá para pegar tudo: escolha um estilo.</p>
      <div class="progwrap"><div class="tree">${cols}</div><section class="tdetail">${this.treeDetail(NODE_BY_ID[this.treeSel])}</section></div>
      <div id="tconfirm" hidden></div>`;
    el.querySelectorAll('[data-node]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); this.treeSel = b.dataset.node; this.renderTab(); }));
    el.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => this.confirmBuy(b.dataset.buy)));
  }
  treeDetail(n) {
    const g = this.game, pr = g.progress, lv = pr.nodeLevel(n.id), chk = pr.check(n.id), cat = TREE_CATEGORIES.find(c => c.id === n.cat);
    const levels = n.niveis.map((l, i) => {
      const done = i < lv, isNext = i === lv;
      // prévia dos poderes: valores atuais → novos
      const prev = Object.entries(l.poderes || {}).map(([pid, plv]) => {
        const a = ABILITY_BY_ID[pid], cur = g.abilities.lvl(pid), from = cur > 0 ? a.niveis[Math.min(cur, a.niveis.length) - 1] : null, to = a.niveis[plv - 1];
        if (!to || (!isNext && !done)) return '';
        const diffs = Object.keys(to).filter(k => !from || from[k] !== to[k]).map(k => `${esc(statName(k))} ${from && from[k] !== undefined ? `${fmtStat(k, from[k])} → ` : ''}<b>${fmtStat(k, to[k])}</b>`);
        return isNext && diffs.length ? `<div class="tprev"><span>${esc(a.nome)} ${cur > 0 ? `${cur} → ${plv}` : '(aprende)'}</span>${diffs.join(' · ')}</div>` : '';
      }).join('');
      return `<li class="${done ? 'done' : isNext ? 'next' : ''}"><div class="tl-h"><b>Nível ${i + 1}</b><span>${l.custo} ponto${l.custo > 1 ? 's' : ''} · requer nível ${l.nivelReq}</span>${done ? '<em>✓</em>' : ''}</div>
        <p>${esc(l.efeito)}</p>${prev}</li>`;
    }).join('');
    const reqs = [...(n.poder ? [`Poder ${ABILITY_BY_ID[n.poder].nome} desbloqueado${g.abilities.unlocked(n.poder) ? ' ✓' : ''}`] : []),
      ...(n.requer || []).map(([r, l]) => `${NODE_BY_ID[r].nome} nível ${l}${pr.nodeLevel(r) >= l ? ' ✓' : ''}`)];
    const action = chk.max ? '<p class="max">Habilidade completa</p>'
      : `<button class="btn" data-buy="${n.id}" ${chk.ok ? '' : 'disabled'}>${lv === 0 ? 'Desbloquear' : `Aprimorar para nível ${lv + 1}`} (${chk.custo} ponto${chk.custo > 1 ? 's' : ''})</button>${chk.ok ? '' : `<p class="req">${esc(chk.motivo)}</p>`}`;
    return `<div class="pd-head"><span class="pd-ico" style="color:${cat.cor}">${icon(n.icone, 40)}</span><div>
      <span class="mr-cat" style="--cat:${cat.cor}">${cat.letra ? `${esc(cat.letra)} · ` : ''}${esc(cat.nome)} · Grau ${['I', 'II', 'III', 'IV', 'V'][n.tier - 1]}</span><h3>${esc(n.nome)}</h3>
      <small>Nível de evolução ${lv}/${n.niveis.length}</small></div></div>
      <p>${esc(n.descricao)}</p>
      ${n.niveis.some(l => l.desbloqueia) ? `<p class="req">Libera o poder <b>${esc(ABILITY_BY_ID[n.niveis.find(l => l.desbloqueia).desbloqueia].nome)}</b> (vai para a barra 2, tecla Y).</p>` : ''}
      ${n.animacao ? `<p class="anim">Animação: ${esc(n.animacao)}</p>` : ''}
      ${reqs.length ? `<h4>Requisitos</h4><ul class="treq">${reqs.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
      <h4>Aprimoramentos</h4><ol class="tlevels">${levels}</ol>${action}`;
  }
  // Confirmação antes de gastar pontos
  confirmBuy(id) {
    const g = this.game, n = NODE_BY_ID[id], chk = g.progress.check(id), box = $('tconfirm');
    if (!chk.ok || !box) return;
    g.audio.play('ui');
    box.innerHTML = `<div class="tc-box" role="dialog" aria-modal="true"><h3>${chk.nivel === 1 ? 'Desbloquear' : 'Aprimorar'} ${esc(n.nome)}?</h3>
      <p>Nível ${chk.nivel}: ${esc(chk.next.efeito)}</p>
      <p class="tc-cost">Custa <b>${chk.custo} ponto${chk.custo > 1 ? 's' : ''}</b>. Você fica com ${g.state.player.pontos - chk.custo}. Pontos gastos não voltam.</p>
      <div class="tc-btns"><button class="btn" id="tc-yes">Confirmar</button><button class="btn ghost" id="tc-no">Cancelar</button></div></div>`;
    box.hidden = false;
    $('tc-no').addEventListener('click', () => { g.audio.play('ui'); box.hidden = true; });
    $('tc-yes').addEventListener('click', () => { if (g.progress.buy(id)) this.renderTab(); else box.hidden = true; });
    $('tc-yes').focus();
  }

  powerDetail(a) {
    const g = this.game, ab = g.abilities, s = g.state;
    const cat = POWER_CATEGORIES.find(c => c.id === a.categoria);
    const lv = ab.lvl(a.id), max = a.niveis.length, av = ab.availability(a.id);
    const stat = (p) => Object.entries(p).map(([k, v]) => `<span>${esc(statName(k))}: <b>${fmtStat(k, v)}</b></span>`).join('');
    const cur = lv > 0 ? a.niveis[Math.min(lv, max) - 1] : null, nxt = a.niveis[lv];
    const cost = upgradeCost(a, lv);
    let body = '';
    if (!ab.unlocked(a.id) && a.desbloqueio === 'arvore') {
      const nid = SKILL_TREE.find(n => n.niveis.some(l => l.desbloqueia === a.id))?.id;
      body = `<p class="req">Bloqueado. Desbloqueie na árvore de habilidades: <b>${esc(NODE_BY_ID[nid]?.nome ?? '')}</b>.</p><div class="statrow">${stat(a.niveis[0])}</div>${nid ? `<button class="btn" data-tree="${nid}">Ver na árvore (U)</button>` : ''}`;
    } else if (!ab.unlocked(a.id)) body = `<p class="req">Bloqueado. Desperta na missão <b>${esc(MISSION_BY_ID[a.desbloqueio]?.titulo ?? '')}</b>.</p>${nxt ? `<div class="statrow">${stat(a.niveis[0])}</div>` : ''}`;
    else {
      const canSlot = !a.passivo && !a.fixo;
      const slotSel = canSlot ? `<label class="equip">Atalho na barra <select data-equip="${a.id}"><option value="">Nenhum</option>${Array.from({ length: SLOT_COUNT }, (_, i) => {
        const occ = s.loadout[i]; return `<option value="${i}" ${occ === a.id ? 'selected' : ''}>Tecla ${i + 1}${occ && occ !== a.id ? ` (troca com ${esc(ABILITY_BY_ID[occ].nome)})` : ''}</option>`;
      }).join('')}</select></label>` : '';
      body = `${cur ? `<h4>Nível atual</h4><div class="statrow">${stat(cur)}</div>` : '<p class="req">Talento passivo ainda não aprendido.</p>'}
        ${nxt ? `<h4>${lv === 0 ? 'Ao aprender' : 'Próximo nível'}</h4><div class="statrow next">${stat(nxt)}</div>
        ${NODE_FOR_POWER[a.id] ? `<p class="req">Evolui pela árvore de habilidades: <b>${esc(NODE_BY_ID[NODE_FOR_POWER[a.id]].nome)}</b>.</p>
        <button class="btn" data-tree="${NODE_FOR_POWER[a.id]}">${lv === 0 ? 'Aprender' : `Evoluir para nível ${lv + 1}`} na árvore (U)</button>` : ''}` : '<p class="max">Nível máximo</p>'}
        ${slotSel}`;
    }
    return `<div class="pd-head"><span class="pd-ico">${icon(a.icone, 40)}</span><div>
        <span class="mr-cat" style="--cat:${cat.cor}">${esc(cat.nome)} · ${a.passivo ? 'Passivo' : 'Ativo'}</span>
        <h3>${esc(a.nome)}</h3><small>${esc(a.subtitulo || '')}</small></div>
        <span class="pav big ${av.k}">${esc(av.txt)}</span></div>
      <div class="pd-meta"><span>Tecla <b>${esc(ab.keyLabel(a.id))}</b></span>${!a.passivo ? `<span>Energia <b>${ab.costOf(a.id)}${(a.niveis[0].dreno ? ' + ' + ab.p(a.id).dreno + '/s' : '')}</b></span><span>Recarga <b>${ab.p(a.id).recarga ? ab.p(a.id).recarga + 's' : 'nenhuma'}</b></span>` : ''}
        <span>Nível <b>${lv}/${max}</b></span></div>
      <div class="pips">${a.niveis.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>
      ${demoFor(a)}
      <p>${esc(a.descricao)}</p>
      ${a.animacao ? `<p class="anim">Animação: ${esc(a.animacao)}</p>` : ''}
      <p class="lim">Limitação: ${esc(a.limitacao)}</p>
      ${body}`;
  }

  // ---------- Atualização 7: Combinações de poderes ----------
  renderCombinations(el) {
    const g = this.game, ab = g.abilities, s = g.state, done = s.combinacoes || {};
    const adv = ab.tal('combos_adicionais');
    const card = (c) => {
      const falta = c.poderes.filter(id => !ab.unlocked(id)).map(id => ABILITY_BY_ID[id].nome);
      const travada = c.avancada && adv < 1;
      const ok = !falta.length && !travada;
      const n = done[c.id] || 0;
      return `<article class="combo-card comb ${ok ? 'ok' : 'lock'}">
        <header><b>${esc(c.nome)}</b><span class="tag">${n ? `Feita ${n}×` : ok ? 'Disponível' : 'Bloqueada'}</span></header>
        <div class="comb-pw">${c.poderes.map(id => `<span class="${ab.unlocked(id) ? 'on' : ''}">${icon(ABILITY_BY_ID[id].icone, 16)} ${esc(ABILITY_BY_ID[id].nome)}</span>`).join('<i>+</i>')}${c.tecnica ? `<i>+</i><span class="on">${esc(c.tecnica)}</span>` : ''}</div>
        <ol>${c.passos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
        <p class="comb-ef">${esc(c.efeito)}</p>
        ${!ok ? `<p class="req">${travada ? 'Combinação avançada: requer Combos adicionais (árvore C · Combate). ' : ''}${falta.length ? `Falta aprender: ${esc(falta.join(', '))} (árvore U).` : ''}</p>` : ''}
      </article>`;
    };
    const total = COMBINATIONS.length, feitas = COMBINATIONS.filter(c => done[c.id]).length;
    el.innerHTML = `<p class="lead">Combine poderes para criar efeitos que nenhum deles tem sozinho. Combinações feitas: <b>${feitas}/${total}</b>. A primeira vez de cada uma dá 15 XP.${adv >= 2 ? ' Combos adicionais 2: todas causam +30% de dano.' : ''}</p>
      <div class="combo-grid comb-grid">${COMBINATIONS.map(card).join('')}</div>
      <section class="combo-list"><h3>Combos e técnicas de combate (Atualização 4)</h3>
        <div class="combo-grid">${COMBOS.map(c => `<div class="combo-card"><b>${esc(c.nome)}</b><ol>${c.passos.map(p => `<li>${esc(p)}</li>`).join('')}</ol><small>${esc(c.bonus)}</small></div>`).join('')}</div></section>`;
  }

  // ---------- Atualização 7: aba Violeta (estatísticas, modificadores e personalização) ----------
  renderViolet(el) {
    const g = this.game, s = g.state, ev = g.evolution, ab = g.abilities, p = s.player;
    this.vtab ||= 'modificadores';
    const lockTxt = (c) => ev.meets(c) ? '' : ev.condText(c);
    const unlockedPowers = ABILITIES.filter(a => !a.passivo && ab.unlocked(a.id));
    const lockedPowers = ABILITIES.filter(a => !a.passivo && !ab.unlocked(a.id));
    const talents = ABILITIES.filter(a => a.passivo && ab.lvl(a.id) > 0);
    const nodes = Object.values(s.arvore || {}).filter(v => v > 0).length;
    const combos = Object.keys(s.combinacoes || {}).length;
    const stats = `<aside class="vstats"><h4>Violeta · Nível ${p.nivel}</h4><dl>
      <dt>XP</dt><dd>${p.xp}${xpForNext(p.nivel) !== Infinity ? ' / ' + xpForNext(p.nivel) : ''}</dd>
      <dt>Vida máxima</dt><dd>${p.vidaMax}</dd><dt>Energia máxima</dt><dd>${p.energiaMax}${s.melhoriasEnergia ? ` <small>(+${s.melhoriasEnergia} de desafios)</small>` : ''}</dd>
      <dt>Recuperação de energia</dt><dd>${((7 + p.nivel * 0.6) * (ab.tal('recuperacao_energia') >= 3 ? 1.3 : 1) * ev.extra('regen')).toFixed(1)}/s</dd>
      <dt>Pontos de habilidade</dt><dd>${p.pontos}</dd><dt>Nós da árvore</dt><dd>${nodes}/${SKILL_TREE.length}</dd>
      <dt>Poderes liberados</dt><dd>${unlockedPowers.length}/${unlockedPowers.length + lockedPowers.length}</dd><dt>Talentos passivos</dt><dd>${talents.length}</dd>
      <dt>Combinações descobertas</dt><dd>${combos}/${COMBINATIONS.length}</dd><dt>Desafios vencidos</dt><dd>${s.estatisticas.desafios}</dd>
      <dt>Modificadores</dt><dd>${s.modificadores.length}/${ev.slots()}</dd><dt>Inimigos neutralizados</dt><dd>${s.estatisticas.neutralizados}</dd></dl>
      <div class="vlinks"><button class="btn small ghost" data-go="progressao">Árvore (U)</button><button class="btn small ghost" data-go="habilidades">Poderes (K)</button><button class="btn small ghost" data-go="combinacoes">Combinações (O)</button></div>
      <h4>Poderes liberados</h4><p class="vpw">${unlockedPowers.map(a => `<span title="${esc(a.nome)}">${icon(a.icone, 18)}</span>`).join('')}</p>
      ${lockedPowers.length ? `<h4>Ainda bloqueados</h4><p class="vpw lock">${lockedPowers.map(a => `<span title="${esc(a.nome)}">${icon(a.icone, 18)}</span>`).join('')}</p>` : ''}
      </aside>`;
    let main = '';
    if (this.vtab === 'modificadores') {
      const eq = s.modificadores;
      const card = (m) => {
        const on = eq.includes(m.id), lk = lockTxt(m.cond);
        return `<article class="mod ${on ? 'on' : ''} ${lk ? 'lock' : ''}"><header><span class="mod-ico">${icon(m.icone, 22)}</span><b>${esc(m.nome)}</b>
          ${lk ? `<span class="tag">Bloqueado</span>` : `<button class="btn small ${on ? '' : 'ghost'}" data-mod="${m.id}">${on ? 'Equipado' : 'Equipar'}</button>`}</header>
          <p>${esc(m.desc)}</p><p class="contra">Em troca: ${esc(m.contra)}</p>${lk ? `<p class="req">${esc(lk)}</p>` : ''}</article>`;
      };
      main = `<p class="lead">Modificadores mudam como seus poderes funcionam. Equipados: <b>${eq.length}/${ev.slots()}</b> (mais espaços nos níveis 8 e 15). Cada um tem uma vantagem e um custo.</p>
        <div class="presets"><span>Predefinições:</span>${MODIFIER_PRESETS.map(pr => `<button class="chip" data-preset="${pr.id}">${esc(pr.nome)}</button>`).join('')}<button class="chip" data-preset="">Tirar todos</button></div>
        <div class="mod-grid">${MODIFIERS.map(card).join('')}</div>`;
    } else {
      const v = s.visual;
      const chipRow = (k, list, cur, sw) => list.map(it => {
        const lk = lockTxt(it.cond), on = Array.isArray(cur) ? cur.includes(it.id) : cur === it.id;
        return `<button class="look ${on ? 'on' : ''} ${lk ? 'lock' : ''}" data-look="${k}" data-val="${it.id}" ${lk ? 'disabled' : ''} title="${esc(lk || it.desc || it.nome)}">
          ${sw ? `<i class="sw" style="background:${sw(it) || 'linear-gradient(135deg,#5b3a8c,#23263a)'}"></i>` : ''}<span>${esc(it.nome)}</span>${lk ? `<small>${esc(lk)}</small>` : ''}</button>`;
      }).join('');
      const grupos = [...new Set(OUTFITS.map(o => o.grupo))];
      main = `<p class="lead">Só aparência: nada aqui muda atributos. As peças acompanham as animações sem deformar o modelo. Itens bloqueados mostram como liberar.</p>
        ${grupos.map(gr => `<h4 class="grp">Trajes · ${esc(gr)}</h4><div class="looks">${chipRow('traje', OUTFITS.filter(o => o.grupo === gr), v.traje, (o) => `linear-gradient(135deg,${o.v.jaqueta || o.v.colete || o.v.blusa},${o.v.calca})`)}</div>`).join('')}
        <h4 class="grp">Variação de cor da roupa</h4><div class="looks">${chipRow('tom', OUTFIT_TINTS, v.tom, (o) => o.cor)}</div>
        <h4 class="grp">Penteado</h4><div class="looks">${chipRow('cabelo', HAIRSTYLES, v.cabelo)}</div>
        <h4 class="grp">Cor do cabelo</h4><div class="looks">${chipRow('corCabelo', HAIR_COLORS, v.corCabelo, (o) => o.cor)}</div>
        <h4 class="grp">Acessórios</h4><div class="looks">${chipRow('acessorio', ACCESSORIES, v.acessorios)}</div>
        <h4 class="grp">Cor da energia</h4><div class="looks">${chipRow('energia', ENERGY_COLORS, v.energia, (o) => o.cor)}</div>`;
    }
    el.innerHTML = `<div class="chips"><button class="chip ${this.vtab === 'modificadores' ? 'on' : ''}" data-vtab="modificadores">Modificadores</button><button class="chip ${this.vtab === 'visual' ? 'on' : ''}" data-vtab="visual">Personalização visual</button></div>
      <div class="vgrid"><section>${main}</section>${stats}</div>`;
    el.querySelectorAll('[data-vtab]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); this.vtab = b.dataset.vtab; this.renderTab(); }));
    el.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { g.audio.play('ui'); this.openMenu(b.dataset.go); }));
    el.querySelectorAll('[data-mod]').forEach(b => b.addEventListener('click', () => { ev.toggleMod(b.dataset.mod); this.renderTab(); }));
    el.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { if (b.dataset.preset) ev.applyPreset(b.dataset.preset); else { s.modificadores = []; ev.invalidate(); g.audio.play('ui'); } this.renderTab(); }));
    el.querySelectorAll('[data-look]').forEach(b => b.addEventListener('click', () => { ev.setLook(b.dataset.look, b.dataset.val); this.renderTab(); }));
  }

  showRegion(r) {
    const info = $('region-info'); if (!info) return;
    info.innerHTML = `<h3 style="color:${r.cor}">${esc(r.nome)}</h3><small>${esc(r.tipo)}${r.capitulo ? ` · Capítulo ${r.capitulo}` : ' · Você está aqui'}</small>
      <p>${esc(r.descricao)}</p><ul>${r.atividades.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`;
  }
  mapClick(e) {
    if (this.mapMode !== 'cidade') return;
    const cv = e.currentTarget, rect = cv.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * 100, y = (e.clientY - rect.top) / rect.height * 100;
    const r = REGIONS.find(rr => x >= rr.mapa.x && x <= rr.mapa.x + rr.mapa.w && y >= rr.mapa.y && y <= rr.mapa.y + rr.mapa.h);
    if (r) this.showRegion(r);
  }

  // ---------- Mapas ----------
  drawWorld(ctx, W, H, cx, cz, scale, { labels = false } = {}) {
    const g = this.game, map = g.world.map;
    const X = (x) => W / 2 + (x - cx) * scale, Y = (z) => H / 2 + (z - cz) * scale;
    ctx.fillStyle = '#1d2a26'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#243a30'; ctx.fillRect(X(-92), Y(-92), 184 * scale, 184 * scale);
    if (g.centro) { ctx.fillStyle = '#34323f'; ctx.fillRect(X(96), Y(-41), 104 * scale, 82 * scale); } // Atualização 8: Centro
    if (g.parque) { ctx.fillStyle = '#2f5038'; ctx.fillRect(X(-52), Y(94), 104 * scale, 112 * scale); } // Atualização 9: Parque das Garças
    for (const s of map) if (s.tipo === 'lago') { ctx.fillStyle = '#3f7f9e'; ctx.beginPath(); ctx.ellipse(X(s.x), Y(s.z), s.rx * scale, s.rz * scale, 0, 0, 7); ctx.fill(); }
    for (const s of map) if (s.tipo === 'rua') { ctx.fillStyle = '#4a4560'; ctx.fillRect(X(s.x - s.w / 2), Y(s.z - s.d / 2), s.w * scale, s.d * scale); }
    for (const s of map) {
      if (s.tipo === 'praca') { ctx.fillStyle = '#6b5a8a'; ctx.beginPath(); ctx.arc(X(s.x), Y(s.z), s.r * scale, 0, 7); ctx.fill(); }
      if (s.tipo === 'arvore') { ctx.fillStyle = '#2f5a3e'; ctx.beginPath(); ctx.arc(X(s.x), Y(s.z), Math.max(1.2, s.r * scale), 0, 7); ctx.fill(); }
      if (s.tipo === 'torre') { ctx.fillStyle = '#9aa3b8'; ctx.beginPath(); ctx.arc(X(s.x), Y(s.z), s.r * scale, 0, 7); ctx.fill(); }
    }
    for (const s of map) if (s.w && s.tipo !== 'rua') {
      ctx.fillStyle = s.cor || '#888'; ctx.globalAlpha = 0.85;
      ctx.fillRect(X(s.x - s.w / 2), Y(s.z - s.d / 2), s.w * scale, s.d * scale); ctx.globalAlpha = 1;
    }
    if (labels) {
      ctx.font = '600 12px Outfit, system-ui, sans-serif'; ctx.textAlign = 'center';
      for (const s of map) if (s.nome) {
        const tx = X(s.x), ty = Y(s.z) + (s.r ? 4 : 4);
        ctx.lineWidth = 3; ctx.strokeStyle = '#120d1f'; ctx.strokeText(s.nome, tx, ty); ctx.fillStyle = '#f3ecff'; ctx.fillText(s.nome, tx, ty);
      }
    }
    // pessoas
    for (const n of g.npcs.story) {
      const obj = !!g.missions.dialogueFor(n.id) || n.offersMission();
      ctx.fillStyle = obj ? '#ffd23f' : '#e6e0f2';
      ctx.beginPath(); ctx.arc(X(n.pos.x), Y(n.pos.z), obj ? 4 : 2.6, 0, 7); ctx.fill();
    }
    for (const c of g.npcs.civilians) { ctx.fillStyle = c.fainted ? '#776' : '#ff9ecb'; ctx.beginPath(); ctx.arc(X(c.pos.x), Y(c.pos.z), 2.6, 0, 7); ctx.fill(); }
    for (const e of g.enemies.alive()) {
      if (e.pos.distanceTo(g.player.pos) > 35 && e.state !== 'combate') continue;
      ctx.fillStyle = e.state === 'combate' ? '#ff3d6e' : '#ff8aa5';
      ctx.beginPath(); ctx.arc(X(e.pos.x), Y(e.pos.z), 3, 0, 7); ctx.fill();
    }
    // missões disponíveis (cor da categoria) e alvos de outras missões ativas
    const ms = g.missions, tr = ms.tracked();
    const pin = (x, y, cor, big, txt = '!') => {
      ctx.fillStyle = cor; ctx.strokeStyle = '#120d1f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, big ? 7 : 5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#120d1f'; ctx.font = `800 ${big ? 10 : 8}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 0.5); ctx.textBaseline = 'alphabetic';
    };
    const focus = this.mapFocus && labels ? ms.get(this.mapFocus) : null;
    for (const m of ms.available()) if (m.local) {
      const x = X(m.local.x), y = Y(m.local.z);
      if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
      pin(x, y, CATEGORIES[m.tipo].cor, labels || focus === m);
      if (labels && focus === m) { ctx.strokeStyle = CATEGORIES[m.tipo].cor; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 14 + Math.sin(performance.now() / 200) * 3, 0, 7); ctx.stroke(); }
    }
    for (const m of ms.active()) if (m !== tr) for (const v of ms.targets(m).slice(0, 4)) {
      const x = X(v.x), y = Y(v.z); if (x < 0 || y < 0 || x > W || y > H) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = CATEGORIES[m.tipo].cor; ctx.globalAlpha = 0.8; ctx.fillRect(-3.5, -3.5, 7, 7); ctx.restore();
    }
    const of = g.events.offer;
    if (of) { const x = X(of.ctx.spot.x), y = Y(of.ctx.spot.z); ctx.strokeStyle = '#ff7a95'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(clamp(x, 8, W - 8), clamp(y, 8, H - 8), 6 + (performance.now() / 120 % 8), 0, 7); ctx.stroke(); pin(clamp(x, 8, W - 8), clamp(y, 8, H - 8), '#ff7a95', labels, '?'); }
    if (focus && ms.status(focus.id) === 'ativa') for (const v of ms.targets(focus)) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(v.x), Y(v.z), 12 + Math.sin(performance.now() / 200) * 3, 0, 7); ctx.stroke(); }
    // objetivo
    const t = g.missions.targetPos();
    if (t) {
      const ox = clamp(X(t.x), 8, W - 8), oy = clamp(Y(t.z), 8, H - 8);
      ctx.save(); ctx.translate(ox, oy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#2a1a00'; ctx.lineWidth = 2;
      ctx.fillRect(-5, -5, 10, 10); ctx.strokeRect(-5, -5, 10, 10); ctx.restore();
    }
    // jogadora
    const p = g.player.pos;
    ctx.save(); ctx.translate(X(p.x), Y(p.z)); ctx.rotate(-g.player.rot + Math.PI);
    ctx.fillStyle = '#d2b4ff'; ctx.strokeStyle = '#1a0f2e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  drawMinimap() {
    const cv = $('minimap'), ctx = this.mm;
    const W = cv.width, H = cv.height;
    const p = this.game.player.pos;
    this.drawWorld(ctx, W, H, p.x, p.z, 1.7);
    // cone da câmera
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-this.game.camRig.yaw + Math.PI);
    ctx.fillStyle = 'rgba(210,180,255,.12)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 60, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); ctx.fill(); ctx.restore();
  }

  drawBigMap() {
    const cv = $('bigmap'); if (!cv) return;
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = r.width, H = r.height;
    if (this.mapMode === 'bairro') {
      const scale = Math.min(W, H) / 196;
      this.drawWorld(ctx, W, H, 0, 0, scale, { labels: true });
    } else if (this.mapMode === 'parque') this.drawWorld(ctx, W, H, 0, 150, Math.min(W / 112, H / 118), { labels: true }); // Atualização 9
    else if (this.mapMode === 'centro') this.drawWorld(ctx, W, H, 147, 0, Math.min(W / 112, H / 88), { labels: true }); // Atualização 8
    else this.drawCity(ctx, W, H);
  }

  // Atualização 8: o Centro aparece no mapa quando o Capítulo 3 começa
  centroAberto() { const st = this.game.state; return st.regiao === 'centro' || !!st.missoes?.q1 || !!st.flags?.inicio_cap3; }
  // Atualização 9: escola, parque e base abrem com o Capítulo 2
  parqueAberto() { const st = this.game.state; return !!st.missoes?.r2 || st.regiao === 'parque'; }
  regiaoAberta(id) {
    const st = this.game.state;
    return { escola: !!st.flags?.escola_aberta, parque: this.parqueAberto(), base: !!st.flags?.base_ativa, centro: this.centroAberto() }[id] || false;
  }
  drawCity(ctx, W, H) {
    ctx.fillStyle = '#141024'; ctx.fillRect(0, 0, W, H);
    // rio e trilhos
    ctx.strokeStyle = '#25305a'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(0, H * 0.28); ctx.bezierCurveTo(W * 0.3, H * 0.2, W * 0.5, H * 0.35, W, H * 0.26); ctx.stroke();
    ctx.strokeStyle = '#3a3350'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(0, H * 0.9); ctx.lineTo(W, H * 0.62); ctx.stroke(); ctx.setLineDash([]);
    for (const rg of REGIONS) {
      const x = rg.mapa.x / 100 * W, y = rg.mapa.y / 100 * H, w = rg.mapa.w / 100 * W, h = rg.mapa.h / 100 * H;
      const aberta = rg.desbloqueada || this.regiaoAberta(rg.id); // Atualizações 8 e 9
      ctx.globalAlpha = aberta ? 0.9 : 0.35; ctx.fillStyle = rg.cor;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 8) : ctx.rect(x, y, w, h); ctx.fill();
      ctx.globalAlpha = 1;
      if (!aberta) {
        ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.strokeStyle = 'rgba(20,16,36,.55)'; ctx.lineWidth = 2;
        for (let i = -h; i < w; i += 9) { ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + h, y); ctx.stroke(); }
        ctx.restore();
      }
      ctx.fillStyle = aberta ? '#140d24' : '#f1eaff';
      ctx.font = '700 13px Outfit, system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(rg.nome, x + 8, y + 19);
      ctx.font = '500 11px Outfit, system-ui, sans-serif';
      ctx.fillText(rg.desbloqueada ? (this.game.player.pos.x > 95 || this.game.player.pos.z > 95 ? 'Aberta' : 'Você está aqui') : aberta ? `Capítulo ${rg.capitulo} · ${rg.capitulo === 3 ? 'aberto' : 'aberta'}` : `Capítulo ${rg.capitulo}`, x + 8, y + 34);
    }
    const v = REGIONS[0].mapa;
    const p = this.game.player.pos;
    let px = (v.x + (p.x + 92) / 184 * v.w) / 100 * W, py = (v.y + (p.z + 92) / 184 * v.h) / 100 * H;
    if (p.x > 95) { const cm = REGIONS.find(r => r.id === 'centro').mapa; px = (cm.x + (p.x - 96) / 104 * cm.w) / 100 * W; py = (cm.y + (p.z + 41) / 82 * cm.h) / 100 * H; } // Atualização 8
    if (p.z > 95) { const pm = REGIONS.find(r => r.id === (p.z > 170 ? 'base' : 'parque')).mapa; px = (pm.x + (p.x + 52) / 104 * pm.w) / 100 * W; py = (pm.y + (p.z > 170 ? (p.z - 170) / 36 : (p.z - 94) / 76) * pm.h) / 100 * H; } // Atualização 9
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b388ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, 9 + Math.sin(performance.now() / 300) * 2, 0, 7); ctx.stroke();
  }
}

function upgradeCost(a, lv) { return a.passivo ? lv + 1 : UPGRADE_COST[lv + 1]; }

function startHint(m, g) {
  if (m.inicio === 'local') return `Vá até o feixe de luz${m.local?.nome ? ' em ' + m.local.nome : ''} e aperte E, ou aceite aqui no diário.`;
  if (m.inicio === 'diario') return 'Aceite no diário (J) quando quiser.';
  if (m.inicio === 'dialogo' && m.oferecidaPor) return `Fale com ${CHARACTERS[m.oferecidaPor]?.nome ?? m.oferecidaPor} para começar (marcador ! sobre a cabeça).`;
  return '';
}

function fmtStat(k, v) {
  if (typeof v === 'boolean') return 'sim';
  if (k === 'arco') return Math.round(Math.acos(v) * 360 / Math.PI) + '°';
  if (k === 'reducaoDreno') return Math.round(v * 100) + '%';
  if (k === 'forca' && v < 3) return '×' + v; // Prisão Energética
  return v;
}

function statName(k) {
  return ({ custo: 'Custo', custoAtivar: 'Custo inicial', dreno: 'Dreno/s', dano: 'Dano', alcance: 'Alcance', recarga: 'Recarga (s)', arco: 'Cobertura', reflete: 'Reflete disparos',
    multCorrida: 'Dreno ao correr ×', raio: 'Raio', empurrao: 'Empurrão', largura: 'Largura', altura: 'Altura', duracao: 'Duração (s)', resistencia: 'Resistência',
    maximo: 'Máximo', tamanho: 'Tamanho', mantemInvisivel: 'Ataca sem revelar', velocidade: 'Velocidade', atraso: 'Atraso (s)', forca: 'Força do arremesso',
    distancia: 'Distância', reducaoDreno: 'Menos dreno', multAndar: 'Dreno andando ×', invisivel: 'Barulho invisível ×', visivel: 'Barulho visível ×', ganho: 'Energia/s parada',
    derrubar: 'Derrubada (s)', degraus: 'Degraus', alturaMax: 'Altura máx. (m)', visao: 'Visão inimiga ×', alerta: 'Alerta inimigo ×', mira: 'Erro na mira +', janela: 'Janela de combo (s)', atordoa: 'Atordoa (s)', cegueira: 'Ofusca (s)', cura: 'Cura/s', ritmo: 'Ritmo do tempo ×', quantidade: 'Quantidade', intervalo: 'Intervalo (s)' })[k] || k;
}

export { apply };
