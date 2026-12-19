// Atualização 4: combate avançado. Tudo o que é número de equilíbrio fica aqui.

// Níveis de dificuldade. Mudam velocidade, agressividade, janelas de reação e coordenação,
// não a vida dos inimigos (só um ajuste pequeno de dano).
export const DIFFICULTY = {
  facil: {
    nome: 'Fácil', desc: 'Inimigos mais lentos e menos agressivos, sinais de ataque mais longos e janelas de defesa maiores.',
    vel: 0.85, agress: 0.65, aviso: 1.45, atacantes: 1, atiradores: 1, dano: 0.75, intel: 0.45, janelaPerfeita: 0.3, esquivaChance: 0.25, cooldown: 1.35, xp: 0.85,
  },
  normal: {
    nome: 'Normal', desc: 'Comportamento equilibrado.',
    vel: 1, agress: 1, aviso: 1, atacantes: 2, atiradores: 2, dano: 1, intel: 1, janelaPerfeita: 0.22, esquivaChance: 0.5, cooldown: 1, xp: 1,
  },
  dificil: {
    nome: 'Difícil', desc: 'Inimigos estratégicos: cercam, alternam ataques e punem erros. Janelas de defesa menores.',
    vel: 1.08, agress: 1.35, aviso: 0.8, atacantes: 3, atiradores: 3, dano: 1.15, intel: 1.6, janelaPerfeita: 0.16, esquivaChance: 0.8, cooldown: 0.8, xp: 1.3,
  },
};

// Personalidades de combate (usadas pela IA em game/ai.js).
//   distancia: distância preferida da Violeta · flanco: vontade de ir pelas laterais/costas
//   bloqueia / esquiva: chance base · recua: fração da vida em que recua · oportunista: ataca quem está vulnerável
export const PERSONALITIES = {
  agressivo: { distancia: 1.6, flanco: 0.45, bloqueia: 0.1, esquiva: 0.25, recua: 0.15, oportunista: 1.2, paciencia: 0.6 },
  defensivo: { distancia: 2.2, flanco: 0.7, bloqueia: 0.65, esquiva: 0.35, recua: 0.3, oportunista: 1, paciencia: 1.2 },
  distancia: { distancia: 14, flanco: 0.3, bloqueia: 0, esquiva: 0.45, recua: 0.35, oportunista: 1.5, paciencia: 1 },
  tatico: { distancia: 8, flanco: 0.6, bloqueia: 0, esquiva: 0.3, recua: 0.3, oportunista: 1.3, paciencia: 1 },
  cacador: { distancia: 5, flanco: 0.8, bloqueia: 0, esquiva: 0.55, recua: 0.25, oportunista: 1.4, paciencia: 0.9 },
  implacavel: { distancia: 2.4, flanco: 0.2, bloqueia: 0, esquiva: 0, recua: 0, oportunista: 1, paciencia: 1.4 },
};

