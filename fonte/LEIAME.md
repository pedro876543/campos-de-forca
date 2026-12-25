# Entre Sombras — Capítulo 1 (primeiro marco)

Jogo 3D em HTML/CSS/JavaScript com three.js 0.160 (via CDN). Abra `index.html` por um servidor local
(ex.: `python3 -m http.server` nesta pasta e acesse http://localhost:8000). Abrir o arquivo direto do disco
não funciona porque o navegador bloqueia módulos ES em `file://`.

## Versão em arquivo único
`EntreSombras.html` traz o jogo inteiro (three.js, código e estilos) num só arquivo: basta dar dois cliques, funciona sem internet e sem servidor. Ele é gerado a partir da pasta `js/`; para editar o jogo, mexa nos módulos e gere o arquivo de novo.

## Estrutura
- `js/data/` — conteúdo orientado a dados: `abilities.js` (poderes e níveis), `characters.js` (personagens e visuais),
  `missions.js` (missões, objetivos, grupos de inimigos e civis), `dialogues.js` (grafos de diálogo com escolhas e condições),
  `items.js`, `enemies.js`, `regions.js` (mapa da cidade e próximos capítulos).
- `js/core/` — motor: cena e iluminação por período, colisão AABB, entrada (teclado, mouse, toque), áudio sintetizado, efeitos (shader de energia hexagonal, partículas).
- `js/world/` — `models.js` (construtores de personagens, drones, agentes, gata) e `vila.js` (o bairro, interagíveis, sensores, ecos).
- `js/game/` — sistemas: jogadora e câmera, poderes, inimigos e projéteis, NPCs e civis, missões, diálogos, efeitos, estado e salvamento, interface.

## Como expandir
- **Nova missão**: adicione um objeto em `MISSIONS` (data/missions.js). Tipos de objetivo: `falar`, `chegar`, `derrotar`, `interagir`, `coletarEcos`. Efeitos em `aoIniciar`/`aoConcluir` usam o mesmo vocabulário dos diálogos (game/effects.js).
- **Novo personagem**: entrada em `CHARACTERS` com `visual`, `pos` e `dialogos`; ele aparece no mundo automaticamente.
- **Novo diálogo**: nó com `quem`, `texto`, `escolhas` (com `efeitos` e `se`) ou `ramos` condicionais.
- **Novo poder**: entrada em `ABILITIES` + método em `game/abilities.js` com o mesmo id.
- **Nova região**: entrada em `REGIONS` (já aparece no mapa da cidade) + um construtor em `js/world/` como `vila.js`.

Salvamento: `localStorage` (chave `entre-sombras-save-v1`), com função de migração em `game/state.js`.

## Atualização: sistema de missões e objetivos

- **Categorias**: Principal, Secundária, Desafio de poder, Exploração e Evento. Cada missão tem estado (bloqueada, disponível, em andamento, concluída), objetivos, progresso, local no mapa e recompensas.
- **Missões principais**: Primeiros Passos → Poderes Instáveis → Um Dia Diferente → Sinais Estranhos → Luzes Apagadas (a missão original, preservada) → Operação Noturna.
- **Como começar missões**: feixes de luz coloridos no mundo (aperte E), pelo diário (J → Aceitar) ou falando com quem tem "!" na cabeça.
- **Poderes evoluem com a história**: Barreira e Plataforma despertam em Poderes Instáveis; Esfera-Prisão e Proteção de Grupo em Sinais Estranhos. Desafios e exploração dão melhorias de nível.
- **Eventos dinâmicos**: enquanto você explora, surgem chamados (ladrão, pipa no telhado, compras no chão, drone desgovernado, fumaça). T ajuda, N ignora.
- **Saves antigos** continuam funcionando: quem já estava em Luzes Apagadas mantém todos os poderes.
- Código novo: `js/data/events.js`, `js/game/events.js`, `js/world/props.js`; motor em `js/game/missions.js`, conteúdo em `js/data/missions.js`.

## Atualização 2: poderes por categoria e câmera

- **19 poderes em 4 categorias** (menu Poderes, tecla K): Defensivos (Escudo, Cúpula/Proteção de Grupo, Esfera-Prisão, Reflexão, Barreira), Ofensivos (Disparo Energético, Pulso, Campo de Força/onda de impacto, Explosão Concentrada, Arremesso Energético), Mobilidade (Plataforma, Impulso, Salto Protegido, Flutuação) e Furtividade (Invisibilidade + talentos Manto Duradouro, Passo Fantasma, Silêncio e Respiro da Sombra).
- **Teclas fixas**: F/clique Pulso, Q Escudo, R Disparo, V Impulso, X Salto protegido, segurar Espaço no ar Flutuação. **Atalhos 1–9** configuráveis no menu Poderes.
- Inimigos agora **ouvem barulho** (correr, cair de alto, usar poderes) e vão investigar. O talento Silêncio evita isso.
- Poderes novos são liberados pela história: Impulso (Poderes Instáveis), Salto e Flutuação (Um Dia Diferente), Reflexão (Sinais Estranhos), Explosão e Arremesso (Luzes Apagadas). Saves antigos recebem os que já conquistaram.
- **Configurações de câmera** (Pausa ou botão Configurações na tela inicial): sensibilidade horizontal e vertical, inverter eixo vertical, distância, suavidade e FOV, com restaurar padrões e salvamento automático.
- Código: dados em `js/data/abilities.js`, lógica em `js/game/abilities.js`, câmera em `js/game/player.js` (CameraRig).

## Atualização 3: progressão, XP e árvore de habilidades

- **XP** vem de missões principais e secundárias, desafios, chamados, inimigos derrotados ou neutralizados, civis resgatados (missão e chamados), **7 locais secretos**, **8 fragmentos de energia** (cristais azuis, encoste para pegar), ecos de memória e **áreas exploradas** pela primeira vez. Cada ganho mostra "+XP · motivo" ao lado da barra.
- **Níveis 1 a 20** com curva mais lenta depois do nível 7. Cada nível dá 1 ponto (2 nos níveis 5, 10, 15 e 20), +6 energia máxima, +8 vida máxima e regeneração de energia um pouco mais rápida. Ao subir aparece um cartão animado e um efeito dourado em volta da Violeta, listando o que ficou disponível na árvore.
- **Árvore de habilidades** (tecla **U** ou clique nos pontos do HUD): Defesa, Ataque, Mobilidade e Furtividade, 5 habilidades cada, em 3 graus. Cada habilidade tem custo, nível exigido, pré-requisitos, níveis de aprimoramento e prévia dos números antes de comprar. Toda compra pede **confirmação**.
- **Reaproveita o que já existia**: os níveis dos poderes (Atualização 2) e os talentos de furtividade agora sobem pela árvore. O menu Poderes continua igual, e o botão de evoluir leva ao nó certo da árvore.
- **Talentos novos com efeito em jogo**: Proteção de aliados (cúpula cura e dá choque), Resistência a explosões (menos dano de disparos e salto explosivo), Combos especiais (+40% e Ruptura), Mobilidade aérea avançada (pulo duplo, mais controle no ar, dois impulsos), Menor detecção (visão e alerta dos inimigos reduzidos), Invisibilidade durante ações e Recuperação de energia.
- **Visual que evolui**: escudo maior com segunda camada e partículas, disparo com halo e rastro em espiral, pulso e campo com ondas extras, cúpula com camada interna, reflexão mais densa, invisibilidade com contorno mais fino e ondulado, plataformas com brilho, disco de flutuação maior e uma aura na cor do seu estilo predominante.
- **Save**: versão 4. Saves antigos ganham a árvore já preenchida com o que os poderes deles têm; pontos não gastos continuam lá.
- Código: dados em `js/data/skilltree.js`, sistema em `js/game/progression.js`, tela em `js/game/ui.js` (renderProgression).

## Atualização 4: combate avançado
- **Dados**: `js/data/combat.js` reúne dificuldade, personalidades, ataques inimigos, chefe VX-9, combos, finalizações e parâmetros de esquiva e escudo. Para equilibrar, mexa só ali.
- **IA**: `js/game/ai.js` (estados, percepção, flanqueio, telegrafias, armadilhas) e `js/game/boss.js` (chefe em 3 fases).
- **Jogadora**: `js/game/combat.js` cuida de esquiva (B), bloqueio perfeito, contra-ataque, sincronia, finalizações (E) e HUD de combate.
- **Arena**: `js/world/arena.js` (Pátio de Testes). Missões `c1` (ondas) e `c2` (chefe) em `js/data/missions.js`.
- **Build**: o HTML único é gerado com esbuild e three.min.js embutido.

## Atualização 7: evolução da protagonista e personalização avançada
- **Árvore de habilidades em 4 categorias** (tecla U): A · Controle de energia, B · Invisibilidade, C · Combate, D · Mobilidade. Os 20 nós antigos continuam; entraram 34 novos (54 no total), em até 5 graus. Cada nó mostra nome, descrição, ícone, custo, pré-requisitos, efeito por nível, animação e nível de evolução.
- **7 poderes novos**, liberados pela árvore: Projeção Energética, Prisão Energética (gaiola; fortes escapam, chefes resistem), Pulso de Repulsão, Plataforma Energética (escada até o telhado), Escudo Expansivo (esfera móvel com resistência própria, protege civis), Distorção Visual (invisibilidade parcial) e Investida Energética. Cada um tem pose, efeito visual, som, energia e recarga próprios.
- **Segunda barra de poderes**: Y troca a barra 1–9. Poderes novos entram na barra 2.
- **Combinações** (aba Combinações, tecla O): Estilhaço prismático, Relâmpago fantasma, Bote sombrio, Supernova defensiva, Trampolim de energia, Retribuição energética e, com Combos adicionais, Catapulta de prisão e Eco de luz.
- **Nova finalização**: Colapso estelar (árvore C · Finalizações adicionais).
- **Save versão 5** (barra 2 e combinações feitas); saves antigos migram sozinhos.
- Código: `js/game/powers.js` (poderes novos, talentos e combinações), `js/data/combinations.js`; dados dos poderes em `js/data/abilities.js`, nós em `js/data/skilltree.js`. Os ganchos nos sistemas antigos estão marcados com "Atualização 7".

### Atualização 7 — partes 4 a 14
- **Energia avançada**: sem energia o poder não sai; ao zerar, **Sobrecarga** de 2,5 s (sem poderes e sem recuperação). Aviso de energia baixa abaixo de 20%. **Fadiga**: repetir o mesmo poder mais de 2 vezes em 8 s encarece o custo (até +60%; Pulso, Escudo, Flutuação, Invisibilidade, Distorção e Escudo Expansivo não sofrem). **Fôlego pós-combate**: +30% de energia ao vencer uma luta. **Melhorias permanentes**: +5 energia máxima por desafio de habilidade. Indicadores na barra (ponto laranja = fadiga, cinza = sobrecarga).
- **Modificadores** (aba Violeta, tecla 0): Eficiência, Resistência, Recuperação, Mobilidade, Alcance, Duração, Sombra, Agressivo e Sinergia, cada um com vantagem e custo. 2 espaços (3 no nível 8, 4 no 15). Predefinições Defesa, Infiltração e Combate agressivo. Aplicados em `abilities.p()` por `js/game/evolution.js`.
- **Personalização** (aba Violeta): 10 trajes, 7 penteados, 6 cores de cabelo, 5 variações de cor da roupa, 7 acessórios e 8 cores de energia. Só estético. Dados em `js/data/customization.js`; peças rígidas em `js/world/models.js`.
- **Evolução visual**: os 7 poderes novos ganham detalhes nos níveis 2 e 3; a invisibilidade tem faixa de luz ao sumir e partículas ao reaparecer.
- **Desafios de habilidade** (h1–h6): Circuito dos Telhados, Mãos de Luz, Véu Silencioso, Muralha Perfeita, Corrente de Combos, Resgate Relâmpago.
- **XP**: combos dão 5 XP (no máximo a cada 4 s); XP de combate e desafios ×0,85 / ×1 / ×1,3 conforme a dificuldade.
- **Equilíbrio**: multiplicadores somados limitados a 3×; chefes recebem 80% do dano dos poderes novos. **Otimização**: no máximo 80 efeitos passageiros e 420 partículas novas por quadro; geometrias compartilhadas.
- **Save versão 6** (modificadores, aparência e melhorias de energia); saves antigos migram sozinhos.

### Atualização 5 restaurada (gráficos)
A Atualização 5 (evolução gráfica: materiais realistas, pós-processamento, sombras, grama e árvores com vento, céu, dissolve da invisibilidade, presets de qualidade e ajuste automático) tinha sido feita fora desta pasta. Ela foi trazida de `EntreSombras_Atualizacao5.html` para `js/render/graficos.js` e integrada à Atualização 7: partículas e ondas respeitam a cor de energia escolhida, a troca de visual da Violeta funciona com os materiais novos e as geometrias compartilhadas não são apagadas.

## Atualização 8: Capítulo 3 · Sombras no Centro, poderes de sombra e modo celular
- **Tela de início**: antes do título o jogo pergunta (e detecta sozinho) se é **computador** ou **celular**. No computador nada muda. A escolha fica em `localStorage` (`entre-sombras-dispositivo`).
- **Modo celular** (`render/graficos.js`, preset `celular`): sem passes de pós-processamento (o que mais pesa em GPU de celular), antialias nativo, nitidez de até 1,5× e materiais realistas. O ajuste automático corta grama, efeitos e sombras antes de baixar a nitidez (nunca abaixo de 1×). Configurações do celular são salvas à parte (`entre-sombras-graficos-celular`).
- **Centro de Nova Aurora** (`js/world/centro.js`): a leste da vila, no fim da Avenida Jacarandá (x 96 a 198). Prédios espelhados, Praça da Estação com chafariz, Café Aurora, Estação Aurora do metrô (dá para entrar), torre de transmissão com escada e plataforma, telão e postes. Entra nos lotes estáticos do gráfico (leve). Mapa: aba **Centro** no mapa (M).
- **Missões do Capítulo 3**: principais Sombras no Centro → Correntes da Penumbra → Reflexo no Metrô → A Torre que Nunca Apaga; secundária Pistas para a Lara; exploração Telhados Espelhados; desafio Dança das Sombras. Personagem nova: **Lara Siqueira**, jornalista. A primeira missão abre depois de Operação Noturna (na Atualização 9 passou a abrir no fim do Capítulo 2, veja abaixo).
- **Começar no Capítulo 3**: botão na tela de título. Conta o Capítulo 1 como concluído, nível 8, 12 pontos para gastar e todos os poderes da história. Começa na entrada do Centro.
- **4 poderes de sombra** (`js/game/sombras.js`, barra 2 / Y): Teleporte Sombrio (reaparece atrás do inimigo, golpe pelas costas com bônus), Correntes de Sombra (prende o alvo e quem estiver perto), Clone de Sombra (cópia que atrai e distrai os inimigos) e Onda de Escuridão (área que empurra, causa dano e cega). Despertam nas missões principais e sobem para os níveis 2 e 3 por nós novos na árvore (grau IV). Visual: fumaça escura + bordas de energia violeta, funciona com e sem pós-processamento.
- Código novo: `js/game/sombras.js`, `js/world/centro.js`. Ganchos marcados com "Atualização 8" em main.js, powers.js, enemies.js, missions.js, effects.js, ui.js, player.js, audio.js, graficos.js e nos dados.

## Atualização 9: Capítulo 2 · Escola Horizonte, Parque das Garças e poderes de luz
- **Áreas novas**: a Escola Horizonte abre o portão e ganha Bloco de Ciências e quadra. O **Parque das Garças** (`js/world/parque.js`, ao sul da vila, x ±52, z 94 a 206) tem feira, coreto, lago com píer e garças, Pedra da Garça, pista de skate, parede de escalada e o **Observatório**, que vira a base do grupo. Mapa: aba **Parque** (M). Os limites de cada região ficam em `js/world/limites.js`.
- **Missões do Capítulo 2**: principais Volta às Aulas (r1) → Testes de Campo (r2) → Sob a Cúpula (r3) → Noite de Inverno (r4); secundária O Robô da Nina (s5); exploração Voo das Garças (e4); desafio Linha de Pipa (h8). Personagens novos: **Nina** e **Professor Otávio**. O fim da r4 leva ao Capítulo 3.
- **5 poderes de luz** (`js/game/luz.js`, barra 2 / Y): Clarão Prismático (cega e atordoa em cone), Fio de Luz (puxa a Violeta até telhados e paredes, ou puxa inimigos leves), Aurora Restauradora (área de cura), Bolha Lenta (deixa inimigos e tiros mais lentos) e Vaga-lumes (orbes que atacam sozinhos). Níveis 2 e 3 por nós novos na árvore.
- **Começar no Capítulo 2**: botão na tela de título, com o Capítulo 1 concluído, nível 6 e 10 pontos. O botão do Capítulo 3 agora também conta o Capítulo 2 como concluído e entrega os poderes de luz.
- **Save versão 7**: quem já tinha terminado o Capítulo 1 mantém o Capítulo 3 aberto (`flags.cap3_livre`) e pode jogar o Capítulo 2 quando quiser. Nada do progresso se perde.
- **Motor de missões**: `aoRestaurar` (efeitos ao recarregar no meio de um objetivo, por exemplo recolocar inimigos), objetivo do tipo `curar` e condição `ou: [...]` em `requer`.
- **Correções necessárias para ligar os capítulos**: a cerca-viva fechava o fim da avenida e impedia ir a pé da vila ao Centro; e finalizações ou contra-ataques no Centro levavam a Violeta de volta para a vila.
- Ganchos nos sistemas antigos marcados com "Atualização 9".

## Ícone do app (tela de início do celular)

- Os ícones em `icones/` são a própria `capa.png` em formato quadrado: `apple-touch-icon.png` (180x180, iPhone), `icon-512.png` e `icon-192.png` (Android) e `icon-512-maskable.png` (Android com ícone redondo). As laterais foram só prolongadas para não cortar o título nem a Violeta.
- `manifest.json` e `icones/` ficam na raiz do site, ao lado do `index.html`. As tags `apple-touch-icon` e `manifest` ficam no começo do `index.html`: mantenha-as ao gerar o HTML único de novo.

## Modo offline do site

- `sw.js` (na raiz do site) guarda o jogo, os ícones e as fontes no aparelho na primeira visita com internet. Depois disso o site abre sem conexão, também pelo atalho na tela de início.
- Com internet, a página vem sempre da rede, então uma versão nova publicada aparece na próxima abertura e substitui a cópia guardada. Se a rede levar mais de 5 segundos, abre a cópia e a nova fica para a abertura seguinte.
- O registro fica no topo do `index.html` (manter ao gerar o HTML único de novo). Se um arquivo novo passar a ser carregado pelo jogo, inclua-o em `ARQUIVOS` no `sw.js`. Se mudar o link das fontes, mude também `FONTES`.
- O progresso continua no `localStorage` e não é tocado pelo modo offline.
