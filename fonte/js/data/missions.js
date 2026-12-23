// Missões orientadas a dados.
// Categorias (tipo): principal | secundaria | desafio | exploracao | evento (eventos são gerados em data/events.js)
// Início (inicio): 'auto' (começa sozinha) | 'local' (feixe de luz no mapa, aperte E ou aceite no diário)
//                  | 'diario' (aceitar no diário) | 'dialogo' (algum personagem oferece)
// requer: condição para ficar disponível (mesmo formato de condições dos diálogos, ex.: { missao: 'p1', estado: 'concluida' })
// Tipos de objetivo (todos ligados a ações reais no mundo 3D):
//   falar {npc, dialogo} · encontrar {npc, raio} · chegar {area:{x,z,r,yMin?}, rotulo?} · visitar {pontos:[{nome,x,z,r,yMin?}]}
//   interagir/investigar {alvo} · coletar {alvos:[ids]} · derrotar {grupo} · resgatar {grupo, total}
//   contar {evento, valor?, total} · manter {condicao:'invisivel', segundos} · semDetectar {area, checkpoint}
//   escapar {centro:{x,z}, raio, segundos, checkpoint} · canalizar {alvo, segundos, raio} · coletarEcos {total}
// Opcionais em qualquer objetivo: limite (s), checkpoint [x,z], falhaEvento (nome de evento que reinicia o objetivo), aoFalhar
// Recompensas: xp, moedas, pontos, itens, desbloqueiaPoderes, melhorias [[poder, nível]], efeitos
export const CATEGORIES = {
  principal: { nome: 'Principal', cor: '#ffc977' },
  secundaria: { nome: 'Secundária', cor: '#7ee0c3' },
  desafio: { nome: 'Desafio de poder', cor: '#b388ff' },
  exploracao: { nome: 'Exploração', cor: '#6fc3ff' },
  evento: { nome: 'Evento', cor: '#ff7a95' },
};

const TERRENO = { x: 66, z: 80 };