// Ataques dos inimigos. aviso = tempo de sinal antes do golpe (multiplicado pela dificuldade).
//   bloqueavel: o Escudo segura · area: pega por trás do escudo · impacto: quanto desgasta a estabilidade do escudo
//   perigo: 'normal' | 'pesado' (laranja, quebra escudo) | 'imbloqueavel' (vermelho, só esquiva)
export const ENEMY_ATTACKS = {
  bastao: { nome: 'Golpe de bastão', tipo: 'corpo', dano: 13, alcance: 1.9, aviso: 0.45, recupera: 0.5, bloqueavel: true, impacto: 18, perigo: 'normal' },
  investidaEscudo: { nome: 'Investida com escudo', tipo: 'investida', dano: 15, alcance: 6, aviso: 0.6, recupera: 0.8, bloqueavel: true, impacto: 30, perigo: 'pesado', velocidade: 15 },
  rajada: { nome: 'Rajada', tipo: 'disparo', dano: 8, alcance: 26, aviso: 0.55, recupera: 0.6, bloqueavel: true, impacto: 10, perigo: 'normal', tiros: 3, velocidadeProjetil: 22 },
  tiroCarregado: { nome: 'Tiro carregado', tipo: 'disparo', dano: 22, alcance: 30, aviso: 1.1, recupera: 1, bloqueavel: true, impacto: 45, perigo: 'pesado', tiros: 1, velocidadeProjetil: 34 },
  armadilhaLenta: { nome: 'Campo de lentidão', tipo: 'armadilha', modo: 'lentidao', dano: 0, alcance: 14, aviso: 0.7, recupera: 0.8, bloqueavel: false, impacto: 0, perigo: 'normal' },
  grade: { nome: 'Grade de contenção', tipo: 'armadilha', modo: 'grade', dano: 0, alcance: 16, aviso: 0.8, recupera: 1, bloqueavel: false, impacto: 0, perigo: 'normal' },
  mina: { nome: 'Mina de choque', tipo: 'armadilha', modo: 'mina', dano: 16, alcance: 12, aviso: 0.5, recupera: 0.7, bloqueavel: false, impacto: 0, perigo: 'normal' },
  garra: { nome: 'Garras', tipo: 'corpo', dano: 11, alcance: 1.8, aviso: 0.35, recupera: 0.35, bloqueavel: true, impacto: 14, perigo: 'normal' },
  granadaSonica: { nome: 'Granada sônica', tipo: 'area', dano: 18, alcance: 18, raio: 3.4, aviso: 1.1, recupera: 0.9, bloqueavel: false, impacto: 0, perigo: 'imbloqueavel' },
  martelada: { nome: 'Martelada', tipo: 'corpo', dano: 26, alcance: 2.6, aviso: 0.9, recupera: 1.1, bloqueavel: true, impacto: 75, perigo: 'pesado' },
  pisao: { nome: 'Pisão sísmico', tipo: 'onda', dano: 22, alcance: 4, raio: 6.5, aviso: 1.1, recupera: 1.2, bloqueavel: false, impacto: 0, perigo: 'imbloqueavel' },
  carga: { nome: 'Carga', tipo: 'investida', dano: 30, alcance: 14, aviso: 1, recupera: 1.4, bloqueavel: false, impacto: 0, perigo: 'imbloqueavel', velocidade: 17 },
};

// Os cinco arquétipos novos. Os tipos antigos (sentinela, agente, ladrão) ficam em data/enemies.js.
export const NEW_ENEMY_TYPES = {
  soldado: {
    nome: 'Soldado de Combate', voa: false, vida: 85, velocidade: 3.2, velocidadePerseguir: 5.4, visao: 17, cone: 0.4, altura: 0, raio: 0.45, xp: 50,
    modelo: 'soldado', ia: 'defensivo', cor: '#ff6b8b', poise: 0.2,
    ataques: ['bastao', 'bastao', 'investidaEscudo'], escudoFrontal: true,
    ataque: { tipo: 'corpo', dano: 13, intervalo: 1.3, alcance: 1.9 },
    descricao: 'Bastão de choque e escudo de choque. Bloqueia golpes de frente, esquiva e tenta cercar quando está acompanhado.',
  },
  atirador: {
    nome: 'Atirador', voa: false, vida: 55, velocidade: 3.6, velocidadePerseguir: 4.8, visao: 26, cone: 0.25, altura: 0, raio: 0.42, xp: 50,
    modelo: 'atirador', ia: 'distancia', cor: '#ff7ad9', poise: 0,
    ataques: ['rajada', 'rajada', 'tiroCarregado'], procuraAltura: true,
    ataque: { tipo: 'disparo', dano: 8, intervalo: 2, alcance: 26, velocidadeProjetil: 22 },
    descricao: 'Mantém distância, procura lugares altos ou protegidos e atira quando você está ocupada com outros.',
  },
  contencao: {
    nome: 'Especialista em Contenção', voa: false, vida: 70, velocidade: 3.1, velocidadePerseguir: 4.4, visao: 18, cone: 0.35, altura: 0, raio: 0.45, xp: 55,
    modelo: 'contencao', ia: 'tatico', cor: '#ffd23f', poise: 0.1,
    ataques: ['armadilhaLenta', 'grade', 'mina'],
    ataque: { tipo: 'disparo', dano: 0, intervalo: 2.6, alcance: 16, velocidadeProjetil: 0 },
    descricao: 'Lança campos de lentidão, minas e grades de luz para fechar as rotas de fuga.',
  },
  cacador: {
    nome: 'Caçador', voa: false, vida: 75, velocidade: 3.8, velocidadePerseguir: 6, visao: 16, cone: 0.35, altura: 0, raio: 0.43, xp: 60,
    modelo: 'cacador', ia: 'cacador', cor: '#ff9a3c', poise: 0.15,
    ataques: ['garra', 'garra', 'granadaSonica'], rastreia: true,
    ataque: { tipo: 'corpo', dano: 11, intervalo: 1, alcance: 1.8 },
    descricao: 'Não vê através da invisibilidade, mas segue rastros, sons e perturbações no ar. Lança granadas sônicas onde suspeita que você está.',
  },
  pesado: {
    nome: 'Unidade Pesada', voa: false, vida: 240, velocidade: 2.2, velocidadePerseguir: 3.2, visao: 15, cone: 0.4, altura: 0, raio: 0.75, xp: 110,
    modelo: 'pesado', ia: 'implacavel', cor: '#ff8a4c', poise: 0.85, resiste: { empurrao: 0.35, atordoar: 0.4 },
    ataques: ['martelada', 'pisao', 'carga'],
    ataque: { tipo: 'corpo', dano: 26, intervalo: 2.2, alcance: 2.6 },
    descricao: 'Muita vida e armadura. Golpes lentos que racham o Escudo, pisão em área e uma carga que exige esquiva precisa.',
  },
};

