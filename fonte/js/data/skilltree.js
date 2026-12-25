// Árvore de habilidades: 4 categorias independentes com 5 habilidades cada.
// Cada habilidade tem níveis de aprimoramento. Um nível pode:
//  - subir o nível de poderes existentes (poderes: { idDoPoder: nível })  -> reaproveita data/abilities.js
//  - ligar um talento novo (lido em jogo por game.progress.talent(id))
// requer: [[idDaHabilidade, nívelMínimo]] · poder: poder que precisa estar desbloqueado pela história.

// Atualização 7: as quatro categorias pedidas (A a D). Os ids continuam os mesmos para os saves antigos.
export const TREE_CATEGORIES = [
  { id: 'defesa', letra: 'A', nome: 'Controle de energia', cor: '#7ee0c3', estilo: 'Guardiã', descricao: 'Campos de força mais resistentes, baratos e versáteis: barreiras maiores e direcionais, proteção contra área, defesa de civis e um campo em volta do corpo.' },
  { id: 'furtividade', letra: 'B', nome: 'Invisibilidade', cor: '#b388ff', estilo: 'Sombra', descricao: 'Sumir por mais tempo, gastando menos, sem barulho, com ataques surpresa e invisibilidade parcial.' },
  { id: 'ataque', letra: 'C', nome: 'Combate', cor: '#ff7a95', estilo: 'Combatente', descricao: 'Ataques energéticos, combos, contra-ataques, esquivas especiais, ataques aéreos, finalizações e golpes em vários inimigos.' },
  { id: 'mobilidade', letra: 'D', nome: 'Mobilidade', cor: '#6fc3ff', estilo: 'Acrobata', descricao: 'Impulsos, saltos, quedas amortecidas, corrida, plataformas de energia e controle no ar.' },
];

