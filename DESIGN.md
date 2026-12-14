# Sistema visual — Jogos de Estudo

Direção: **jogo de quiz**, no espírito de Kahoot, Quizizz e Duolingo — lúdico
sem depender de emoji. O que dá o tom é cor forte, forma, peso tipográfico e
retorno físico ao toque.

## As quatro ideias emprestadas

| Referência | O que veio dela |
|---|---|
| **Kahoot** | cada alternativa tem **marcador e cor próprios**, para ser identificada de relance. O marcador é a **letra** (A, B, C, D), não a forma: círculo/triângulo/quadrado/losango é a assinatura do Kahoot, não uma ideia emprestada dele. A letra ainda é a convenção que a criança usa na escola. |
| **Duolingo** | botão com **lábio** de 4px que afunda ao apertar; barra de progresso grossa e arredondada; espaço generoso. |
| **Quizizz** | cor saturada carregando a tela, faixa colorida no topo, celebração curta no acerto. |
| **Quizlet** | tipografia grande e confiante, o card como objeto central. |

## Cor

Todos os 44 pares de texto e fundo foram medidos em WCAG e passam em **AA
(4,5:1)** nos dois temas. `build/contraste.py` converte OKLCH em sRGB e mede;
`python3 build/contraste.py` pode ser rodado de novo a qualquer mudança.

A página inicial tem as próprias cores de matéria: o selo leva texto branco
no claro e o fundo escuro no escuro (branco sobre a cor clareada dava 1,6:1).
`build/inicio.py` mede cada matéria nos dois temas e derruba o build abaixo
de 4,5:1.

Duas regras que saíram dessa medição:

- **`--materia` e `--materia-solida` são tokens diferentes.** No tema escuro a
  cor da matéria clareia para servir de texto sobre o card; a versão sólida,
  usada em faixa e botão preenchido, continua escura o bastante para o texto
  branco. Misturar os dois derrubava o contraste para 1,5:1.
- **As quatro cores de alternativa não mudam entre os temas.** São
  preenchimentos que recebem a forma branca, não texto; clareá-las no escuro
  derrubava o contraste para 2:1.


Estratégia **comprometida**: a cor da matéria carrega a faixa do topo, os
botões primários e os selos.

| Matéria | Cor |
|---|---|
| Inglês | `oklch(0.55 0.20 265)` azul-violeta |
| Ciências | `oklch(0.60 0.15 195)` turquesa |
| História | `oklch(0.60 0.18 40)` laranja-terra |
| Arte | `oklch(0.56 0.22 330)` magenta |

As quatro cores de alternativa — índigo, âmbar, turquesa e violeta — foram
escolhidas **longe de vermelho e verde**, que já significam errado e certo.
Uma primeira versão usava coral e dava para confundir uma alternativa ainda
não respondida com uma marcada errada.

## Navegação

Feita para o app crescer em matérias e em conteúdo por matéria.

- **A tela mora na URL.** `#inicio`, `#licao/lesson3`, `#missoes`,
  `#missao/moon`, `#trilha/earth`. As funções públicas (`goHome`,
  `startCategory`, `startTrail`…) só escrevem o endereço; quem muda de tela
  é o roteador, ouvindo `hashchange`. Daí saem três coisas de graça: o
  botão voltar do celular recua uma tela em vez de sair do jogo,
  recarregar cai de volta onde estava, e dá para guardar o link de uma
  missão. Funciona igual em `file://`.
- **Migalhas no topo**: `Jogos / Ciências / Missões`. "Jogos" leva ao
  índice — antes não havia volta nenhuma, de dentro de um jogo só pelo
  botão do navegador. Escala para qualquer número de matérias, porque o
  seletor de matéria é o próprio índice.
- **Buscar missão**, sem acento e sem caixa: digitar "relogio" acha "as
  partes do relógio". Filtra título e descrição de missões *e* trilhas, e
  esconde o título de seção ou de grupo que ficou sem cartão. É a parte que
  escala sozinha: conteúdo novo entra sem manutenção.
- **Grupos na lista** ("Atalhos", "Regras do -ING", "Terra e Sol"…) para
  percorrer. Categoria que não está em nenhum grupo cai em "Conteúdos", no
  fim — conteúdo novo nunca some da tela por esquecimento.

## Controles e estímulos

- **Tema** em três estados: sistema, claro, escuro. Gravado no aparelho e
  aplicado no `<head>`, antes da primeira pintura — senão a tela pisca na cor
  errada ao abrir. As declarações escuras existem uma vez em `_tokens.css` e o
  build as repete sob `@media` e sob `[data-tema="escuro"]`.
- **Tela cheia** pelo botão. No iPhone o botão nem aparece, em vez de aparecer
  e não fazer nada.
- **Foguinho** na pílula de sequência a partir de três acertos: a criança vê a
  sequência crescer sem precisar ler o número.
