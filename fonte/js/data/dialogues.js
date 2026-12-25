// Diálogos em grafo. Cada diálogo começa no nó "inicio".
// Nó: { quem, texto, proximo?, escolhas?: [{ texto, proximo?, efeitos?, se? }], efeitos?, ramos?: [{ se, proximo }], senao? }
// Condições ("se"): { flag } { semFlag } { missao, estado: 'nao'|'ativa'|'concluida' } { moedas } { afinidade: { npc, min } } { item }
export const DIALOGUES = {

  // ===================== ATUALIZAÇÃO 9: CAPÍTULO 2 · LUZ EMPRESTADA =====================
  r1_inicio: { nos: {
    inicio: { quem: 'narrador', texto: 'Segunda-feira. O portão da Escola Horizonte abre com o mesmo rangido de sempre, como se o bairro não tivesse passado uma noite inteira no escuro.', proximo: 'b' },
    b: { quem: 'violeta', texto: '(Pensando) No mapa do galpão tinha um alfinete em cima desta escola. Alguém daqui interessa ao Véu. Ou alguém daqui trabalha para ele.' },
  } },
  r1_nina: { nos: {
    inicio: { quem: 'nina', texto: 'Violeta! Finalmente! Bem-vinda ao Clube de Robótica, população: eu. Este é o Faísca. Ele anda, pisca e, se tudo der certo, não pega fogo.', proximo: 'b' },
    b: { quem: 'nina', texto: 'Você viu o professor novo de Física? Otávio Reis. Passou a semana medindo a luz das salas com um aparelhinho. Ontem perguntou de você.', escolhas: [
      { texto: 'De mim? O que ele queria saber?', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'nina', valor: 3 }] },
      { texto: 'Deve ser só curiosidade de professor.', proximo: 'c2' },
      { texto: 'O Faísca é incrível, Nina.', proximo: 'c3', efeitos: [{ tipo: 'afinidade', npc: 'nina', valor: 8 }] },
    ] },
    c: { quem: 'nina', texto: 'Se você sente dor de cabeça com luz forte. Estranho, né? Ele está no pátio, perto do prédio principal.' },
    c2: { quem: 'nina', texto: 'Professor que anota placa de carro? Sei não. Ele está no pátio, perto do prédio principal.' },
    c3: { quem: 'nina', texto: 'EU SEI! ...Ah, e o professor está no pátio, perto do prédio principal. Vai lá e depois me conta tudo.' },
  } },
  r1_prof: { nos: {
    inicio: { quem: 'otavio', texto: 'Violeta, certo? Li o seu trabalho sobre refração. Muito bom. Bom demais para quem só leu o livro.', proximo: 'b' },
    b: { quem: 'otavio', texto: 'Uma prova-surpresa, então. Um raio de luz sai do ar e entra na água. O que acontece com ele?', escolhas: [
      { texto: 'Fica mais lento e muda de direção.', proximo: 'certo', efeitos: [{ tipo: 'afinidade', npc: 'otavio', valor: 8 }, { tipo: 'xp', valor: 20, motivo: 'Prova-surpresa' }] },
      { texto: 'Fica mais rápido e segue reto.', proximo: 'errado' },
      { texto: 'Depende de quem está segurando a luz.', proximo: 'ousada', efeitos: [{ tipo: 'afinidade', npc: 'otavio', valor: 4 }] },
    ] },
    certo: { quem: 'otavio', texto: 'Exato. A luz se dobra quando encontra resistência. Algumas pessoas também.', proximo: 'fim' },
    errado: { quem: 'otavio', texto: 'Ao contrário: ela desacelera e se dobra. Curioso você errar justamente essa. Quase parece de propósito.', proximo: 'fim' },
    ousada: { quem: 'otavio', texto: '...Que resposta interessante. Eu tomaria cuidado com quem a escuta.', proximo: 'fim' },
    fim: { quem: 'narrador', texto: 'O medidor de luz no bolso do professor começa a apitar. Ele olha para o céu antes de todo mundo.' },
  } },
  r1_desperta: { nos: {
    inicio: { quem: 'narrador', texto: 'Três sentinelas descem sobre o pátio, varrendo os alunos com feixes de luz fria. Elas estão procurando uma assinatura de energia.', proximo: 'b' },
    b: { quem: 'violeta', texto: '(Pensando) Elas enxergam luz. Então eu vou dar luz para elas. Toda de uma vez.', proximo: 'c' },
    c: { quem: 'narrador', texto: 'Novo poder: Clarão Prismático (barra 2, Y). Um leque de luz que ofusca quem estiver na frente. Máquinas entram em pane.' },
  } },
  r1_mesa: { nos: {
    inicio: { quem: 'violeta', texto: 'Trancada, mas a gaveta de baixo não. Um medidor de assinatura classe V, igual ao do galpão. E uma foto: o professor, mais novo, abraçado com... meu pai.', proximo: 'b' },
    b: { quem: 'violeta', texto: 'No verso: "Daniel e eu, Observatório das Garças. A luz é emprestada, a gente devolve."' },
  } },
  r1_fim: { nos: {
    inicio: { quem: 'nina', texto: 'Você viu aquilo?! Drones! E um clarão de todas as cores! O Faísca gravou tudo... quer dizer, gravou uma tela branca. Mas uma tela branca LINDA.', escolhas: [
      { texto: 'Que pena, eu estava no banheiro.', proximo: 'b' },
      { texto: 'Nina, apaga essa gravação. Por favor.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'nina', valor: 6 }, { tipo: 'flag', id: 'nina_desconfia', valor: true }] },
    ] },
    b: { quem: 'nina', texto: 'Você SEMPRE está no banheiro quando acontece coisa legal. Um dia eu descubro por quê.', proximo: 'd' },
    c: { quem: 'nina', texto: '...Tá. Apagado. Não vou perguntar. Mas quando você quiser contar, eu sou ótima ouvinte e péssima fofoqueira.', proximo: 'd' },
    d: { quem: 'violeta', texto: '(Pensando) O Observatório das Garças fica no parque, no fim da avenida. O Caio queria testar meus poderes lá. Acho que chegou a hora.' },
  } },
  r2_inicio: { nos: {
    inicio: { quem: 'caio', texto: '(No rádio) Vi, estou no parque desde cedo. Trouxe lanche, cronômetro e uma prancheta. É teste de campo OFICIAL.', proximo: 'b' },
    b: { quem: 'caio', texto: '(No rádio) Desce a avenida até o fim, passa a linha do trem e me encontra perto do coreto.' },
  } },
  r2_caio: { nos: {
    inicio: { quem: 'caio', texto: 'Heroína em treinamento! Deixa eu anotar: "chegou no horário, cara de quem descobriu coisa".', proximo: 'b' },
    b: { quem: 'violeta', texto: 'Meu professor conhecia o meu pai. Eles tiraram uma foto no velho observatório, no fundo deste parque.', proximo: 'c' },
    c: { quem: 'caio', texto: 'O das ruínas? Vi, meu rádio está captando 7,7 megahertz aqui também. O Véu espalhou sensores no parque. E em lugares bem altos.', escolhas: [
      { texto: 'Então eu preciso aprender a subir mais rápido.', proximo: 'd', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 4 }] },
      { texto: 'Você tem uma escada nessa mochila?', proximo: 'd2', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 5 }] },
    ] },
    d: { quem: 'caio', texto: 'Olha o píer. A luz está fazendo uma coisa esquisita na água desde que você chegou. Parece que ela está esperando você.' },
    d2: { quem: 'caio', texto: 'Tenho sanduíche, fita isolante e fé. Agora olha o píer: a luz na água está esquisita desde que você chegou.' },
  } },
  r2_fio: { nos: {
    inicio: { quem: 'narrador', texto: 'O reflexo gruda nos dedos da Violeta e estica, fino e firme, como linha de pipa. Ela puxa. A luz puxa de volta.', proximo: 'b' },
    b: { quem: 'caio', texto: 'VOCÊ TEM UM GANCHO DE LUZ?! Calma. Prancheta. "Terça: melhor dia da minha vida."', proximo: 'c' },
    c: { quem: 'narrador', texto: 'Novo poder: Fio de Luz (barra 2, Y). Mire a câmera num telhado, muro ou poste e o fio leva você até lá. Num inimigo leve, puxa ele até você.' },
  } },
  r2_sensores: { nos: {
    inicio: { quem: 'caio', texto: '(No rádio) Vi, o sinal sumiu! Todos os sensores... opa. Se eles sumiram para mim, sumiram para o Véu também. Tem gente vindo pela trilha!' },
  } },
  r2_fim: { nos: {
    inicio: { quem: 'caio', texto: 'Resultado do teste de campo: aprovada com louvor. Eu fiquei atrás do carrinho de caldo de cana o tempo todo. Estratégia.', proximo: 'b' },
    b: { quem: 'caio', texto: 'Olha o que tinha dentro de um dos sensores: uma etiqueta. "Perímetro do Observatório: não entrar sem Reis." Reis é o seu professor?', escolhas: [
      { texto: 'É. E a gente vai entrar sem ele.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 5 }] },
      { texto: 'É. Não sei mais em quem confiar.', proximo: 'c2', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 5 }] },
    ] },
    c: { quem: 'caio', texto: 'Era exatamente o que eu temia que você dissesse. Vou pegar a lanterna.' },
    c2: { quem: 'caio', texto: 'Em mim. Sempre. Agora vamos ver o que tem embaixo daquela cúpula.' },
  } },
  r3_inicio: { nos: {
    inicio: { quem: 'caio', texto: '(No rádio) Estou dentro do observatório! Tem um telescópio gigante, muita teia de aranha e um gerador que ainda pode funcionar.', proximo: 'b' },
    b: { quem: 'caio', texto: '(No rádio) Faltam três fusíveis. Devem ter espalhado por aí quando fecharam: dois no jardim de colunas e, juro, um no telhado.' },
  } },
  r3_gerador: { nos: {
    inicio: { quem: 'caio', texto: 'Três fusíveis no lugar. Quando você ligar, vai fazer barulho. MUITO barulho. Fica perto até ele pegar.' },
  } },
  r3_ferido: { nos: {
    inicio: { quem: 'caio', texto: 'Ai. Tudo bem, tudo bem, só tropecei fugindo do drone. Meu tornozelo está do tamanho de uma manga, mas a gente tem ENERGIA!', proximo: 'b' },
    b: { quem: 'violeta', texto: '(Pensando) Eu sei machucar com essa luz. Eu sei me esconder nela. Será que ela também sabe cuidar?', proximo: 'c' },
    c: { quem: 'narrador', texto: 'Novo poder: Aurora Restauradora (barra 2, Y). Cria uma área de luz que cura quem estiver dentro dela. Use perto do Caio.' },
  } },
  r3_diario: { nos: {
    inicio: { quem: 'narrador', texto: 'Atrás da placa do telescópio, embrulhado num pano, há um diário de capa azul. A letra é inclinada para a esquerda. Violeta conhece essa letra dos cartões de aniversário.', proximo: 'b' },
    b: { quem: 'violeta', texto: '"Eles chamam de Penumbra. Querem guardar a luz das pessoas em cristal, até não sobrar nada além de sombra. Otávio e eu apagamos o que deu."', proximo: 'c' },
    c: { quem: 'violeta', texto: '"Se a minha filha um dia brilhar, que seja longe deles. Violeta, a luz é emprestada. Devolva para quem precisa."' },
  } },
  r3_fim: { nos: {
    inicio: { quem: 'caio', texto: 'Meu tornozelo está... novo? Vi, você acabou de fechar todas as farmácias do bairro.', proximo: 'b' },
    b: { quem: 'caio', texto: 'E olha este lugar! Mesa, energia, internet do vizinho... Eu sempre quis uma base secreta. Posso chamar de base secreta?', escolhas: [
      { texto: 'Pode. É nossa.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 10 }] },
      { texto: 'Só se tiver sofá.', proximo: 'c2', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 7 }] },
    ] },
    c: { quem: 'caio', texto: 'NOSSA BASE SECRETA! Painel de casos ali, computadores aqui, sofá para as crises existenciais. E agora, o professor.' },
    c2: { quem: 'caio', texto: 'Tem sofá, tem painel de casos, tem computador. E agora, o professor. Ele deve muita explicação.' },
  } },
  r4_caio: { nos: {
    inicio: { quem: 'caio', texto: 'Hoje é o Festival de Inverno. A escola devia estar cheia, mas cancelaram do nada. E adivinha quem estacionou no pátio? Van preta.', proximo: 'b' },
    b: { quem: 'caio', texto: 'O professor não saiu do Bloco de Ciências desde a tarde. Ou ele está com eles, ou eles estão atrás dele.', escolhas: [
      { texto: 'Vou entrar sem ser vista e perguntar para ele.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 3 }] },
      { texto: 'Ele era amigo do meu pai. Eu preciso saber.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 3 }] },
    ] },
    c: { quem: 'caio', texto: 'Eu fico aqui na base, de olho nos sensores. Usa a sombra dos muros e não deixa ninguém te ver.' },
  } },
  r4_prof: { nos: {
    inicio: { quem: 'otavio', texto: 'Você entrou sem um ruído. O Daniel fazia a mesma coisa. Ele me matava de susto toda semana.', proximo: 'b' },
    b: { quem: 'otavio', texto: 'Eu trabalhei para o Véu, Violeta. Seu pai também, até entendermos o que era o Penumbra. Ele fugiu com metade da pesquisa. Eu fiquei, para apagar o nome de vocês das listas.', escolhas: [
      { texto: 'Meu pai está vivo?', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'otavio', valor: 5 }] },
      { texto: 'Por que eu deveria acreditar em você?', proximo: 'c2' },
    ] },
    c: { quem: 'otavio', texto: 'Eu não sei. Mas ninguém no Véu comemorou, e eles comemoram. Pegue isto: a chave do pendrive. O que falta nele leva até o Centro.', proximo: 'd' },
    c2: { quem: 'otavio', texto: 'Não deveria. Deveria conferir. Pegue isto: a chave do pendrive. O que falta nele leva até o Centro.', proximo: 'd' },
    d: { quem: 'narrador', texto: 'Botas no corredor. O professor apaga a luz. Violeta sente o próprio coração bater devagar, cada vez mais devagar. Não é o coração. É o tempo em volta.', proximo: 'e' },
    e: { quem: 'narrador', texto: 'Novo poder: Bolha Lenta (barra 2, Y). Dentro dela, inimigos e disparos andam em câmera lenta. Você, não.' },
  } },
  r4_radio: { nos: {
    inicio: { quem: 'caio', texto: '(No rádio) Vi! Os sensores da base enlouqueceram! Eles seguiram o sinal do gerador, estão entrando no parque! Volta para o observatório!' },
  } },
  r4_cerco: { nos: {
    inicio: { quem: 'narrador', texto: 'Lanternas frias aparecem entre as árvores. Do outro lado do lago, as garças levantam voo todas de uma vez.', proximo: 'b' },
    b: { quem: 'violeta', texto: '"A luz é emprestada." Então me empresta mais um pouco.', proximo: 'c' },
    c: { quem: 'narrador', texto: 'Novo poder: Vaga-lumes (barra 2, Y). Pequenas luzes giram em volta da Violeta e atacam sozinhas quem a ameaçar.' },
  } },
  r4_fim: { nos: {
    inicio: { quem: 'caio', texto: 'Eles recuaram! A base aguentou! Eu aguentei! Bom, eu gritei bastante, mas foram gritos de apoio.', proximo: 'b' },
    b: { quem: 'violeta', texto: 'O professor me deu a chave do pendrive. Ele vai sumir por um tempo, para o Véu não ligar ele a mim.', proximo: 'c' },
    c: { ramos: [{ se: { ou: [{ missao: 'q1', estado: 'ativa' }, { missao: 'q1', estado: 'concluida' }] }, proximo: 'd2' }], senao: 'd' },
    d: { quem: 'caio', texto: 'Então me dá aqui. Com a chave, eu abro o resto dos arquivos. Tem alguma coisa grande no Centro, Vi. Eu te chamo no rádio quando souber onde.', proximo: 'fim', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 5 }] },
    d2: { quem: 'caio', texto: 'Agora tudo o que a gente viu no Centro faz sentido. Seu pai tentou impedir isso, Vi. E você está terminando o que ele começou.', proximo: 'fim2', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 5 }] },
    fim: { quem: 'narrador', texto: 'Fim do Capítulo 2. No fim da rua, a leste, a torre do Centro continua acesa. O Capítulo 3 já está aberto.' },
    fim2: { quem: 'narrador', texto: 'Fim do Capítulo 2. O Observatório agora é a sua base.' },
  } },
  s5_fim: { nos: {
    inicio: { quem: 'nina', texto: 'A roda, a placa E a antena! Faísca, diz obrigado! ...Ele piscou. Isso foi um obrigado em robô.', proximo: 'b' },
    b: { quem: 'nina', texto: 'Toma, sobrou da vaquinha do clube. A vaquinha era eu, mas mesmo assim.' },
  } },
  nina_padrao: { nos: {
    inicio: { ramos: [
      { se: { semFlag: 'escola_aberta' }, proximo: 'ferias' },
      { se: { missao: 's5', estado: 'ativa' }, proximo: 'esperando' },
      { se: { missaoDisponivel: 's5' }, proximo: 'pedido' },
      { se: { missao: 's5', estado: 'concluida' }, proximo: 'pos' },
    ], senao: 'normal' },
    ferias: { quem: 'nina', texto: 'A escola ainda está fechada, eu só vim regar o Faísca. Quer dizer, recarregar.' },
    normal: { quem: 'nina', texto: 'O Faísca e eu estamos treinando para a competição estadual. Ele treina, eu como biscoito.' },
    pedido: { quem: 'nina', texto: 'Violeta, socorro! Depois daquela confusão o Faísca perdeu uma roda, uma placa e a antena. Devem estar pela escola. Me ajuda?', escolhas: [
      { texto: 'Claro. Ninguém fica para trás.', efeitos: [{ tipo: 'missao', id: 's5' }, { tipo: 'afinidade', npc: 'nina', valor: 3 }], proximo: 'aceito' },
      { texto: 'Agora não dá, Nina.' },
    ] },
    aceito: { quem: 'nina', texto: 'Olha na quadra, no pátio e... tenta olhar para cima também. Ele saiu voando um pouquinho.' },
    esperando: { quem: 'nina', texto: 'Uma roda, uma placa e uma antena. O Faísca está segurando o choro. Eu também.' },
    pos: { quem: 'nina', texto: 'O Faísca está cem por cento! Ele até aprendeu a acenar. Mais ou menos.' },
  } },
  otavio_padrao: { nos: {
    inicio: { ramos: [{ se: { flag: 'capitulo2' }, proximo: 'pos' }, { se: { missao: 'r1', estado: 'concluida' }, proximo: 'meio' }], senao: 'normal' },
    normal: { quem: 'otavio', texto: 'As aulas de Física são às terças. A curiosidade, todos os dias.' },
    meio: { quem: 'otavio', texto: 'Belo clarão no pátio, não acha? Fenômeno atmosférico, eu disse à diretora. Ela acreditou.' },
    pos: { quem: 'otavio', texto: 'Só passei para buscar umas coisas. Oficialmente, estou de licença. Extraoficialmente: seu pai teria orgulho.' },
  } },
  // ===================== ATUALIZAÇÃO 8: CAPÍTULO 3 · SOMBRAS NO CENTRO =====================
  q1_caio: { nos: {
    inicio: { quem: 'caio', texto: '(No rádio) Vi, decifrei o resto do pendrive. As coordenadas apontam para a torre de transmissão do Centro, aquela que nunca apaga.', proximo: 'b' },
    b: { quem: 'caio', texto: 'E tem mais: uma jornalista anda postando fotos de "sombras que andam sozinhas" na Praça da Estação. Lara Siqueira. Ela pode saber alguma coisa.', escolhas: [
      { texto: 'Vou até lá antes de escurecer.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 3 }] },
      { texto: 'Sombras que andam? Parece filme de terror.', proximo: 'c2' },
    ] },
    c: { quem: 'caio', texto: 'Segue a Avenida Jacarandá até o fim. E Vi... se as sombras andarem mesmo, corre.' },
    c2: { quem: 'caio', texto: 'Uma menina que fica invisível falando de filme de terror. Vai logo, segue a avenida até o fim.' },
  } },
  q1_lara: { nos: {
    inicio: { quem: 'lara', texto: 'Você também veio ver as sombras? Ninguém acredita em mim, mas eu fotografei: toda noite, uma rachadura preta aparece perto do chafariz.', proximo: 'b' },
    b: { quem: 'lara', texto: 'Lara Siqueira, Jornal Nova Aurora. E você é...?', escolhas: [
      { texto: 'Violeta. Estudante. Curiosa demais.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'lara', valor: 5 }] },
      { texto: '(Desconfiar) Por que você está me contando isso?', proximo: 'c2' },
    ] },
    c: { quem: 'lara', texto: 'Curiosa demais é o meu tipo favorito de gente. Olha ali, do lado do chafariz. Está começando.', proximo: 'd' },
    c2: { quem: 'lara', texto: 'Porque você é a primeira pessoa que parou para olhar em vez de rir. Ali, do lado do chafariz. Está começando.', proximo: 'd' },
    d: { quem: 'violeta', texto: '(Pensando) O chão está... escurecendo. Como se a luz estivesse sendo puxada para dentro.' },
  } },
  q1_fenda: { nos: {
    inicio: { quem: 'narrador', texto: 'Quando a Violeta encosta a mão, a fenda não queima. Ela puxa. A luz violeta dela desce pela rachadura e volta diferente: escura, fria, obediente.', proximo: 'b' },
    b: { quem: 'violeta', texto: '(Pensando) Eu sumi. Por meio segundo eu virei sombra e apareci do outro lado do chafariz. Eu consigo fazer isso de novo.', proximo: 'c' },
    c: { quem: 'narrador', texto: 'Novo poder: Teleporte Sombrio. Mire num inimigo para reaparecer atrás dele. Fica na barra 2 (aperte Y).', proximo: 'd' },
    d: { quem: 'narrador', texto: 'Agentes do Véu saem de trás dos prédios. Eles viram a fenda reagir. E viram você.' },
  } },
  q1_fim: { nos: {
    inicio: { quem: 'lara', texto: 'Eu... não vi nada. Juro. Eu só vi aqueles caras caindo e uma nuvem preta. Muita nuvem preta.', proximo: 'b' },
    b: { quem: 'lara', texto: 'Escuta, Violeta. Eles usam uniforme com um véu bordado. Eu sigo esse pessoal há meses. Se você vai se meter nisso, pelo menos me deixa ajudar.', escolhas: [
      { texto: 'Combinado. Mas ninguém pode saber de mim.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'lara', valor: 8 }] },
      { texto: 'Eu trabalho sozinha.', proximo: 'c2' },
    ] },
    c: { quem: 'lara', texto: 'Jornalista protege a fonte. Você é a minha fonte. Volta aqui amanhã à noite: recebi uma denúncia sobre o Banco Aurora.' },
    c2: { quem: 'lara', texto: 'Todo mundo diz isso até precisar de alguém. Amanhã à noite tem uma coisa no Banco Aurora. Eu vou estar aqui.' },
  } },
  q2_desperta: { nos: {
    inicio: { quem: 'narrador', texto: 'Cinco homens do Véu carregam caixas pela porta lateral do banco. Três funcionários estão sentados na calçada, de mãos amarradas.', proximo: 'b' },
    b: { quem: 'violeta', texto: '(Pensando) Se eles correrem, eu perco todos. Eu preciso segurar eles no lugar...', proximo: 'c' },
    c: { quem: 'narrador', texto: 'A sombra embaixo dos pés dela se estica pela calçada, grossa como corrente. Novo poder: Correntes de Sombra (barra 2, Y).' },
  } },
  q2_fim: { nos: {
    inicio: { quem: 'lara', texto: 'Os funcionários disseram que as caixas não tinham dinheiro. Tinham cristais. Escuros, iguais à sua fenda.', proximo: 'b' },
    b: { quem: 'lara', texto: 'E eu ouvi um deles no rádio: "o trem sai da Estação Aurora quando o Núcleo estiver carregado". Que núcleo, Violeta?', escolhas: [
      { texto: 'Não sei. Mas vou descobrir.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'lara', valor: 5 }] },
      { texto: 'Algo ligado à torre. Tenho certeza.', proximo: 'c' },
    ] },
    c: { quem: 'lara', texto: 'Então a gente começa pela estação. Volta quando estiver pronta, eu monto um plano.' },
  } },
  q3_lara: { nos: {
    inicio: { quem: 'lara', texto: 'O trem do Véu está parado na plataforma. A rota dele fica num painel no fundo da estação. Se a gente copiar, sabe para onde vão os cristais.', proximo: 'b' },
    b: { quem: 'lara', texto: 'O problema: guardas na entrada e lá dentro. Se te virem, acabou. Eu fico aqui vigiando a avenida.', escolhas: [
      { texto: 'Deixa comigo. Eles não vão me ver.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'lara', valor: 3 }] },
      { texto: 'E se eu for vista?', proximo: 'c2' },
    ] },
    c: { quem: 'lara', texto: 'Boa sorte, fonte anônima.' },
    c2: { quem: 'lara', texto: 'Aí você corre e eu escrevo a matéria mais estranha da minha carreira. Vai.' },
  } },
  q3_desperta: { nos: {
    inicio: { quem: 'violeta', texto: '(Pensando) Dois guardas na porta. Se pelo menos eles olhassem para outro lado...', proximo: 'b' },
    b: { quem: 'narrador', texto: 'A sombra da Violeta não acompanha quando ela dá um passo para o lado. Fica parada. Tem o rosto dela. Novo poder: Clone de Sombra (barra 2, Y).' },
  } },
  q3_rota: { nos: {
    inicio: { quem: 'narrador', texto: 'Rota copiada. O destino final do trem não é um lugar: é um horário. "Quando o Núcleo Penumbra completar a carga, Torre, 00h."', proximo: 'b' },
    b: { quem: 'violeta', texto: '(Pensando) A torre. Sempre a torre.' },
  } },
  q3_fim: { nos: {
    inicio: { quem: 'lara', texto: 'Meia-noite na torre. Eles vão ligar alguma coisa lá em cima. Eu vi os cabos novos subindo pela estrutura semana passada.', proximo: 'b' },
    b: { quem: 'lara', texto: 'Violeta, isso é grande demais. Tem certeza que quer subir lá?', escolhas: [
      { texto: 'Se eu não for, ninguém vai.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'lara', valor: 5 }] },
      { texto: 'Meu pai trabalhou nisso. Eu preciso ir.', proximo: 'c2', efeitos: [{ tipo: 'afinidade', npc: 'lara', valor: 5 }] },
    ] },
    c: { quem: 'lara', texto: 'Então vai. Eu fico com a câmera ligada. Se der errado, o mundo inteiro vai saber.' },
    c2: { quem: 'lara', texto: 'Seu pai? ...Depois você me conta. Agora vai.' },
  } },
  q4_base: { nos: {
    inicio: { quem: 'narrador', texto: 'A base da torre está cercada. Um soldado pesado bate o escudo no chão quando vê a Violeta.', proximo: 'b' },
    b: { quem: 'violeta', texto: 'Eu só preciso subir aquela escada. Vocês estão no caminho.' },
  } },
  q4_nucleo: { nos: {
    inicio: { quem: 'narrador', texto: 'No alto da plataforma, uma esfera negra gira dentro de anéis violeta. O Núcleo Penumbra. Ele não emite luz. Ele bebe a luz.', proximo: 'b' },
    b: { quem: 'violeta', texto: '(Pensando) A escuridão dele está entrando em mim. Não dói. Parece uma onda querendo sair.', proximo: 'c' },
    c: { quem: 'narrador', texto: 'Novo poder: Onda de Escuridão (barra 2, Y). Agora desligue o Núcleo: fique perto dele até terminar. Drones estão chegando.' },
  } },
  q4_fim: { nos: {
    inicio: { quem: 'lara', texto: 'A torre apagou. Pela primeira vez em vinte anos, a torre que nunca apaga... apagou. O Centro inteiro olhou para cima.', proximo: 'b' },
    b: { quem: 'lara', texto: 'E eu filmei uma sombra descendo pela estrutura. Só uma sombra. Vou publicar assim: "Alguém protege Nova Aurora".', escolhas: [
      { texto: 'Obrigada por não pôr meu nome.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'lara', valor: 10 }] },
      { texto: 'O Véu vai ler isso.', proximo: 'c2' },
    ] },
    c: { quem: 'lara', texto: 'Fonte anônima é fonte anônima. Agora vai pra casa, sua mãe deve estar preocupada.', proximo: 'd' },
    c2: { quem: 'lara', texto: 'Que leiam. Quero que saibam que alguém está olhando de volta.', proximo: 'd' },
    d: { quem: 'narrador', texto: 'Fim do Capítulo 3. Os cristais escuros foram para algum lugar ao norte: o Laboratório Prisma e o Complexo Ferrovia esperam pelo Capítulo 4.' },
  } },
  s4_fim: { nos: {
    inicio: { quem: 'lara', texto: 'Um cartão de memória, um panfleto do Projeto Penumbra e um crachá do "Setor Torre". Com isso meu editor vai ter que me ouvir!', proximo: 'b' },
    b: { quem: 'lara', texto: 'Obrigada, Violeta. De verdade. Toma, é pouco, mas é do meu cafezinho do mês.' },
  } },
  lara_padrao: { nos: {
    inicio: { ramos: [
      { se: { flag: 'capitulo3' }, proximo: 'pos' },
      { se: { missao: 's4', estado: 'ativa' }, proximo: 'esperando' },
      { se: { missaoDisponivel: 's4' }, proximo: 'pedido' },
    ], senao: 'normal' },
    normal: { quem: 'lara', texto: 'Se vir alguma coisa estranha no Centro, me conta. Eu anoto tudo.' },
    pedido: { quem: 'lara', texto: 'Violeta! Preciso de provas para o meu editor. O Véu deixou coisas para trás pelo Centro: um cartão de câmera, um panfleto e um crachá. Me ajuda a achar?', escolhas: [
      { texto: 'Eu procuro para você.', efeitos: [{ tipo: 'missao', id: 's4' }, { tipo: 'afinidade', npc: 'lara', valor: 3 }], proximo: 'aceito' },
      { texto: 'Agora não dá.' },
    ] },
    aceito: { quem: 'lara', texto: 'Você é demais. Marquei os pontos no seu mapa.' },
    esperando: { quem: 'lara', texto: 'Achou as pistas? Um cartão, um panfleto e um crachá. Estão marcados no mapa.' },
    pos: { quem: 'lara', texto: 'A matéria saiu na capa! "Alguém protege Nova Aurora". Meu editor agora me chama de "a repórter das sombras".' },
  } },
  // ---------------- Missão 1 ----------------
  m1_helena: { nos: {
    inicio: { quem: 'helena', texto: 'Aí está você. Tirei a lasanha do forno, mas o hospital ligou: vão precisar de mim no plantão daqui a pouco.', proximo: 'b' },
    b: { quem: 'helena', texto: 'As luzes estão piscando desde a tarde. Seu Nestor disse que viu umas luzes estranhas no céu. Provavelmente drone de entrega.', escolhas: [
      { texto: 'Drone de entrega à noite? Estranho.', proximo: 'c1', efeitos: [{ tipo: 'afinidade', npc: 'helena', valor: 3 }] },
      { texto: 'Deve ser nada, mãe. Vai tranquila.', proximo: 'c2' },
      { texto: '(Ficar quieta e olhar para o céu.)', proximo: 'c3' },
    ] },
    c1: { quem: 'helena', texto: 'Você e essa cabeça de detetive. Puxou seu pai. Só me promete que não vai inventar moda.', proximo: 'd' },
    c2: { quem: 'helena', texto: 'Tranquila eu nunca vou, filha. É o que mãe faz.', proximo: 'd' },
    c3: { quem: 'helena', texto: 'Violeta? Terra chamando. Você anda tão longe ultimamente... Se quiser conversar, eu estou aqui. Sempre.', efeitos: [{ tipo: 'afinidade', npc: 'helena', valor: 5 }], proximo: 'd' },
    d: { quem: 'helena', texto: 'Se a luz cair de vez, fica em casa e manda mensagem. O Caio disse que queria te mostrar alguma coisa, ele está lá fora.', proximo: 'e' },
    e: { quem: 'narrador', texto: 'As lâmpadas da rua tremem, zunem... e se apagam todas ao mesmo tempo. Por um segundo, o bairro inteiro prende a respiração.' },
  } },
  m1_caio: { nos: {
    inicio: { quem: 'caio', texto: 'Violeta! Você viu isso? Não foi só a rua, foi o bairro todo. E o meu rádio pegou um chiado em frequência fixa. Ninguém transmite em 7,7 megahertz!', proximo: 'b' },
    b: { quem: 'caio', texto: 'E tem mais: passaram três drones pretos voando baixo, indo pra Praça Ipê. Sem luz de navegação. Isso não é coisa da prefeitura.', escolhas: [
      { texto: 'Vou dar uma olhada. Fica aqui e grava o sinal.', proximo: 'c1', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 5 }] },
      { texto: 'Você tem certeza? Pode ser só um apagão.', proximo: 'c2' },
      { texto: 'E se a gente for junto?', proximo: 'c3' },
    ] },
    c1: { quem: 'caio', texto: 'Você? Ir lá sozinha? ...Tá, tá. Mas leva o celular. Se eu triangular o sinal, te aviso.', proximo: 'd' },
    c2: { quem: 'caio', texto: 'Apagão não faz o rádio cantar numa frequência só. Confia na ciência, Vi.', proximo: 'd' },
    c3: { quem: 'caio', texto: 'Eu queria, mas minha vó está sozinha e com medo do escuro. Vai você, mas me conta TUDO depois.', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 3 }], proximo: 'd' },
    d: { quem: 'violeta', texto: '(Pensando) Se eu tiver que usar meus poderes, ninguém pode ver. Nem o Caio.' },
  } },
  m1_pos_praca: { nos: {
    inicio: { quem: 'narrador', texto: 'A última sentinela cai soltando faíscas. Antes de apagar, sua lente pisca e projeta um ponto no mapa: o galpão abandonado da Rua do Trilho.', proximo: 'b' },
    b: { quem: 'bia', texto: '(Sussurrando, de trás de um banco) Eu vi! Tinha uma parede de luz roxa... foi você, Violeta?', escolhas: [
      { texto: 'Eu? Eu só cheguei agora, Bia.', proximo: 'c1' },
      { texto: 'Pode ser nosso segredo?', proximo: 'c2', efeitos: [{ tipo: 'afinidade', npc: 'bia', valor: 12 }, { tipo: 'flag', id: 'bia_sabe', valor: true }] },
    ] },
    c1: { quem: 'bia', texto: 'Hmm. Tá bom. Mas os drones vieram lá do galpão do trilho. Eu vi da janela!', proximo: 'd' },
    c2: { quem: 'bia', texto: 'Juro de mindinho! E olha: eles vieram lá do galpão do trilho. Vai lá, heroína!', proximo: 'd' },
    d: { quem: 'violeta', texto: 'O galpão fica a noroeste da praça, depois do mercadinho. Se tem gente lá, eu preciso entrar sem ser vista.' },
  } },
  m1_cartao: { nos: {
    inicio: { quem: 'violeta', texto: 'Um cartão de acesso. "Setor 7, Complexo Ferrovia". E esse símbolo... um véu dobrado.', proximo: 'b' },
    b: { quem: 'violeta', texto: 'O chiado do rádio do Caio vem de algum lugar alto. A caixa d\'água atrás do galpão tem uma antena que não estava ali semana passada.' },
  } },
  m1_transmissor: { nos: {
    inicio: { quem: 'narrador', texto: 'O transmissor estala e se apaga. Lá embaixo, uma janela acende. Depois outra. Em segundos, a Vila Jacarandá inteira volta a brilhar.', proximo: 'b' },
    b: { quem: 'violeta', texto: 'Tem uma insígnia presa no painel. "Projeto Penumbra: coleta de assinaturas de energia". Assinaturas de energia... como a minha?', proximo: 'c' },
    c: { quem: 'violeta', texto: 'Eles não estavam roubando energia do bairro. Estavam procurando alguém. Eu preciso falar com o Caio.' },
  } },
  m1_final: { nos: {
    inicio: { quem: 'caio', texto: 'A luz voltou do nada e o sinal sumiu no mesmo segundo! Vi, onde você estava? Seu tênis está cheio de poeira de galpão.', proximo: 'b' },
    b: { quem: 'caio', texto: 'E a Bia está dizendo pra todo mundo que viu uma "parede de luz roxa" na praça. Você viu alguma coisa?', escolhas: [
      { texto: 'Contar a verdade: "Caio... fui eu."', proximo: 'verdade' },
      { texto: 'Meia verdade: "Vi os drones. E achei isso no galpão."', proximo: 'meia' },
      { texto: 'Mentir: "Fiquei em casa o tempo todo."', proximo: 'mentira' },
    ] },
    verdade: { quem: 'narrador', texto: 'Violeta estende a mão. O ar entre os dois se dobra, e um pequeno cubo de luz violeta gira na palma dela.', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 25 }, { tipo: 'flag', id: 'caio_sabe', valor: true }], proximo: 'v2' },
    v2: { quem: 'caio', texto: '...Ok. Ok, ok, ok. Isso é a coisa mais incrível que eu já vi. E eu já vi um eclipse. Você precisa de alguém pra cuidar da parte técnica. Esse alguém sou eu.', proximo: 'fim' },
    meia: { quem: 'caio', texto: 'Um cartão do "Setor 7"? Isso fica no Complexo Ferrovia! Vi, tem alguma coisa grande acontecendo. Amanhã depois da aula a gente investiga.', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 10 }, { tipo: 'flag', id: 'caio_desconfia', valor: true }], proximo: 'fim' },
    mentira: { quem: 'caio', texto: 'Ah... tá. Tudo bem. É que você está meio estranha há meses, e eu achei que... deixa pra lá. Boa noite, Vi.', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: -10 }, { tipo: 'flag', id: 'segredo_guardado', valor: true }], proximo: 'fim' },
    fim: { quem: 'violeta', texto: '(Pensando) Projeto Penumbra. Setor 7. Amanhã tem aula na Escola Horizonte... e eu tenho a sensação de que nada mais vai ser normal.' },
  } },

  // ---------------- Primeiros Passos ----------------
  p1_bia: { nos: {
    inicio: { quem: 'bia', texto: 'Violeta! Olha, eu tô treinando pra ser detetive. Já descobri que o Seu Nestor esconde bala de coco debaixo do balcão.', escolhas: [
      { texto: 'Que investigação séria, hein.', proximo: 'b', efeitos: [{ tipo: 'afinidade', npc: 'bia', valor: 5 }] },
      { texto: 'Detetive precisa de assistente?', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'bia', valor: 8 }] },
    ] },
    b: { quem: 'bia', texto: 'Muito séria! Próximo caso: por que tem uma luz roxa piscando no terreno baldio de noite?', proximo: 'fim' },
    c: { quem: 'bia', texto: 'Contratada! Primeiro caso: por que tem uma luz roxa piscando no terreno baldio de noite?', proximo: 'fim' },
    fim: { quem: 'violeta', texto: '(Pensando) Luz roxa no terreno baldio. Ótimo. Eu preciso tomar mais cuidado.' },
  } },
  p1_caio: { nos: {
    inicio: { quem: 'caio', texto: 'Finalmente! Te mandei mensagem três vezes. Achei uma parabólica inteira na sucata, vou transformar num radiotelescópio.', escolhas: [
      { texto: 'Um radiotelescópio de sucata?', proximo: 'b' },
      { texto: 'Eu estava dando uma volta pelo bairro.', proximo: 'c' },
    ] },
    b: { quem: 'caio', texto: 'Ciência de garagem, Vi! Se der certo, a gente escuta até satélite. Se der errado, vira uma frigideira gigante.', proximo: 'fim' },
    c: { quem: 'caio', texto: 'Você tá esquisita. Feliz, mas esquisita. Vai descansar, amanhã a gente se fala.', proximo: 'fim' },
    fim: { quem: 'violeta', texto: '(Pensando) Minhas mãos estão formigando de novo. Preciso testar isso longe de todo mundo. O terreno baldio do fim da avenida.' },
  } },
  p2_fim: { nos: {
    inicio: { quem: 'violeta', texto: 'Respira. A energia não é um susto, é uma ferramenta. Se eu consigo dobrar a luz, consigo dar forma a ela também.', proximo: 'b' },
    b: { quem: 'narrador', texto: 'Uma parede de luz se ergue diante dela, firme como vidro. Depois, um degrau no ar. Novos poderes despertaram: Barreira e Plataforma.' },
  } },
  // ---------------- Um Dia Diferente ----------------
  p3_helena: { nos: {
    inicio: { quem: 'helena', texto: 'Bom dia, dorminhoca. Fiz cuscuz. Senta e me conta: como vai a escola? E o trabalho de ciências?', escolhas: [
      { texto: 'Terminei ontem. É sobre refração da luz.', proximo: 'b', efeitos: [{ tipo: 'afinidade', npc: 'helena', valor: 4 }] },
      { texto: 'Tudo bem, mãe. Tudo normal.', proximo: 'c' },
      { texto: 'Mãe, você já sentiu que é diferente de todo mundo?', proximo: 'd', efeitos: [{ tipo: 'afinidade', npc: 'helena', valor: 8 }] },
    ] },
    b: { quem: 'helena', texto: 'Refração! Seu pai adorava essas coisas de luz. Leva o trabalho na caixa da escola antes que esqueça.', proximo: 'fim' },
    c: { quem: 'helena', texto: '"Normal". Tá bom. Leva o trabalho na caixa da escola, e passa no Seu Nestor pra comprar pão.', proximo: 'fim' },
    d: { quem: 'helena', texto: 'Todo santo dia, filha. Ser diferente é cansativo, mas é o que faz a gente ser a gente. Agora leva o trabalho na escola, tá?', proximo: 'fim' },
    fim: { quem: 'helena', texto: 'E traz pão do Mercadinho Sol. Um pra Dona Ilda também, ela não está andando bem.', efeitos: [{ tipo: 'item', id: 'trabalho', qtd: 1 }] },
  } },
  p3_nestor: { nos: {
    inicio: { quem: 'nestor', texto: 'Pão quentinho saindo agora! Dois? Pra você é por conta da casa, sua mãe cuidou do meu joelho mês passado.', efeitos: [{ tipo: 'item', id: 'pao', qtd: 2 }], proximo: 'b' },
    b: { quem: 'nestor', texto: 'E diz pra Bia que eu sei quem anda contando minhas balas de coco.', escolhas: [
      { texto: 'Obrigada, Seu Nestor!', efeitos: [{ tipo: 'afinidade', npc: 'nestor', valor: 5 }] },
    ] },
  } },
  p3_bia: { nos: {
    inicio: { quem: 'bia', texto: 'Funcionou! Como você apertou esse parafuso sem chave? Ficou até com um brilhinho roxo...', escolhas: [
      { texto: 'Foi o reflexo do sol. Vai lá, testa.', efeitos: [{ tipo: 'afinidade', npc: 'bia', valor: 5 }] },
      { texto: 'Detetive não revela os métodos.', efeitos: [{ tipo: 'afinidade', npc: 'bia', valor: 8 }] },
    ] },
  } },
  p3_ilda: { nos: {
    inicio: { quem: 'ilda', texto: 'Pão quentinho! Você e sua mãe são umas joias. Senta um pouco, deixa eu te contar da Vila de quarenta anos atrás.', escolhas: [
      { texto: 'Conta, Dona Ilda.', proximo: 'b', efeitos: [{ tipo: 'afinidade', npc: 'ilda', valor: 8 }] },
      { texto: 'Hoje não dá, prometi jogar com o Caio.', proximo: 'c' },
    ] },
    b: { quem: 'ilda', texto: 'Aquele galpão do trilho era uma fábrica de lentes. Fecharam de um dia pro outro. Os funcionários nunca mais apareceram no bairro.', efeitos: [{ tipo: 'item', id: 'pao', qtd: -1 }, { tipo: 'flag', id: 'historia_galpao', valor: true }] },
    c: { quem: 'ilda', texto: 'Vai, vai. Juventude tem pressa. Obrigada pelo pão, querida.', efeitos: [{ tipo: 'item', id: 'pao', qtd: -1 }] },
  } },
  p3_caio: { nos: {
    inicio: { quem: 'caio', texto: 'Revanche no Galáxia Kart! Quem perder lava a louça do lanche.', escolhas: [
      { texto: 'Deixar o Caio ganhar.', proximo: 'b', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 6 }] },
      { texto: 'Jogar pra valer.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 3 }] },
    ] },
    b: { quem: 'caio', texto: 'GANHEI! Primeira vez no ano! ...Espera, você me deixou ganhar? Não importa, vou contar pra todo mundo.', proximo: 'fim' },
    c: { quem: 'caio', texto: 'Três a zero. Você é um robô, sério. Tá, a louça é minha.', proximo: 'fim' },
    fim: { quem: 'narrador', texto: 'Pela janela, o sol começa a cair atrás da caixa d\'água. Foi um dia comum. Talvez o último por um bom tempo.' },
  } },
  // ---------------- Sinais Estranhos ----------------
  p4_caio: { nos: {
    inicio: { quem: 'caio', texto: 'Vi, escuta isso. 7,7 megahertz. Ninguém transmite nessa faixa, e o sinal fica mais forte de tarde.', proximo: 'b' },
    b: { quem: 'caio', texto: 'Eu preciso medir de três lugares diferentes pra triangular. Leva meu rádio portátil? Eu fico aqui calculando.', escolhas: [
      { texto: 'Deixa comigo.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 4 }] },
      { texto: 'E se for perigoso?', proximo: 'd' },
    ] },
    c: { quem: 'caio', texto: 'Os pontos ficam perto da escola, na praça e no fim da Rua do Trilho. Marquei no seu mapa.', efeitos: [{ tipo: 'item', id: 'radio', qtd: 1 }] },
    d: { quem: 'caio', texto: 'É só um rádio, Vi. O pior que pode acontecer é você descobrir uma rádio pirata de forró. Os pontos estão no seu mapa.', efeitos: [{ tipo: 'item', id: 'radio', qtd: 1 }] },
  } },
  p4_nestor: { nos: {
    inicio: { quem: 'nestor', texto: 'Van preta? Vi sim. Três noites seguidas, sempre às dez. Dois caras de capacete descarregando caixas no galpão do trilho.', proximo: 'b' },
    b: { quem: 'nestor', texto: 'Eles compraram água aqui uma vez. Pagaram com nota novinha e não falaram uma palavra. Tinha um símbolo esquisito no uniforme, tipo um pano dobrado.', proximo: 'c' },
    c: { quem: 'violeta', texto: '(Pensando) Se eu subir no telhado da casa rosa em frente ao galpão, consigo ver o pátio sem chegar perto.' },
  } },
  p4_obs: { nos: {
    inicio: { quem: 'narrador', texto: 'Do telhado, Violeta vê o pátio do galpão. Dois agentes carregam uma caixa com uma antena dobrável. No uniforme, um véu dobrado bordado em ciano.', proximo: 'b' },
    b: { quem: 'violeta', texto: 'A antena aponta para a caixa d\'água. É de lá que vem o sinal. Eles estão montando alguma coisa grande.' },
  } },
  p4_fim: { nos: {
    inicio: { quem: 'caio', texto: 'Triangulei! O sinal vem da caixa d\'água atrás do galpão. E tem mais: agora ele está mudando de padrão, como se estivesse procurando alguma coisa.', proximo: 'b' },
    b: { quem: 'violeta', texto: '(Pensando) Procurando alguma coisa. Ou alguém. Minhas mãos não param de formigar.', proximo: 'c' },
    c: { quem: 'narrador', texto: 'Uma onda de energia percorre o corpo da Violeta. Esfera-Prisão e Proteção de Grupo despertaram. Lá fora, as luzes da rua começam a piscar.' },
  } },
  // ---------------- Operação Noturna ----------------
  inv_marcas_pneu: { nos: { inicio: { quem: 'violeta', texto: 'Marcas de pneu largo, de van pesada. Elas saem da Rua do Trilho e entram direto no portão do Galpão 3. Recentes: o barro ainda está úmido.' } } },
  inv_doc_1: { nos: { inicio: { quem: 'violeta', texto: 'Relatório: "Projeto Penumbra. Fase 2: localizar portadores de assinatura energética classe V na região da Vila Jacarandá." Classe V. V de... violeta?' } } },
  inv_doc_2: { nos: { inicio: { quem: 'violeta', texto: 'Uma ficha de funcionário antiga, da época da fábrica de lentes. O nome está rasurado, mas a foto... esse é o meu pai.' } } },
  inv_doc_3: { nos: { inicio: { quem: 'violeta', texto: 'Um mapa de Nova Aurora cheio de alfinetes. Escola Horizonte, Parque das Garças, Laboratório Prisma. Todos ligados por um fio vermelho ao Complexo Ferrovia.' } } },
  p5_fim: { nos: {
    inicio: { quem: 'caio', texto: 'Você entrou no galpão?! Sozinha?! ...Tá, me dá esse pendrive. Isso aqui tem coordenadas, nomes, horários. E o nome do seu pai, Vi.', proximo: 'b' },
    b: { quem: 'caio', texto: 'O Véu não é uma gangue. É uma organização. E eles sabem que tem alguém com poderes na Vila Jacarandá. Só não sabem quem. Ainda.', escolhas: [
      { texto: 'Então eles vão ter que me encontrar primeiro.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 5 }] },
      { texto: 'Eu preciso descobrir o que aconteceu com meu pai.', proximo: 'c', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 5 }] },
    ] },
    c: { quem: 'narrador', texto: 'Fim do Capítulo 1. A Escola Horizonte, o Parque das Garças e o Observatório esperam pelo Capítulo 2.' },
  } },
  s3_fim: { nos: {
    inicio: { quem: 'caio', texto: 'O capacitor, a válvula E a antena! Vi, você é melhor que detector de metal. Toma, comprei pra você no mercadinho.' },
  } },

  // ---------------- Personagens ----------------
  helena_padrao: { nos: {
    inicio: { ramos: [{ se: { flag: 'capitulo1' }, proximo: 'pos' }, { se: { missao: 'm1', estado: 'ativa' }, proximo: 'durante' }], senao: 'dia' },
    dia: { quem: 'helena', texto: 'Hoje é meu dia de folga e eu pretendo não fazer absolutamente nada. Se precisar de mim, estou nessa varanda até o pôr do sol.' },
    durante: { quem: 'helena', texto: 'O hospital pediu pra eu esperar a energia voltar. Fica por perto, tá? E se quiser descansar, a porta de casa está aberta.' },
    pos: { quem: 'helena', texto: 'A luz voltou! Vou pro plantão. Tem lasanha na geladeira e curativo na gaveta, caso você resolva "não inventar moda" de novo.', escolhas: [
      { texto: 'Mãe, posso te contar uma coisa um dia desses?', proximo: 'p2', efeitos: [{ tipo: 'afinidade', npc: 'helena', valor: 6 }], se: { semFlag: 'helena_conversa' } },
      { texto: 'Bom plantão, mãe.' },
    ] },
    p2: { quem: 'helena', texto: 'Qualquer coisa, qualquer dia. Eu já sou sua mãe há dezesseis anos, filha. Nada que você disser vai mudar isso.', efeitos: [{ tipo: 'flag', id: 'helena_conversa', valor: true }] },
  } },
  caio_padrao: { nos: {
    inicio: { ramos: [{ se: { flag: 'caio_sabe' }, proximo: 'sabe' }, { se: { flag: 'capitulo1' }, proximo: 'pos' }, { se: { missao: 'p4', estado: 'concluida' }, proximo: 'antes' }], senao: 'dia' },
    antes: { quem: 'caio', texto: 'Esse chiado não sai da minha cabeça. 7,7 megahertz... alguém está procurando alguma coisa no bairro.' },
    dia: { quem: 'caio', texto: 'Tô montando um rádio com peças da sucata. Ou estava, até perder metade delas no caminho.', escolhas: [
      { texto: 'Quer que eu procure as peças?', se: { missaoDisponivel: 's3' }, efeitos: [{ tipo: 'missao', id: 's3' }], proximo: 'pecas' },
      { texto: 'Boa sorte com isso.' },
    ] },
    pecas: { quem: 'caio', texto: 'Sério? Um capacitor azul, uma válvula e uma antena dobrável. Devem estar pela avenida e perto das casas do norte.' },
    pos: { quem: 'caio', texto: 'Estou montando uma antena com a parabólica velha do meu tio. Se esse sinal voltar, eu descubro de onde vem.' },
    sabe: { quem: 'caio', texto: 'Ideia pra nome de heroína: "Prisma". Não? "Lumina"? Tá, depois a gente vê. Primeiro, testes de campo amanhã no parque!', escolhas: [
      { texto: 'Gostei de "nada de nome por enquanto".', efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 2 }] },
      { texto: 'Valeu por guardar segredo, Caio.', se: { semFlag: 'caio_obrigado' }, efeitos: [{ tipo: 'afinidade', npc: 'caio', valor: 5 }, { tipo: 'flag', id: 'caio_obrigado', valor: true }] },
    ] },
  } },
  ilda_padrao: { nos: {
    inicio: { ramos: [
      { se: { missao: 's1', estado: 'concluida' }, proximo: 'grata' },
      { se: { missao: 's1', estado: 'ativa' }, proximo: 'esperando' },
      { se: { missaoDisponivel: 's1' }, proximo: 'pedido' },
    ], senao: 'normal' },
    normal: { quem: 'ilda', texto: 'Que dia bonito, Violetinha. A Pipoca está tomando sol na janela, olha só.' },
    pedido: { quem: 'ilda', texto: 'Violetinha, minha filha, você viu a Pipoca? Ela se assustou com o apagão e subiu no telhado do sobrado amarelo. Lá em cima não tem escada!', escolhas: [
      { texto: 'Eu dou um jeito de buscar, Dona Ilda.', efeitos: [{ tipo: 'missao', id: 's1' }, { tipo: 'afinidade', npc: 'ilda', valor: 3 }], proximo: 'aceito' },
      { texto: 'Agora não posso, mas volto já.' },
    ] },
    aceito: { quem: 'ilda', texto: 'Ai, que anjo. Leva esse sachê, ela vem correndo quando escuta o barulhinho.' },
    esperando: { quem: 'ilda', texto: 'Ela ainda está lá em cima, olha o rabinho laranja! Coitadinha.' },
    grata: { quem: 'ilda', texto: 'A Pipoca não sai do meu colo desde ontem. Você é a menina mais gentil dessa rua, sabia?' },
  } },
  s1_fim: { nos: {
    inicio: { quem: 'ilda', texto: 'Pipoca! Minha bebê! Violeta, como você subiu lá? Aquele sobrado não tem nem calha!', escolhas: [
      { texto: 'Escalei pela árvore. Sou boa nisso.', proximo: 'b' },
      { texto: 'Segredo profissional, Dona Ilda.', proximo: 'b', efeitos: [{ tipo: 'afinidade', npc: 'ilda', valor: 3 }] },
    ] },
    b: { quem: 'ilda', texto: 'Pega esses curativos que sobraram da farmácia. Menina que sobe em telhado precisa deles.' },
  } },
  nestor_loja: { nos: {
    inicio: { quem: 'nestor', texto: 'Boa, Violeta! Com ou sem luz, o Mercadinho Sol não fecha. O que vai ser?', proximo: 'menu' },
    menu: { quem: 'nestor', texto: 'Barra Turbo é 12 moedas, curativo é 10. Fiado só pra quem tem mais de 60 anos.', escolhas: [
      { texto: 'Comprar Barra Turbo (12)', se: { moedas: 12 }, efeitos: [{ tipo: 'comprar', item: 'barra_turbo' }], proximo: 'menu' },
      { texto: 'Comprar Curativo (10)', se: { moedas: 10 }, efeitos: [{ tipo: 'comprar', item: 'curativo' }], proximo: 'menu' },
      { texto: 'Alguma novidade no bairro?', proximo: 'fofoca' },
      { texto: 'Só passando. Tchau, Seu Nestor!' },
    ] },
    fofoca: { ramos: [{ se: { flag: 'capitulo1' }, proximo: 'f2' }], senao: 'f1' },
    f1: { quem: 'nestor', texto: 'Uma van preta sem placa estacionou no galpão do trilho três noites seguidas. E ninguém trabalha naquele galpão há dez anos.', efeitos: [{ tipo: 'afinidade', npc: 'nestor', valor: 2 }], proximo: 'menu' },
    f2: { quem: 'nestor', texto: 'A Bia jura que viu uma heroína roxa. Eu digo que é desenho animado demais. Mas que a luz voltou rapidinho, voltou.', proximo: 'menu' },
  } },
  bia_padrao: { nos: {
    inicio: { ramos: [{ se: { flag: 'bia_sabe' }, proximo: 'sabe' }], senao: 'normal' },
    normal: { quem: 'bia', texto: 'Sabia que se você ficar bem paradinha no escuro dá pra ver uns brilhos roxos perto do muro da praça? Ninguém acredita em mim.', efeitos: [{ tipo: 'afinidade', npc: 'bia', valor: 1 }] },
    sabe: { quem: 'bia', texto: '(Piscando) Não contei pra ninguém! Só pro meu patinete. Ele não conta.' },
  } },

  // ---------------- Ecos de memória ----------------
  eco_1: { nos: { inicio: { quem: 'violeta', texto: 'Eco de memória: Eu tinha 14 anos. Caí da bicicleta na ladeira e, antes de bater no chão, o ar endureceu embaixo de mim. Uma plataforma. A primeira.' } } },
  eco_2: { nos: { inicio: { quem: 'violeta', texto: 'Eco de memória: Meu pai sumiu numa viagem de trabalho quando eu tinha 6. A empresa dele mandou flores. O cartão tinha um símbolo de véu dobrado.' } } },
  eco_3: { nos: { inicio: { quem: 'violeta', texto: 'Eco de memória: Descobri que podia desaparecer no espelho do banheiro. Chorei de medo. Depois ri. Depois fiquei invisível a tarde toda.' } } },
  ecos_fim: { nos: { inicio: { quem: 'violeta', texto: 'Três lembranças, um padrão: o Véu já estava na minha vida antes dos meus poderes. Talvez meus poderes sejam por causa dele.' } } },
};
