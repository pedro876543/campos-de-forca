// Personagens. "visual" alimenta o construtor de modelos (world/models.js).
// "dialogos" é uma lista ordenada: o primeiro cujo "se" for verdadeiro é usado.
export const CHARACTERS = {
  violeta: {
    nome: 'Violeta', papel: 'Protagonista, 16 anos', cor: '#b388ff',
    bio: 'Reservada, observadora e boa em matemática. Desde os 14 anos consegue dobrar a luz e dar forma à própria energia. Ninguém sabe. Ainda.',
    visual: { pele: '#c98e6b', cabelo: '#1d1427', estiloCabelo: 'curto', blusa: '#5b3a8c', capuz: true, calca: '#23263a', tenis: '#e8e4f0', destaque: '#c9a2ff', altura: 1.0 },
  },
  helena: {
    nome: 'Helena', papel: 'Mãe da Violeta, enfermeira', cor: '#ffb4a2', relacao: true,
    bio: 'Trabalha em plantões noturnos no hospital do centro. Protetora, cansada e muito mais atenta do que parece.',
    visual: { pele: '#c98e6b', cabelo: '#2a1a14', estiloCabelo: 'coque', blusa: '#6fb7b0', calca: '#3b4a5e', tenis: '#f5f5f5', altura: 1.05 },
    pos: [-22.5, -9.5], rot: 2.6,
    dialogos: [{ id: 'helena_padrao' }],
  },
  caio: {
    nome: 'Caio', papel: 'Vizinho e melhor amigo', cor: '#7ee0c3', relacao: true,
    bio: 'Conserta qualquer coisa que tenha fio. Fala rápido, ri alto e jura que vai ter um canal de ciência famoso.',
    visual: { pele: '#8d5a3b', cabelo: '#111', estiloCabelo: 'cacheado', blusa: '#f2a03d', calca: '#2e3d55', tenis: '#d33b3b', oculos: true, altura: 0.98 },
    pos: [-9, -9], rot: 3.4,
    // Atualização 9: durante o Capítulo 2 ele vai para o parque e depois para a base
    postos: [{ se: { flag: 'caio_base' }, pos: [4, 177], rot: Math.PI }, { se: { flag: 'caio_parque' }, pos: [-2.4, 114.6], rot: Math.PI }],
    dialogos: [{ id: 'caio_padrao' }],
  },
  ilda: {
    nome: 'Dona Ilda', papel: 'Vizinha, aposentada', cor: '#ffd58a', relacao: true,
    bio: 'Mora na Vila Jacarandá há 40 anos, sabe de tudo e de todos. Tem uma gata laranja chamada Pipoca.',
    visual: { pele: '#e0b48f', cabelo: '#d9d4cf', estiloCabelo: 'coque', blusa: '#c45f7c', calca: '#5b4a63', tenis: '#7a5a3a', altura: 0.92 },
    pos: [13, -9.5], rot: 3.1,
    dialogos: [{ id: 'ilda_padrao' }],
  },
  nestor: {
    nome: 'Seu Nestor', papel: 'Dono do Mercadinho Sol', cor: '#ffcf5c', relacao: true,
    bio: 'Vende fiado para meio bairro e guarda as fofocas da outra metade.',
    visual: { pele: '#b07a55', cabelo: '#555', estiloCabelo: 'careca', blusa: '#e9e2c9', calca: '#4d3b2a', tenis: '#2b2b2b', avental: '#d94f3d', altura: 1.02 },
    pos: [-15, 11.5], rot: 0,
    dialogos: [{ id: 'nestor_loja' }],
  },
  bia: {
    nome: 'Bia', papel: 'Criança da vizinhança', cor: '#ff9ecb', relacao: true,
    bio: 'Tem nove anos, anda de patinete e já desconfia que existe uma heroína invisível no bairro.',
    visual: { pele: '#f0c3a0', cabelo: '#c2702e', estiloCabelo: 'tranca', blusa: '#ffd23f', calca: '#3c74c4', tenis: '#ff5d8f', altura: 0.72 },
    pos: [24, 22], rot: 0.5,
    dialogos: [{ id: 'bia_padrao' }],
  },
  // Atualização 8: Capítulo 3 (Centro)
  lara: {
    nome: 'Lara Siqueira', papel: 'Jornalista do Jornal Nova Aurora', cor: '#ffd58a', relacao: true,
    bio: 'Repórter de 27 anos que ninguém leva a sério desde que escreveu sobre "sombras que andam" no Centro. Anota tudo num caderninho e nunca desliga o gravador.',
    visual: { pele: '#a8714f', cabelo: '#3a2116', estiloCabelo: 'longo', blusa: '#c9a24a', calca: '#2c3346', tenis: '#8a3b3b', oculos: true, altura: 1.02 },
    pos: [124, 9.5], rot: 2.4,
    dialogos: [{ id: 'lara_padrao' }],
  },
  // Atualização 9: Capítulo 2 (Escola Horizonte)
  nina: {
    nome: 'Nina', papel: 'Colega de turma, Clube de Robótica', cor: '#ffb347', relacao: true,
    bio: 'Presidente, tesoureira e única integrante do Clube de Robótica. Constrói tudo com sucata e dá nome a todos os robôs.',
    visual: { pele: '#6b4028', cabelo: '#1a1010', estiloCabelo: 'tranca', blusa: '#2fa58c', calca: '#3a3f58', tenis: '#ffb347', oculos: true, altura: 0.95 },
    pos: [-31, -73.6], rot: 0,
    dialogos: [{ id: 'nina_padrao' }],
  },
  otavio: {
    nome: 'Professor Otávio', papel: 'Professor novo de Física', cor: '#9fb4ff', relacao: true,
    bio: 'Chegou no meio do ano, faz perguntas demais e carrega um medidor de luz no bolso do paletó. Ninguém sabe onde ele dava aula antes.',
    visual: { pele: '#c49a78', cabelo: '#8a8a92', estiloCabelo: 'curto', blusa: '#4b4f6b', calca: '#2b2d3a', tenis: '#3a2a1e', oculos: true, altura: 1.07 },
    pos: [9, -70.6], rot: 0,
    postos: [{ se: { flag: 'otavio_lab' }, pos: [-30.6, -84.8], rot: 0 }],
    dialogos: [{ id: 'otavio_padrao' }],
  },
};

// Figurantes do bairro e civis de missão reutilizam estes visuais.
export const EXTRAS = {
  rafael: { nome: 'Rafael', visual: { pele: '#7a4b31', cabelo: '#0d0d0d', estiloCabelo: 'curto', blusa: '#3d8bff', calca: '#222', tenis: '#fff', altura: 1.0 } },
  marta: { nome: 'Dona Marta', visual: { pele: '#d9a27a', cabelo: '#5a3b2c', estiloCabelo: 'longo', blusa: '#8fc46a', calca: '#3a3a4a', tenis: '#777', altura: 0.95 } },
  jorge: { nome: 'Seu Jorge', visual: { pele: '#5e3b27', cabelo: '#ccc', estiloCabelo: 'careca', blusa: '#c9c3b5', calca: '#4a4a52', tenis: '#333', altura: 1.0 } },
  lia: { nome: 'Lia', visual: { pele: '#f2d0b5', cabelo: '#e7c46a', estiloCabelo: 'longo', blusa: '#e46b9a', calca: '#2b4a6b', tenis: '#eee', altura: 0.9 } },
};

export const AFFINITY_LABELS = [
  [0, 'Distante'], [20, 'Conhecido'], [40, 'Amigo'], [65, 'Próximo'], [85, 'Confidente'],
];
