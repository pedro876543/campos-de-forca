// Atualização 7: personalização visual da Violeta. Tudo aqui é só estético: não muda atributos.
// cond (para desbloquear): { nivel } · { missao } · { desafios: n } · { desafio: id } · { combinacoes: n } · { segredos: n }
// Os trajes usam peças rígidas presas às partes animadas do modelo (world/models.js), então não deformam nas animações.
export const OUTFITS = [
  { id: 'original', nome: 'Traje original', grupo: 'Original', desc: 'O moletom roxo com capuz e as faixas de luz de sempre.',
    v: { blusa: '#5b3a8c', calca: '#23263a', tenis: '#e8e4f0', destaque: '#c9a2ff', capuz: true } },
  { id: 'noturno', nome: 'Moletom noturno', grupo: 'Alternativo', desc: 'Grafite com faixas ciano, para as rondas da noite.', cond: { nivel: 3 },
    v: { blusa: '#22243a', calca: '#16182a', tenis: '#cfd6e6', destaque: '#7fe7ff', capuz: true } },
  { id: 'escolar', nome: 'Uniforme da Escola Horizonte', grupo: 'Alternativo', desc: 'Camiseta clara, calça azul e mochila.', cond: { nivel: 2 },
    v: { blusa: '#eef1f6', calca: '#2f4a7a', tenis: '#ffffff', destaque: null, capuz: false, mochila: '#5b3a8c' } },
  { id: 'urbano', nome: 'Jaqueta urbana', grupo: 'Urbano', desc: 'Jaqueta petróleo por cima de camiseta clara.', cond: { nivel: 5 },
    v: { blusa: '#e8e4f0', jaqueta: '#2d6f8f', calca: '#3b3f58', tenis: '#ff7a95', destaque: null, capuz: false } },
  { id: 'skate', nome: 'Estilo skate', grupo: 'Urbano', desc: 'Camiseta laranja e tênis preto. Para quem conhece os telhados da vila.', cond: { segredos: 3 },
    v: { blusa: '#ffb347', calca: '#2a3c5e', tenis: '#151515', destaque: null, capuz: false } },
  { id: 'tatico', nome: 'Traje tático', grupo: 'Tático', desc: 'Colete reforçado, joelheiras e luvas, com linhas de energia.', cond: { missao: 'c1' },
    v: { blusa: '#2b2f3d', colete: '#3c4256', destaqueColete: '#c9a2ff', joelheiras: '#1f2230', luvas: '#1f2230', calca: '#1f2230', tenis: '#2b2b33', destaque: null, capuz: false } },
  { id: 'infiltracao', nome: 'Tático de infiltração', grupo: 'Tático', desc: 'Tudo escuro, sem reflexos.', cond: { nivel: 9 },
    v: { blusa: '#14141c', colete: '#1f1f2a', joelheiras: '#14141c', luvas: '#14141c', calca: '#14141c', tenis: '#14141c', destaque: null, capuz: true } },
  { id: 'apagao', nome: 'Traje Luzes Apagadas', grupo: 'Missão', desc: 'Jaqueta roxa com faixas douradas. Lembrança da noite do apagão.', cond: { missao: 'm1' },
    v: { blusa: '#3a2a5c', jaqueta: '#5b3a8c', calca: '#23263a', tenis: '#ffd58a', destaque: '#ffd58a', capuz: false } },
  { id: 'ressonancia', nome: 'Traje Ressonância', grupo: 'Missão', desc: 'Feito com o que sobrou da VX-9. Linhas ciano pulsantes.', cond: { missao: 'c2' },
    v: { blusa: '#101826', colete: '#1d2a3a', destaqueColete: '#4ff7e6', calca: '#101826', tenis: '#4ff7e6', destaque: '#4ff7e6', capuz: false } },
  { id: 'sombra', nome: 'Manto da Sombra', grupo: 'Missão', desc: 'Para quem atravessou o Véu sem ser vista.', cond: { desafio: 'h3' },
    v: { blusa: '#1a1024', calca: '#120c18', luvas: '#120c18', tenis: '#2a1a3a', destaque: '#b388ff', capuz: true, mascara: '#120c18' } },
];