- **Fanfarra** é nota, não ruído: uma frase curta em dó maior com brilho por
  cima (o ruído das palmas antigas assustava). **Festa** são confetes em DOM. Ambos entram no fim da partida:
  festa a partir de 60% de acerto, festa e fanfarra a partir de 90%.
- **Tom da sequência**: cada acerto seguido sobe um degrau da escala de dó
  maior, até uma oitava; a partir de três, vira acorde com brilho.
- **Estalinhos** baixos acompanham os confetes, antes da fanfarra.
- **Estrelas** no fim da partida: chegar ao fim vale 1, 70% vale 2, 90% vale
  3; sem vidas, nenhuma. O cartão da missão mostra as do melhor resultado.
- **Frase do fim** sorteada de uma lista por faixa de acerto, sem repetir a
  anterior.
- **Mascote**: uma bolinha da cor da matéria no canto da partida. Sorri e
  pula no acerto, treme e faz "ops" no erro, pega fogo a partir de três
  seguidas, com um balão de fala curto. Quem chama são os sons, então toda
  forma de questão reage. `motor/diversao.js`.
- **Dias seguidos** e **figurinhas** (12, das fáceis às difíceis) saem do
  histórico de partidas, que já é do perfil e já vai para a conta: nada novo
  a guardar. A tela de fim mostra o que a partida trouxe; a página inicial
  mostra o foguinho dos dias e a aba **Álbum**. `motor/conquistas.js`, com
  teste em `teste/esteira/conquistas.test.ts`.
- **Multiplicador da sequência**: a partir de 3 acertos seguidos cada acerto
  vale o dobro, a partir de 6 o triplo; a pílula da sequência mostra ×2/×3.
  Sem isso os pontos eram só acertos × 100 e a sequência não valia nada.
- **Partida de 12 questões** no máximo, nos dois motores (a etapa de trilha
  tem 8). O "Tudo misturado" do inglês tinha 54.
- **O fim não comemora o que não foi aprendido**: abaixo de 40% (1 estrela
  só por chegar ao fim) o título é "Fim da partida", o bichinho consola e o
  próximo passo é "Tentar de novo"; sem vidas, "Acabaram as vidas". "Cada vez
  melhor!" saiu: prometia melhora sem comparar com nada. `tomDoFim`.
- **Um botão principal no fim**: com a caixa "ainda pedem atenção" na tela,
  "Revisar só esses" é o principal e o próximo passo vira secundário; o
  convite ao Desafio ganha dos dois. A patente é título colorido, não pílula
  com cara de botão.
- **Um título por tela**: a faixa colorida não tem mais subtítulo; a entrada
  já diz o assunto. "Revisar meus erros" fica em Atalhos em todos os jogos,
  com desenho próprio (não o dado do "Tudo misturado").
- **Perfil sem aluno** é o desenho de uma pessoa, com o peso dos outros
  botões da faixa (o "?" azul parecia ajuda); na página inicial, "+" em
  traço. "Apagar progresso salvo" só aparece quando há o que apagar.
- **A página inicial é a entrada, não só a lista.** Em cima, o bichinho com
  uma frase (dias seguidos e a figurinha que falta, no lugar de dois blocos)
  e o cartão **Agora**: um próximo passo só, o único elemento grande e
  colorido da tela. Ordem: jogo em criação > jogo criado e não jogado (só com
  a conta aberta) > missão começada e não terminada > missão com 1 estrela >
  a próxima missão por fazer > tudo misturado, sempre no jogo da última
  partida. Quem nunca jogou não vê cartão. Ele substitui o "Continuar de onde
  parou"; o que este tinha e o cartão não cobre (missão começada em outro
  jogo) vira uma linha discreta embaixo, "Também começou: …", com até duas.
  Depois, **fileiras como num streaming**, que correm para o lado: Continuar
  (o que ela já jogou, o mais recente primeiro), Meus jogos (quando existem)
  e Para começar (o que ainda não abriu, por matéria). Fileira vazia não
  aparece. No celular o próximo cartão fica cortado na borda e o encaixe para
  cada cartão; no desktop, setas no título, só quando a fileira não cabe.
  Por situação, e não por matéria: com 9 jogos seriam 7 fileiras, 5 com um
  cartão só. Uma matéria ganha fileira própria quando passar de uns 3 jogos.
  No desktop (≥64rem) a página vai até 74rem, as fileiras correm até a borda
  da janela, o topo é uma linha só (título, abas, perfil, a partir de 56rem)
  e o bichinho fica ao lado do cartão "Agora". No celular o bichinho espia
  pelo canto do cartão e a fala dele é a primeira linha; os cartões das
  fileiras ficam sem a descrição. Histórico e Conta continuam em 52rem: são
  telas de ler.
  `sugestaoAgora` e `pintarFileiras`, com teste em `teste/casos/agora.js`.