export const MISSIONS = [
  // ===================== PRINCIPAIS =====================
  {
    id: 'p1', titulo: 'Primeiros Passos', tipo: 'principal', regiao: 'vila', capitulo: 1, inicio: 'auto',
    resumo: 'Sábado de sol na Vila Jacarandá. Antes de qualquer coisa, Violeta quer andar pelo bairro, rever os vizinhos e lembrar por que gosta tanto daqui.',
    local: { x: -26, z: -8, nome: 'Sua casa' },
    objetivos: [
      { id: 'esquina', tipo: 'chegar', area: { x: 0, z: 0, r: 5 }, rotulo: 'Esquina das Acácias com a Av. Jacarandá',
        texto: 'Vá até a esquina da Rua das Acácias com a Avenida Jacarandá', dica: 'Siga o marcador amarelo. WASD anda, Shift corre.' },
      { id: 'cantos', tipo: 'visitar', texto: 'Conheça os quatro cantos da vila',
        pontos: [{ nome: 'Praça Ipê', x: 28, z: 30, r: 12 }, { nome: 'Mercadinho Sol', x: -15, z: 9, r: 6 },
          { nome: 'Portão da Escola Horizonte', x: 0, z: -60, r: 6 }, { nome: 'Rua do Trilho', x: -45, z: 30, r: 8 }],
        dica: 'Qualquer ordem. Aperte M para ver os quatro pontos no mapa.' },
      { id: 'achar_bia', tipo: 'encontrar', npc: 'bia', raio: 4, texto: 'Encontre a Bia na Praça Ipê' },
      { id: 'falar_bia', tipo: 'falar', npc: 'bia', dialogo: 'p1_bia', texto: 'Converse com a Bia' },
      { id: 'caio', tipo: 'falar', npc: 'caio', dialogo: 'p1_caio', texto: 'Volte e encontre o Caio na frente da casa dele' },
    ],
    recompensas: { xp: 80, moedas: 10, efeitos: [{ tipo: 'toast', texto: 'Recompensa de exploração: mapa completo da Vila Jacarandá.' }] },
  },
  {
    id: 'p2', titulo: 'Poderes Instáveis', tipo: 'principal', regiao: 'vila', capitulo: 1, inicio: 'local',
    requer: { missao: 'p1', estado: 'concluida' },
    resumo: 'Desde ontem, a energia nas mãos da Violeta pisca sozinha. No terreno baldio do fim da avenida, longe de todo mundo, ela vai testar até onde vai o controle.',
    local: { x: -27.5, z: -6, nome: 'Sua casa' },
    objetivos: [
      { id: 'ir', tipo: 'chegar', area: { x: TERRENO.x, z: TERRENO.z, r: 9 }, rotulo: 'Terreno baldio, fim da Av. Jacarandá',
        texto: 'Vá ao terreno baldio no fim da Avenida Jacarandá' },
      { id: 'invis', tipo: 'manter', condicao: 'invisivel', segundos: 6, texto: 'Fique invisível por 6 segundos seguidos',
        dica: 'Aperte 1. A energia drena enquanto você está invisível.' },
      { id: 'sensor', tipo: 'contar', evento: 'sensorTreino', total: 1, falhaEvento: 'sensorFalhou',
        texto: 'Atravesse a linha de lasers do terreno sem ser vista', dica: 'Os lasers vermelhos ficam entre os dois postes. Fique invisível antes de passar.' },
      { id: 'campo', tipo: 'contar', evento: 'poder', valor: 'campo', total: 3, texto: 'Use o Campo de Força 3 vezes', dica: 'Aperte 2. Ele tem recarga de alguns segundos.' },
      { id: 'latas', tipo: 'contar', evento: 'alvo', total: 5, texto: 'Derrube 5 latas com o Pulso ou o Campo de Força',
        aoIniciar: [{ tipo: 'treino', modo: 'alvos' }] },
    ],
    recompensas: { xp: 120, pontos: 1, desbloqueiaPoderes: ['barreira', 'plataforma', 'impulso'], efeitos: [{ tipo: 'dialogo', id: 'p2_fim' }] },
  },
  {
    id: 'p3', titulo: 'Um Dia Diferente', tipo: 'principal', regiao: 'vila', capitulo: 1, inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Um domingo comum, ou quase. Café com a mãe, trabalho da escola, pão quentinho, patinete quebrado e videogame com o melhor amigo.',
    local: { x: -21, z: -8, nome: 'Varanda da Helena' },
    objetivos: [
      { id: 'cafe', tipo: 'falar', npc: 'helena', dialogo: 'p3_helena', texto: 'Tome café da manhã com sua mãe' },
      { id: 'escola', tipo: 'interagir', alvo: 'caixa_escola', texto: 'Deixe o trabalho de ciências na caixa de entregas da escola',
        aoIniciar: [{ tipo: 'interagivel', id: 'caixa_escola', ativo: true }], aoConcluir: [{ tipo: 'interagivel', id: 'caixa_escola', ativo: false }] },
      { id: 'pao', tipo: 'falar', npc: 'nestor', dialogo: 'p3_nestor', texto: 'Compre pão no Mercadinho Sol' },
      { id: 'patinete', tipo: 'interagir', alvo: 'patinete', texto: 'Conserte o patinete da Bia na praça',
        aoIniciar: [{ tipo: 'interagivel', id: 'patinete', ativo: true }],
        aoConcluir: [{ tipo: 'interagivel', id: 'patinete', ativo: false }, { tipo: 'dialogo', id: 'p3_bia' }] },
      { id: 'ilda', tipo: 'falar', npc: 'ilda', dialogo: 'p3_ilda', texto: 'Leve um pão para a Dona Ilda' },
      { id: 'jogo', tipo: 'falar', npc: 'caio', dialogo: 'p3_caio', texto: 'Encontre o Caio para a partida de videogame' },
    ],
    recompensas: { xp: 120, moedas: 20, itens: [['barra_turbo', 1]], desbloqueiaPoderes: ['salto', 'flutuacao'] },
  },
  {
    id: 'p4', titulo: 'Sinais Estranhos', tipo: 'principal', regiao: 'vila', capitulo: 1, inicio: 'local',
    requer: { missao: 'p3', estado: 'concluida' },
    resumo: 'O rádio do Caio capta um chiado numa frequência que ninguém usa. Alguém está transmitindo de dentro da Vila Jacarandá.',
    local: { x: -8.5, z: -7, nome: 'Casa do Caio' },
    objetivos: [
      { id: 'radio', tipo: 'falar', npc: 'caio', dialogo: 'p4_caio', texto: 'Ouça o que o Caio captou no rádio',
        aoIniciar: [{ tipo: 'tempo', valor: 'entardecer' }] },
      { id: 'sinais', tipo: 'coletar', alvos: ['sinal_a', 'sinal_b', 'sinal_c'], texto: 'Meça o sinal em três pontos do bairro',
        dica: 'Os três pontos aparecem no mapa como marcadores. Aperte E perto de cada antena improvisada.',
        aoIniciar: [{ tipo: 'interagivel', id: 'sinal_a', ativo: true }, { tipo: 'interagivel', id: 'sinal_b', ativo: true }, { tipo: 'interagivel', id: 'sinal_c', ativo: true }] },
      { id: 'pneus', tipo: 'investigar', alvo: 'marcas_pneu', texto: 'Investigue as marcas de pneu na Rua do Trilho',
        aoIniciar: [{ tipo: 'interagivel', id: 'marcas_pneu', ativo: true }], aoConcluir: [{ tipo: 'interagivel', id: 'marcas_pneu', ativo: false }] },
      { id: 'nestor', tipo: 'falar', npc: 'nestor', dialogo: 'p4_nestor', texto: 'Pergunte ao Seu Nestor sobre a van preta' },
      { id: 'observar', tipo: 'semDetectar', area: { x: -36, z: 16, r: 5, yMin: 4 }, checkpoint: [-20, 26],
        texto: 'Observe o galpão do telhado da casa rosa sem ser detectada',
        dica: 'Uma sentinela vigia a rua. Use plataformas (5) para subir no telhado e invisibilidade (1) se ela se aproximar.',
        aoIniciar: [{ tipo: 'spawn', grupo: 'vigia_galpao' }],
        aoConcluir: [{ tipo: 'despawn', grupo: 'vigia_galpao' }, { tipo: 'dialogo', id: 'p4_obs' }] },
      { id: 'contar', tipo: 'falar', npc: 'caio', dialogo: 'p4_fim', texto: 'Conte ao Caio o que você viu' },
    ],
    recompensas: { xp: 160, pontos: 1, desbloqueiaPoderes: ['prisao', 'grupo', 'reflexao'], efeitos: [{ tipo: 'missao', id: 'm1' }] },
  },
  {
    id: 'm1', titulo: 'Luzes Apagadas', tipo: 'principal', regiao: 'vila', capitulo: 1, inicio: 'dialogo',
    requer: { missao: 'p4', estado: 'concluida' },
    resumo: 'Um apagão estranho tomou a Vila Jacarandá. Drones que ninguém reconhece estão no céu.',
    local: { x: -22.5, z: -9.5, nome: 'Varanda da Helena' },
    objetivos: [
      { id: 'mae', tipo: 'falar', npc: 'helena', dialogo: 'm1_helena', texto: 'Fale com sua mãe na varanda',
        dica: 'Aproxime-se da Helena e aperte E.' },
      { id: 'caio', tipo: 'falar', npc: 'caio', dialogo: 'm1_caio', texto: 'Procure o Caio na casa ao lado',
        aoIniciar: [{ tipo: 'tempo', valor: 'apagao' }, { tipo: 'toast', texto: 'As luzes do bairro inteiro se apagaram.' }] },
      { id: 'praca', tipo: 'chegar', area: { x: 28, z: 30, r: 13 }, texto: 'Vá até a Praça Ipê', rotulo: 'Praça Ipê',
        dica: 'Siga a Avenida Jacarandá para o sul. Aperte M para abrir o mapa.' },
      { id: 'proteger', tipo: 'derrotar', grupo: 'praca_drones', texto: 'Proteja os vizinhos e derrube as sentinelas',
        aoIniciar: [{ tipo: 'civis', grupo: 'praca' }, { tipo: 'spawn', grupo: 'praca_drones' },
          { tipo: 'dica', texto: 'Perto dos vizinhos, aperte 6 para a Proteção de Grupo. Use F ou clique para o Pulso de Força.' }],
        aoConcluir: [{ tipo: 'dialogo', id: 'm1_pos_praca' }] },
      { id: 'galpao', tipo: 'chegar', area: { x: -50, z: 46, r: 6 }, texto: 'Entre no pátio do galpão sem acionar os sensores', rotulo: 'Galpão 3, Rua do Trilho',
        aoIniciar: [{ tipo: 'sensores', ativo: true }, { tipo: 'spawn', grupo: 'galpao_agentes' },
          { tipo: 'dica', texto: 'Aperte 1 para ficar invisível. Os lasers do portão não detectam você assim.' }] },
      { id: 'agentes', tipo: 'derrotar', grupo: 'galpao_agentes', texto: 'Neutralize os agentes no pátio',
        dica: 'Prenda um agente com 4 (Esfera-Prisão) e aperte E perto dele para neutralizá-lo.',
        aoConcluir: [{ tipo: 'item', id: 'cartao_veu', qtd: 1 }, { tipo: 'dialogo', id: 'm1_cartao' }] },
      { id: 'torre', tipo: 'interagir', alvo: 'transmissor', texto: 'Suba na caixa d\'água e desative o transmissor',
        dica: 'Suba nos caixotes até o telhado do galpão. Depois use 5 (Plataforma): mire para cima para degraus, reto para pontes.',
        aoIniciar: [{ tipo: 'interagivel', id: 'transmissor', ativo: true }],
        aoConcluir: [{ tipo: 'tempo', valor: 'noite' }, { tipo: 'item', id: 'insignia_veu', qtd: 1 },
          { tipo: 'interagivel', id: 'transmissor', ativo: false }, { tipo: 'dialogo', id: 'm1_transmissor' }] },
      { id: 'volta', tipo: 'falar', npc: 'caio', dialogo: 'm1_final', texto: 'Volte e converse com o Caio' },
    ],
    recompensas: { xp: 260, pontos: 1, moedas: 30, itens: [['barra_turbo', 2]], desbloqueiaPoderes: ['explosao', 'arremesso'],
      efeitos: [{ tipo: 'flag', id: 'capitulo1', valor: true }] },
  },
  {
    id: 'p5', titulo: 'Operação Noturna', tipo: 'principal', regiao: 'vila', capitulo: 1, inicio: 'local',
    requer: { missao: 'm1', estado: 'concluida' },
    resumo: 'O cartão de acesso abre o Galpão 3. Lá dentro devem estar as respostas sobre o Projeto Penumbra. Entrar sem ser vista é a parte fácil.',
    local: { x: -50, z: 31, nome: 'Rua do Trilho, em frente ao Galpão 3' },
    objetivos: [
      { id: 'patio', tipo: 'chegar', area: { x: -50, z: 44, r: 6 }, rotulo: 'Pátio do Galpão 3', texto: 'Volte ao pátio do Galpão 3',
        aoIniciar: [{ tipo: 'tempo', valor: 'noite' }] },
      { id: 'porta', tipo: 'interagir', alvo: 'porta_galpao', texto: 'Use o cartão de acesso na porta de enrolar',
        aoIniciar: [{ tipo: 'interagivel', id: 'porta_galpao', ativo: true }],
        aoConcluir: [{ tipo: 'interagivel', id: 'porta_galpao', ativo: false }, { tipo: 'flag', id: 'galpao_aberto', valor: true }] },
      { id: 'entrar', tipo: 'semDetectar', area: { x: -50, z: 61.5, r: 3.5 }, checkpoint: [-50, 46],
        texto: 'Entre no galpão e chegue à sala dos fundos sem ser detectada',
        dica: 'Câmeras e agentes vigiam o galpão. Use as prateleiras como cobertura ou fique invisível (1).',
        aoIniciar: [{ tipo: 'spawn', grupo: 'galpao_interior' }, { tipo: 'cameras', ativo: true }] },
      { id: 'docs', tipo: 'coletar', alvos: ['doc_1', 'doc_2', 'doc_3'], texto: 'Encontre os documentos do Projeto Penumbra',
        aoIniciar: [{ tipo: 'interagivel', id: 'doc_1', ativo: true }, { tipo: 'interagivel', id: 'doc_2', ativo: true }, { tipo: 'interagivel', id: 'doc_3', ativo: true }] },
      { id: 'terminal', tipo: 'canalizar', alvo: 'terminal', segundos: 8, raio: 3, texto: 'Copie os arquivos do terminal (fique perto até terminar)',
        aoIniciar: [{ tipo: 'interagivel', id: 'terminal', ativo: true }],
        aoConcluir: [{ tipo: 'interagivel', id: 'terminal', ativo: false }, { tipo: 'item', id: 'pendrive', qtd: 1 }] },
      { id: 'fuga', tipo: 'escapar', centro: { x: -50, z: 59 }, raio: 40, segundos: 40, checkpoint: [-44, 61],
        texto: 'Fuja! Saia de perto do galpão antes que os reforços cheguem',
        aoIniciar: [{ tipo: 'cameras', ativo: false }, { tipo: 'alarme' }, { tipo: 'spawn', grupo: 'reforco_galpao' }],
        aoConcluir: [{ tipo: 'despawn', grupo: 'reforco_galpao' }, { tipo: 'despawn', grupo: 'galpao_interior' }] },
      { id: 'caio', tipo: 'falar', npc: 'caio', dialogo: 'p5_fim', texto: 'Mostre os arquivos ao Caio' },
    ],
    recompensas: { xp: 320, pontos: 2, moedas: 40, efeitos: [{ tipo: 'flag', id: 'operacao_noturna', valor: true }] },
  },

  // ===================== SECUNDÁRIAS =====================
  {
    id: 's1', titulo: 'Pipoca no Telhado', tipo: 'secundaria', regiao: 'vila', inicio: 'dialogo', oferecidaPor: 'ilda',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'A gata da Dona Ilda subiu no telhado do sobrado amarelo e não quer descer.',
    local: { x: 13, z: -9.5, nome: 'Varanda da Dona Ilda' },
    objetivos: [
      { id: 'subir', tipo: 'interagir', alvo: 'pipoca', texto: 'Alcance a Pipoca no telhado do sobrado amarelo',
        dica: 'O sobrado não tem escada. Plataformas (5) resolvem.',
        aoIniciar: [{ tipo: 'interagivel', id: 'pipoca', ativo: true }, { tipo: 'item', id: 'racao', qtd: 1 }],
        aoConcluir: [{ tipo: 'interagivel', id: 'pipoca', ativo: false }, { tipo: 'flag', id: 'pipoca_salva', valor: true },
          { tipo: 'item', id: 'racao', qtd: -1 }] },
      { id: 'entregar', tipo: 'falar', npc: 'ilda', dialogo: 's1_fim', texto: 'Conte para a Dona Ilda que a Pipoca está bem' },
    ],
    recompensas: { xp: 90, moedas: 15, itens: [['curativo', 2]], efeitos: [{ tipo: 'afinidade', npc: 'ilda', valor: 15 }] },
  },
  {
    id: 's3', titulo: 'Peças Perdidas', tipo: 'secundaria', regiao: 'vila', inicio: 'dialogo', oferecidaPor: 'caio',
    requer: { missao: 'p1', estado: 'concluida' },
    resumo: 'O Caio estava montando um rádio novo e perdeu três peças pelo bairro no caminho de volta da sucata.',
    local: { x: -9, z: -9, nome: 'Casa do Caio' },
    objetivos: [
      { id: 'pecas', tipo: 'coletar', alvos: ['peca_1', 'peca_2', 'peca_3'], texto: 'Encontre as 3 peças de rádio espalhadas pela vila',
        dica: 'As peças brilham um pouco. Os pontos aproximados aparecem no mapa.',
        aoIniciar: [{ tipo: 'interagivel', id: 'peca_1', ativo: true }, { tipo: 'interagivel', id: 'peca_2', ativo: true }, { tipo: 'interagivel', id: 'peca_3', ativo: true }] },
      { id: 'devolver', tipo: 'falar', npc: 'caio', dialogo: 's3_fim', texto: 'Devolva as peças ao Caio' },
    ],
    recompensas: { xp: 70, moedas: 15, itens: [['barra_turbo', 1]], efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 8 }] },
  },

  // ===================== EXPLORAÇÃO =====================
  {
    id: 's2', titulo: 'Ecos de Memória', tipo: 'exploracao', regiao: 'vila', inicio: 'auto',
    resumo: 'Fragmentos de luz violeta espalhados pelo bairro. Cada um guarda uma lembrança de quando seus poderes surgiram.',
    objetivos: [
      { id: 'ecos', tipo: 'coletarEcos', total: 3, texto: 'Encontre os ecos de memória',
        dica: 'Um está num telhado, outro atrás do galpão, e um só aparece quando você está invisível.' },
    ],
    recompensas: { xp: 120, pontos: 1, efeitos: [{ tipo: 'dialogo', id: 'ecos_fim' }] },
  },
  {
    id: 'e1', titulo: 'Mirantes da Vila', tipo: 'exploracao', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Do alto, a Vila Jacarandá parece outra. Alcance os quatro pontos mais altos do bairro.',
    local: { x: 27, z: -8, nome: 'Em frente ao sobrado amarelo' },
    objetivos: [
      { id: 'alto', tipo: 'visitar', texto: 'Alcance os quatro mirantes',
        pontos: [{ nome: 'Telhado do sobrado amarelo', x: 27, z: -17, r: 5, yMin: 8.8 }, { nome: 'Telhado do Mercadinho Sol', x: -15, z: 18, r: 6, yMin: 4.5 },
          { nome: 'Telhado do Galpão 3', x: -50, z: 59, r: 11, yMin: 6 }, { nome: 'Topo da caixa d\'água', x: -50, z: 77, r: 3.6, yMin: 13.8 }],
        dica: 'Plataformas (5): mire para cima para criar degraus.' },
    ],
    recompensas: { xp: 150, pontos: 1, melhorias: [['barreira', 2]] },
  },
  {
    id: 'e2', titulo: 'Assinaturas na Vila', tipo: 'exploracao', regiao: 'vila', inicio: 'diario',
    requer: { missao: 'p1', estado: 'concluida' },
    resumo: 'Alguém anda deixando um grafite de olho fechado pelos muros do bairro. Fotografe todos antes que a prefeitura apague.',
    local: { x: 43.9, z: 30, nome: 'Muro grafitado da praça' },
    objetivos: [
      { id: 'tags', tipo: 'coletar', alvos: ['tag_1', 'tag_2', 'tag_3', 'tag_4'], texto: 'Fotografe os quatro grafites de olho fechado',
        aoIniciar: [1, 2, 3, 4].map(i => ({ tipo: 'interagivel', id: 'tag_' + i, ativo: true })) },
    ],
    recompensas: { xp: 90, moedas: 20, efeitos: [{ tipo: 'flag', id: 'grafites', valor: true }] },
  },

  // ===================== DESAFIOS DE PODER =====================
  {
    id: 'd1', titulo: 'Tiro ao Alvo', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Derrube 8 latas em 40 segundos usando o Pulso de Força ou o Campo de Força.',
    local: { x: 62, z: 78, nome: 'Terreno baldio' },
    objetivos: [{ id: 'latas', tipo: 'contar', evento: 'alvo', total: 8, limite: 40, texto: 'Derrube 8 latas antes do tempo acabar',
      aoIniciar: [{ tipo: 'treino', modo: 'alvos' }] }],
    recompensas: { xp: 60, melhorias: [['pulso', 2]] },
  },
  {
    id: 'd2', titulo: 'Fantasma', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'd1', estado: 'concluida' },
    resumo: 'Atravesse a linha de lasers três vezes, invisível, em menos de 45 segundos. Um deslize e começa de novo.',
    local: { x: 53.5, z: 77, nome: 'Linha de lasers do terreno' },
    objetivos: [{ id: 'passar', tipo: 'contar', evento: 'sensorTreino', total: 3, limite: 45, falhaEvento: 'sensorFalhou',
      texto: 'Atravesse a linha de lasers 3 vezes sem ser vista' }],
    recompensas: { xp: 70, melhorias: [['invisibilidade', 2]] },
  },
  {
    id: 'd3', titulo: 'Escalada', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Passe pelos cinco anéis de luz que sobem pelo terreno, usando só plataformas, em 75 segundos.',
    local: { x: 71, z: 76, nome: 'Anéis do terreno' },
    objetivos: [{ id: 'aneis', tipo: 'contar', evento: 'anel', total: 5, limite: 75, texto: 'Atravesse os 5 anéis de luz',
      aoIniciar: [{ tipo: 'treino', modo: 'aneis' }] }],
    recompensas: { xp: 80, melhorias: [['plataforma', 2]] },
  },
  {
    id: 'd4', titulo: 'Muralha', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'd3', estado: 'concluida' },
    resumo: 'Um lançador de bolinhas de tênis velho vai disparar sem parar. Bloqueie 10 com o Escudo, a Barreira ou a cúpula.',
    local: { x: 62, z: 74, nome: 'Lançador de bolinhas' },
    objetivos: [{ id: 'bloquear', tipo: 'contar', evento: 'bloqueio', total: 10, limite: 50, texto: 'Bloqueie 10 bolinhas',
      aoIniciar: [{ tipo: 'treino', modo: 'lancador' }], aoConcluir: [{ tipo: 'treino', modo: 'parar' }], aoFalhar: [{ tipo: 'treino', modo: 'parar' }] }],
    recompensas: { xp: 90, melhorias: [['escudo', 2]] },
  },

  // ===================== ATUALIZAÇÃO 4: COMBATE AVANÇADO =====================
  {
    id: 'c1', titulo: 'Pátio de Testes', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Atrás da Escola Horizonte, o Véu montou um pátio para treinar as equipes novas: soldados com escudo, atiradores, especialistas em contenção, caçadores e uma unidade pesada. Eles conhecem os seus escudos. Mostre que você é mais do que uma barreira.',
    local: { x: 66, z: -61, nome: 'Entrada do Pátio de Testes' },
    objetivos: [
      { id: 'ir', tipo: 'chegar', area: { x: 66, z: -76, r: 11 }, rotulo: 'Pátio de Testes do Véu', texto: 'Entre no pátio de testes atrás da Escola Horizonte' },
      { id: 'onda1', tipo: 'derrotar', grupo: 'arena_onda1', checkpoint: [66, -62], texto: 'Derrote a primeira equipe: soldados e um atirador',
        dica: 'B esquiva. Levante o Escudo (Q) bem quando o inimigo piscar branco: bloqueio perfeito e contra-ataque com F.',
        aoIniciar: [{ tipo: 'spawn', grupo: 'arena_onda1' }] },
      { id: 'onda2', tipo: 'derrotar', grupo: 'arena_onda2', checkpoint: [66, -62], texto: 'Derrote a equipe de contenção e o caçador',
        dica: 'O Caçador segue rastros e faz varreduras: parada, invisível, você não aparece. Campo de Força destrói armadilhas.',
        aoIniciar: [{ tipo: 'spawn', grupo: 'arena_onda2' }] },
      { id: 'onda3', tipo: 'derrotar', grupo: 'arena_onda3', checkpoint: [66, -62], texto: 'Derrote a Unidade Pesada e a escolta',
        dica: 'Golpes laranja racham o Escudo. Vermelhos não podem ser bloqueados: esquive ou pule o pisão.',
        aoIniciar: [{ tipo: 'spawn', grupo: 'arena_onda3' }] },
    ],
    recompensas: { xp: 320, pontos: 1, moedas: 30 },
  },
  {
    id: 'c2', titulo: 'Ressonância', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'c1', estado: 'concluida' },
    resumo: 'O Véu ligou sua arma mais nova: a VX-9, uma unidade experimental que sente perturbações nos campos de força. Ela vai estudar cada escudo seu. Derrote-a em três fases.',
    local: { x: 70, z: -61, nome: 'Pátio de Testes' },
    objetivos: [
      { id: 'ir', tipo: 'chegar', area: { x: 66, z: -76, r: 9 }, rotulo: 'Centro do Pátio de Testes', texto: 'Vá ao centro do pátio de testes' },
      { id: 'chefe', tipo: 'derrotar', grupo: 'chefe_vx9', checkpoint: [66, -63], texto: 'Derrote a VX-9 Ressonância',
        dica: 'Depois do Impacto sísmico ela fica sobreaquecida: ataque! Golpes fortes interrompem o Pulso disruptor.',
        aoIniciar: [{ tipo: 'spawn', grupo: 'chefe_vx9' }] },
    ],
    recompensas: { xp: 600, pontos: 2, moedas: 60, efeitos: [{ tipo: 'flag', id: 'vx9_derrotada', valor: true }] },
  },

  // ===================== ATUALIZAÇÃO 7: DESAFIOS DE HABILIDADE =====================
  // Opcionais, espalhados pela cidade. XP sobe com a dificuldade e cada um dá uma melhoria permanente de energia.
  {
    id: 'h1', titulo: 'Circuito dos Telhados', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Passe por quatro telhados da vila em até 2 minutos sem pisar na rua por muito tempo. Pulo, Flutuação, Plataformas e Investida ajudam.',
    local: { x: -20, z: -13, nome: 'Rua da sua casa' },
    objetivos: [{ id: 'telhados', tipo: 'visitar', limite: 120, texto: 'Passe pelos 4 telhados do circuito',
      pontos: [{ nome: 'Telhado da sua casa', x: -26, z: -17, r: 4.5, yMin: 5 }, { nome: 'Telhado do Mercadinho Sol', x: -15, z: 18, r: 6, yMin: 4.5 },
        { nome: 'Telhado do sobrado amarelo', x: 27, z: -17, r: 5, yMin: 8.8 }, { nome: 'Telhado da Escola Horizonte', x: 0, z: -80, r: 20, yMin: 10.4 }] }],
    recompensas: { xp: 140, efeitos: [{ tipo: 'energiaMax', valor: 5 }] },
  },
  {
    id: 'h2', titulo: 'Mãos de Luz', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Derrote a equipe de treino usando só Pulso de Força e Disparo de Energia. Defesa e movimento valem (Escudo, Impulso, Salto, Flutuação, Invisibilidade). Qualquer outro poder encerra o desafio.',
    local: { x: 60, z: -61, nome: 'Portão lateral do Pátio de Testes' },
    objetivos: [{ id: 'luz', tipo: 'derrotar', grupo: 'desafio_luz', limite: 120, texto: 'Derrote a equipe só com Pulso e Disparo',
      permitidos: ['pulso', 'disparo', 'escudo', 'impulso', 'salto', 'flutuacao', 'invisibilidade'],
      aoIniciar: [{ tipo: 'spawn', grupo: 'desafio_luz' }], aoFalhar: [{ tipo: 'despawn', grupo: 'desafio_luz' }] }],
    recompensas: { xp: 160, efeitos: [{ tipo: 'energiaMax', valor: 5 }] },
  },
  {
    id: 'h3', titulo: 'Véu Silencioso', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Atravesse o Pátio de Testes até o painel do fundo sem ser detectada pelas sentinelas. Invisibilidade, Distorção e paciência.',
    local: { x: 66, z: -61, nome: 'Entrada do Pátio de Testes' },
    objetivos: [{ id: 'sombra', tipo: 'semDetectar', area: { x: 66, z: -88, r: 3 }, limite: 150, rotulo: 'Painel do fundo do pátio', texto: 'Chegue ao painel do fundo do pátio sem ser vista',
      aoIniciar: [{ tipo: 'spawn', grupo: 'desafio_sombra' }], aoConcluir: [{ tipo: 'despawn', grupo: 'desafio_sombra' }], aoFalhar: [{ tipo: 'despawn', grupo: 'desafio_sombra' }] }],
    recompensas: { xp: 180, pontos: 1, efeitos: [{ tipo: 'energiaMax', valor: 5 }] },
  },
  {
    id: 'h4', titulo: 'Muralha Perfeita', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Faça 5 bloqueios perfeitos (Escudo levantado bem quando o golpe vai acertar) contra uma dupla de soldados em até 90 segundos.',
    local: { x: 72, z: -61, nome: 'Canto do Pátio de Testes' },
    objetivos: [{ id: 'bloqueios', tipo: 'contar', evento: 'bloqueioPerfeito', total: 5, limite: 90, texto: 'Faça 5 bloqueios perfeitos',
      aoIniciar: [{ tipo: 'spawn', grupo: 'desafio_muralha' }], aoConcluir: [{ tipo: 'despawn', grupo: 'desafio_muralha' }], aoFalhar: [{ tipo: 'despawn', grupo: 'desafio_muralha' }] }],
    recompensas: { xp: 150, efeitos: [{ tipo: 'energiaMax', valor: 5 }] },
  },
  {
    id: 'h5', titulo: 'Corrente de Combos', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Encadeie 5 combos ou combinações de poderes contra uma equipe de treino em até 100 segundos.',
    local: { x: 56, z: -66, nome: 'Lado oeste do Pátio de Testes' },
    objetivos: [{ id: 'combos', tipo: 'contar', evento: 'combo', total: 5, limite: 100, texto: 'Faça 5 combos ou combinações',
      aoIniciar: [{ tipo: 'spawn', grupo: 'desafio_combos' }], aoConcluir: [{ tipo: 'despawn', grupo: 'desafio_combos' }], aoFalhar: [{ tipo: 'despawn', grupo: 'desafio_combos' }] }],
    recompensas: { xp: 170, efeitos: [{ tipo: 'energiaMax', valor: 5 }] },
  },
  {
    id: 'h6', titulo: 'Resgate Relâmpago', tipo: 'desafio', regiao: 'vila', inicio: 'local',
    requer: { missao: 'p2', estado: 'concluida' },
    resumo: 'Cinco vizinhos ficaram presos na praça enquanto drones de treino do Véu sobrevoam. Alcance pelo menos quatro deles e leve-os para longe do perigo em 60 segundos.',
    local: { x: 14, z: 30, nome: 'Entrada da praça' },
    objetivos: [{ id: 'resgate', tipo: 'contar', evento: 'resgateDesafio', total: 4, limite: 60, texto: 'Chegue perto dos vizinhos para levá-los a salvo',
      aoIniciar: [{ tipo: 'civisDesafio', grupo: 'desafio_resgate' }, { tipo: 'spawn', grupo: 'desafio_drones' }],
      aoConcluir: [{ tipo: 'civisDesafio', grupo: null }, { tipo: 'despawn', grupo: 'desafio_drones' }],
      aoFalhar: [{ tipo: 'civisDesafio', grupo: null }, { tipo: 'despawn', grupo: 'desafio_drones' }] }],
    recompensas: { xp: 160, efeitos: [{ tipo: 'energiaMax', valor: 5 }] },
  },

  // ===================== ATUALIZAÇÃO 8: CAPÍTULO 3 · SOMBRAS NO CENTRO =====================
  // Região nova: o Centro (world/centro.js), a leste da vila pela Avenida Jacarandá.
  // Os poderes de sombra despertam no meio das missões (efeito "despertar") e entram na 2ª barra (Y).
  {
    id: 'q1', titulo: 'Sombras no Centro', tipo: 'principal', regiao: 'centro', capitulo: 3, inicio: 'local',
    requer: { missao: 'p5', estado: 'concluida' },
    resumo: 'O pendrive do galpão aponta para a torre de transmissão do Centro. Dizem que lá as sombras andam sozinhas depois que o sol se põe.',
    local: { x: 88, z: -3, nome: 'Fim da Avenida Jacarandá' },
    objetivos: [
      { id: 'ir', tipo: 'chegar', area: { x: 128, z: 17, r: 12 }, rotulo: 'Praça da Estação', texto: 'Siga a Avenida Jacarandá até o Centro e vá à Praça da Estação',
        dica: 'O Centro fica no fim da avenida, a leste da vila. Aperte M para ver o mapa do Centro.',
        aoIniciar: [{ tipo: 'banner', titulo: 'Capítulo 3', texto: 'Sombras no Centro' }, { tipo: 'tempo', valor: 'entardecer' }, { tipo: 'dialogo', id: 'q1_caio' }],
        aoConcluir: [{ tipo: 'regiao', id: 'centro' }] },
      { id: 'lara', tipo: 'falar', npc: 'lara', dialogo: 'q1_lara', texto: 'Converse com a jornalista na praça' },
      { id: 'fenda', tipo: 'investigar', alvo: 'fenda_sombra', texto: 'Investigue a fenda escura perto do chafariz',
        aoIniciar: [{ tipo: 'interagivel', id: 'fenda_sombra', ativo: true }],
        aoConcluir: [{ tipo: 'interagivel', id: 'fenda_sombra', ativo: false }, { tipo: 'despertar', poder: 'teleporte_sombrio' }, { tipo: 'dialogo', id: 'q1_fenda' }, { tipo: 'spawn', grupo: 'q1_vigias' }] },
      { id: 'vigias', tipo: 'derrotar', grupo: 'q1_vigias', checkpoint: [124, 6], texto: 'Agentes do Véu viram tudo: derrote-os usando o Teleporte Sombrio',
        dica: 'Aperte Y para a barra 2 e use o Teleporte Sombrio mirando num agente. Você reaparece nas costas dele: ataque logo em seguida para causar mais dano.' },
      { id: 'contar', tipo: 'falar', npc: 'lara', dialogo: 'q1_fim', texto: 'Volte até a Lara' },
    ],
    recompensas: { xp: 280, pontos: 1, moedas: 30 },
  },
  {
    id: 'q2', titulo: 'Correntes da Penumbra', tipo: 'principal', regiao: 'centro', capitulo: 3, inicio: 'local',
    requer: { missao: 'q1', estado: 'concluida' },
    resumo: 'A Lara recebeu uma denúncia: homens do Véu estão tirando caixas do cofre do Banco Aurora à noite, com funcionários presos lá dentro.',
    local: { x: 124, z: 6, nome: 'Praça da Estação, perto da Lara' },
    objetivos: [
      { id: 'banco', tipo: 'chegar', area: { x: 164, z: -10, r: 7 }, rotulo: 'Em frente ao Banco Aurora', texto: 'Vá até a frente do Banco Aurora',
        aoIniciar: [{ tipo: 'tempo', valor: 'noite' }],
        aoConcluir: [{ tipo: 'civis', grupo: 'q2_refens' }, { tipo: 'spawn', grupo: 'q2_assalto' }, { tipo: 'despertar', poder: 'correntes_sombra' }, { tipo: 'dialogo', id: 'q2_desperta' }] },
      { id: 'acorrentar', tipo: 'contar', evento: 'acorrentado', total: 2, grupo: 'q2_assalto', texto: 'Prenda os assaltantes com as Correntes de Sombra',
        dica: 'Barra 2 (Y): mire num assaltante e use as Correntes de Sombra. Quem estiver perto dele também fica preso.' },
      { id: 'refens', tipo: 'derrotar', grupo: 'q2_assalto', checkpoint: [156, -4], texto: 'Derrote o resto do bando e proteja os funcionários' },
      { id: 'fim', tipo: 'falar', npc: 'lara', dialogo: 'q2_fim', texto: 'Conte para a Lara o que estavam levando' },
    ],
    recompensas: { xp: 320, pontos: 1, moedas: 40, itens: [['curativo', 2]] },
  },
  {
    id: 'q3', titulo: 'Reflexo no Metrô', tipo: 'principal', regiao: 'centro', capitulo: 3, inicio: 'local',
    requer: { missao: 'q2', estado: 'concluida' },
    resumo: 'As caixas do cofre vão sair num trem do Véu parado na Estação Aurora. A rota está no painel do fundo da plataforma. Só que a estação está cheia de guardas.',
    local: { x: 124, z: 6, nome: 'Praça da Estação, perto da Lara' },
    objetivos: [
      { id: 'plano', tipo: 'falar', npc: 'lara', dialogo: 'q3_lara', texto: 'Ouça o plano da Lara', aoIniciar: [{ tipo: 'tempo', valor: 'noite' }] },
      { id: 'entrada', tipo: 'chegar', area: { x: 152, z: 11, r: 4 }, rotulo: 'Entrada da Estação Aurora', texto: 'Vá até a entrada da Estação Aurora',
        aoConcluir: [{ tipo: 'spawn', grupo: 'q3_guardas' }, { tipo: 'despertar', poder: 'clone_sombra' }, { tipo: 'dialogo', id: 'q3_desperta' }] },
      { id: 'distrair', tipo: 'contar', evento: 'distraido', total: 1, grupo: 'q3_guardas', texto: 'Use o Clone de Sombra para atrair os guardas da entrada',
        dica: 'Barra 2 (Y): o Clone de Sombra fica no lugar e chama a atenção dos guardas. Enquanto eles vão até ele, você passa.' },
      { id: 'painel', tipo: 'semDetectar', area: { x: 161.2, z: 26.4, r: 2.4 }, checkpoint: [152, 9], rotulo: 'Painel no fundo da estação',
        texto: 'Chegue ao painel no fundo da estação sem ser vista',
        dica: 'Clone de Sombra, Invisibilidade e os armários de serviço ajudam. Se for vista, volta para a entrada.',
        aoIniciar: [{ tipo: 'spawn', grupo: 'q3_interior' }, { tipo: 'interagivel', id: 'painel_metro', ativo: true }] },
      { id: 'copiar', tipo: 'canalizar', alvo: 'painel_metro', segundos: 6, raio: 3, texto: 'Copie a rota do trem (fique perto do painel até terminar)',
        aoConcluir: [{ tipo: 'interagivel', id: 'painel_metro', ativo: false }, { tipo: 'despawn', grupo: 'q3_interior' }, { tipo: 'despawn', grupo: 'q3_guardas' }, { tipo: 'dialogo', id: 'q3_rota' }] },
      { id: 'fim', tipo: 'falar', npc: 'lara', dialogo: 'q3_fim', texto: 'Leve a rota para a Lara' },
    ],
    recompensas: { xp: 360, pontos: 1, moedas: 40 },
  },
  {
    id: 'q4', titulo: 'A Torre que Nunca Apaga', tipo: 'principal', regiao: 'centro', capitulo: 3, inicio: 'local',
    requer: { missao: 'q3', estado: 'concluida' },
    resumo: 'Tudo leva à torre de transmissão: lá em cima, o Véu ligou o Núcleo Penumbra, a máquina que espalha as sombras pelo Centro. Hora de desligá-la.',
    local: { x: 176, z: 6, nome: 'Praça da Torre' },
    objetivos: [
      { id: 'base', tipo: 'chegar', area: { x: 180, z: 0, r: 6 }, rotulo: 'Base da torre', texto: 'Chegue à base da torre de transmissão',
        aoIniciar: [{ tipo: 'tempo', valor: 'noite' }],
        aoConcluir: [{ tipo: 'spawn', grupo: 'q4_defesa' }, { tipo: 'dialogo', id: 'q4_base' }] },
      { id: 'defesa', tipo: 'derrotar', grupo: 'q4_defesa', checkpoint: [172, 0], texto: 'Derrote a guarda do Véu na base da torre',
        dica: 'Combine os poderes: Correntes prendem, Teleporte leva você às costas do atirador e o Clone tira a pressão de cima de você.' },
      { id: 'subir', tipo: 'chegar', area: { x: 188, z: -1.5, r: 6, yMin: 8.4 }, rotulo: 'Plataforma da torre', texto: 'Suba a escada até a plataforma de serviço',
        aoConcluir: [{ tipo: 'despertar', poder: 'onda_escuridao' }, { tipo: 'dialogo', id: 'q4_nucleo' }] },
      { id: 'nucleo', tipo: 'canalizar', alvo: 'nucleo_torre', segundos: 10, raio: 3.2, texto: 'Desligue o Núcleo Penumbra (fique perto até terminar)',
        dica: 'Drones vão chegar. A Onda de Escuridão (barra 2) empurra e cega quem estiver perto sem você sair do lugar.',
        aoIniciar: [{ tipo: 'interagivel', id: 'nucleo_torre', ativo: true }, { tipo: 'spawn', grupo: 'q4_drones' }],
        aoConcluir: [{ tipo: 'interagivel', id: 'nucleo_torre', ativo: false }, { tipo: 'flag', id: 'nucleo_desligado', valor: true }] },
      { id: 'drones', tipo: 'derrotar', grupo: 'q4_drones', texto: 'Derrube os drones que restaram' },
      { id: 'fim', tipo: 'falar', npc: 'lara', dialogo: 'q4_fim', texto: 'Volte até a Lara na Praça da Estação' },
    ],
    recompensas: { xp: 520, pontos: 2, moedas: 60, efeitos: [{ tipo: 'flag', id: 'capitulo3', valor: true }] },
  },
  {
    id: 's4', titulo: 'Pistas para a Lara', tipo: 'secundaria', regiao: 'centro', capitulo: 3, inicio: 'dialogo', oferecidaPor: 'lara',
    requer: { missao: 'q1', estado: 'concluida' },
    resumo: 'A Lara precisa de provas de que o Véu anda pelo Centro: um cartão de câmera, um panfleto e um crachá que ficaram para trás.',
    local: { x: 124, z: 9.5, nome: 'Lara, na Praça da Estação' },
    objetivos: [
      { id: 'pistas', tipo: 'coletar', alvos: ['pista_1', 'pista_2', 'pista_3'], texto: 'Encontre as 3 pistas espalhadas pelo Centro',
        dica: 'As pistas brilham um pouco. Os pontos aparecem no mapa do Centro.',
        aoIniciar: [{ tipo: 'interagivel', id: 'pista_1', ativo: true }, { tipo: 'interagivel', id: 'pista_2', ativo: true }, { tipo: 'interagivel', id: 'pista_3', ativo: true }] },
      { id: 'entregar', tipo: 'falar', npc: 'lara', dialogo: 's4_fim', texto: 'Entregue as pistas para a Lara' },
    ],
    recompensas: { xp: 130, moedas: 25, efeitos: [{ tipo: 'afinidade', npc: 'lara', valor: 12 }] },
  },
  {
    id: 'e3', titulo: 'Telhados Espelhados', tipo: 'exploracao', regiao: 'centro', capitulo: 3, inicio: 'local',
    requer: { missao: 'q1', estado: 'concluida' },
    resumo: 'Do alto, o Centro parece um mar de vidro. Alcance quatro pontos altos: o Café Aurora, a Estação, o Edifício Lumen e a plataforma da torre.',
    local: { x: 134, z: -7, nome: 'Calçada do Café Aurora' },
    objetivos: [
      { id: 'alto', tipo: 'visitar', texto: 'Alcance os quatro pontos altos do Centro',
        pontos: [{ nome: 'Telhado do Café Aurora', x: 138, z: -11.5, r: 4.5, yMin: 4 }, { nome: 'Telhado da Estação Aurora', x: 152, z: 24, r: 10, yMin: 6.9 },
          { nome: 'Topo do Edifício Lumen', x: 106, z: 24, r: 6, yMin: 14.2 }, { nome: 'Plataforma da torre', x: 188, z: -1.5, r: 6, yMin: 8.4 }],
        dica: 'Plataformas, Flutuação e o Teleporte Sombrio ajudam a chegar no alto.' },
    ],
    recompensas: { xp: 170, pontos: 1 },
  },
  {
    id: 'h7', titulo: 'Dança das Sombras', tipo: 'desafio', regiao: 'centro', capitulo: 3, inicio: 'local',
    requer: { missao: 'q4', estado: 'concluida' },
    resumo: 'Derrote a equipe de treino na Praça da Torre usando só os poderes de sombra e o Pulso. Defesa e movimento valem.',
    local: { x: 178, z: 9, nome: 'Praça da Torre' },
    objetivos: [{ id: 'sombras', tipo: 'derrotar', grupo: 'desafio_sombras', limite: 150, texto: 'Derrote a equipe só com poderes de sombra e o Pulso',
      permitidos: ['teleporte_sombrio', 'correntes_sombra', 'clone_sombra', 'onda_escuridao', 'pulso', 'escudo', 'impulso', 'salto', 'flutuacao', 'invisibilidade'],
      aoIniciar: [{ tipo: 'spawn', grupo: 'desafio_sombras' }], aoFalhar: [{ tipo: 'despawn', grupo: 'desafio_sombras' }] }],
    recompensas: { xp: 220, efeitos: [{ tipo: 'energiaMax', valor: 5 }] },
  },
];