export const HAIRSTYLES = [
  { id: 'curto', nome: 'Curto com franja' },
  { id: 'rabo', nome: 'Rabo de cavalo', cond: { nivel: 2 } },
  { id: 'lateral', nome: 'Franja lateral', cond: { nivel: 4 } },
  { id: 'longo', nome: 'Longo', cond: { nivel: 6 } },
  { id: 'tranca', nome: 'Tranças', cond: { desafios: 2 } },
  { id: 'cacheado', nome: 'Cacheado', cond: { nivel: 8 } },
  { id: 'coque', nome: 'Coque', cond: { segredos: 5 } },
];

export const HAIR_COLORS = [
  { id: 'preto', nome: 'Preto', cor: '#1d1427' },
  { id: 'castanho', nome: 'Castanho', cor: '#4a2c1e', cond: { nivel: 2 } },
  { id: 'violeta', nome: 'Violeta', cor: '#6b3fa0', cond: { nivel: 6 } },
  { id: 'azul', nome: 'Azul-noite', cor: '#2b4a8f', cond: { desafios: 1 } },
  { id: 'rosa', nome: 'Rosa', cor: '#c2577f', cond: { combinacoes: 3 } },
  { id: 'prata', nome: 'Prata', cor: '#c9c6d6', cond: { nivel: 12 } },
];

// Variações de cor da peça principal (por cima do traje escolhido)
export const OUTFIT_TINTS = [
  { id: 'padrao', nome: 'Cor do traje', cor: null },
  { id: 'vinho', nome: 'Vinho', cor: '#6e2443', cond: { nivel: 3 } },
  { id: 'musgo', nome: 'Verde-musgo', cor: '#3d5a3a', cond: { nivel: 5 } },
  { id: 'marinho', nome: 'Azul-marinho', cor: '#1f3159', cond: { nivel: 7 } },
  { id: 'preto', nome: 'Preto', cor: '#15151c', cond: { nivel: 10 } },
];

// Acessórios: os de "cabeca" são exclusivos entre si; os outros ligam e desligam.
export const ACCESSORIES = [
  { id: 'oculos', nome: 'Óculos', slot: 'cabeca', v: { oculos: true }, cond: { nivel: 2 } },
  { id: 'bone', nome: 'Boné', slot: 'cabeca', v: { bone: '#2b2f3d' }, cond: { nivel: 3 } },
  { id: 'fones', nome: 'Fones de ouvido', slot: 'cabeca', v: { fones: '#e8e4f0' }, cond: { nivel: 4 } },
  { id: 'cachecol', nome: 'Cachecol', slot: 'pescoco', v: { cachecol: '#c9a2ff' }, cond: { nivel: 5 } },
  { id: 'mochila', nome: 'Mochila', slot: 'costas', v: { mochila: '#5b3a8c' } },
  { id: 'brinco', nome: 'Brincos de luz', slot: 'orelhas', v: { brinco: '#c9a2ff' }, cond: { combinacoes: 1 } },
  { id: 'mascara', nome: 'Máscara de vigília', slot: 'rosto', v: { mascara: '#1a1024' }, cond: { desafios: 3 } },
];

// Cor da energia: muda todos os poderes da Violeta (campos de força, partículas, invisibilidade e aura).
export const ENERGY_COLORS = [
  { id: 'roxo', nome: 'Roxo', cor: '#a66bff' },
  { id: 'azul', nome: 'Azul', cor: '#4f8bff', cond: { nivel: 2 } },
  { id: 'ciano', nome: 'Ciano', cor: '#3fe0ff', cond: { nivel: 4 } },
  { id: 'branco', nome: 'Branco', cor: '#f2f0ff', cond: { nivel: 6 } },
  { id: 'rosa', nome: 'Rosa-choque', cor: '#ff5fb7', cond: { combinacoes: 3 } },
  { id: 'verde', nome: 'Verde-água', cor: '#3fffc2', cond: { desafios: 3 } },
  { id: 'dourado', nome: 'Dourado', cor: '#ffc94a', cond: { missao: 'c2' } },
  { id: 'carmesim', nome: 'Carmesim', cor: '#ff3d5e', cond: { nivel: 15 } },
];

export const DEFAULT_LOOK = { traje: 'original', cabelo: 'curto', corCabelo: 'preto', tom: 'padrao', acessorios: [], energia: 'roxo' };