- **Um padrão de fundo por jogo**, ligado ao tema, em vez dos mesmos raios
  em todos: Exploradores do Céu, estrelas; Mundo Microscópico, bolhas;
  Linhas do Tempo, listras e os marcos embaixo; Ateliê, pauta musical e
  respingos; Régua e Compasso, quadriculado; Oficina das Palavras, pautado
  com margem; Campo e Cidade, curvas de nível; Time Travel English,
  mostrador de relógio; Diner Time, toalha xadrez. Os jogos criados (e
  Outras) ficam com um de cinco genéricos (bolinhas, escamas, losangos,
  trama, raios), escolhido pelo id e sempre o mesmo (`padraoDe`). O padrão
  vem em `--pa` (duas camadas) e `--pt` (o ladrilho de cada uma), definidos
  junto da cor, e vai com o jogo para cartão, destaque, matérias, missões e
  prévia. Branco translúcido sobre a cor, como os raios: o contraste do texto
  não muda; no destaque, a metade do texto fica sem padrão.
- **Uma segunda cor para o desenho** (`--acento`), clara e contrastante com
  o fundo do jogo, no lugar do branco em todos: amarelo no Céu verde-água,
  verde-limão no Microscópico roxo, menta na Régua roxa, azul-claro na
  História laranja, pêssego no Time Travel azul, e assim por diante; os
  criados ganham uma de cinco, pelo padrão. Para dar no mínimo 3:1 contra o
  centro da arte, o brilho do centro caiu de 78% para 92% da cor do jogo, e
  o quadrado do desenho no destaque escurece em vez de clarear.
- **Cartões de jogo com cara de figurinha** na página inicial: a arte é a
  cor da matéria (sólida nos dois temas, `--<matéria>-s`) com os raios das
  figurinhas e o desenho grande em branco; em pé, nas fileiras.
- **Capas ilustradas.** O cartão de jogo em pé é um pôster: a arte encosta
  nas bordas e toma uns 3/4 da altura; embaixo, o nome e "Ciências · 8
  missões" (a descrição fica na prévia e na página da matéria). A cena é
  `build/capas/<classe do cartão>.svg`, em 240 x 300, e `build/inicio.py` a
  põe no cartão; jogo pronto sem arquivo continua com o desenho de linha. Em Continuar e no destaque a mesma cena ocupa a direita e se
  desfaz na cor da matéria antes do texto, então o assunto principal fica
  entre y=60 e y=240. O que faz delas uma coleção: formas chapadas sem
  contorno, sombra só em meia forma, fundo na cor da matéria e o
  **bichinho que o aluno escolheu** em todas, fazendo algo do jogo. Os seis
  ficam em `_bichos.svg`, na mesma caixa e com os olhos no mesmo lugar, para
  chapéu e óculos servirem em qualquer um (orelha e antena saem por trás do
  chapéu); `pintarCapas` troca todos de uma vez. Bicho novo precisa do
  desenho ali, com o id `capa-<bicho>`. Os nove jogos prontos têm a sua.
- **A capa dos jogos criados** é montada na hora (`build/_capa.js`), na
  página inicial e na tela de criar: o cenário da matéria
  (`build/capas/cenario-<matéria>.svg`, oito com o neutro) ou o lugar do tema
  (cais, micróbios, floresta, feira, reino e palco) na cor do jogo, o
  bichinho do aluno com um acessório da matéria, e em adesivos os três
  desenhos que mais aparecem nas questões. Os que servem para qualquer
  assunto (livro, lápis) só entram se faltar. Na criação, o cenário aparece
  enquanto se escreve a matéria e os adesivos são colados quando o jogo fica
  pronto. Os desenhos vêm do campo calculado `desenhos` do banco, para não
  baixar as questões. O lugar sai só do título, dentro da matéria (`_LUGARES`): os desenhos das
  questões enganam, e na dúvida fica o da matéria. Para um lugar novo, o
  arquivo e uma linha em `_LUGARES`. No cenário, o que vem depois de `<!--FRENTE-->` fica na
  frente do bichinho; a cor é `var(--sol)`, nunca fixa, no que é fundo.
- **O cenário dentro do jogo** é o lugar da capa, deitado (1440 x 420,
  `motor/cenarios/<lugar>.svg`; o miolo, de 500 a 940, é o que o celular
  mostra). Na entrada fica no pé, com o bichinho dentro e o chapéu da capa;
  na partida, mais apagado atrás do cartão, que é opaco; no fim, um quadro
  no topo do resultado. Texto nunca passa por cima dele. `--p` vai de 0 a 1
  com os acertos (80% já completam) e move o lugar: o navio chega, as malas
  se empilham, os micróbios aparecem (`.surge`). Errar não desfaz nada. São
  14 lugares para os jogos criados e um próprio para cada jogo feito à mão,
  em `motor/cenarios/jogos/<capa>.svg` e `.css` (`capas.cena_do_jogo`), nos
  dois motores.
  O cartão da pergunta é um objeto do lugar: no cais, um cartão-postal
  (borda de correio aéreo, selo, etiqueta de mala, a barra como rota do
  barquinho); nos micróbios, uma lâmina (presilhas, placa de cultura, tubo
  de ensaio). O acerto carimba o selo ou faz crescer a colônia. O miolo, os
  textos e o verde e vermelho das respostas não mudam.
  Para um lugar novo: `motor/cenarios/<lugar>.svg` e `.css`, mais a capa
  com o chapéu depois de `<!--CHAPEU-->`. No CSS, `&` é o cartão daquele
  lugar, `@svg(viewBox|desenho)svg@` vira imagem embutida, e quatro
  variáveis resolvem quase tudo: `--moldura` (borda), `--quadro` (fundo do
  ícone), `--anda` (quem anda na barra) e `--marca` (o carimbo do acerto).
