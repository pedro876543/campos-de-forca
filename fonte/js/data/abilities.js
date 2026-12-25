// Poderes da Violeta. Cada nível define os parâmetros usados pelo sistema de habilidades.
// Para adicionar um poder: crie uma entrada aqui e um handler em game/abilities.js com o mesmo id.
export const ABILITIES = [
  {
    id: 'pulso', categoria: 'ofensivo', fixo: 'KeyF', subtitulo: 'Ataque básico em cone', desbloqueio: 'inicial', nome: 'Pulso de Força', tecla: 'F / Clique', slot: 0,
    descricao: 'Onda curta de energia comprimida. Seu ataque básico: empurra e atordoa.',
    limitacao: 'Alcance curto. Quebra a invisibilidade (exceto no nível 3).',
    icone: 'pulso',
    niveis: [
      { custo: 7, dano: 18, alcance: 9, recarga: 0.45 },
      { custo: 6, dano: 26, alcance: 11, recarga: 0.38 },
      { custo: 5, dano: 34, alcance: 13, recarga: 0.32, mantemInvisivel: true },
    ],
  },
  {
    id: 'escudo', categoria: 'defensivo', fixo: 'KeyQ', subtitulo: 'Escudo individual', desbloqueio: 'inicial', nome: 'Escudo Protetor', tecla: 'Q / Botão direito (segurar)', slot: 1,
    descricao: 'Um escudo hexagonal à frente da Violeta. Bloqueia disparos e golpes frontais.',
    limitacao: 'Drena energia enquanto ativo. Só protege a frente. Você anda mais devagar.',
    icone: 'escudo',
    niveis: [
      { custoAtivar: 4, dreno: 9, arco: 0.35 },
      { custoAtivar: 3, dreno: 7, arco: 0.15 },
      { custoAtivar: 2, dreno: 5, arco: -0.1, reflete: true },
    ],
  },
  {
    id: 'invisibilidade', categoria: 'furtividade', subtitulo: 'Invisibilidade completa', desbloqueio: 'inicial', nome: 'Invisibilidade', tecla: '1', slot: 2,
    descricao: 'A luz desvia do seu corpo. Inimigos e sensores não conseguem te ver.',
    limitacao: 'Drena energia continuamente, mais rápido correndo. Atacar revela você.',
    icone: 'invisivel',
    niveis: [
      { custoAtivar: 10, dreno: 6, multCorrida: 2 },
      { custoAtivar: 8, dreno: 4.5, multCorrida: 1.6 },
      { custoAtivar: 6, dreno: 3.2, multCorrida: 1.2 },
    ],
  },
  {
    id: 'campo', categoria: 'ofensivo', subtitulo: 'Onda de impacto ao redor', desbloqueio: 'inicial', nome: 'Campo de Força', tecla: '2', slot: 3,
    descricao: 'Uma esfera de energia explode ao seu redor e arremessa quem estiver perto.',
    limitacao: 'Custo alto e recarga longa. Também apaga disparos próximos.',
    icone: 'campo',
    niveis: [
      { custo: 25, raio: 6.5, dano: 16, empurrao: 14, recarga: 5 },
      { custo: 22, raio: 8, dano: 24, empurrao: 17, recarga: 4 },
      { custo: 20, raio: 10, dano: 34, empurrao: 20, recarga: 3 },
    ],
  },
  {
    id: 'barreira', categoria: 'defensivo', subtitulo: 'Parede de energia', desbloqueio: 'p2', nome: 'Barreira', tecla: '3', slot: 4,
    descricao: 'Projeta uma parede de energia à frente. Bloqueia inimigos, disparos e caminhos.',
    limitacao: 'Dura poucos segundos e racha com muitos impactos.',
    icone: 'barreira',
    niveis: [
      { custo: 18, largura: 6, altura: 3.2, duracao: 8, resistencia: 6, recarga: 2 },
      { custo: 16, largura: 8, altura: 3.6, duracao: 11, resistencia: 9, recarga: 1.5 },
      { custo: 14, largura: 10, altura: 4, duracao: 15, resistencia: 14, recarga: 1 },
    ],
  },
  {
    id: 'prisao', categoria: 'defensivo', subtitulo: 'Prisão energética', desbloqueio: 'p4', nome: 'Esfera-Prisão', tecla: '4', slot: 5,
    descricao: 'Envolve um inimigo numa esfera energética. Aproxime-se e aperte E para neutralizá-lo.',
    limitacao: 'Um alvo por vez. A esfera se desfaz com o tempo.',
    icone: 'prisao',
    niveis: [
      { custo: 22, duracao: 5, alcance: 16, recarga: 4 },
      { custo: 19, duracao: 7, alcance: 19, recarga: 3 },
      { custo: 16, duracao: 9, alcance: 22, recarga: 2.2 },
    ],
  },
  {
    id: 'plataforma', categoria: 'mobilidade', segurar: true, subtitulo: 'Plataforma aérea', desbloqueio: 'p2', nome: 'Plataforma', tecla: '5', slot: 6,
    descricao: 'Cria uma plataforma sólida temporária. Mire para cima para degraus, reto para pontes, para baixo para descer.',
    limitacao: 'Número máximo de plataformas ao mesmo tempo. As mais antigas somem.',
    icone: 'plataforma',
    niveis: [
      { custo: 8, duracao: 10, maximo: 4, tamanho: 2.6 },
      { custo: 7, duracao: 14, maximo: 6, tamanho: 3 },
      { custo: 6, duracao: 20, maximo: 8, tamanho: 3.4 },
    ],
  },
  {
    id: 'grupo', categoria: 'defensivo', subtitulo: 'Cúpula protetora', desbloqueio: 'p4', nome: 'Proteção de Grupo', tecla: '6', slot: 7,
    descricao: 'Uma cúpula fixa que protege todos dentro dela: civis, aliados e você.',
    limitacao: 'Muito cara. Não se move com você.',
    icone: 'grupo',
    niveis: [
      { custo: 35, raio: 6, duracao: 8, recarga: 10 },
      { custo: 32, raio: 7.5, duracao: 11, recarga: 8 },
      { custo: 28, raio: 9, duracao: 14, recarga: 6 },
    ],
  },
  // ===================== NOVOS PODERES =====================
  {
    id: 'disparo', categoria: 'ofensivo', fixo: 'KeyR', subtitulo: 'Projétil de longo alcance', desbloqueio: 'inicial', nome: 'Disparo Energético', tecla: 'R',
    descricao: 'Lança um projétil de energia violeta na direção da mira. Atravessa a rua inteira e acerta inimigos e alvos.',
    limitacao: 'Dano menor que o Pulso. Paredes e prédios bloqueiam. Revela você se estiver invisível (exceto no nível 3).',
    icone: 'disparo', animacao: 'Braço estendido, mão brilhando',
    niveis: [
      { custo: 6, dano: 14, alcance: 30, velocidade: 38, recarga: 0.4 },
      { custo: 5, dano: 19, alcance: 34, velocidade: 44, recarga: 0.32 },
      { custo: 4, dano: 25, alcance: 40, velocidade: 50, recarga: 0.26, mantemInvisivel: true },
    ],
  },
  {
    id: 'explosao', categoria: 'ofensivo', segurar: true, subtitulo: 'Área concentrada à distância', desbloqueio: 'm1', nome: 'Explosão Concentrada', tecla: '7',
    descricao: 'Segure a tecla para mirar um círculo no chão e solte: a energia se acumula e explode naquela área.',
    limitacao: 'Custo alto, recarga longa e um pequeno atraso antes da explosão. Revela você.',
    icone: 'explosao', animacao: 'Mãos juntas acima da cabeça, depois empurra para a frente',
    niveis: [
      { custo: 30, raio: 4, dano: 40, alcance: 18, atraso: 0.7, recarga: 9 },
      { custo: 27, raio: 5, dano: 55, alcance: 21, atraso: 0.6, recarga: 7.5 },
      { custo: 24, raio: 6, dano: 70, alcance: 24, atraso: 0.5, recarga: 6 },
    ],
  },
  {
    id: 'arremesso', categoria: 'ofensivo', subtitulo: 'Captura e lança um inimigo', desbloqueio: 'm1', nome: 'Arremesso Energético', tecla: '8',
    descricao: 'Captura o inimigo à frente com um laço de energia, ergue no ar e arremessa na direção da câmera. Quem for atingido pelo corpo arremessado também sofre dano.',
    limitacao: 'Um alvo por vez, alcance médio. Drones voltam a voar depois do arremesso.',
    icone: 'arremesso', animacao: 'Braços erguidos segurando, depois giro e lançamento',
    niveis: [
      { custo: 24, dano: 28, alcance: 12, forca: 20, recarga: 7 },
      { custo: 21, dano: 38, alcance: 14, forca: 24, recarga: 6 },
      { custo: 18, dano: 50, alcance: 16, forca: 28, recarga: 5 },
    ],
  },
  {
    id: 'reflexao', categoria: 'defensivo', subtitulo: 'Devolve projéteis', desbloqueio: 'p4', nome: 'Reflexão', tecla: '9',
    descricao: 'Uma bolha espelhada envolve a Violeta por alguns segundos. Disparos que a tocam voltam contra quem atirou, com o dobro de dano.',
    limitacao: 'Dura pouco e não para golpes corpo a corpo. Recarga longa.',
    icone: 'reflexao', animacao: 'Braços cruzados à frente do peito',
    niveis: [
      { custo: 20, duracao: 3, recarga: 10 },
      { custo: 18, duracao: 4, recarga: 8 },
      { custo: 15, duracao: 5.5, recarga: 6 },
    ],
  },
  {
    id: 'impulso', categoria: 'mobilidade', fixo: 'KeyV', subtitulo: 'Arrancada rápida', desbloqueio: 'p2', nome: 'Impulso Energético', tecla: 'V',
    descricao: 'Projeta a Violeta para a frente num rastro violeta. Funciona no chão e no ar, atravessa disparos e empurra quem estiver no caminho.',
    limitacao: 'Distância curta. Recarga curta mas gasta energia a cada uso.',
    icone: 'impulso', animacao: 'Corpo inclinado, braços para trás',
    niveis: [
      { custo: 10, distancia: 7, empurrao: 8, recarga: 2.5 },
      { custo: 8, distancia: 9, empurrao: 11, recarga: 2 },
      { custo: 6, distancia: 11, empurrao: 14, recarga: 1.5 },
    ],
  },
  {
    id: 'salto', categoria: 'mobilidade', fixo: 'KeyX', subtitulo: 'Salto dentro de uma esfera', desbloqueio: 'p3', nome: 'Salto Protegido', tecla: 'X',
    descricao: 'Uma esfera de energia envolve a Violeta e a lança para o alto. Dentro dela nada a atinge, e a aterrissagem empurra quem estiver perto.',
    limitacao: 'A proteção termina ao tocar o chão. Recarga média.',
    icone: 'salto', animacao: 'Encolhida dentro da esfera',
    niveis: [
      { custo: 16, altura: 7, dano: 10, raio: 3, recarga: 4.5 },
      { custo: 14, altura: 8.5, dano: 16, raio: 3.8, recarga: 3.8 },
      { custo: 12, altura: 10, dano: 24, raio: 4.5, recarga: 3 },
    ],
  },
  {
    id: 'flutuacao', categoria: 'mobilidade', fixo: 'Space', subtitulo: 'Pairar no ar', desbloqueio: 'p3', nome: 'Flutuação', tecla: 'Segurar Espaço no ar',
    descricao: 'Segure Espaço depois de pular: um disco de luz se forma sob os pés e a Violeta paira no ar, descendo devagar.',
    limitacao: 'Drena energia enquanto paira e tem um tempo máximo por salto.',
    icone: 'flutuacao', animacao: 'Braços abertos, pernas soltas',
    niveis: [
      { custoAtivar: 3, dreno: 14, maximo: 2.5 },
      { custoAtivar: 3, dreno: 11, maximo: 4 },
      { custoAtivar: 2, dreno: 8, maximo: 6 },
    ],
  },
  // ----- Furtividade: talentos passivos que mudam a invisibilidade (aprendidos com pontos) -----
  {
    id: 'manto', categoria: 'furtividade', passivo: true, subtitulo: 'Invisibilidade prolongada', desbloqueio: 'inicial', nome: 'Manto Duradouro', tecla: 'Passivo',
    descricao: 'A invisibilidade gasta bem menos energia, então você fica sumida por muito mais tempo.',
    limitacao: 'Passivo: funciona sozinho depois de aprendido.',
    icone: 'manto', animacao: 'Contorno do corpo some mais devagar',
    niveis: [{ reducaoDreno: 0.35 }, { reducaoDreno: 0.55 }],
  },
  {
    id: 'passo', categoria: 'furtividade', passivo: true, subtitulo: 'Invisibilidade em movimento', desbloqueio: 'inicial', nome: 'Passo Fantasma', tecla: 'Passivo',
    descricao: 'Andar e correr invisível deixa de gastar energia extra. Sem ele, se mover invisível gasta mais.',
    limitacao: 'Passivo.',
    icone: 'passo', animacao: 'Rastro tênue em vez de distorção',
    niveis: [{ multAndar: 1, multCorrida: 1.25 }, { multAndar: 1, multCorrida: 1 }],
  },
  {
    id: 'silencio', categoria: 'furtividade', passivo: true, subtitulo: 'Ocultação de ruídos', desbloqueio: 'inicial', nome: 'Silêncio', tecla: 'Passivo',
    descricao: 'Inimigos escutam: correr, cair de alto e usar poderes fazem barulho e chamam atenção. Com Silêncio, você não faz barulho enquanto está invisível.',
    limitacao: 'Passivo. No nível 2 também reduz pela metade o barulho visível.',
    icone: 'silencio', animacao: 'Passos sem poeira',
    niveis: [{ invisivel: 0, visivel: 1 }, { invisivel: 0, visivel: 0.5 }],
  },
  {
    id: 'respiro', categoria: 'furtividade', passivo: true, subtitulo: 'Recuperação de energia na furtividade', desbloqueio: 'inicial', nome: 'Respiro da Sombra', tecla: 'Passivo',
    descricao: 'Parada e invisível, a Violeta recupera energia em vez de gastar.',
    limitacao: 'Passivo. Só funciona parada (ou quase).',
    icone: 'respiro', animacao: 'Partículas lilás voltando para o corpo',
    niveis: [{ ganho: 4 }, { ganho: 7.5 }],
  },
  // ===================== ATUALIZAÇÃO 7: NOVOS PODERES (desbloqueados pela árvore de habilidades) =====================
  {
    id: 'projecao', categoria: 'ofensivo', subtitulo: 'Onda concentrada à distância', desbloqueio: 'arvore', nome: 'Projeção Energética', tecla: 'Barra',
    descricao: 'Violeta junta as mãos e dispara uma onda larga de energia que atravessa vários inimigos, causa impacto e pode derrubá-los.',
    limitacao: 'Custo médio e recarga. Paredes param a onda. Inimigos pesados só cambaleiam. Revela você se estiver invisível.',
    icone: 'projecao', animacao: 'Mãos juntas ao lado do corpo, depois empurra as duas para a frente',
    niveis: [
      { custo: 14, dano: 22, alcance: 18, largura: 2.2, derrubar: 1.2, recarga: 2.6 },
      { custo: 13, dano: 30, alcance: 21, largura: 2.8, derrubar: 1.6, recarga: 2.2 },
      { custo: 12, dano: 40, alcance: 24, largura: 3.4, derrubar: 2, recarga: 1.8 },
    ],
  },
  {
    id: 'prisao_energetica', categoria: 'ofensivo', subtitulo: 'Gaiola de energia num alvo', desbloqueio: 'arvore', nome: 'Prisão Energética', tecla: 'Barra',
    descricao: 'Ergue uma gaiola de barras de energia em volta do inimigo mirado. Quem está preso não se move nem ataca e recebe +30% de dano.',
    limitacao: 'Inimigos fortes forçam as barras e escapam antes. Chefes resistem: só ficam mais lentos por um instante.',
    icone: 'gaiola', animacao: 'Braço erguido com a mão aberta, depois fecha o punho',
    niveis: [
      { custo: 20, duracao: 4, alcance: 16, recarga: 7, forca: 1 },
      { custo: 18, duracao: 5.5, alcance: 19, recarga: 6, forca: 1.4 },
      { custo: 16, duracao: 7, alcance: 22, recarga: 5, forca: 1.8 },
    ],
  },
  {
    id: 'repulsao', categoria: 'defensivo', subtitulo: 'Explosão curta que empurra', desbloqueio: 'arvore', nome: 'Pulso de Repulsão', tecla: 'Barra',
    descricao: 'Uma explosão rápida em volta do corpo: empurra quem está perto, interrompe ataques em preparação, apaga disparos e quebra objetos frágeis.',
    limitacao: 'Pouco dano e raio curto. Ótimo para se defender, fraco como ataque.',
    icone: 'repulsao', animacao: 'Agacha com os braços cruzados e abre de uma vez',
    niveis: [
      { custo: 12, raio: 4.5, empurrao: 18, dano: 6, recarga: 3.5 },
      { custo: 11, raio: 5.5, empurrao: 21, dano: 10, recarga: 3 },
      { custo: 10, raio: 6.5, empurrao: 24, dano: 14, recarga: 2.4 },
    ],
  },
  {
    id: 'plataforma_energetica', categoria: 'mobilidade', subtitulo: 'Escada de energia até o alto', desbloqueio: 'arvore', nome: 'Plataforma Energética', tecla: 'Barra',
    descricao: 'Cria uma sequência de degraus de energia na direção da câmera, subindo até a altura do telhado à frente. Os degraus que surgem levantam inimigos.',
    limitacao: 'Duração limitada e altura máxima. Uma escada por vez.',
    icone: 'escada', animacao: 'Braço varre de baixo para cima',
    niveis: [
      { custo: 14, degraus: 4, alturaMax: 6.5, duracao: 8, recarga: 4 },
      { custo: 13, degraus: 6, alturaMax: 9, duracao: 11, recarga: 3.5 },
      { custo: 12, degraus: 8, alturaMax: 12, duracao: 15, recarga: 3 },
    ],
  },
  {
    id: 'escudo_expansivo', categoria: 'defensivo', subtitulo: 'Barreira móvel ao seu redor', desbloqueio: 'arvore', nome: 'Escudo Expansivo', tecla: 'Barra',
    descricao: 'Uma esfera grande de energia acompanha a Violeta. Bloqueia disparos e golpes, e protege civis e aliados que estiverem dentro dela.',
    limitacao: 'Gasta energia sem parar e tem resistência própria: se ela acabar, a esfera estoura e entra em recarga.',
    icone: 'expansivo', animacao: 'Braços abertos para cima, a esfera cresce a partir das mãos',
    niveis: [
      { custoAtivar: 10, dreno: 7, raio: 3.5, resistencia: 60, recarga: 6 },
      { custoAtivar: 9, dreno: 6, raio: 4.2, resistencia: 90, recarga: 5 },
      { custoAtivar: 8, dreno: 5, raio: 5, resistencia: 130, recarga: 4 },
    ],
  },
  {
    id: 'distorcao', categoria: 'furtividade', subtitulo: 'Invisibilidade parcial', desbloqueio: 'arvore', nome: 'Distorção Visual', tecla: 'Barra',
    descricao: 'A luz se curva em volta do corpo: a Violeta fica translúcida. Inimigos enxergam bem menos longe, o alerta sobe devagar e os disparos erram mais.',
    limitacao: 'Não é invisibilidade completa: de perto você ainda é vista. Não dá para usar junto com a Invisibilidade.',
    icone: 'distorcao', animacao: 'Mão passa na frente do rosto e o corpo ondula',
    niveis: [
      { custoAtivar: 5, dreno: 2.4, visao: 0.55, alerta: 0.5, mira: 0.6 },
      { custoAtivar: 4, dreno: 1.8, visao: 0.45, alerta: 0.4, mira: 0.8 },
      { custoAtivar: 3, dreno: 1.2, visao: 0.35, alerta: 0.3, mira: 1 },
    ],
  },
  {
    id: 'investida', categoria: 'mobilidade', subtitulo: 'Deslocamento até o inimigo', desbloqueio: 'arvore', nome: 'Investida Energética', tecla: 'Barra',
    descricao: 'Violeta concentra energia e cruza a distância até o inimigo mirado num piscar de olhos, golpeando ao chegar. Logo depois, o próximo ataque abre um combo.',
    limitacao: 'Respeita paredes e obstáculos. Sem alvo, avança uma distância curta.',
    icone: 'investida', animacao: 'Corpo inclinado, punho à frente, rastro de luz',
    niveis: [
      { custo: 12, alcance: 12, dano: 20, recarga: 3, janela: 1 },
      { custo: 11, alcance: 14, dano: 28, recarga: 2.6, janela: 1.3 },
      { custo: 10, alcance: 16, dano: 36, recarga: 2.2, janela: 1.6 },
    ],
  },
  // ===================== ATUALIZAÇÃO 8: CAPÍTULO 3 · PODERES DE SOMBRA =====================
  // Despertam nas missões do Capítulo 3 (Centro). Entram na 2ª barra (Y). Lógica em game/sombras.js.
  {
    id: 'teleporte_sombrio', categoria: 'mobilidade', subtitulo: 'Some e reaparece atrás do inimigo', desbloqueio: 'q1', sombra: true, nome: 'Teleporte Sombrio', tecla: 'Barra',
    descricao: 'Violeta se desfaz numa nuvem de sombra e reaparece atrás do inimigo mirado, que fica desorientado. O próximo golpe nas costas dele causa +50% de dano. Sem alvo, ela salta pela sombra na direção da câmera.',
    limitacao: 'Precisa de espaço livre no destino. Não atravessa paredes de prédios. Chefes só ficam desorientados por um instante.',
    icone: 'sh_teleporte', animacao: 'Agacha e se fecha em sombra, reaparece já de pé com o punho armado',
    niveis: [
      { custo: 14, alcance: 14, semAlvo: 9, desorienta: 0.8, bonus: 1.5, recarga: 4 },
      { custo: 12, alcance: 17, semAlvo: 11, desorienta: 1.1, bonus: 1.6, recarga: 3.3 },
      { custo: 10, alcance: 20, semAlvo: 13, desorienta: 1.4, bonus: 1.75, recarga: 2.6 },
    ],
  },
  {
    id: 'correntes_sombra', categoria: 'ofensivo', subtitulo: 'Prende inimigos por alguns segundos', desbloqueio: 'q2', sombra: true, nome: 'Correntes de Sombra', tecla: 'Barra',
    descricao: 'Correntes escuras saem do chão em volta do inimigo mirado e de quem estiver perto dele, prendendo todos por alguns segundos. Presos, eles não andam nem atacam e sofrem um pouco de dano por segundo.',
    limitacao: 'Inimigos fortes arrebentam as correntes antes. Chefes só ficam presos por um instante.',
    icone: 'sh_correntes', animacao: 'Puxa os dois braços para trás, como quem segura correntes',
    niveis: [
      { custo: 18, alcance: 16, raio: 4, alvos: 2, duracao: 3, dps: 3, recarga: 8 },
      { custo: 16, alcance: 18, raio: 5, alvos: 3, duracao: 4, dps: 5, recarga: 7 },
      { custo: 14, alcance: 20, raio: 6, alvos: 4, duracao: 5, dps: 7, recarga: 6 },
    ],
  },
  {
    id: 'clone_sombra', categoria: 'furtividade', subtitulo: 'Cópia que distrai os inimigos', desbloqueio: 'q3', sombra: true, nome: 'Clone de Sombra', tecla: 'Barra',
    descricao: 'Uma cópia feita de sombra surge no lugar da Violeta e chama a atenção dos inimigos por perto: eles vão até ela e atacam a cópia. Ótimo para passar despercebida ou flanquear.',
    limitacao: 'O clone não ataca e some quando apanha demais ou o tempo acaba. Chefes não caem no truque.',
    icone: 'sh_clone', animacao: 'Passo para o lado, a sombra continua parada no lugar',
    niveis: [
      { custo: 16, duracao: 6, raio: 14, vida: 40, explosao: 0, recarga: 12 },
      { custo: 14, duracao: 8, raio: 17, vida: 60, explosao: 18, recarga: 10 },
      { custo: 12, duracao: 10, raio: 20, vida: 85, explosao: 30, recarga: 8 },
    ],
  },
  {
    id: 'onda_escuridao', categoria: 'ofensivo', subtitulo: 'Golpe em área que empurra', desbloqueio: 'q4', sombra: true, nome: 'Onda de Escuridão', tecla: 'Barra',
    descricao: 'Violeta bate a mão no chão e uma onda de escuridão se espalha em anel: causa dano, empurra quem estiver perto e deixa os inimigos cegos por um momento (perdem você de vista).',
    limitacao: 'Custo alto e recarga longa. Inimigos pesados quase não saem do lugar.',
    icone: 'sh_onda', animacao: 'Salta curto e cai com a mão espalmada no chão',
    niveis: [
      { custo: 24, raio: 7, dano: 22, empurrao: 16, cegueira: 2, recarga: 9 },
      { custo: 22, raio: 8.5, dano: 32, empurrao: 19, cegueira: 2.8, recarga: 8 },
      { custo: 20, raio: 10, dano: 44, empurrao: 22, cegueira: 3.5, recarga: 7 },
    ],
  },
  // ===================== ATUALIZAÇÃO 9: CAPÍTULO 2 · PODERES DE LUZ =====================
  // Despertam nas missões do Capítulo 2 (escola, parque e Observatório). Entram na 2ª barra (Y). Lógica em game/luz.js.
  {
    id: 'clarao', categoria: 'ofensivo', subtitulo: 'Leque de luz que ofusca quem está na frente', desbloqueio: 'r1', luz: true, nome: 'Clarão Prismático', tecla: 'Barra',
    descricao: 'Violeta abre as mãos e solta um leque de luz de todas as cores. Quem estiver na frente fica atordoado e perde você de vista. Drones entram em pane e levam o dobro de dano.',
    limitacao: 'Só atinge quem está na frente e sem parede no meio. Chefes não ficam ofuscados.',
    icone: 'lz_clarao', animacao: 'Mãos à frente que se abrem, raios coloridos em leque',
    niveis: [
      { custo: 18, alcance: 11, arco: 0.62, dano: 12, atordoa: 1.4, cegueira: 2, recarga: 7 },
      { custo: 16, alcance: 13, arco: 0.5, dano: 18, atordoa: 1.8, cegueira: 2.8, recarga: 6 },
      { custo: 14, alcance: 15, arco: 0.35, dano: 26, atordoa: 2.2, cegueira: 3.6, recarga: 5 },
    ],
  },
  {
    id: 'fio_luz', categoria: 'mobilidade', subtitulo: 'Gancho que leva você até o alto', desbloqueio: 'r2', luz: true, nome: 'Fio de Luz', tecla: 'Barra',
    descricao: 'Um fio de energia sai da mão, prende onde a câmera mira e puxa a Violeta até lá: telhados, muros, postes e paredes. Mirando num inimigo leve, puxa ele até você.',
    limitacao: 'Precisa de algo sólido para prender. Inimigos pesados e chefes não saem do lugar.',
    icone: 'lz_fio', animacao: 'Braço esticado para o alto, corpo levado pelo fio',
    niveis: [
      { custo: 10, alcance: 18, velocidade: 22, dano: 8, recarga: 2.5 },
      { custo: 9, alcance: 23, velocidade: 27, dano: 14, recarga: 2 },
      { custo: 8, alcance: 28, velocidade: 32, dano: 20, recarga: 1.4 },
    ],
  },
  {
    id: 'aurora', categoria: 'defensivo', subtitulo: 'Área que cura', desbloqueio: 'r3', luz: true, nome: 'Aurora Restauradora', tecla: 'Barra',
    descricao: 'Cortinas de luz sobem do chão em volta da Violeta. Enquanto durarem, ela e os civis dentro da área recuperam vida.',
    limitacao: 'A área não anda com você e não bloqueia golpes. Recarga longa.',
    icone: 'lz_aurora', animacao: 'Braços abertos para os lados, rosto para cima',
    niveis: [
      { custo: 28, raio: 4, cura: 7, duracao: 5, recarga: 18 },
      { custo: 25, raio: 5, cura: 9, duracao: 6, recarga: 16 },
      { custo: 22, raio: 6, cura: 12, duracao: 7, recarga: 14 },
    ],
  },
  {
    id: 'bolha_lenta', categoria: 'defensivo', subtitulo: 'Câmera lenta para os inimigos', desbloqueio: 'r4', luz: true, nome: 'Bolha Lenta', tecla: 'Barra',
    descricao: 'Uma esfera onde o tempo demora a passar. Inimigos e disparos dentro dela ficam em câmera lenta. A Violeta continua na velocidade normal.',
    limitacao: 'Fica parada no lugar. Chefes só perdem parte da velocidade.',
    icone: 'lz_bolha', animacao: 'Mãos em concha que soltam a esfera',
    niveis: [
      { custo: 24, alcance: 14, raio: 4.5, ritmo: 0.4, duracao: 4, recarga: 14 },
      { custo: 22, alcance: 16, raio: 5.5, ritmo: 0.32, duracao: 5, recarga: 12 },
      { custo: 20, alcance: 18, raio: 6.5, ritmo: 0.25, duracao: 6, recarga: 10 },
    ],
  },
  {
    id: 'vagalumes', categoria: 'ofensivo', subtitulo: 'Luzes que atacam sozinhas', desbloqueio: 'r4', luz: true, nome: 'Vaga-lumes', tecla: 'Barra',
    descricao: 'Pequenas luzes giram em volta da Violeta e disparam sozinhas no inimigo mais próximo que já percebeu você. Deixam as mãos livres para outros poderes.',
    limitacao: 'Dano baixo por disparo. Apagam enquanto você está invisível e não atacam quem ainda não viu você.',
    icone: 'lz_vagalumes', animacao: 'Braço erguido, as luzes saem da palma da mão',
    niveis: [
      { custo: 22, quantidade: 3, dano: 6, alcance: 13, intervalo: 1.2, duracao: 9, recarga: 18 },
      { custo: 20, quantidade: 4, dano: 7, alcance: 15, intervalo: 1.1, duracao: 11, recarga: 16 },
      { custo: 18, quantidade: 5, dano: 9, alcance: 17, intervalo: 1, duracao: 13, recarga: 14 },
    ],
  },
];

