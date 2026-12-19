// Eventos dinâmicos: surgem durante a exploração e a jogadora decide se participa.
// Cada modelo monta uma missão do tipo 'evento' com objetivos reais no mundo (game/events.js cria os personagens e objetos).
// ctx: { id, spot:{x,z}, casa:{x,z,topo}, nomeLocal }
export const EVENT_SPOTS = [
  [-60, 6.5], [-34, -6.5], [15, 6.5], [45, -6.5], [70, 6.5], [6.5, 20], [-6.5, 52], [6.5, 74],
  [-70, 25.5], [-25, 34.5], [52, 6.5], [-6.5, -30], [6.5, -45],
];

export const EVENT_TEMPLATES = [
  {
    id: 'furto', categoria: 'Pequeno crime', icone: '!', peso: 3,
    titulo: 'Pega ladrão!',
    chamada: (c) => `Uma moradora gritou perto ${c.nomeLocal}: levaram a bolsa dela!`,
    montar: (c) => ({
      resumo: 'Um ladrão arrancou a bolsa de uma moradora e saiu correndo. Alcance, detenha e devolva.',
      objetivos: [
        { id: 'pegar', tipo: 'derrotar', grupo: c.id + '_ladrao', limite: 45, falhaEvento: 'fuga_' + c.id,
          texto: 'Persiga e detenha o ladrão antes que ele fuja', dica: 'Corra com Shift e acerte o Pulso (F). Se já tiver a Esfera-Prisão (4), prenda e aperte E.' },
        { id: 'devolver', tipo: 'interagir', alvo: c.id + '_vitima', texto: 'Devolva a bolsa para a moradora' },
      ],
      recompensas: { xp: 50, moedas: 12 },
      props: { vitima: { extra: 'lia', nome: 'Lia' }, ladrao: true },
    }),
  },
  {
    id: 'pipa', categoria: 'Alguém precisa de ajuda', icone: '?', peso: 2, requerPoder: 'plataforma',
    titulo: 'Pipa no telhado',
    chamada: (c) => `Um menino está chorando perto ${c.nomeLocal}. A pipa dele ficou presa num telhado.`,
    montar: (c) => ({
      resumo: 'A pipa do Rafinha ficou presa no alto de um telhado. Suba sem chamar atenção e traga de volta.',
      objetivos: [
        { id: 'pipa', tipo: 'interagir', alvo: c.id + '_pipa', texto: 'Pegue a pipa presa no telhado', dica: 'Plataformas (5): mire para cima para criar degraus.' },
        { id: 'devolver', tipo: 'interagir', alvo: c.id + '_crianca', texto: 'Devolva a pipa ao Rafinha' },
      ],
      recompensas: { xp: 45, moedas: 8, efeitos: [{ tipo: 'afinidade', npc: 'bia', valor: 3 }] },
      props: { crianca: true, pipa: true },
    }),
  },
  {
    id: 'compras', categoria: 'Alguém precisa de ajuda', icone: '?', peso: 2,
    titulo: 'Compras pelo chão',
    chamada: (c) => `O Seu Jorge tropeçou perto ${c.nomeLocal} e as compras rolaram pela rua.`,
    montar: (c) => ({
      resumo: 'Laranjas, um pacote de café e um vidro de remédio espalhados pela calçada. Ajude a recolher.',
      objetivos: [
        { id: 'recolher', tipo: 'coletar', alvos: [c.id + '_i1', c.id + '_i2', c.id + '_i3'], texto: 'Recolha as compras espalhadas' },
        { id: 'devolver', tipo: 'interagir', alvo: c.id + '_idoso', texto: 'Devolva as compras ao Seu Jorge' },
      ],
      recompensas: { xp: 35, moedas: 10, itens: [['barra_turbo', 1]] },
      props: { idoso: true, itens: 3 },
    }),
  },
  {
    id: 'drone', categoria: 'Situação de perigo', icone: '!', peso: 2,
    titulo: 'Drone desgovernado',
    chamada: (c) => `Um drone do Véu está atirando em pedestres perto ${c.nomeLocal}!`,
    montar: (c) => ({
      resumo: 'Uma sentinela perdida está disparando contra quem passa. Proteja as pessoas e derrube o drone.',
      objetivos: [
        { id: 'derrubar', tipo: 'derrotar', grupo: c.id + '_drone', texto: 'Proteja os pedestres e derrube o drone', dica: 'Fique entre o drone e os pedestres: o Escudo (Q) e a Proteção de Grupo (6) seguram os disparos.' },
      ],
      recompensas: { xp: 60, moedas: 10 },
      props: { drone: true, pedestres: 2 },
    }),
  },
  {
    id: 'incendio', categoria: 'Chamado de emergência', icone: '!', peso: 2,
    titulo: 'Fumaça na rua',
    chamada: (c) => `Chamado de emergência no rádio: fumaça perto ${c.nomeLocal}, duas pessoas presas.`,
    montar: (c) => ({
      resumo: 'Um curto-circuito encheu a calçada de fumaça. Duas pessoas estão desorientadas. Tire as duas de lá a tempo.',
      objetivos: [
        { id: 'resgatar', tipo: 'resgatar', grupo: c.id, total: 2, limite: 50, texto: 'Resgate as pessoas presas na fumaça',
          dica: 'Chegue perto de cada pessoa e aperte E.' },
      ],
      recompensas: { xp: 65, moedas: 12, efeitos: [{ tipo: 'afinidade', npc: 'helena', valor: 3 }] },
      props: { resgate: 2, fumaca: true },
    }),
  },
];