- **As formas do fundo** (`motor/formas.css`): um círculo de cada lado e um
  quadrado torto, quase transparentes e presos à janela, na página inicial,
  na de criar e nas telas do jogo sem cenário (missões e lição), onde entra a
  cor do jogo. Não se mexem e ficam nas bordas. Onde o texto pode passar por
  cima, o contraste continua em 4,5:1 (medido em `teste/casos/cenario.js`).
- **Salvo na conta, sem botão** (DADOS.md): com conta, a página inicial salva
  e lê sozinha (ao abrir, ao voltar para ela, ao entrar e uns segundos
  depois de cada mudança), e o jogo manda a partida assim que ela termina.
  A tela Conta mostra só o estado: "Tudo salvo na conta · há 2 min", "1
  partida esperando a internet voltar". Apagar um aluno vale em todos os
  aparelhos. "Recuperar progresso" saiu do menu do aluno (a página continua,
  com o link na tela de alunos).
- **Menu do aluno**, aberto pelo rosto no topo, como num streaming: à
  esquerda "Quem está jogando" (os rostos; trocar é um toque e não sai da
  página; Adicionar e Gerenciar alunos levam à tela de antes), à direita "Sua
  conta" (Conta e login, Convites só para admin, levando direto ao cartão de
  convites da Conta, Recuperar progresso, Sair quando há sessão). No
  celular sobe de baixo, como gaveta, com fundo escurecido. Fecha com Esc,
  tocando fora ou trocando de vista. A aba Conta saiu das abas, que ficam
  Jogos, Histórico, Álbum e Criar jogo.
- **Som, tema e tela cheia na página inicial**: os mesmos três botões dos
  jogos, no topo a partir de 64rem; abaixo disso viram chaves no menu do
  aluno. O som virou um ajuste só (`jogos_som_mudo`) para a página inicial e
  todos os jogos; o jogo que ainda não viu o ajuste usa o que lembrava. O
  tema escolhido vale por cima do sistema também na página inicial
  (`_tema` em `build/inicio.py` reescreve os blocos escuros, com o mesmo
  peso de antes). A tela cheia vale só nesta página: o navegador sai dela
  ao abrir um jogo.
- **Topo preso** no computador (≥56rem): ao rolar gruda no alto da janela,
  com fundo translúcido e desfocado de ponta a ponta e uma linha fina
  embaixo. Flutuar a meio centímetro do alto deixava uma fresta por onde o
  conteúdo passava.
- **Álbum primeiro, prêmios no fim.** A aba Álbum abre com as figurinhas: a
  conta, o próximo prêmio ("Com 9, você ganha uma coroa!", bicho ou enfeite,
  o mais perto) e uma barra; depois a grade. No fim, **Prêmios**: os bichos
  (abertos para escolher, trancados com "abre com N figurinhas") e os
  **enfeites** do bichinho (chapéu, medalha, coroa, brilho), o bicho do aluno
  vestido até ali, os que faltam em cinza. O bicho é prêmio do álbum, mas
  também é o rosto do aluno: **"Trocar meu bichinho"** no menu do aluno abre
  uma janela só com os abertos, e diz quantos faltam abrir, com link para o
  álbum.
- **Perfis com rosto.** O aluno aparece como o bichinho dele (o mesmo que
  escolhe no Álbum, com os acessórios das figurinhas dele), num círculo claro
  na cor do perfil, com aro na cor cheia: no seletor "Quem está jogando?",
  no botão do topo da página inicial e no botão de perfil dos jogos
  (`rostoDoPerfil`, em `motor/bicho.js`). Parado, sem respirar: vários na
  mesma tela cansavam. Cada aluno novo começa com um bicho diferente entre os
  abertos (Bolinha, Gato, Coelho); o antigo, sem escolha, fica com a Bolinha
  e se distingue pela cor.
- **Cada fileira com um formato**, como num streaming, para a tela não
  ser três vezes o mesmo cartão: **Continuar** deitado (17rem), com a arte
  inteira, a matéria em versalete, o nome e o próximo passo naquele jogo
  ("Terminar …"); **Matérias** em blocos de cor com o desenho no canto;
  **Para começar** em pé, como antes. Texto branco sobre as cores sólidas:
  4,6:1 (Ciências) a 10:1, mais o escurecimento do lado do texto.