export const SKILL_TREE = [
  // ===================== DEFESA =====================
  {
    id: 'escudo_reforcado', cat: 'defesa', tier: 1, nome: 'Escudo reforçado', icone: 'escudo',
    descricao: 'O Escudo Protetor fica maior, gasta menos energia e cobre um ângulo mais largo.',
    niveis: [
      { custo: 1, nivelReq: 2, poderes: { escudo: 2 }, efeito: 'Escudo nível 2: dreno 9→7/s, cobre mais dos lados, visual maior.' },
      { custo: 2, nivelReq: 4, poderes: { escudo: 3 }, efeito: 'Escudo nível 3: dreno 5/s, quase 180° e devolve disparos bloqueados.' },
    ],
  },
  {
    id: 'cupula_ampliada', cat: 'defesa', tier: 2, nome: 'Cúpula ampliada', icone: 'grupo', poder: 'grupo', requer: [['escudo_reforcado', 1]],
    descricao: 'A Proteção de Grupo cresce, dura mais e recarrega mais rápido.',
    niveis: [
      { custo: 1, nivelReq: 4, poderes: { grupo: 2 }, efeito: 'Raio 6→7,5 m, dura 11 s, recarga 8 s.' },
      { custo: 2, nivelReq: 7, poderes: { grupo: 3 }, efeito: 'Raio 9 m, dura 14 s, recarga 6 s. Ganha uma segunda camada.' },
    ],
  },
  {
    id: 'reflexao_projeteis', cat: 'defesa', tier: 2, nome: 'Reflexão de projéteis', icone: 'reflexao', poder: 'reflexao', requer: [['escudo_reforcado', 1]],
    descricao: 'A bolha de Reflexão dura mais e volta mais rápido.',
    niveis: [
      { custo: 2, nivelReq: 5, poderes: { reflexao: 2 }, efeito: 'Dura 4 s, recarga 8 s.' },
      { custo: 2, nivelReq: 8, poderes: { reflexao: 3 }, efeito: 'Dura 5,5 s, recarga 6 s, bolha mais detalhada.' },
    ],
  },
  {
    id: 'protecao_aliados', cat: 'defesa', tier: 3, nome: 'Proteção de aliados', icone: 'aliados', poder: 'barreira', requer: [['cupula_ampliada', 1]],
    descricao: 'Barreiras mais largas e resistentes. A cúpula passa a curar quem está dentro dela.',
    niveis: [
      { custo: 2, nivelReq: 6, poderes: { barreira: 2 }, talento: true, efeito: 'Barreira nível 2 e a cúpula cura 5 de vida por segundo em você e nos vizinhos dentro dela.' },
      { custo: 3, nivelReq: 10, poderes: { barreira: 3 }, talento: true, efeito: 'Barreira nível 3, cura 9/s e a cúpula dá choque em inimigos que encostam nela.' },
    ],
  },
  {
    id: 'resistencia_explosoes', cat: 'defesa', tier: 3, nome: 'Resistência a explosões', icone: 'resistencia', requer: [['escudo_reforcado', 2]],
    descricao: 'Disparos, explosões e impactos machucam menos e não te jogam longe.',
    niveis: [
      { custo: 2, nivelReq: 6, efeito: '-30% de dano de disparos, explosões e bolas do treino. Tremor de câmera menor.' },
      { custo: 3, nivelReq: 11, efeito: '-50% desse dano. A sua Explosão Concentrada perto de você vira um salto explosivo para o alto.' },
    ],
  },
  // ===================== ATAQUE =====================
  {
    id: 'projeteis_aprimorados', cat: 'ataque', tier: 1, nome: 'Projéteis aprimorados', icone: 'disparo',
    descricao: 'Disparo Energético e Pulso de Força ficam mais fortes, rápidos e elaborados.',
    niveis: [
      { custo: 1, nivelReq: 2, poderes: { disparo: 2, pulso: 2 }, efeito: 'Disparo 14→19 de dano, Pulso 18→26. Projéteis maiores, com halo.' },
      { custo: 2, nivelReq: 5, poderes: { disparo: 3, pulso: 3 }, efeito: 'Disparo 25, Pulso 34 e nenhum dos dois quebra a invisibilidade. Rastro em espiral.' },
    ],
  },
  {
    id: 'ondas_impacto', cat: 'ataque', tier: 2, nome: 'Ondas de impacto', icone: 'campo', requer: [['projeteis_aprimorados', 1]],
    descricao: 'O Campo de Força alcança mais longe, empurra mais forte e recarrega mais rápido.',
    niveis: [
      { custo: 1, nivelReq: 3, poderes: { campo: 2 }, efeito: 'Raio 6,5→8 m, dano 24, recarga 4 s. Onda dupla.' },
      { custo: 2, nivelReq: 6, poderes: { campo: 3 }, efeito: 'Raio 10 m, dano 34, recarga 3 s. Onda tripla.' },
    ],
  },
  {
    id: 'explosoes_concentradas', cat: 'ataque', tier: 3, nome: 'Explosões concentradas', icone: 'explosao', poder: 'explosao', requer: [['ondas_impacto', 1]],
    descricao: 'A Explosão Concentrada fica maior, mais forte e com menos atraso.',
    niveis: [
      { custo: 2, nivelReq: 5, poderes: { explosao: 2 }, efeito: 'Raio 5 m, dano 55, atraso 0,6 s.' },
      { custo: 2, nivelReq: 8, poderes: { explosao: 3 }, efeito: 'Raio 6 m, dano 70, atraso 0,5 s, recarga 6 s.' },
    ],
  },
  {
    id: 'prisoes_energeticas', cat: 'ataque', tier: 2, nome: 'Prisões energéticas', icone: 'prisao', poder: 'prisao', requer: [['projeteis_aprimorados', 1]],
    descricao: 'Esfera-Prisão e Arremesso seguram por mais tempo, de mais longe e com mais força.',
    niveis: [
      { custo: 2, nivelReq: 5, poderes: { prisao: 2, arremesso: 2 }, efeito: 'Prisão dura 7 s com 19 m de alcance. Arremesso 38 de dano.' },
      { custo: 2, nivelReq: 9, poderes: { prisao: 3, arremesso: 3 }, efeito: 'Prisão dura 9 s com 22 m. Arremesso 50 de dano e mais força.' },
    ],
  },
  {
    id: 'combos', cat: 'ataque', tier: 3, nome: 'Combos especiais', icone: 'combo', requer: [['ondas_impacto', 1], ['prisoes_energeticas', 1]],
    descricao: 'Acertar o mesmo inimigo com poderes diferentes em poucos segundos gera combos.',
    niveis: [
      { custo: 2, nivelReq: 7, efeito: 'Cada poder diferente no mesmo alvo em até 3 s causa +40% de dano.' },
      { custo: 3, nivelReq: 12, efeito: 'Três poderes diferentes no mesmo alvo disparam a Ruptura: +25 de dano, atordoa 2,5 s e dá XP extra.' },
    ],
  },
  // ===================== MOBILIDADE =====================
  {
    id: 'impulso_aprimorado', cat: 'mobilidade', tier: 1, nome: 'Impulso aprimorado', icone: 'impulso', poder: 'impulso',
    descricao: 'O Impulso vai mais longe, empurra mais e recarrega mais rápido.',
    niveis: [
      { custo: 1, nivelReq: 2, poderes: { impulso: 2 }, efeito: 'Distância 7→9 m, recarga 2 s.' },
      { custo: 2, nivelReq: 5, poderes: { impulso: 3 }, efeito: 'Distância 11 m, recarga 1,5 s, custo 6.' },
    ],
  },
  {
    id: 'flutuacao_prolongada', cat: 'mobilidade', tier: 1, nome: 'Flutuação prolongada', icone: 'flutuacao', poder: 'flutuacao',
    descricao: 'A Violeta paira por mais tempo, gastando menos energia, num disco maior.',
    niveis: [
      { custo: 1, nivelReq: 3, poderes: { flutuacao: 2 }, efeito: 'Até 4 s no ar, dreno 11/s.' },
      { custo: 2, nivelReq: 6, poderes: { flutuacao: 3 }, efeito: 'Até 6 s no ar, dreno 8/s.' },
    ],
  },
  {
    id: 'plataformas_maiores', cat: 'mobilidade', tier: 2, nome: 'Plataformas maiores', icone: 'plataforma', poder: 'plataforma', requer: [['impulso_aprimorado', 1]],
    descricao: 'Plataformas maiores, que duram mais e podem existir em maior número.',
    niveis: [
      { custo: 1, nivelReq: 3, poderes: { plataforma: 2 }, efeito: 'Tamanho 3 m, duram 14 s, até 6 ao mesmo tempo.' },
      { custo: 2, nivelReq: 7, poderes: { plataforma: 3 }, efeito: 'Tamanho 3,4 m, duram 20 s, até 8. Brilho por baixo.' },
    ],
  },
  {
    id: 'salto_energetico', cat: 'mobilidade', tier: 2, nome: 'Salto energético', icone: 'salto', poder: 'salto', requer: [['impulso_aprimorado', 1]],
    descricao: 'O Salto Protegido vai mais alto e a aterrissagem empurra mais longe.',
    niveis: [
      { custo: 2, nivelReq: 4, poderes: { salto: 2 }, efeito: 'Altura 7→8,5 m, impacto 16 em 3,8 m.' },
      { custo: 2, nivelReq: 8, poderes: { salto: 3 }, efeito: 'Altura 10 m, impacto 24 em 4,5 m, recarga 3 s.' },
    ],
  },
  {
    id: 'aerea_avancada', cat: 'mobilidade', tier: 3, nome: 'Mobilidade aérea avançada', icone: 'aerea', requer: [['flutuacao_prolongada', 1], ['salto_energetico', 1]],
    descricao: 'Pulo duplo, mais controle no ar e mais impulsos por salto.',
    niveis: [
      { custo: 2, nivelReq: 7, efeito: 'Pulo duplo: aperte Espaço no ar (custa 6 de energia). Controle no ar bem melhor.' },
      { custo: 3, nivelReq: 12, efeito: 'Dois Impulsos por salto, e flutuando você se move 40% mais rápido.' },
    ],
  },
  // ===================== FURTIVIDADE =====================
  {
    id: 'invisibilidade_prolongada', cat: 'furtividade', tier: 1, nome: 'Invisibilidade prolongada', icone: 'manto',
    descricao: 'A invisibilidade gasta bem menos energia e o efeito fica mais sofisticado.',
    niveis: [
      { custo: 1, nivelReq: 2, poderes: { manto: 1 }, efeito: 'Aprende Manto Duradouro: -35% de dreno.' },
      { custo: 2, nivelReq: 5, poderes: { invisibilidade: 2, manto: 2 }, efeito: 'Invisibilidade nível 2 e Manto -55%. Contorno mais fino.' },
      { custo: 2, nivelReq: 9, poderes: { invisibilidade: 3 }, efeito: 'Invisibilidade nível 3: custo 6, dreno 3,2/s. Quase sem contorno.' },
    ],
  },
  {
    id: 'movimento_silencioso', cat: 'furtividade', tier: 1, nome: 'Movimento silencioso', icone: 'silencio',
    descricao: 'Mover-se invisível custa menos e faz menos barulho.',
    niveis: [
      { custo: 1, nivelReq: 2, poderes: { passo: 1 }, efeito: 'Aprende Passo Fantasma: andar invisível não gasta extra.' },
      { custo: 1, nivelReq: 4, poderes: { silencio: 1 }, efeito: 'Aprende Silêncio: invisível, você não faz barulho.' },
      { custo: 2, nivelReq: 8, poderes: { passo: 2, silencio: 2 }, efeito: 'Correr invisível não gasta extra e o barulho visível cai pela metade.' },
    ],
  },
  {
    id: 'recuperacao_energia', cat: 'furtividade', tier: 2, nome: 'Recuperação de energia', icone: 'respiro', requer: [['invisibilidade_prolongada', 1]],
    descricao: 'Recupera energia nas sombras e, depois, em qualquer lugar.',
    niveis: [
      { custo: 1, nivelReq: 3, poderes: { respiro: 1 }, efeito: 'Aprende Respiro da Sombra: parada e invisível, ganha 4 de energia por segundo.' },
      { custo: 2, nivelReq: 6, poderes: { respiro: 2 }, efeito: 'Respiro nível 2: 7,5/s.' },
      { custo: 2, nivelReq: 10, efeito: 'Recuperação natural de energia 30% mais rápida, sempre.' },
    ],
  },
  {
    id: 'menor_deteccao', cat: 'furtividade', tier: 2, nome: 'Menor detecção', icone: 'deteccao', requer: [['movimento_silencioso', 1]],
    descricao: 'Inimigos enxergam você de mais perto e demoram mais para dar o alarme.',
    niveis: [
      { custo: 2, nivelReq: 4, efeito: 'Visão dos inimigos -20% e o alerta enche 25% mais devagar.' },
      { custo: 2, nivelReq: 9, efeito: 'Visão -35% e o alerta enche 45% mais devagar.' },
    ],
  },
  {
    id: 'invisibilidade_acoes', cat: 'furtividade', tier: 3, nome: 'Invisibilidade durante ações', icone: 'acoes', requer: [['invisibilidade_prolongada', 2], ['menor_deteccao', 1]],
    descricao: 'Algumas ações deixam de revelar você.',
    niveis: [
      { custo: 2, nivelReq: 6, efeito: 'Esfera-Prisão, Arremesso e Campo de Força não revelam mais você.' },
      { custo: 3, nivelReq: 11, efeito: 'Pulso, Disparo e Explosão Concentrada também não revelam você.' },
    ],
  },

  // ================= ATUALIZAÇÃO 7: EVOLUÇÃO DA PROTAGONISTA =================
  // desbloqueia: libera um poder novo (vai para a 2ª barra, tecla Y). talento: true = não sincroniza sozinho com os poderes.
  // animacao: o que aparece em jogo quando a habilidade age.
  // ---------- A · Controle de energia ----------
  {
    id: 'pulso_repulsao', cat: 'defesa', tier: 2, nome: 'Pulso de Repulsão', icone: 'repulsao',
    descricao: 'Novo poder: uma explosão curta em volta do corpo que empurra, interrompe ataques e quebra objetos frágeis.',
    animacao: 'Agacha com os braços cruzados e abre de uma vez; anel de choque no chão.',
    niveis: [
      { custo: 1, nivelReq: 2, desbloqueia: 'repulsao', talento: true, efeito: 'Aprende o Pulso de Repulsão: raio 4,5 m, empurra forte e interrompe ataques em preparação.' },
      { custo: 1, nivelReq: 6, poderes: { repulsao: 2 }, talento: true, efeito: 'Raio 5,5 m, dano 10, recarga 3 s.' },
      { custo: 2, nivelReq: 11, poderes: { repulsao: 3 }, talento: true, efeito: 'Raio 6,5 m, dano 14, recarga 2,4 s.' },
    ],
  },
  {
    id: 'fluxo_eficiente', cat: 'defesa', tier: 2, nome: 'Fluxo eficiente', icone: 'fluxo',
    descricao: 'Menor consumo de energia: Escudo, Barreira, Cúpula, Reflexão, Escudo Expansivo e Pulso de Repulsão gastam menos.',
    niveis: [
      { custo: 1, nivelReq: 2, efeito: '-20% de energia para ativar e manter os poderes de campo de força.' },
      { custo: 2, nivelReq: 6, efeito: '-35% de energia nesses poderes.' },
    ],
  },
  {
    id: 'barreiras_reforcadas', cat: 'defesa', tier: 3, nome: 'Barreiras reforçadas', icone: 'reforco', requer: [['escudo_reforcado', 1]],
    descricao: 'Maior resistência: barreiras aguentam mais impactos e o Escudo demora mais para sobrecarregar.',
    animacao: 'As barreiras ganham hexágonos mais densos e rachaduras aparecem mais tarde.',
    niveis: [
      { custo: 1, nivelReq: 3, efeito: 'Barreira +50% de resistência, estabilidade do Escudo +20%, Escudo Expansivo +25%.' },
      { custo: 2, nivelReq: 8, efeito: 'Barreira +100%, estabilidade do Escudo +40%, Escudo Expansivo +50%.' },
    ],
  },
  {
    id: 'recomposicao', cat: 'defesa', tier: 3, nome: 'Recomposição', icone: 'recompor', requer: [['fluxo_eficiente', 1]],
    descricao: 'Recuperação mais rápida: o Escudo se estabiliza mais rápido e os campos de força voltam antes.',
    niveis: [
      { custo: 1, nivelReq: 4, efeito: 'Estabilidade do Escudo volta 40% mais rápido; Escudo rompido e recargas de Barreira, Cúpula, Reflexão e Escudo Expansivo 15% menores.' },
      { custo: 2, nivelReq: 9, efeito: '+80% de recuperação da estabilidade e recargas 30% menores.' },
    ],
  },
  {
    id: 'escudo_expansivo_no', cat: 'defesa', tier: 3, nome: 'Escudo Expansivo', icone: 'expansivo', requer: [['escudo_reforcado', 1]],
    descricao: 'Novo poder: uma esfera grande que acompanha a Violeta, bloqueia projéteis, protege civis e tem resistência própria.',
    animacao: 'Braços abertos para cima; a esfera cresce a partir das mãos e treme ao ser atingida.',
    niveis: [
      { custo: 2, nivelReq: 4, desbloqueia: 'escudo_expansivo', talento: true, efeito: 'Aprende o Escudo Expansivo: raio 3,5 m, resistência 60, dreno 7/s.' },
      { custo: 2, nivelReq: 8, poderes: { escudo_expansivo: 2 }, talento: true, efeito: 'Raio 4,2 m, resistência 90, dreno 6/s.' },
      { custo: 2, nivelReq: 12, poderes: { escudo_expansivo: 3 }, talento: true, efeito: 'Raio 5 m, resistência 130, dreno 5/s.' },
    ],
  },
  {
    id: 'barreiras_amplas', cat: 'defesa', tier: 4, nome: 'Barreiras amplas', icone: 'amplas', requer: [['barreiras_reforcadas', 1]],
    descricao: 'Barreiras maiores: paredes mais largas e altas, cúpulas e escudos maiores.',
    animacao: 'Os campos surgem maiores e com uma borda brilhante extra.',
    niveis: [
      { custo: 2, nivelReq: 6, efeito: 'Barreira +25% de largura e altura, Cúpula +15% de raio, Escudo +10% de tamanho e cobertura.' },
      { custo: 2, nivelReq: 10, efeito: 'Barreira +50%, Cúpula +30%, Escudo +20%.' },
    ],
  },
  {
    id: 'barreira_direcional', cat: 'defesa', tier: 4, nome: 'Barreira direcional', icone: 'direcional', poder: 'barreira', requer: [['barreiras_reforcadas', 1]],
    descricao: 'A Barreira surge onde a câmera mira, virada para você: dá para fechar um corredor ou proteger alguém de longe.',
    animacao: 'Braço estendido apontando; a barreira nasce no ponto mirado.',
    niveis: [
      { custo: 2, nivelReq: 7, efeito: 'A Barreira aparece até 14 m à frente, no ponto mirado.' },
      { custo: 2, nivelReq: 11, efeito: 'A Barreira devolve os disparos inimigos que bate, de volta para quem atirou.' },
    ],
  },
  {
    id: 'contencao_area', cat: 'defesa', tier: 4, nome: 'Contenção de impacto', icone: 'contencao', requer: [['resistencia_explosoes', 1]],
    descricao: 'Proteção contra ataques em área: pisões, explosões e granadas passam menos (ou nada) pelo Escudo.',
    niveis: [
      { custo: 2, nivelReq: 7, efeito: 'Com o Escudo ou o Escudo Expansivo ativos, ataques em área causam -60% de dano.' },
      { custo: 3, nivelReq: 12, efeito: 'Escudo e Escudo Expansivo bloqueiam por completo ataques em área (os vermelhos imbloqueáveis continuam exigindo esquiva).' },
    ],
  },
  {
    id: 'guardia', cat: 'defesa', tier: 4, nome: 'Guardiã', icone: 'guardia', requer: [['protecao_aliados', 1]],
    descricao: 'Capacidade de proteger NPCs: civis perto de você ficam a salvo enquanto seus campos estão ativos.',
    animacao: 'Um mini-escudo lilás envolve o civil protegido.',
    niveis: [
      { custo: 2, nivelReq: 7, efeito: 'Civis a até 4 m não sofrem dano com o Escudo erguido; dentro do Escudo Expansivo, civis nunca sofrem dano.' },
      { custo: 2, nivelReq: 11, efeito: 'Civis protegidos recuperam 6 de vida por segundo e ganham um mini-escudo próprio por 6 s.' },
    ],
  },
  {
    id: 'campo_corporal', cat: 'defesa', tier: 5, nome: 'Campo corporal', icone: 'corporal', requer: [['barreiras_amplas', 1]],
    descricao: 'Um campo de força fino passa a envolver o corpo da Violeta o tempo todo e absorve golpes.',
    animacao: 'Casca hexagonal que pisca ao absorver e estoura quando se rompe.',
    niveis: [
      { custo: 2, nivelReq: 9, efeito: 'A casca absorve até 20 de dano e volta depois de 12 s.' },
      { custo: 3, nivelReq: 14, efeito: 'Absorve 40, volta em 8 s e, ao romper, empurra quem estiver perto.' },
    ],
  },
  {
    id: 'ressonancia', cat: 'defesa', tier: 5, nome: 'Ressonância', icone: 'ressonancia', requer: [['escudo_reforcado', 2]],
    descricao: 'Explosão energética após bloqueios perfeitos: a onda dourada fica bem mais forte.',
    animacao: 'Onda dourada dupla com faíscas.',
    niveis: [
      { custo: 2, nivelReq: 8, efeito: 'A onda do bloqueio perfeito fica 50% maior, causa 22 de dano e atordoa.' },
      { custo: 3, nivelReq: 13, efeito: 'Raio dobrado, 35 de dano, devolve 15 de energia e zera a recarga do Pulso de Repulsão.' },
    ],
  },
  // ---------- B · Invisibilidade ----------
  {
    id: 'ativacao_rapida', cat: 'furtividade', tier: 2, nome: 'Ativação rápida', icone: 'ativacao',
    descricao: 'A invisibilidade liga mais rápido e mais barato, e quem estava te vendo te perde na hora.',
    animacao: 'O corpo some num lampejo, sem o contorno de transição.',
    niveis: [
      { custo: 1, nivelReq: 3, efeito: 'Custo de ativação -50%. Inimigos em combate perdem você imediatamente.' },
      { custo: 2, nivelReq: 7, efeito: 'Ativar durante uma esquiva ou Impulso não custa energia e zera o alerta de quem está perto.' },
    ],
  },
  {
    id: 'reserva_sombria', cat: 'furtividade', tier: 3, nome: 'Reserva sombria', icone: 'reserva', requer: [['invisibilidade_prolongada', 1]],
    descricao: 'Maior duração: os primeiros segundos de cada invisibilidade não gastam energia.',
    niveis: [
      { custo: 1, nivelReq: 4, efeito: 'Os primeiros 3 s invisível são de graça.' },
      { custo: 2, nivelReq: 8, efeito: 'Os primeiros 6 s são de graça.' },
    ],
  },
  {
    id: 'desvanecer', cat: 'furtividade', tier: 3, nome: 'Desativação gradual', icone: 'desvanecer', requer: [['ativacao_rapida', 1]],
    descricao: 'Ao desligar a invisibilidade (ou ficar sem energia), a Violeta reaparece aos poucos e continua difícil de ver.',
    animacao: 'O corpo volta a ficar visível em ondas, de baixo para cima.',
    niveis: [
      { custo: 1, nivelReq: 5, efeito: '1,5 s semi-invisível: inimigos enxergam metade da distância e o alerta sobe 70% mais devagar.' },
      { custo: 2, nivelReq: 9, efeito: '3 s semi-invisível.' },
    ],
  },
  {
    id: 'distorcao_no', cat: 'furtividade', tier: 4, nome: 'Invisibilidade parcial', icone: 'distorcao', requer: [['invisibilidade_prolongada', 1]],
    descricao: 'Novo poder: Distorção Visual. A luz se curva em volta do corpo, uma alternativa discreta e barata à invisibilidade completa.',
    animacao: 'Mão passa na frente do rosto e o corpo fica translúcido e ondulado.',
    niveis: [
      { custo: 2, nivelReq: 5, desbloqueia: 'distorcao', talento: true, efeito: 'Aprende a Distorção Visual: visão dos inimigos -45%, alerta -50%, dreno 2,4/s.' },
      { custo: 1, nivelReq: 9, poderes: { distorcao: 2 }, talento: true, efeito: 'Visão -55%, alerta -60%, disparos erram mais, dreno 1,8/s.' },
      { custo: 2, nivelReq: 13, poderes: { distorcao: 3 }, talento: true, efeito: 'Visão -65%, alerta -70%, dreno 1,2/s.' },
    ],
  },
  {
    id: 'golpe_sombras', cat: 'furtividade', tier: 4, nome: 'Ataques surpresa', icone: 'surpresa', requer: [['menor_deteccao', 1]],
    descricao: 'Emboscadas saindo da invisibilidade ficam mais rápidas e mais fortes.',
    animacao: 'Rastro escuro e corte lilás ao golpear.',
    niveis: [
      { custo: 2, nivelReq: 6, efeito: 'Emboscada e Infiltração +35% de dano; dá para emboscar 0,2 s depois de sumir (antes 0,5 s).' },
      { custo: 2, nivelReq: 10, efeito: '+70% de dano e o alvo da emboscada fica atordoado 3 s sem chamar ajuda.' },
    ],
  },
  {
    id: 'folego_sombra', cat: 'furtividade', tier: 5, nome: 'Fôlego da sombra', icone: 'folego', requer: [['reserva_sombria', 1]],
    descricao: 'Recuperação mais rápida depois de usar a invisibilidade.',
    animacao: 'Partículas lilás voltam para o corpo ao reaparecer.',
    niveis: [
      { custo: 1, nivelReq: 6, efeito: 'Ao reaparecer, a energia volta 2× mais rápido por 4 s, sem atraso.' },
      { custo: 2, nivelReq: 11, efeito: '3× mais rápido por 6 s.' },
    ],
  },
  // ---------- C · Combate ----------
  {
    id: 'projecao_no', cat: 'ataque', tier: 2, nome: 'Ataques energéticos', icone: 'projecao', requer: [['projeteis_aprimorados', 1]],
    descricao: 'Novo poder: Projeção Energética, uma onda larga que atravessa inimigos, causa impacto e derruba.',
    animacao: 'Mãos juntas ao lado do corpo, depois empurra as duas para a frente; onda em meia-lua.',
    niveis: [
      { custo: 1, nivelReq: 3, desbloqueia: 'projecao', talento: true, efeito: 'Aprende a Projeção Energética: dano 22, alcance 18 m, derruba.' },
      { custo: 2, nivelReq: 7, poderes: { projecao: 2 }, talento: true, efeito: 'Dano 30, onda mais larga, recarga 2,2 s.' },
      { custo: 2, nivelReq: 12, poderes: { projecao: 3 }, talento: true, efeito: 'Dano 40, alcance 24 m, recarga 1,8 s.' },
    ],
  },
  {
    id: 'esquivas_especiais', cat: 'ataque', tier: 2, nome: 'Esquivas especiais', icone: 'esquiva',
    descricao: 'Esquivas mais fáceis de acertar na hora certa, e a esquiva perfeita vira ataque.',
    animacao: 'Imagem residual lilás no ponto de onde você saiu.',
    niveis: [
      { custo: 1, nivelReq: 3, efeito: 'Janela de esquiva perfeita +50% e esquivas gastam 30% menos fôlego.' },
      { custo: 2, nivelReq: 8, efeito: 'Esquiva perfeita deixa uma imagem de energia que explode (18 de dano em 3 m).' },
    ],
  },
  {
    id: 'contra_aprimorado', cat: 'ataque', tier: 3, nome: 'Contra-ataques aprimorados', icone: 'contra', requer: [['projeteis_aprimorados', 1]],
    descricao: 'Contra-ataques depois do bloqueio perfeito ficam mais fortes, com mais tempo para reagir.',
    niveis: [
      { custo: 1, nivelReq: 4, efeito: 'Contra-ataque +40% de dano e janela 1,1 → 1,7 s.' },
      { custo: 2, nivelReq: 9, efeito: 'O contra-ataque ricocheteia em até 3 inimigos próximos.' },
    ],
  },
  {
    id: 'prisao_energetica_no', cat: 'ataque', tier: 3, nome: 'Prisão Energética', icone: 'gaiola', requer: [['projecao_no', 1]],
    descricao: 'Novo poder: uma gaiola de energia imobiliza o alvo. Comuns ficam presos; fortes forçam a saída; chefes resistem.',
    animacao: 'Braço erguido com a mão aberta, depois fecha o punho; barras sobem do chão.',
    niveis: [
      { custo: 2, nivelReq: 5, desbloqueia: 'prisao_energetica', talento: true, efeito: 'Aprende a Prisão Energética: 4 s de gaiola, +30% de dano no alvo preso.' },
      { custo: 2, nivelReq: 9, poderes: { prisao_energetica: 2 }, talento: true, efeito: '5,5 s, barras mais fortes (inimigos fortes demoram mais para escapar).' },
      { custo: 2, nivelReq: 13, poderes: { prisao_energetica: 3 }, talento: true, efeito: '7 s, alcance 22 m, recarga 5 s.' },
    ],
  },
  {
    id: 'ataques_aereos', cat: 'ataque', tier: 4, nome: 'Ataques aéreos', icone: 'aereo', requer: [['ondas_impacto', 1]],
    descricao: 'A Investida aérea (X ou F no ar) fica mais forte e mais larga.',
    animacao: 'Mergulho com anel duplo de impacto.',
    niveis: [
      { custo: 2, nivelReq: 6, efeito: 'Investida aérea +40% de dano e raio 4,8 → 6 m.' },
      { custo: 2, nivelReq: 10, efeito: 'Não custa energia e atordoa todos os atingidos por 2 s.' },
    ],
  },
  {
    id: 'contra_pesados', cat: 'ataque', tier: 4, nome: 'Quebra-armaduras', icone: 'armadura', requer: [['ondas_impacto', 1]],
    descricao: 'Maior eficiência contra inimigos pesados, de contenção e chefes.',
    niveis: [
      { custo: 1, nivelReq: 5, efeito: '+25% de dano em Pesados, Contenção e chefes; a armadura segura só metade do atordoamento.' },
      { custo: 2, nivelReq: 10, efeito: '+50% de dano e a armadura deixa de segurar o atordoamento.' },
    ],
  },
  {
    id: 'finalizacoes_extra', cat: 'ataque', tier: 4, nome: 'Finalizações adicionais', icone: 'finalizacao', requer: [['combos', 1]],
    descricao: 'Nova finalização Colapso Estelar e finalizações disponíveis mais cedo.',
    animacao: 'Colapso Estelar: gaiola de energia comprime o alvo e explode em estrela.',
    niveis: [
      { custo: 2, nivelReq: 8, efeito: 'Libera o Colapso Estelar (em alvos na Prisão Energética ou com 2+ inimigos perto). Finalizações com o inimigo a 40% da vida.' },
      { custo: 3, nivelReq: 13, efeito: 'Cada finalização cura 20 de vida e devolve 50% da Sincronia.' },
    ],
  },
  {
    id: 'golpes_multiplos', cat: 'ataque', tier: 5, nome: 'Ataques em cadeia', icone: 'cadeia', requer: [['contra_pesados', 1]],
    descricao: 'Ataques capazes de atingir vários adversários: a energia salta para inimigos próximos.',
    animacao: 'Arco elétrico lilás entre os alvos.',
    niveis: [
      { custo: 2, nivelReq: 7, efeito: 'Pulso, Disparo e Projeção saltam para 1 inimigo a até 6 m com 50% do dano.' },
      { custo: 3, nivelReq: 12, efeito: 'Saltam para 2 inimigos com 65% do dano.' },
    ],
  },
  {
    id: 'combos_adicionais', cat: 'ataque', tier: 5, nome: 'Combos adicionais', icone: 'combinacao', requer: [['combos', 1]],
    descricao: 'Libera combinações avançadas de poderes e deixa todas as combinações mais fortes.',
    niveis: [
      { custo: 2, nivelReq: 8, efeito: 'Libera as combinações avançadas Catapulta de Prisão e Eco de Luz.' },
      { custo: 2, nivelReq: 12, efeito: 'Todas as combinações +30% de dano e +50% de Sincronia.' },
    ],
  },
  // ---------- D · Mobilidade ----------
  {
    id: 'salto_potente', cat: 'mobilidade', tier: 1, nome: 'Salto aprimorado', icone: 'saltoP',
    descricao: 'O pulo normal fica mais alto e vai mais longe correndo.',
    niveis: [
      { custo: 1, nivelReq: 2, efeito: 'Pulo +20% de altura.' },
      { custo: 1, nivelReq: 6, efeito: 'Pulo +35% e, correndo, o pulo leva 20% mais longe.' },
    ],
  },
  {
    id: 'queda_amortecida', cat: 'mobilidade', tier: 1, nome: 'Queda amortecida', icone: 'queda',
    descricao: 'Aterrissagens de lugares altos ficam suaves e silenciosas, e depois viram ataque.',
    animacao: 'Disco de luz amortece a queda logo antes do chão.',
    niveis: [
      { custo: 1, nivelReq: 3, efeito: 'Quedas altas não fazem barulho nem levantam poeira.' },
      { custo: 2, nivelReq: 7, efeito: 'Cair de alto solta uma onda que empurra inimigos (12 de dano em 3,5 m).' },
    ],
  },
  {
    id: 'investida_no', cat: 'mobilidade', tier: 2, nome: 'Investida Energética', icone: 'investida', requer: [['impulso_aprimorado', 1]],
    descricao: 'Novo poder: deslocamento extremamente rápido até o inimigo mirado, que respeita paredes e abre combos.',
    animacao: 'Corpo inclinado, punho à frente, rastro de luz.',
    niveis: [
      { custo: 1, nivelReq: 3, desbloqueia: 'investida', talento: true, efeito: 'Aprende a Investida Energética: alcance 12 m, dano 20, abre combo por 1 s.' },
      { custo: 2, nivelReq: 7, poderes: { investida: 2 }, talento: true, efeito: 'Alcance 14 m, dano 28, janela de combo 1,3 s.' },
      { custo: 2, nivelReq: 12, poderes: { investida: 3 }, talento: true, efeito: 'Alcance 16 m, dano 36, recarga 2,2 s.' },
    ],
  },
  {
    id: 'deslocamento_rapido', cat: 'mobilidade', tier: 2, nome: 'Deslocamento rápido', icone: 'corrida', requer: [['salto_potente', 1]],
    descricao: 'Correr mais rápido gastando menos fôlego.',
    niveis: [
      { custo: 1, nivelReq: 4, efeito: 'Corrida +12% e gasta 25% menos fôlego.' },
      { custo: 2, nivelReq: 8, efeito: 'Corrida +22% e gasta 45% menos fôlego.' },
    ],
  },
  {
    id: 'plataforma_energetica_no', cat: 'mobilidade', tier: 3, nome: 'Plataformas de energia', icone: 'escada', requer: [['plataformas_maiores', 1]],
    descricao: 'Novo poder: Plataforma Energética, uma escada de degraus temporários que sobe até o telhado à frente.',
    animacao: 'Braço varre de baixo para cima e os degraus surgem um a um.',
    niveis: [
      { custo: 2, nivelReq: 5, desbloqueia: 'plataforma_energetica', talento: true, efeito: 'Aprende a Plataforma Energética: 4 degraus até 6,5 m, dura 8 s.' },
      { custo: 2, nivelReq: 9, poderes: { plataforma_energetica: 2 }, talento: true, efeito: '6 degraus até 9 m, dura 11 s.' },
      { custo: 2, nivelReq: 13, poderes: { plataforma_energetica: 3 }, talento: true, efeito: '8 degraus até 12 m, dura 15 s.' },
    ],
  },
  {
    id: 'controle_aereo', cat: 'mobilidade', tier: 3, nome: 'Controle no ar', icone: 'controle', requer: [['salto_potente', 1]],
    descricao: 'Maior controle durante saltos: mudar de direção no ar e cair mais devagar.',
    niveis: [
      { custo: 1, nivelReq: 5, efeito: 'Controle no ar bem melhor (vira quase como no chão).' },
      { custo: 2, nivelReq: 9, efeito: 'Gravidade 15% menor enquanto você segura o pulo.' },
    ],
  },
  {
    id: 'impulso_aereo', cat: 'mobilidade', tier: 4, nome: 'Impulso aéreo', icone: 'impulsoAr', requer: [['impulso_aprimorado', 1], ['salto_potente', 1]],
    descricao: 'O Impulso no ar sobe em vez de cair e devolve a chance de flutuar.',
    animacao: 'Rastro em diagonal para cima.',
    niveis: [
      { custo: 2, nivelReq: 6, efeito: 'Impulso no ar ganha altura e você pode usar um Impulso extra por salto.' },
      { custo: 2, nivelReq: 10, efeito: 'Cada Impulso no ar devolve o tempo de Flutuação daquele salto.' },
    ],
  },
  {
    id: 'energia_exploracao', cat: 'mobilidade', tier: 5, nome: 'Energia da exploração', icone: 'exploracao', requer: [['deslocamento_rapido', 1]],
    descricao: 'Recuperação de energia durante a exploração: fora de combate, se mover recarrega.',
    niveis: [
      { custo: 1, nivelReq: 6, efeito: 'Fora de combate, andando, correndo ou pulando: +3 de energia por segundo.' },
      { custo: 2, nivelReq: 10, efeito: '+6 por segundo, e locais secretos e fragmentos dão +30 de energia.' },
    ],
  },
  // ===================== ATUALIZAÇÃO 8: PODERES DE SOMBRA (Capítulo 3) =====================
  // Precisam do poder despertado na história; cada nó sobe o poder para os níveis 2 e 3.
  {
    id: 'sombra_teleporte', cat: 'mobilidade', tier: 4, nome: 'Teleporte Sombrio aprimorado', icone: 'sh_teleporte', poder: 'teleporte_sombrio',
    descricao: 'O Teleporte Sombrio alcança mais longe, desorienta por mais tempo e o golpe pelas costas fica mais forte.',
    niveis: [
      { custo: 2, nivelReq: 9, poderes: { teleporte_sombrio: 2 }, efeito: 'Alcance 14→17 m, desorienta 1,1 s, golpe pelas costas +60%, recarga 3,3 s.' },
      { custo: 2, nivelReq: 13, poderes: { teleporte_sombrio: 3 }, efeito: 'Alcance 20 m, desorienta 1,4 s, golpe pelas costas +75%, recarga 2,6 s.' },
    ],
  },
  {
    id: 'sombra_correntes', cat: 'ataque', tier: 4, nome: 'Correntes de Sombra aprimoradas', icone: 'sh_correntes', poder: 'correntes_sombra',
    descricao: 'Mais correntes, mais inimigos presos ao mesmo tempo e por mais tempo.',
    niveis: [
      { custo: 2, nivelReq: 9, poderes: { correntes_sombra: 2 }, efeito: 'Prende até 3 inimigos num raio de 5 m por 4 s, dano 5/s.' },
      { custo: 2, nivelReq: 13, poderes: { correntes_sombra: 3 }, efeito: 'Prende até 4 inimigos num raio de 6 m por 5 s, dano 7/s.' },
    ],
  },
  {
    id: 'sombra_clone', cat: 'furtividade', tier: 4, nome: 'Clone de Sombra aprimorado', icone: 'sh_clone', poder: 'clone_sombra',
    descricao: 'O clone dura mais, aguenta mais golpes, atrai de mais longe e explode em sombra ao sumir.',
    niveis: [
      { custo: 2, nivelReq: 9, poderes: { clone_sombra: 2 }, efeito: 'Dura 8 s, atrai num raio de 17 m e explode ao sumir (dano 18).' },
      { custo: 2, nivelReq: 13, poderes: { clone_sombra: 3 }, efeito: 'Dura 10 s, atrai num raio de 20 m, explosão com dano 30.' },
    ],
  },
  {
    id: 'sombra_onda', cat: 'defesa', tier: 4, nome: 'Onda de Escuridão aprimorada', icone: 'sh_onda', poder: 'onda_escuridao',
    descricao: 'A onda fica maior, mais forte e cega os inimigos por mais tempo.',
    niveis: [
      { custo: 2, nivelReq: 9, poderes: { onda_escuridao: 2 }, efeito: 'Raio 8,5 m, dano 32, cegueira 2,8 s.' },
      { custo: 2, nivelReq: 13, poderes: { onda_escuridao: 3 }, efeito: 'Raio 10 m, dano 44, cegueira 3,5 s, recarga 7 s.' },
    ],
  },
  // ===================== ATUALIZAÇÃO 9: PODERES DE LUZ (Capítulo 2) =====================
  {
    id: 'luz_clarao', cat: 'ataque', tier: 4, nome: 'Clarão Prismático aprimorado', icone: 'lz_clarao', poder: 'clarao',
    descricao: 'O leque de luz fica mais largo, vai mais longe e ofusca por mais tempo.',
    niveis: [
      { custo: 2, nivelReq: 7, poderes: { clarao: 2 }, efeito: 'Alcance 11→13 m, dano 18, atordoa 1,8 s, recarga 6 s.' },
      { custo: 2, nivelReq: 11, poderes: { clarao: 3 }, efeito: 'Alcance 15 m, dano 26, atordoa 2,2 s, recarga 5 s.' },
    ],
  },
  {
    id: 'luz_fio', cat: 'mobilidade', tier: 4, nome: 'Fio de Luz aprimorado', icone: 'lz_fio', poder: 'fio_luz',
    descricao: 'O fio alcança mais longe, puxa mais rápido e recarrega antes.',
    niveis: [
      { custo: 2, nivelReq: 7, poderes: { fio_luz: 2 }, efeito: 'Alcance 18→23 m, custo 9, recarga 2 s.' },
      { custo: 2, nivelReq: 11, poderes: { fio_luz: 3 }, efeito: 'Alcance 28 m, custo 8, recarga 1,4 s.' },
    ],
  },
  {
    id: 'luz_aurora', cat: 'defesa', tier: 4, nome: 'Aurora Restauradora aprimorada', icone: 'lz_aurora', poder: 'aurora',
    descricao: 'A área de cura cresce, dura mais e cura mais por segundo.',
    niveis: [
      { custo: 2, nivelReq: 7, poderes: { aurora: 2 }, efeito: 'Raio 5 m, cura 9 por segundo durante 6 s.' },
      { custo: 2, nivelReq: 11, poderes: { aurora: 3 }, efeito: 'Raio 6 m, cura 12 por segundo durante 7 s, recarga 14 s.' },
    ],
  },
  {
    id: 'luz_bolha', cat: 'defesa', tier: 4, nome: 'Bolha Lenta aprimorada', icone: 'lz_bolha', poder: 'bolha_lenta',
    descricao: 'A bolha fica maior, dura mais e deixa tudo ainda mais lento.',
    niveis: [
      { custo: 2, nivelReq: 7, poderes: { bolha_lenta: 2 }, efeito: 'Raio 5,5 m, inimigos a 32% da velocidade por 5 s.' },
      { custo: 2, nivelReq: 11, poderes: { bolha_lenta: 3 }, efeito: 'Raio 6,5 m, inimigos a 25% da velocidade por 6 s, recarga 10 s.' },
    ],
  },
  {
    id: 'luz_vagalumes', cat: 'ataque', tier: 4, nome: 'Vaga-lumes aprimorados', icone: 'lz_vagalumes', poder: 'vagalumes',
    descricao: 'Mais luzes em volta, com mais alcance e mais dano.',
    niveis: [
      { custo: 2, nivelReq: 7, poderes: { vagalumes: 2 }, efeito: '4 luzes, dano 7, alcance 15 m, por 11 s.' },
      { custo: 2, nivelReq: 11, poderes: { vagalumes: 3 }, efeito: '5 luzes, dano 9, alcance 17 m, por 13 s.' },
    ],
  },
];

