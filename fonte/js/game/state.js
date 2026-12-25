import { storage } from '../core/util.js';
import { ABILITIES, XP_TABLE, DEFAULT_LOADOUT, DEFAULT_LOADOUT_ALT } from '../data/abilities.js';
import { MISSIONS } from '../data/missions.js';
import { AFFINITY_LABELS } from '../data/characters.js';

export const SAVE_KEY = 'entre-sombras-save-v1';
export const SAVE_VERSION = 7;

export function newState() {
  return {
    versao: SAVE_VERSION,
    player: { x: -26, y: 0, z: -8, rot: Math.PI, vida: 100, vidaMax: 100, energia: 100, energiaMax: 100, xp: 0, nivel: 1, pontos: 0, moedas: 20 },
    habilidades: Object.fromEntries(ABILITIES.map(a => [a.id, a.passivo ? 0 : 1])),
    loadout: [...DEFAULT_LOADOUT],
    loadoutAlt: [...DEFAULT_LOADOUT_ALT], barraAlt: false, // Atualização 7: segunda barra (Y)
    combinacoes: {}, // Atualização 7: quantas vezes cada combinação de poderes foi feita
    modificadores: [], visual: null, melhoriasEnergia: 0, // Atualização 7: modificadores equipados, aparência e melhorias permanentes
    arvore: {}, segredos: [], fragmentos: [], areas: [],
    inventario: { caderno: 1, barra_turbo: 1, curativo: 1 },
    missoes: {},
    flags: {},
    afinidade: { helena: 55, caio: 60, ilda: 35, nestor: 30, bia: 20, lara: 10, nina: 25, otavio: 10 }, // Atualização 8: Lara · Atualização 9: Nina e Otávio
    ecos: [],
    tempo: 'dia',
    desbloqueados: ABILITIES.filter(a => a.desbloqueio === 'inicial').map(a => a.id),
    rastreada: null,
    historicoEventos: [],
    regiao: 'vila',
    estatisticas: { neutralizados: 0, civisSalvos: 0, tempoJogo: 0, alarmes: 0, eventos: 0, desafios: 0 },
    salvoEm: null,
  };
}

export function affinityLabel(v) {
  let label = AFFINITY_LABELS[0][1];
  for (const [min, l] of AFFINITY_LABELS) if (v >= min) label = l;
  return label;
}

export function xpForNext(level) { if (level >= XP_TABLE.length - 1) return Infinity; return XP_TABLE[level + 1]; }

export const Save = {
  exists() { return !!storage.get(SAVE_KEY); },
  read() {
    const s = storage.get(SAVE_KEY);
    if (!s || !s.versao || s.versao > SAVE_VERSION) return null;
    return migrate(s);
  },
  write(state) { state.salvoEm = new Date().toISOString(); return storage.set(SAVE_KEY, state); },
  clear() { storage.del(SAVE_KEY); },
};

// Garante que saves antigos ganhem campos novos quando o jogo crescer.
function migrate(s) {
  const base = newState();
  if (s.versao < 2) {
    // Saves da versão 1 já viveram a história até "Luzes Apagadas": libera tudo que veio antes dela.
    s.desbloqueados = ABILITIES.filter(a => a.desbloqueio !== 'arvore').map(a => a.id);
    s.missoes = s.missoes || {};
    for (const id of ['p1', 'p2', 'p3', 'p4']) if (!s.missoes[id]) s.missoes[id] = { estado: 'concluida', obj: MISSIONS.find(m => m.id === id).objetivos.length };
    s.versao = 2;
  }
  // eventos dinâmicos em andamento não são salvos
  for (const id of Object.keys(s.missoes || {})) if (id.startsWith('ev_')) delete s.missoes[id];
  for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
  for (const a of ABILITIES) if (s.habilidades[a.id] === undefined) s.habilidades[a.id] = a.passivo ? 0 : 1;
  // Atualização 9: antes do Capítulo 2, o Capítulo 3 abria logo depois de Operação Noturna. Quem já tinha esse acesso continua com ele.
  if (s.versao < 7 && s.missoes?.p5?.estado === 'concluida') s.flags.cap3_livre = true;
  if (!Array.isArray(s.loadout)) s.loadout = [...DEFAULT_LOADOUT];
  if (!Array.isArray(s.loadoutAlt)) s.loadoutAlt = [...DEFAULT_LOADOUT_ALT];
  s.versao = SAVE_VERSION;
  s.player = { ...base.player, ...s.player };
  s.player.nivel = Math.min(s.player.nivel, XP_TABLE.length - 1);
  s.estatisticas = { ...base.estatisticas, ...s.estatisticas };
  s.afinidade ||= {}; if (s.afinidade.lara === undefined) s.afinidade.lara = 10; // Atualização 8
  for (const id of ['nina', 'otavio']) if (s.afinidade[id] === undefined) s.afinidade[id] = base.afinidade[id]; // Atualização 9
  return s;
}