- **O destaque.** No desktop (≥48rem) o cartão "Agora" ocupa a largura toda,
  com ~16rem de altura: a fala do bichinho numa pílula, o título grande, o
  andamento do jogo ("3 de 8 missões" e a barra), Jogar, e a arte de 12rem
  à direita com o bichinho espiando do canto. No celular é o cartão de antes
  com a barra. A saudação separada só aparece para quem ainda não jogou,
  maior.
- **Prévia ao passar o mouse** (só com mouse: `hover:hover` e
  `pointer:fine`): parado ~0,4 s num cartão de fileira, abre por cima uma
  prévia maior com a descrição, o andamento, o próximo passo e Jogar, que
  leva direto à missão. Fecha ao sair, rolar ou trocar de aba. No toque o
  cartão leva ao jogo, e a descrição fica na página da matéria.
- **Entrada**: o destaque e as fileiras sobem de leve, um depois do outro
  (sem movimento com `prefers-reduced-motion`). Rodapé sem caixa, só uma
  linha.
- **Fileiras de missões**, com cartões de missão (não de jogo): bloco
  deitado na cor do jogo, o nome do jogo em versalete, a missão em destaque e
  o número que importa. Só aparecem com conteúdo, na ordem da urgência, entre
  Continuar e Matérias: **Para a prova** (com duas provas ou mais; o cartão é
  do jogo: "Prova quarta", "Faltam 3 dias · 2 de 6 missões"), **Revisar o
  que errou** (1 estrela, abaixo de 70%, a pior primeiro) e **Quase lá**
  (parou no meio; depois 2 estrelas, "falta 1"). Uma missão não aparece em
  duas delas. Só jogos prontos: os criados ainda não guardam o andamento na
  página inicial.
- **Até 8 cartões por fileira.** Passando disso, "Ver todos (N)" no título
  e um último cartão tracejado levam à página inteira (`#ver/continuar`,
  `#ver/meus`, `#ver/comecar`): os mesmos cartões, copiados das fileiras,
  numa grade com a descrição (2 colunas no celular, também com ela: é ali
  que quem usa toque lê sobre o jogo).