export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map(m => [m.id, m]));

// Grupos de inimigos. pos/patrulha em [x, z].
export const SPAWN_GROUPS = {
  praca_drones: [
    { tipo: 'sentinela', pos: [20, 22], patrulha: [[20, 22], [36, 22], [36, 38], [20, 38]], miraCivis: true },
    { tipo: 'sentinela', pos: [36, 36], patrulha: [[36, 36], [20, 36], [28, 18]], miraCivis: true },
    { tipo: 'sentinela', pos: [28, 42], patrulha: [[28, 42], [40, 30], [16, 30]], miraCivis: true },
  ],
  galpao_agentes: [
    { tipo: 'agente', pos: [-56, 44], patrulha: [[-58, 43], [-42, 43]] },
    { tipo: 'agente', pos: [-40, 40], patrulha: [[-40, 41], [-40, 47], [-60, 47]] },
  ],
  alarme: [
    { tipo: 'sentinela', pos: [-50, 30], patrulha: [[-56, 32], [-44, 32]] },
    { tipo: 'agente', pos: [-36, 38], patrulha: [[-36, 38], [-48, 38]] },
  ],
  vigia_galpao: [
    { tipo: 'sentinela', pos: [-44, 26], patrulha: [[-56, 24], [-28, 24], [-28, 38], [-56, 38]] },
  ],
  galpao_interior: [
    { tipo: 'agente', pos: [-58, 55], patrulha: [[-58, 54.5], [-58, 63], [-52.5, 63], [-52.5, 54.5]] },
    { tipo: 'agente', pos: [-41, 63], patrulha: [[-41, 64], [-41, 54.5], [-47.5, 54.5], [-47.5, 64]] },
  ],
  // Atualização 4: equipes do Pátio de Testes e o chefe
  arena_onda1: [
    { tipo: 'soldado', pos: [60, -72], patrulha: [[60, -72], [70, -70]] },
    { tipo: 'soldado', pos: [72, -80], patrulha: [[72, -80], [62, -82]] },
    { tipo: 'atirador', pos: [72, -82], patrulha: [[72, -82], [68, -84]] },
  ],
  arena_onda2: [
    { tipo: 'contencao', pos: [70, -84], patrulha: [[70, -84], [60, -84]] },
    { tipo: 'cacador', pos: [58, -76], patrulha: [[58, -76], [66, -86], [74, -76]] },
    { tipo: 'soldado', pos: [66, -70], patrulha: [[66, -70], [72, -76]] },
  ],
  arena_onda3: [
    { tipo: 'pesado', pos: [66, -82], patrulha: [[66, -82], [66, -72]] },
    { tipo: 'atirador', pos: [58, -70], patrulha: [[58, -70], [58, -64]] },
    { tipo: 'soldado', pos: [74, -72], patrulha: [[74, -72], [74, -82]] },
  ],
  chefe_vx9: [{ tipo: 'vx9', pos: [66, -78] }],
  // Atualização 7: desafios de habilidade
  desafio_luz: [
    { tipo: 'soldado', pos: [60, -74], patrulha: [[60, -74], [70, -74]] },
    { tipo: 'agente', pos: [70, -80], patrulha: [[70, -80], [62, -80]] },
    { tipo: 'agente', pos: [64, -84], patrulha: [[64, -84], [72, -84]] },
  ],
  desafio_sombra: [
    { tipo: 'sentinela', pos: [60, -70], patrulha: [[58, -70], [74, -70]] },
    { tipo: 'sentinela', pos: [72, -78], patrulha: [[74, -78], [58, -78]] },
    { tipo: 'sentinela', pos: [62, -84], patrulha: [[58, -84], [74, -84]] },
  ],
  desafio_muralha: [
    { tipo: 'soldado', pos: [64, -72], patrulha: [[64, -72], [70, -72]] },
    { tipo: 'soldado', pos: [70, -76], patrulha: [[70, -76], [62, -76]] },
  ],
  desafio_combos: [
    { tipo: 'soldado', pos: [60, -72], patrulha: [[60, -72], [66, -72]] },
    { tipo: 'agente', pos: [66, -78], patrulha: [[66, -78], [60, -78]] },
    { tipo: 'atirador', pos: [72, -82], patrulha: [[72, -82], [66, -84]] },
    { tipo: 'soldado', pos: [72, -72], patrulha: [[72, -72], [72, -80]] },
  ],
  desafio_drones: [
    { tipo: 'sentinela', pos: [24, 26], patrulha: [[20, 24], [36, 24], [36, 36], [20, 36]], miraCivis: true },
    { tipo: 'sentinela', pos: [34, 38], patrulha: [[34, 38], [22, 38], [28, 22]], miraCivis: true },
  ],
  // Atualização 8: Capítulo 3 (Centro)
  q1_vigias: [
    { tipo: 'agente', pos: [138, 12], patrulha: [[138, 12], [140, 22]] },
    { tipo: 'agente', pos: [118, 8], patrulha: [[118, 8], [116, 20]] },
    { tipo: 'soldado', pos: [130, 6], patrulha: [[124, 6], [136, 6]] },
  ],
  q2_assalto: [
    { tipo: 'soldado', pos: [158, -12], patrulha: [[158, -12], [162, -10]] },
    { tipo: 'agente', pos: [166, -11], patrulha: [[166, -11], [170, -9]] },
    { tipo: 'agente', pos: [170, -14], patrulha: [[170, -14], [166, -14]] },
    { tipo: 'atirador', pos: [161, -15.5], patrulha: [[161, -15.5], [158, -15.5]] },
    { tipo: 'soldado', pos: [168, -7], patrulha: [[168, -7], [160, -7]] },
  ],
  q3_guardas: [
    { tipo: 'agente', pos: [148, 13.5], patrulha: [[146, 13.5], [158, 13.5]] },
    { tipo: 'agente', pos: [157, 11.5], patrulha: [[157, 11.5], [147, 11.5]] },
  ],
  q3_interior: [
    { tipo: 'sentinela', pos: [146, 20], patrulha: [[144, 20], [160, 20]] },
    { tipo: 'agente', pos: [157, 25.6], patrulha: [[157, 25.6], [145, 25.6]] },
  ],
  q4_defesa: [
    { tipo: 'pesado', pos: [182, 6], patrulha: [[182, 6], [182, -6]] },
    { tipo: 'soldado', pos: [178, -6], patrulha: [[178, -6], [184, -9]] },
    { tipo: 'soldado', pos: [190, 8], patrulha: [[190, 8], [184, 8]] },
    { tipo: 'atirador', pos: [195, -9], patrulha: [[195, -9], [195, 6]] },
    { tipo: 'cacador', pos: [176, 4], patrulha: [[176, 4], [182, 10], [188, 10]] },
  ],
  q4_drones: [
    { tipo: 'sentinela', pos: [182, -4], patrulha: [[182, -4], [186, 4], [194, 0]] },
    { tipo: 'sentinela', pos: [194, 4], patrulha: [[194, 4], [184, 6], [184, -6]] },
    { tipo: 'sentinela', pos: [188, -9], patrulha: [[188, -9], [196, -2], [180, -2]] },
  ],
  desafio_sombras: [
    { tipo: 'soldado', pos: [180, 4], patrulha: [[180, 4], [186, 6]] },
    { tipo: 'agente', pos: [184, -6], patrulha: [[184, -6], [178, -4]] },
    { tipo: 'agente', pos: [192, 6], patrulha: [[192, 6], [186, 8]] },
    { tipo: 'contencao', pos: [194, -6], patrulha: [[194, -6], [190, -8]] },
  ],
  reforco_galpao: [
    { tipo: 'sentinela', pos: [-50, 40], patrulha: [[-50, 40], [-40, 48]] },
    { tipo: 'agente', pos: [-62, 30], patrulha: [[-62, 30], [-50, 30]] },
    { tipo: 'agente', pos: [-34, 30], patrulha: [[-34, 30], [-46, 30]] },
  ],
};

// Civis protegíveis. "extra" ou "npc" indica o visual (data/characters.js).
export const CIVIL_GROUPS = {
  // Atualização 7: Resgate Relâmpago
  desafio_resgate: [
    { extra: 'rafael', pos: [22, 25] }, { extra: 'marta', pos: [35, 26] }, { extra: 'jorge', pos: [37, 37] },
    { extra: 'lia', pos: [23, 39] }, { extra: 'rafael', pos: [30, 42] },
  ],
  // Atualização 8: funcionários do Banco Aurora (Capítulo 3)
  q2_refens: [
    { extra: 'marta', pos: [163, -15.5] }, { extra: 'rafael', pos: [165, -16] }, { extra: 'lia', pos: [167, -15.5] },
  ],
  praca: [
    { extra: 'rafael', pos: [26.5, 29] }, { extra: 'marta', pos: [29.5, 31] },
    { extra: 'jorge', pos: [30, 28] }, { extra: 'lia', pos: [27, 31.5] },
  ],
};