export const NODE_BY_ID = Object.fromEntries(SKILL_TREE.map(n => [n.id, n]));

// Nó que controla cada poder (para o menu Poderes apontar para a árvore).
export const NODE_FOR_POWER = {};
for (const n of SKILL_TREE) for (const l of n.niveis) for (const p of Object.keys(l.poderes || {})) NODE_FOR_POWER[p] ||= n.id;

// Curva de níveis do personagem.
export const MAX_LEVEL = 20;
export const LEVEL_REWARD = { pontos: 1, energia: 6, vida: 8, marco: 5 }; // a cada "marco" níveis: +1 ponto extra

// Fontes de XP (valores balanceados para a progressão não correr).
export const XP_VALUES = { segredo: 40, fragmento: 20, area: 15, civil: 15, civilEvento: 8, eco: 30, ruptura: 10 };

// Locais secretos: chegar lá dá XP (alguns exigem poderes de mobilidade).
export const SECRETS = [
  { id: 'sec_telhado', nome: 'Telhado da sua casa', x: -26, z: -17, r: 4.5, yMin: 5 },
  { id: 'sec_quintal', nome: 'Quintal escondido', x: -18, z: -29, r: 3.5 },
  { id: 'sec_muro', nome: 'Atrás do muro grafitado', x: 46.6, z: 30, r: 2.6 },
  { id: 'sec_galpao', nome: 'Telhado do Galpão 3', x: -50, z: 59, r: 10, yMin: 6.2 },
  { id: 'sec_caixa', nome: "Topo da caixa d'água", x: -50, z: 77, r: 3.4, yMin: 13.8 },
  { id: 'sec_escola', nome: 'Telhado da Escola Horizonte', x: 0, z: -80, r: 20, yMin: 10.4 },
  { id: 'sec_canto', nome: 'Canto da cerca viva', x: 84, z: 84, r: 6 },
];

// Fragmentos de energia: objetos especiais espalhados pela vila. Encoste para pegar.
export const FRAGMENTS = [
  { id: 'frag_1', pos: [-80, 1.2, 0] }, { id: 'frag_2', pos: [82, 1.2, 0] },
  { id: 'frag_3', pos: [0, 1.2, 88] }, { id: 'frag_4', pos: [0, 1.2, -56] },
  { id: 'frag_5', pos: [-75, 1.2, 30] }, { id: 'frag_6', pos: [-40, 7.4, 59] },
  { id: 'frag_7', pos: [28, 3.9, 30] }, { id: 'frag_8', pos: [-50, 15.3, 77] },
];