- **Fileira Matérias**, depois de Continuar: um cartão por matéria, com
  quantos jogos e quantas missões feitas, e a barra. Com 2 jogos ganha uma
  carta atrás, com 3 ou mais, duas, como uma pilha. Tocar abre `#materia/<id>`
  na mesma página em grade, com os jogos prontos e os criados juntos. A
  matéria do jogo criado é texto livre: `grupoDe` junta as grafias ("Língua
  Portuguesa", "Gramática" e "Português" viram Português) e o resto vai para
  Outras. Com menos de 2 matérias a fileira não aparece.
- **Data da prova.** Cada jogo pode ter uma data de prova, guardada no
  aparelho por aluno (`_provas.js`, chave `jogos_provas_v1:<aluno>`; o jogo é
  a mesma chave do histórico). Com a prova a 7 dias ou menos, ela passa na
  frente de tudo no cartão **Agora**, com o selo "Prova sexta · Faltam 2
  dias" e o próximo passo naquele jogo. Embaixo do cartão, a linha "Prova: …
  Mudar" abre a janela de marcar e tirar; sem provas, "Tem prova chegando?
  Marque a data". Também se marca na tela de jogo pronto da criação ("É
  para a prova de quando?"). A prova que já passou some sozinha.
- **A prova tem matéria, o que cai e quando** (`build/_provas.js`). Na
  janela "Provas", as marcadas são cartões com o preparo ("2 de 6 prontos",
  barra verde; a anotação embaixo; tocar muda, × tira). **Nova prova** em
  três passos que vão aparecendo: **1. Matéria** (fichas com a cor dela; já
  vem a do último jogo jogado), **2. O que cai** (cada jogo da matéria, com
  as missões em fichas, "Tudo" por jogo e o sinal de "já está bom" nas que
  têm 2 estrelas; com um jogo só, já vem tudo; anotação opcional, "capítulo
  3") e **3. Quando** (atalhos do jeito que se fala: Amanhã, Depois de
  amanhã, Sexta, Daqui a uma semana, Daqui a 15 dias, Daqui a um mês, cada
  um com o dia que dá, e o calendário). No fim, o **plano**: quantos
  conteúdos, quantos já estão bons e quanto por dia até lá ("Faltam 8
  conteúdos: 2 por dia"). Na semana da prova, o **cartão do topo** leva ao
  próximo conteúdo que falta (o começado primeiro) com o selo "Prova de
  Ciências · sexta · faltam 3 dias" e a barra "1 de 6 prontos para a prova";
  tudo pronto, "Revisar tudo para a prova". A fileira Para a prova tem um
  cartão por prova, com o preparo. No jogo pronto da criação, os mesmos
  atalhos de data (a prova é daquele jogo todo, com a matéria dele). As
  provas antigas (um jogo e um dia) viram "Prova de <matéria do jogo>".
- **Selo no canto da arte**, como num streaming, no máximo um por cartão:
  "Prova sexta" (escuro) > "Falta 1 missão" > "Novo" (jogo criado ainda não
  aberto). "Criado por você" ficou de fora: a fileira Meus jogos já diz.
  **Barra de progresso** na base do cartão, de ponta a ponta, só para o que
  já começou; o "2 de 5 missões" fica em texto só para leitor de tela.
- **Próximo passo** no fim: o botão principal sugere uma coisa só (tentar
  de novo, buscar as 3 estrelas, a próxima missão sem 90% ou a próxima
  trilha); escolher outra missão fica como secundário. `proximoPasso`, com
  teste em `teste/esteira/proximo.test.ts`.
- **Entrada do jogo** com um caminho principal: quem nunca jogou começa
  pela lição e não vê placar de zeros; quem já jogou ganha "Jogar: <próxima
  trilha>" e a lição vira secundária. "Ir aos desafios" é sempre secundário
  e "apagar progresso" fica no pé da tela. `pintarEntrada`, que reorganiza
  na hora as telas escritas à mão de cada jogo.
- **Placar só na partida**: pontos, vidas e sequência somem fora do quiz.
- **Na partida, o topo é uma faixa só**: ×, placar e som. Migalhas,
  subtítulo, tema, tela cheia e perfil saem do quiz (no celular, o título
  também); antes levavam ~70% da tela e a pergunta nascia com só A e B à
  vista. O × substitui o "Sair da missão" e pergunta antes de perder a
  partida, nos dois motores. Abaixo de 23rem as pílulas ficam só com o número.
- **A resposta sempre à vista**: depois de responder, a página rola só o
  necessário para a caixa e o "Próxima" caberem; na questão seguinte, volta
  ao cartão. `_mostrarResposta` e `_voltarAoCartao`, em `motor/diversao.js`.
- **Desafio se destrava** com 2 estrelas (70%) em alguma missão; antes
  disso o botão fica tracejado ("abre com 2 estrelas"). Na primeira tela de
  fim com ele aberto, um aviso e o botão "Pronto para o Desafio?". Quem já
  tinha escolhido o Desafio continua com ele.
- **Mascote também na entrada e no fim**, com balão: na entrada cumprimenta
  e lembra os dias seguidos; no fim comemora ou consola conforme as estrelas.
- **Na sequência, o acerto avança sozinho** em 1,6 s (a partir de 3
  seguidos; tocar em "Próxima" adianta). Fora dela e no erro, espera: a
  explicação é para ser lida.
- **O mascote evolui com o álbum**: com 3, 6, 9 e 12 figurinhas ganha
  chapéu, medalha, coroa e brilho, em todos os jogos. A tela de fim avisa
  quando ele evolui; o álbum diz quanto falta para o próximo.
- **Depois de responder**, as alternativas param de reagir ao mouse e as
  que não importam se apagam (sobram a certa e a errada escolhida). O
  bichinho fica numa coluna própria na caixa, com o texto alinhado ao lado.
- **Bichinho no cartão da pergunta**, espiando por cima do canto direito;
  o selo "Última questão" fica ao lado de "Questão N/M".
- **A origem da questão fica atrás de um ⓘ** ao lado do assunto (balão com
  "de onde veio" e a missão): não ajuda a responder e ocupava o lugar acima
  da pergunta. No erro ela aparece sozinha, como "Para revisar: Livro, p.183".
- **Fonte de jogo criado sem nome de arquivo**: o nome que a câmera dá vira
  "Sua foto" (ou "Seu PDF, p.N"); um nome escrito por gente fica.
- **Bichinhos com corpo e acabamento**: volume em camadas (sombra embaixo,
  luz em cima, um reflexo), contorno de desenho e sombra no chão. Cada um
  com o seu corpo: gato com rabo e bigodes, coelho com pezão e pompom, dino
  com cauda e barriga listrada, coruja com penas e garras, robô quadrado com
  o rosto numa tela. Parados, respiram, piscam e às vezes olham de lado. Na
  escolha, ficam na moldura das figurinhas, com raridade; os trancados são
  silhueta. (Sem degradê de SVG: precisaria de id, e com vários bichinhos na
  página, alguns escondidos, a referência quebra.)
- **O bichinho reage na caixa da resposta**, onde o olhar está depois de
  responder (no celular o topo já saiu da tela); a fala dele é o título da
  caixa. Ele entra com a cara de antes e reage na frente da criança; com a
  caixa aberta o do topo some (é um bichinho só, que desce até a resposta).
- **Figurinhas com cara de figurinha**: cada uma com sua cor, fundo de
  raios e moldura clara um pouco torta. A moldura diz a raridade (comum;
  rara = prata; épica = ouro; lendária = holográfica), e as raras têm um
  brilho que passa. Na tela de fim elas chegam girando, uma depois da outra.
- **Bichinhos para escolher** no álbum: Bolinha, Gato e Coelho de saída;
  Dino, Coruja e Robô abrem com 4, 7 e 10 figurinhas (a tela de fim avisa).
  A cara e as reações são as mesmas em todos; muda o corpo e a cor. A
  escolha fica no perfil e vale em todos os jogos.
- **A última questão vale dobro** (partidas de 5 ou mais; na trilha, só a
  da última etapa), avisada com um selo amarelo e um "Capricha nessa!".
- **Datas em palavras** ("há 25 min", "ontem", "há 2 semanas") na página
  inicial e na de criar; no histórico, a data exata aparece ao passar o
  mouse.
- **Resposta marcada com ✓ e ✗**, além da cor; e um contador só
  ("Questão 3/9"), sem o percentual repetido.
- `prefers-reduced-motion` desliga confete e pulsação; o botão de mudo cala
  tudo.

## Criar jogo

A tela do adulto, em registro de ferramenta, mas mostrando o jogo nascer:

- **Primeira etapa**: uma frase só diz o que acontece ("Fotografe o caderno
  ou cole o texto: ele vira um jogo com missões, pronto para jogar"). Três
  passos numerados embaixo dela foram tirados: soavam burocráticos. A área de soltar é um
  convite: o desenho da câmera numa figurinha na cor do jogo, que se inclina
  ao passar o mouse ou ao arrastar um arquivo por cima.
- **No computador (≥60rem)** a página alarga para 68rem e vira duas
  colunas: material à esquerda; à direita, presa, a capa ("A capa do seu jogo") com os ajustes sempre abertos. No celular os ajustes
  continuam recolhidos em "Ajustar".
- **A capa** tem cara de figurinha: os raios e o brilho na cor do jogo,
  como os cartões da página inicial.
- **Criando**: título à vista, o bichinho do aluno espiando da capa, e cada
  missão do plano numa linha com a situação dela (Na fila, Escrevendo… com
  brilho correndo, Pronta · 8 questões, Não veio). **Pronto**: "Jogo
  pronto!", a capa dá um pulo e o bichinho pula, uma vez por jogo; embaixo,
  "4 missões · 28 questões" e Jogar. Sem movimento com
  `prefers-reduced-motion`.
- O tema escolhido vale aqui também (`build/tema_css.py`, o mesmo da página
  inicial).
- **O nome do jogo criado** é sugerido como o dos jogos prontos, um nome de
  jogo ("Campo e Cidade", "Mundo Microscópico") e não o título do capítulo
  ("Os setores da economia"). A tela não ocupa mais o campo com o título
  impresso na página nem com a primeira linha do texto: em branco, quem dá o
  nome é o plano (`SISTEMA_PLANO`, com os nomes dos prontos de exemplo). O
  nome escrito pela pessoa continua valendo. Embaixo da capa: "Sem nome, o
  jogo ganha um ao ser criado".
- **Fotos, ágil**: no celular, "Fotografar páginas" abre a câmera dentro da
  página e ela fica aberta (modo scanner, `10-scanner.js`): uma página atrás
  da outra, com a moldura da página, o obturador no polegar, a última foto
  com a conta e "Pronto · N" no fim. Se o navegador negar a câmera, avisa e
  volta à câmera do sistema (uma foto por vez). As miniaturas são numeradas
  e compactas (3 por linha no celular), com setas para reordenar e, com
  mouse, arrastar; o PDF aparece como PDF. Foto escura (luz média baixa) ou
  tremida (pouca borda nítida, variância do laplaciano numa cópia de 320px)
  ganha um selo na hora, sem gastar leitura e sem impedir. O botão diz
  "Criar jogo · 6 páginas" e fica preso ao pé em tela estreita.

## Sala em rede

Um aparelho vira telão e mostra a pergunta; os outros entram por um código de
quatro dígitos e veem só os botões A/B/C/D. Quem acerta mais rápido pontua
mais (1000 menos a demora, até metade).

A conexão é direta entre os aparelhos, por WebRTC via PeerJS — sem servidor
nosso, sem conta. **É o único modo que exige internet**, e a tela diz isso: o
resto do jogo roda do arquivo baixado.

**Não precisa ser a mesma rede, mas ajuda.** O caminho é: broker
(`0.peerjs.com`) para os aparelhos se acharem, STUN para descobrir o endereço
público e furar o NAT, e daí conexão direta. O STUN funciona — verificado com
o do Google e o da Cloudflare. O que não existe é o relé (TURN) para quando o
NAT é restritivo demais, caso típico de dados móveis: os servidores TURN que o
PeerJS traz por padrão **não resolvem em DNS**, e o relé público mais conhecido
(OpenRelay) passou a recusar credencial anônima — responde 400. Por isso o
jogador que não conecta em 12 s recebe um aviso dizendo para pôr todo mundo no
mesmo Wi-Fi. Resolver de verdade exigiria um TURN com conta.

### Os dois motores não têm os mesmos nomes

O de inglês chama o aviso flutuante de `showAchievement`; os do céu, de
`mostrarConquista`. Código compartilhado entre eles não pode citar nenhum dos
dois direto: referenciar identificador não declarado lança `ReferenceError` e
mata a função inteira — foi assim que a entrada na sala travou em
"Conectando...", tendo escrito a mensagem uma linha antes de morrer.

`build/verificar.py` derruba o build quando um motor usa um nome que só
existe no outro sem guardar com `typeof`.

## Texto

Menos palavras do que parece necessário. Três regras:

- **Nada de "Trilha da X"** — o rótulo já diz que é uma trilha; o nome diz o
  que ela ensina ("Verbos e o -ING", "Imprensa no Brasil").
- **Nenhum elemento explica o vizinho.** O seletor já diz "Treino / sem
  vidas"; não cabe uma frase embaixo repetindo que no Treino o erro não
  elimina. A missão já aparece no HUD e no cabeçalho do progresso; não cabe
  uma terceira linha descrevendo-a em cada questão.
- **A tela de abertura diz o assunto, não o manual.** Uma linha, tipo
  "Movimento da Terra, fases da Lua, calendários e estrelas."

O que fica é o que ensina: as partes expositivas da lição e a explicação que
aparece no retorno de cada resposta.

## Tipografia

- **Fredoka** (500/600/700) — títulos, enunciado, números e rótulos de jogo.
  Arredondada e cheia, dá o tom lúdico.
- **Nunito** (400/600/700/900) — corpo, descrições e alternativas.

Escala fixa, de 0.8125 a 2.375 rem. Números com `tabular-nums`.

## Componentes

- **Alternativas**: bloco alto (4.5rem), forma colorida à esquerda, borda de
  2px e lábio. Acerto fica verde e dá um pulo curto; erro fica vermelho.
- **Missões e trilhas**: cards com ícone em chip colorido, barra de progresso
  grossa e selo de estado.
- **Retorno**: bloco com borda inteira, fundo tingido e rótulo grande
  ("Certo" / "Ainda não"). Sem filete lateral.
- **Ilustrações**: toda questão e todo termo da lição têm um desenho, como
  antes tinham um emoji. São **125 ícones de linha** (24×24, traço 2), num
  chip com a cor da matéria. `build/mapa.py` liga cada uma das 223 antigas
  ilustrações a um desses ícones — conceitos próximos compartilham o mesmo
  desenho (☀️ 🌅 🌇 viram `sol`; 🎻 🎹 🥁 viram `instrumento`).
  Nenhum emoji em lugar nenhum, mas nenhuma ilustração foi perdida.
- **HUD**: pílulas translúcidas sobre a faixa colorida, com número e rótulo.
- **Aviso de conquista**: pílula verde (`--aviso`, a mesma nos dois temas)
  com texto branco a 5,5:1. Não usa a cor da matéria: o cabeçalho é dessa
  cor, e um aviso azul sobre faixa azul dá 1,09:1 — some. Aparece **abaixo
  do painel de progresso**, nunca sobre o cabeçalho, porque é a trilha que
  ele está anunciando. O JS mede o painel e escreve `--aviso-topo`.
- **Virada de etapa**: cartão maior, não pílula. Nomeia a etapa que fechou
  ("Etapa 1 de 9 concluída") e a que começa ("Agora: +ING"), fica 2,8 s, e
  o nó correspondente da trilha pisca ao ficar verde. A criança precisa ver
  *onde estava* e *para onde foi*, não só que algo aconteceu.

## Movimento

90–420 ms. `--mola` (com leve ultrapassagem) nas celebrações; `--saida`
(desaceleração) no resto. Os botões afundam ao toque trocando `translateY`
pelo lábio da sombra. `prefers-reduced-motion` desliga tudo, inclusive o
afundamento.

## Como reconstruir

```sh
sh build/rebuild.sh      # valida o conteúdo, monta os quatro jogos, confere
sh teste/rodar.sh        # e o comportamento
```

O motor é fonte em `motor/*.molde.html`, o conteúdo é dado em
`conteudo/*.json`, as partes próprias de cada jogo ficam em `jogo/<id>/`, e
`build/montar.py` preenche as fendas. Mexer no motor é editar o molde: não há
passo de build que o reescreva.

Até setembro de 2026 isto funcionava ao contrário — o build restaurava o HTML
de um commit antigo e aplicava vinte remendos que casavam trechos literais do
fonte. Os scripts estão em `build/aposentados/`, com o registro do que cada um
resolveu e de como a fragilidade cobrou o preço.

A varredura de emoji daquele tempo removia **só pictogramas**. Setas
(`→ ↔ ←`), sinais de conferido (`✓ ✗`) e formas geométricas são conteúdo: uma
versão anterior apagou 192 setas e transformou `CLEAN → CLEANING` em
`CLEAN CLEANING`.

No fim, `build/medir_alternativas.py` e `build/medir_plausibilidade.py`
derrubam o build se a alternativa certa voltar a se entregar pelo tamanho,
pelos absolutos ou pelo eco do enunciado — ver PRODUCT.md.
