// Regiões da cidade de Nova Aurora. "mapa" é o retângulo no mapa-múndi (unidades do mapa, 0..100).
// Só regiões com "construtor" existem em 3D; as outras aparecem no mapa como próximos capítulos.
export const CITY_NAME = 'Nova Aurora';

export const REGIONS = [
  {
    id: 'vila', nome: 'Vila Jacarandá', tipo: 'Bairro residencial', construtor: 'vila', desbloqueada: true,
    mapa: { x: 8, y: 52, w: 30, h: 34 }, cor: '#b388ff',
    descricao: 'Ruas de paralelepípedo, ipês roxos e vizinhos que se conhecem pelo nome. Onde a Violeta cresceu.',
    atividades: ['Missão principal: Luzes Apagadas', 'Missão: Pipoca no Telhado', 'Ecos de memória escondidos', 'Mercadinho Sol'],
    limites: { minX: -92, maxX: 92, minZ: -92, maxZ: 92 },
  },
  {
    id: 'escola', nome: 'Escola Horizonte', tipo: 'Escola', capitulo: 2,
    mapa: { x: 14, y: 30, w: 18, h: 16 }, cor: '#7ee0c3',
    descricao: 'Aulas, clube de robótica, provas e um professor novo que faz perguntas demais.',
    atividades: ['Aulas e provas', 'Clube de robótica', 'Festival de inverno'],
  },
  {
    id: 'centro', nome: 'Centro', tipo: 'Centro urbano', capitulo: 3,
    mapa: { x: 40, y: 34, w: 26, h: 24 }, cor: '#ffd58a',
    descricao: 'Prédios espelhados, metrô e a torre de transmissão que nunca apaga.',
    atividades: ['Patrulhas noturnas', 'Resgates em prédios', 'Investigação jornalística'],
  },
  {
    id: 'shopping', nome: 'Shopping Meridiano', tipo: 'Shopping', capitulo: 3,
    mapa: { x: 68, y: 40, w: 18, h: 14 }, cor: '#ff9ecb',
    descricao: 'Cinema, praça de alimentação e um andar fechado para "reforma".',
    atividades: ['Encontros com amigos', 'Roubo no quarto andar'],
  },
  {
    id: 'parque', nome: 'Parque das Garças', tipo: 'Parque', capitulo: 2,
    mapa: { x: 40, y: 62, w: 24, h: 22 }, cor: '#8fc46a',
    descricao: 'Lago, pista de skate e ruínas de um antigo observatório.',
    atividades: ['Treino de poderes', 'Feira de domingo', 'Segredos do observatório'],
  },
  {
    id: 'laboratorio', nome: 'Laboratório Prisma', tipo: 'Laboratório secreto', capitulo: 4,
    mapa: { x: 70, y: 14, w: 18, h: 16 }, cor: '#5ff2e0',
    descricao: 'Oficialmente, uma fábrica de lentes. Extraoficialmente, ninguém sabe.',
    atividades: ['Infiltração', 'Arquivos do Projeto Penumbra'],
  },
  {
    id: 'industrial', nome: 'Complexo Ferrovia', tipo: 'Complexo industrial', capitulo: 4,
    mapa: { x: 66, y: 66, w: 26, h: 24 }, cor: '#ff8a5c',
    descricao: 'Galpões, guindastes e trens de carga que chegam vazios e saem pesados.',
    atividades: ['Setor 7', 'Perseguição nos trilhos'],
  },
  {
    id: 'base', nome: 'O Observatório', tipo: 'Base de operações', capitulo: 2,
    mapa: { x: 46, y: 86, w: 14, h: 10 }, cor: '#c9a2ff',
    descricao: 'A futura base secreta da Violeta e do Caio, sob a cúpula do velho observatório.',
    atividades: ['Planejar missões', 'Evoluir poderes', 'Painel de casos'],
  },
];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map(r => [r.id, r]));
