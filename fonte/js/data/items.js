// Itens. "usar" lista efeitos aplicados ao consumir (mesmo formato dos efeitos de diálogo).
export const ITEMS = {
  barra_turbo: {
    nome: 'Barra Turbo', tipo: 'consumivel', preco: 12, cor: '#c9a2ff',
    descricao: 'Barra de cereal com chocolate amargo. Recupera 40 de energia.',
    usar: [{ tipo: 'energia', valor: 40 }],
  },
  curativo: {
    nome: 'Curativo', tipo: 'consumivel', preco: 10, cor: '#ff8fa3',
    descricao: 'Kit de primeiros socorros da sua mãe. Recupera 35 de vida.',
    usar: [{ tipo: 'vida', valor: 35 }],
  },
  caderno: {
    nome: 'Caderno quadriculado', tipo: 'chave', cor: '#9fd8ff',
    descricao: 'Onde a Violeta anota tudo o que descobre sobre os próprios poderes.',
  },
  cartao_veu: {
    nome: 'Cartão de acesso', tipo: 'chave', cor: '#5ff2e0',
    descricao: 'Cartão preto com um símbolo de véu dobrado. Diz apenas: "Setor 7 — Complexo Ferrovia".',
  },
  insignia_veu: {
    nome: 'Insígnia do Véu', tipo: 'chave', cor: '#5ff2e0',
    descricao: 'Retirada do transmissor. Gravado no verso: "Projeto Penumbra — coleta de assinaturas de energia".',
  },
  trabalho: {
    nome: 'Trabalho de ciências', tipo: 'chave', cor: '#9fd8ff',
    descricao: 'Maquete sobre refração da luz. A Violeta entende do assunto mais do que qualquer um imagina.',
  },
  pao: {
    nome: 'Pão francês', tipo: 'chave', cor: '#ffcf7a',
    descricao: 'Quentinho, do Mercadinho Sol.',
  },
  radio: {
    nome: 'Rádio portátil do Caio', tipo: 'chave', cor: '#7ee0c3',
    descricao: 'Fita isolante, antena de cabide e um visor que mostra 7,7 MHz.',
  },
  pendrive: {
    nome: 'Pendrive com arquivos', tipo: 'chave', cor: '#5ff2e0',
    descricao: 'Cópia dos arquivos do terminal do Galpão 3: coordenadas, nomes e horários do Projeto Penumbra.',
  },
  diario_pai: {
    nome: 'Diário do Daniel', tipo: 'chave', cor: '#6fc3ff',
    descricao: 'O diário do pai da Violeta, escondido no telescópio. Na última página: "A luz é emprestada. Devolva para quem precisa."',
  },
  chave_pendrive: {
    nome: 'Chave do pendrive', tipo: 'chave', cor: '#ffd58a',
    descricao: 'Uma sequência de números que o professor Otávio anotou à mão. Abre o resto dos arquivos do Galpão 3.',
  },
  bolsa: {
    nome: 'Bolsa recuperada', tipo: 'chave', cor: '#ff9ecb',
    descricao: 'Tem que voltar para a dona.',
  },
  racao: {
    nome: 'Sachê de ração', tipo: 'chave', cor: '#ffb347',
    descricao: 'Dona Ilda jura que a Pipoca desce de qualquer lugar por um desses.',
  },
};
