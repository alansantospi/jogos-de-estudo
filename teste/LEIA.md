# Testes

```sh
sh teste/rodar.sh              # tudo
sh teste/rodar.sh conteudo     # só um caso
```

Sai com código 1 se algo falhar, então serve de portão antes de publicar.

## O que roda

**Medidores** (`build/medir_*.py`, `build/verificar.py`) — sobre os dados, sem
navegador. Viés de comprimento e de plausibilidade nas alternativas, e função
chamada num motor que não a tem.

**Esteira** (`teste/esteira/`) — em Node, sem navegador nem rede. `paridade.ts`
roda os medidores em Python e em TypeScript sobre todo `conteudo/` e cobra o
mesmo número; `esteira.test.ts` roda a geração inteira com um modelo de
mentira, e `leitura.test.ts` faz o mesmo com a leitura de foto e PDF.
`montar_jogo.test.ts` cobra que o jogo montado no navegador (`jogar.html`)
tenha o mesmo banco, nomes e trilhas que o build monta, sobre todo
`conteudo/`. Precisa de Node 23.6 ou mais novo, que lê TypeScript direto.

**Casos** (`teste/casos/*.js`) — num Chrome de verdade, sem cabeça:

| caso | onde | o que cobra |
|---|---|---|
| `conteudo` | 4 jogos | percorre todas as trilhas: sem `undefined`, sem alternativa vazia, letra na ordem, ícone presente |
| `navegacao` | 4 jogos | rotas, o endereço persistindo, busca sem acento, migalhas |
| `fim` | 4 jogos | caixa de revisão, ícones nela, patente da matéria certa |
| `conta` | índice | entrar não pede convite e senha errada não vira cadastro; criar pede convite e aceite e os manda ao banco; convite recusado explicado |
| `perfis` | índice | isolamento entre alunos, histórico a partir do progresso, lixeira, restauração |
| `agora` | índice | o cartão "Agora": nada para quem nunca jogou; terminar a missão começada, buscar a 2ª estrela, a próxima missão, o tudo misturado |
| `dados` | índice | dados no banco (DADOS.md), com um banco de mentira e dois aparelhos: o aluno, as partidas e a prova chegam ao outro; o progresso soma sem contar duas vezes; apagar e trazer de volta valem nos dois; sem rede a partida espera e o estado diz; o menu não tem mais "Recuperar progresso" |
| `envio` | jogos | a partida sobe ao terminar (motor/envio.js): sem sessão nada vai para a rede; com sessão vai a partida, e o progresso só depois de a página inicial ter lido os outros aparelhos; sessão vencida espera |
| `gerar` | gerar.html | aprovar, editar, descartar; problema grave não se aprova; texto do modelo nunca vira HTML; o arquivo baixado no esquema; Meus jogos e o link de compartilhar |

**Mutação** (`teste/mutacao.py`) — reinjeta quatro defeitos que este projeto
teve de verdade e cobra que a suíte falhe. Suíte que passa não prova nada.

## Por que Chrome de verdade e não um DOM simulado

Os defeitos que mais custaram aqui só aparecem no navegador:

- `svg.hidden = false` não remove o atributo, porque `SVGElement` não é
  `HTMLElement` — o foguinho ficava invisível;
- `<use>` não herda `fill` do `<svg>` de origem — os ícones saíam preenchidos;
- um `<svg>` sem tamanho dentro de uma linha de texto estica até 425 px.

Um stub teria passado em todos os três. Tentei o caminho do stub antes e ele
gerou uma série de falsos negativos.

## Limites conhecidos

- **O botão voltar do navegador não é acionado.** `history.back()` é navegação
  e, sob `--virtual-time-budget`, o Chrome nunca a conclui — trava em 90 s. O
  que se cobra é a invariante que o defeito real violava: o endereço persiste
  e o histórico cresce.
- **A sala em rede não é testada aqui.** Precisa de dois aparelhos e do
  intermediário público; o tempo virtual atropela a conexão real. Está
  verificada à mão, com dois navegadores.
- **Layout não é medido.** Contraste tem medidor próprio; transbordo a 320 px
  foi conferido à mão.
