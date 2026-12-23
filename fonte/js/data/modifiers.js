// Atualização 7: modificadores de poderes. Cada um tem vantagem e custo, e só cabem alguns ao mesmo tempo.
// mult: multiplica parâmetros dos poderes (data/abilities.js) · extra: efeitos lidos em game/evolution.js
export const MODIFIERS = [
  { id: 'eficiencia', nome: 'Eficiência energética', icone: 'fluxo', desc: 'Todos os poderes custam 15% menos energia.', contra: 'Dano -8%.',
    mult: { custo: 0.85, custoAtivar: 0.85, dreno: 0.85, dano: 0.92 } },
  { id: 'resistencia', nome: 'Resistência', icone: 'reforco', desc: 'Barreiras, escudos e prisões +30% de resistência e força.', contra: 'Recargas +10%.',
    mult: { resistencia: 1.3, forca: 1.3, recarga: 1.1 }, extra: { estabilidade: 1.25 } },
  { id: 'recuperacao', nome: 'Recuperação', icone: 'recompor', desc: 'Energia volta 35% mais rápido.', contra: 'Poderes duram 15% menos.',
    mult: { duracao: 0.85 }, extra: { regen: 1.35 } },
  { id: 'mobilidade', nome: 'Mobilidade', icone: 'corrida', desc: 'Corrida +10%, pulo +8%, Impulso e Investida alcançam 20% mais longe.', contra: 'Dano -5%.', cond: { nivel: 3 },
    mult: { distancia: 1.2, dano: 0.95 }, extra: { corrida: 1.1, pulo: 1.08, investida: 1.2 } },
  { id: 'alcance', nome: 'Alcance', icone: 'projecao', desc: 'Alcance dos poderes +25% e raios +12%.', contra: 'Recargas +10%.', cond: { nivel: 4 },
    mult: { alcance: 1.25, raio: 1.12, recarga: 1.1 } },
  { id: 'duracao', nome: 'Duração', icone: 'reserva', desc: 'Barreiras, cúpulas, prisões e plataformas duram 30% mais.', contra: 'Manter poderes ligados drena 10% mais.', cond: { nivel: 5 },
    mult: { duracao: 1.3, maximo: 1.2, dreno: 1.1 } },
  { id: 'furtividade', nome: 'Sombra', icone: 'deteccao', desc: 'Inimigos te percebem 20% mais tarde e a invisibilidade drena 15% menos.', contra: 'Dano -10%.', cond: { desafio: 'h3' },
    mult: { dano: 0.9 }, extra: { deteccao: 0.8, drenoInvis: 0.85 } },
  { id: 'agressivo', nome: 'Agressivo', icone: 'armadura', desc: 'Dano de todos os poderes +15%.', contra: 'Custos +12%.', cond: { nivel: 7 },
    mult: { dano: 1.15, custo: 1.12, custoAtivar: 1.12 } },
  { id: 'sinergia', nome: 'Sinergia', icone: 'combinacao', desc: 'Combinações +20% de dano e enchem mais a Sincronia.', contra: 'Poderes isolados -5% de dano.', cond: { combinacoes: 2 },
    mult: { dano: 0.95 }, extra: { combinacao: 1.2 } },
];
export const MODIFIER_BY_ID = Object.fromEntries(MODIFIERS.map(m => [m.id, m]));
// Quantos cabem ao mesmo tempo, por nível da Violeta
export const modifierSlots = (nivel) => nivel >= 15 ? 4 : nivel >= 8 ? 3 : 2;
export const MODIFIER_PRESETS = [
  { id: 'defesa', nome: 'Defesa', mods: ['resistencia', 'recuperacao', 'duracao'] },
  { id: 'infiltracao', nome: 'Infiltração', mods: ['furtividade', 'eficiencia', 'mobilidade'] },
  { id: 'agressivo', nome: 'Combate agressivo', mods: ['agressivo', 'alcance', 'sinergia'] },
];