export const ABILITY_BY_ID = Object.fromEntries(ABILITIES.map(a => [a.id, a]));

export const POWER_CATEGORIES = [
  { id: 'defensivo', nome: 'Defensivos', cor: '#7ee0c3', descricao: 'Proteger você e quem está por perto.' },
  { id: 'ofensivo', nome: 'Ofensivos', cor: '#ff7a95', descricao: 'Derrubar, empurrar e neutralizar.' },
  { id: 'mobilidade', nome: 'Mobilidade', cor: '#6fc3ff', descricao: 'Chegar mais alto, mais longe e mais rápido.' },
  { id: 'furtividade', nome: 'Furtividade', cor: '#b388ff', descricao: 'Sumir, não fazer barulho e economizar energia.' },
];

// Barra de atalhos: teclas 1 a 9 (os poderes com tecla fixa ficam de fora).
export const SLOT_COUNT = 9;
export const DEFAULT_LOADOUT = ['invisibilidade', 'campo', 'barreira', 'prisao', 'plataforma', 'grupo', 'explosao', 'arremesso', 'reflexao'];
// Atualização 7: segunda barra (troca com Y). Os poderes novos entram aqui quando são desbloqueados.
export const DEFAULT_LOADOUT_ALT = [null, null, null, null, null, null, null, null, null];
export const FIXED_LABEL = { KeyF: 'F', KeyQ: 'Q', KeyR: 'R', KeyV: 'V', KeyX: 'X', Space: 'Espaço' };

// Pontos de habilidade necessários para chegar a cada nível (índice = nível alvo).
export const UPGRADE_COST = [0, 0, 1, 2];

// XP total para cada nível de personagem.
// Índice = nível. Os primeiros valores são os originais; depois a curva fica mais lenta (nível máximo 20).
export const XP_TABLE = [0, 0, 120, 300, 560, 900, 1350, 1900, 2550, 3300, 4150, 5100, 6150, 7300, 8550, 9900, 11350, 12900, 14550, 16300, 18150];
