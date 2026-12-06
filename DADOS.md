# Dados no banco — desenho

**Estado: fases 1 a 3 feitas** (migração `20261206000000_dados_no_banco.sql`,
`build/_dados.js`, `motor/progresso.js`, `motor/envio.js`). A fase 4 (tirar
`familias`) fica para depois de 90 dias da publicação.

O banco passa a ser a fonte da verdade do progresso; o aparelho fica com uma
cópia de trabalho, para jogar sem internet e sem conta. Some o botão
"Sincronizar agora", o aluno apagado deixa de voltar, a partida chega ao
banco assim que termina, e o "Recuperar progresso" perde o motivo de existir.

## O que existe hoje, e por que mudar

A conta guarda **um bloco só por família** (`familias.dados`, um JSON com
perfis, progresso e histórico), regravado inteiro quando alguém toca
"Sincronizar agora" ou entra na conta. Daí vêm os problemas:

| Problema | Por quê |
|---|---|
| O tablet e o celular ficam diferentes | só sincroniza no botão ou ao entrar |
| A partida jogada e o app fechado ficam só naquele aparelho | os jogos não mandam nada; só a página inicial sincroniza |
| Aluno apagado volta | a junção soma os perfis dos dois lados; não há registro de apagado |
| Acertos e erros contados por baixo | 10 acertos no tablet e 8 no celular viram 10 (fica o maior), não 18 |
| O jogo criado não leva o progresso | a sincronização só olha os nove jogos prontos |
| Histórico cortado | o aparelho guarda no máximo 400 partidas por aluno |
| Dois aparelhos ao mesmo tempo se atropelam | o bloco é regravado inteiro |
| Nada se consulta no servidor | é um JSON opaco: sem relatório, sem histórico completo |

## As tabelas

Todas com `conta` (o dono, `auth.uid()`) e acesso por linha: **cada conta só lê
e escreve as próprias linhas**, como já é em `familias`, `jogos` e `criacoes`.

```sql
-- O aluno. O id é o que o aparelho já gera ("p" + base36): continua o mesmo.
create table alunos (
  conta      uuid not null references auth.users on delete cascade,
  id         text not null,
  nome       text not null check (char_length(nome) between 1 and 16),
  cor        text not null,                 -- "--alt-1" … "--alt-4"
  bicho      text,                          -- o bichinho escolhido (o rosto)
  criado     timestamptz not null,
  atualizado timestamptz not null default now(),
  apagado    timestamptz,                   -- marca de apagado: vale em todos os aparelhos
  primary key (conta, id)
);

-- Uma linha por partida, só acrescentada, nunca regravada: não há conflito.
-- O id nasce no aparelho, então reenviar a mesma partida não duplica.
create table partidas (
  id       uuid primary key,
  conta    uuid not null references auth.users on delete cascade,
  aluno    text not null,
  jogo     text not null,                    -- "cien", "hist"… ou "g_<12>" dos criados
  missao   text not null,                    -- "all" no tudo misturado
  trilha   text,
  acertos  int  not null check (acertos >= 0),
  total    int  not null check (total > 0 and acertos <= total),
  pontos   int  not null default 0,
  combo    int  not null default 0,
  quando   timestamptz not null,
  foreign key (conta, aluno) references alunos (conta, id) on delete cascade
);
create index on partidas (conta, aluno, quando);

-- O progresso de cada jogo, uma linha POR APARELHO: cada aparelho só
-- escreve a sua, então ninguém atropela ninguém. O total é a combinação
-- das linhas (abaixo), feita no aparelho ao ler.
create table progresso (
  conta      uuid not null references auth.users on delete cascade,
  aluno      text not null,
  jogo       text not null,
  aparelho   text not null,                  -- id aleatório guardado no aparelho
  dados      jsonb not null,                 -- a parte deste aparelho
  atualizado timestamptz not null default now(),
  primary key (conta, aluno, jogo, aparelho),
  foreign key (conta, aluno) references alunos (conta, id) on delete cascade
);

-- A prova (hoje só no aparelho). Depois: chave (conta, aluno, id), com
-- matéria e `conteudos` {jogos: {jogo: [missões]}, nota} — migração
-- 20261206010000_provas_com_conteudos.sql.
create table provas (
  conta      uuid not null references auth.users on delete cascade,
  aluno      text not null,
  jogo       text not null,
  dia        date,                           -- null = tirada
  atualizado timestamptz not null default now(),
  primary key (conta, aluno, jogo),
  foreign key (conta, aluno) references alunos (conta, id) on delete cascade
);
```

**Fica no aparelho, sem subir:** tema, som, tela cheia, o aluno atual
(cada aparelho tem o seu) e o modo prática. São ajustes do aparelho, não do
aluno.

**Jogos criados** já estão no banco (`jogos`); o que muda é que o
**progresso** deles passa a subir também (`jogo = "g_<12>"`).

## Como o progresso se combina

O progresso de um jogo é o mesmo objeto que os motores já gravam
(`items`, `missions`, `trails`, `best`). Cada aparelho guarda, além da cópia
combinada, **a soma do que veio dos outros** na última leitura. Ao subir, a
parte dele é *combinado − outros*; ao ler, o combinado é *a parte dele +
outros*. Os motores não mudam: continuam lendo e gravando um objeto só.