// Personalidades e ataques dos tipos antigos (eles mantêm vida, visão e modelo de antes).
export const LEGACY_AI = {
  agente: { ia: 'agressivo', ataques: ['bastao'], cor: '#4ff7e6', poise: 0.1 },
  sentinela: { ia: 'distancia', ataques: ['rajada'], cor: '#4ff7e6', poise: 0 },
};

// Chefe: Unidade Experimental VX-9 "Ressonância".
export const BOSSES = {
  vx9: {
    nome: 'VX-9 · Ressonância', titulo: 'Unidade experimental de combate do Véu',
    vida: 900, raio: 1.1, velocidade: 4.2, xp: 600, moedas: 60,
    resistencias: { disparo: 0.55, pulso: 0.8, reflexao: 0.7, impulso: 0.5 },
    vulneravel: { contra: 2, finalizacao: 1, sobrecarga: 1.6 },
    imune: ['prisao', 'arremesso'],
    fases: [
      { ate: 0.66, nome: 'Fase 1 · Calibragem', ataques: ['laminas', 'disparoRessonante', 'investida'], vel: 1, pausa: 1.1 },
      { ate: 0.33, nome: 'Fase 2 · Ressonância', ataques: ['laminas', 'disparoRessonante', 'investida', 'impactoSismico', 'pulsoDisruptor', 'rajadaLeque'], vel: 1.15, pausa: 0.85 },
      { ate: 0, nome: 'Fase 3 · Sobrecarga', ataques: ['laminas', 'investida', 'impactoSismico', 'pulsoDisruptor', 'rajadaLeque', 'tempestade'], vel: 1.3, pausa: 0.6 },
    ],
    ataques: {
      laminas: { nome: 'Lâminas gêmeas', aviso: 0.45, dano: 14, golpes: 2, alcance: 2.6, bloqueavel: true, impacto: 22, perigo: 'normal' },
      disparoRessonante: { nome: 'Disparo ressonante', aviso: 0.7, dano: 11, tiros: 4, bloqueavel: true, impacto: 12, perigo: 'normal' },
      rajadaLeque: { nome: 'Leque de ressonância', aviso: 0.8, dano: 10, tiros: 7, bloqueavel: true, impacto: 12, perigo: 'normal' },
      investida: { nome: 'Investida', aviso: 0.85, dano: 24, alcance: 18, bloqueavel: false, perigo: 'imbloqueavel', velocidade: 24 },
      impactoSismico: { nome: 'Impacto sísmico', aviso: 1.15, dano: 28, raio: 7, bloqueavel: false, perigo: 'imbloqueavel' },
      pulsoDisruptor: { nome: 'Pulso disruptor', aviso: 1.3, dano: 6, raio: 12, bloqueavel: false, perigo: 'pesado', enfraquece: 7 },
      tempestade: { nome: 'Tempestade de Ressonância', aviso: 1.4, dano: 18, bloqueavel: false, perigo: 'imbloqueavel' },
    },
  },
};

