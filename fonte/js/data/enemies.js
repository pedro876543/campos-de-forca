// Tipos de inimigo. Grupos de spawn ficam nas missões (data/missions.js).
export const ENEMY_TYPES = {
  sentinela: {
    nome: 'Sentinela', voa: true, vida: 40, velocidade: 4.2, visao: 22, cone: 0.2,
    altura: 3.2, raio: 0.7, xp: 25,
    ataque: { tipo: 'disparo', dano: 9, intervalo: 1.7, alcance: 22, velocidadeProjetil: 17 },
    descricao: 'Drone de vigilância do Véu. Dispara pulsos de luz fria.',
  },
  agente: {
    nome: 'Agente do Véu', voa: false, vida: 70, velocidade: 3.2, velocidadePerseguir: 5.6,
    visao: 15, cone: 0.45, altura: 0, raio: 0.45, xp: 40,
    ataque: { tipo: 'corpo', dano: 13, intervalo: 1.2, alcance: 1.7 },
    descricao: 'Usa capacete com visor ciano e um bastão de choque.',
  },
  ladrao: {
    nome: 'Ladrão', voa: false, vida: 30, velocidade: 5.4, visao: 0, cone: 1, altura: 0, raio: 0.42, xp: 30, foge: true,
    visual: { pele: '#b88560', cabelo: '#222', estiloCabelo: 'curto', blusa: '#4a4f5c', capuz: true, calca: '#2a2a35', tenis: '#ddd', altura: 1.0 },
    descricao: 'Pequeno criminoso. Foge em vez de lutar.',
  },
};

// Atualização 4: cinco arquétipos novos, personalidades de IA para os tipos antigos e o chefe VX-9.
import { NEW_ENEMY_TYPES, LEGACY_AI, BOSSES } from './combat.js';
Object.assign(ENEMY_TYPES, NEW_ENEMY_TYPES);
for (const [k, v] of Object.entries(LEGACY_AI)) Object.assign(ENEMY_TYPES[k], v);
ENEMY_TYPES.vx9 = {
  nome: BOSSES.vx9.nome, voa: false, vida: BOSSES.vx9.vida, velocidade: BOSSES.vx9.velocidade, velocidadePerseguir: BOSSES.vx9.velocidade,
  visao: 60, cone: -1, altura: 0, raio: BOSSES.vx9.raio, xp: BOSSES.vx9.xp, modelo: 'boss', ia: 'implacavel', chefe: 'vx9', cor: '#4ff7e6', poise: 1,
  ataques: [], ataque: { tipo: 'corpo', dano: 14, intervalo: 1, alcance: 2.6 },
  descricao: BOSSES.vx9.titulo,
};