| Campo | Como combina |
|---|---|
| `items[q].h`, `items[q].e` (acertos e erros por questão) | **soma** |
| `missions[m].concluidas` | **soma** |
| `missions[m].iniciada` | **ou** (começou em algum aparelho) |
| `missions[m].melhorAcc`, `best.score`, `best.acc` | **maior** |
| `trails[t]` (trilha feita) | **ou** |
| campo que não está na lista | o da linha mais recente |

Assim, 10 acertos no tablet e 8 no celular dão 18.

## A fila de envio

Tudo o que muda no aparelho entra numa fila (`jogos_fila_v1`, no
localStorage) e sobe sozinho quando há sessão e internet. Cada item é
**idempotente** (pode ser enviado de novo sem estrago):

| Item | Sobe como |
|---|---|
| partida nova | `insert … on conflict (id) do nothing` |
| aluno criado, renomeado, bicho trocado | `upsert` em `alunos` |
| aluno apagado / trazido de volta | `apagado = now()` / `apagado = null` |
| prova marcada ou tirada | `upsert` em `provas` |
| progresso mudou | `upsert` da linha deste aparelho (a parte dele) |

**Quando sobe:** ao abrir a página inicial, ao voltar para ela (aba visível de
novo), logo depois de entrar na conta, uns segundos depois de cada mudança e,
nos jogos, assim que a partida termina.

**Quando lê:** ao abrir a página inicial e ao voltar para ela. Lê os alunos,
as provas, as linhas de progresso e as partidas novas desde a última leitura
(pelo `quando`).

## Os jogos

Os dois motores ganham um arquivo comum pequeno (`motor/envio.js`): ao
terminar a partida, põem a partida e o progresso na fila e tentam mandar na
hora, pela API REST do Supabase, com a sessão que a página inicial já deixou
guardada (mesma origem). Sem sessão válida, sem internet ou com a sessão
vencida, fica na fila e a página inicial manda quando a criança voltar para
ela. O motor não carrega a biblioteca do Supabase.

## Apagar e a lixeira

Apagar um aluno marca `apagado` no banco: some de todos os aparelhos. "Trazer
de volta" desmarca. Depois de **60 dias**, uma função no banco apaga de vez o
aluno e, em cascata, as partidas, o progresso e as provas dele. A lixeira
deixa de guardar cópia no aparelho (o banco é a cópia). Sem conta, a lixeira
continua como hoje, no aparelho.

## Sem conta

Nada muda: tudo fica no aparelho, como hoje. Ao **entrar na conta pela
primeira vez** naquele aparelho, o que ele tem sobe uma vez: os alunos, as
partidas do histórico (com id calculado da partida, para não duplicar se
subir de novo) e o progresso como a parte deste aparelho.

## Migração do bloco antigo

Uma função no banco (`migrar_minha_familia`), chamada pela própria conta
na primeira vez que um aparelho salva no jeito novo, abre o `familias.dados`
dela nas tabelas novas (pode rodar de novo sem estrago):

- os perfis viram `alunos`;
- o histórico vira `partidas` (id calculado de aluno + `q` + jogo + missão:
  rodar duas vezes não duplica);
- o progresso vira uma linha de `progresso` com `aparelho = "migrado"`.

`familias` fica **só leitura por 90 dias**, como cópia de segurança, e depois
sai. O código antigo de sincronização sai junto com a fase 2.

## O que muda para quem usa

- Some o "Sincronizar agora". A tela Conta mostra "Tudo salvo na conta · há 2
  min", ou "3 partidas esperando internet".
- Some "Recuperar progresso" do menu do aluno. A página continua existindo
  para o caso extremo, com o link discreto na tela de alunos.
- Apagar um aluno vale em todos os aparelhos.
- O Histórico mostra as partidas de todos os aparelhos (as últimas 400 de
  cada aluno, como antes; o banco guarda todas).
- Abre caminho para um relatório para os pais (não faz parte deste trabalho).

## Fases

Cada fase vai ao ar sozinha e não quebra a anterior.

1. **Banco**: as tabelas, as regras de acesso, a função de migração e a de
   limpeza dos apagados. Nada usa as tabelas ainda. *Precisa rodar
   `supabase db push` em produção.*
2. **Página inicial**: a fila, a leitura e a combinação do progresso; sai o
   bloco `familias` e o botão; a lixeira passa ao banco; a tela Conta com o
   status; "Recuperar progresso" sai do menu. Roda a migração.
3. **Jogos**: `motor/envio.js` nos dois motores (e nos jogos criados), a
   partida sobe ao terminar.
4. **Depois de 90 dias**: `familias` sai.

## Testes

- A combinação do progresso (soma, maior, ou; a parte deste aparelho) e a
  fila (idempotência, reenvio, ordem), em `teste/esteira/` com Node, sem banco.
- A página inicial e os jogos com um banco de mentira no navegador de teste,
  como já se faz com a função de criar jogo.
- As regras de acesso, num banco local do Supabase (`supabase start`), antes
  de cada `db push`: uma conta não lê nem escreve as linhas de outra.

## Riscos

- **Dados de crianças.** Já são guardados hoje (no bloco); passam a ficar em
  tabelas consultáveis, sempre presas à conta da família pelas regras de
  acesso. Apagar a conta apaga tudo em cascata.
- **Sessão vencida nos jogos.** O jogo não renova a sessão; a partida espera na
  fila até a página inicial renovar. Nada se perde, só atrasa.
- **Campos novos no progresso.** Um motor que ganhe um campo que a tabela de
  combinação não conhece cai na regra "o da linha mais recente": não perde,
  mas pode não somar. Campo novo entra na tabela junto com o motor.
