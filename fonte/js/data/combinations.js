// Atualização 7: combinações de poderes. Cada combinação gera um efeito diferente dos poderes isolados.
// poderes: o que precisa estar desbloqueado · avancada: exige "Combos adicionais" (árvore C · Combate)
// A lógica fica em game/powers.js (procure por "combinacao").
export const COMBINATIONS = [
  {
    id: 'estilhaco_prismatico', nome: 'Estilhaço prismático', poderes: ['prisao_energetica', 'projecao'],
    passos: ['Prenda um inimigo na Prisão Energética', 'Acerte a gaiola com a Projeção Energética'],
    efeito: 'A gaiola se parte em até 5 estilhaços que voam sozinhos até os inimigos próximos. O preso leva o dobro de dano e cai.',
  },
  {
    id: 'relampago_fantasma', nome: 'Relâmpago fantasma', poderes: ['investida'], tecnica: 'Esquiva (B)',
    passos: ['Esquive (B)', 'Use a Investida Energética durante a esquiva ou logo depois'],
    efeito: 'A investida vira um raio que atravessa todos os inimigos no caminho, sem gastar energia, com 1,5× de alcance e imunidade.',
  },
  {
    id: 'bote_sombrio', nome: 'Bote sombrio', poderes: ['investida'], tecnica: 'Invisibilidade',
    passos: ['Fique invisível por meio segundo', 'Use Investida, Projeção ou Prisão Energética'],
    efeito: 'Ataque surpresa: dano ×2, crítico, o alvo não chama ajuda e você continua invisível por mais 1 s.',
  },
  {
    id: 'supernova', nome: 'Supernova defensiva', poderes: ['escudo_expansivo', 'repulsao'],
    passos: ['Ative o Escudo Expansivo', 'Absorva alguns golpes', 'Solte o Pulso de Repulsão'],
    efeito: 'O escudo descarrega o que absorveu: onda com o dobro do raio, dano que cresce com o dano absorvido, atordoa 2,5 s e restaura a resistência do escudo.',
  },
  {
    id: 'trampolim', nome: 'Trampolim de energia', poderes: ['plataforma_energetica'], tecnica: 'Impulso aéreo (V no ar)',
    passos: ['Suba numa Plataforma Energética', 'Pule dela', 'Use o Impulso (V) ainda no ar'],
    efeito: 'O degrau vira uma mola: o impulso lança você para cima e para a frente, devolve a Flutuação e empurra inimigos embaixo.',
  },
  {
    id: 'retribuicao', nome: 'Retribuição energética', poderes: ['projecao'], tecnica: 'Bloqueio perfeito (Q)',
    passos: ['Levante o Escudo bem na hora do golpe (bloqueio perfeito)', 'Use a Projeção ou a Investida dentro da janela de contra-ataque'],
    efeito: 'Contra-ataque energético dourado: a onda atravessa tudo em linha com 2,5× de dano e derruba; a investida vira golpe dourado com 2,5×.',
  },
  {
    id: 'catapulta_prisao', nome: 'Catapulta de prisão', poderes: ['prisao_energetica', 'repulsao'], avancada: true,
    passos: ['Prenda um inimigo na Prisão Energética', 'Fique perto e solte o Pulso de Repulsão'],
    efeito: 'A gaiola é lançada como um projétil e atropela os inimigos no caminho (dano 35 em cada).',
  },
  {
    id: 'eco_luz', nome: 'Eco de luz', poderes: ['distorcao', 'projecao'], avancada: true,
    passos: ['Ative a Distorção Visual', 'Dispare a Projeção Energética'],
    efeito: 'A projeção se divide em três ondas em leque e a Distorção não é desligada.',
  },
];
export const COMBINATION_BY_ID = Object.fromEntries(COMBINATIONS.map(c => [c.id, c]));