// Combos de poderes (aparecem no menu Poderes e no HUD quando acontecem).
export const COMBOS = [
  { id: 'impacto_invisivel', nome: 'Impacto invisível', passos: ['Fique invisível (1)', 'Chegue perto de um inimigo', 'Aperte F: a invisibilidade cai e um golpe de campo de força acerta em cheio'], bonus: 'Dano ×2,5, crítico e derruba' },
  { id: 'prisao_energetica', nome: 'Prisão energética', passos: ['Prenda um inimigo na Esfera-Prisão (4)', 'Acerte a esfera com o Campo de Força, a Explosão ou o Pulso'], bonus: 'A esfera explode e atinge quem estiver perto' },
  { id: 'contra_defensivo', nome: 'Contra-ataque defensivo', passos: ['Levante o Escudo (Q) bem na hora do golpe', 'Bloqueio perfeito: o impacto vira uma onda de repulsão', 'Aperte F logo em seguida para contra-atacar'], bonus: 'Empurra todos em volta e abre contra-ataque' },
  { id: 'investida_aerea', nome: 'Investida aérea', passos: ['Pule ou use o Salto Protegido (X)', 'No ar, aperte X (ou F perto de um inimigo abaixo)', 'Violeta mergulha e o impacto causa dano em área'], bonus: 'Dano em área e atordoa' },
  { id: 'infiltracao', nome: 'Infiltração', passos: ['Fique invisível', 'Chegue perto de dois ou mais inimigos', 'Aperte F: sequência de golpes rápidos entre todos eles'], bonus: 'Até 5 golpes encadeados' },
  { id: 'contragolpe', nome: 'Contragolpe', passos: ['Esquive (B) de um ataque', 'Ataque em até 0,7 s'], bonus: 'Dano ×1,6 e atordoa' },
  { id: 'cometa', nome: 'Cometa', passos: ['Use o Impulso (V)', 'Logo ao parar, solte o Campo de Força'], bonus: 'Onda maior e mais forte para a frente' },
  { id: 'muralha', nome: 'Muralha esmagadora', passos: ['Crie uma Barreira (3)', 'Arremesse (8) um inimigo contra ela'], bonus: 'Dano ×2 e derruba' },
];
export const COMBO_BY_ID = Object.fromEntries(COMBOS.map(c => [c.id, c]));

// Finalizações cinematográficas. Exigem a barra de Sincronia cheia e um inimigo enfraquecido.
export const FINISHERS = {
  orbital: { nome: 'Arremesso orbital', desc: 'Envolve o inimigo num campo de força e o arremessa para longe.' },
  compressao: { nome: 'Compressão', desc: 'Fecha uma barreira em volta do adversário e a comprime até neutralizá-lo.' },
  onda: { nome: 'Onda derrubadora', desc: 'Uma onda de energia derruba todos os inimigos próximos.' },
  sombra: { nome: 'Sombra relâmpago', desc: 'Sequência de golpes rápidos usando a invisibilidade.' },
  queda: { nome: 'Queda gravitacional', desc: 'Um campo de força lança o adversário contra o chão.' },
  colapso: { nome: 'Colapso estelar', desc: 'Uma gaiola de energia comprime o adversário e explode em estrela, atingindo quem estiver perto. (Árvore C · Finalizações adicionais)' },
};

export const SYNC = { max: 100, finisherHp: 0.3, finisherHpAtordoado: 0.45, ganho: { combo: 25, perfeito: 22, esquivaPerfeita: 15, golpe: 1.5, critico: 4 }, perdaDano: 8 };

// Esquiva e escudo.
export const DODGE = { duracao: 0.36, distancia: 5.6, invuln: 0.26, folego: 22, recarga: 0.42, janelaPerfeita: 0.18, janelaCombo: 0.7 };
export const SHIELD = { estabilidade: 100, regen: 22, atrasoRegen: 1.1, sobrecarga: 0.3, quebraRecarga: 3.2, atordoaQuebra: 0.7, custoBloqueio: 2, multConsecutivo: 0.45, janelaConsecutivo: 1.6, janelaContra: 1.1, reembolsoPerfeito: 6 };
