-- O banco como fonte da verdade do progresso (DADOS.md). No lugar do bloco
-- único por família (`familias.dados`), regravado inteiro a cada
-- sincronização, tabelas de verdade: alunos, partidas (só acrescentadas),
-- progresso (uma linha por aluno, jogo e aparelho: ninguém atropela
-- ninguém) e provas. Cada conta só lê e escreve as próprias linhas.

create table alunos (
  conta      uuid not null references auth.users on delete cascade,
  id         text not null check (char_length(id) between 1 and 40),
  nome       text not null check (char_length(nome) between 1 and 16),
  cor        text not null check (char_length(cor) <= 20),
  bicho      text check (char_length(bicho) <= 20),
  criado     timestamptz not null default now(),
  atualizado timestamptz not null default now(),
  -- Marca de apagado: vale em todos os aparelhos. Some de vez depois de 60
  -- dias (limpeza abaixo); antes disso, "Trazer de volta" desmarca.
  apagado    timestamptz,
  primary key (conta, id)
);

-- Uma linha por partida. O id nasce no aparelho: reenviar não duplica.
create table partidas (
  id      uuid primary key,
  conta   uuid not null references auth.users on delete cascade,
  aluno   text not null,
  jogo    text not null check (char_length(jogo) <= 40),
  missao  text not null check (char_length(missao) <= 60),
  trilha  text check (char_length(trilha) <= 60),
  acertos int  not null check (acertos >= 0),
  total   int  not null check (total > 0 and acertos <= total),
  pontos  int  not null default 0,
  combo   int  not null default 0,
  quando  timestamptz not null,
  -- Quando chegou ao banco. Os aparelhos leem "o que chegou desde a última
  -- vez" por aqui, e não por `quando`: a partida jogada sem internet chega
  -- depois, com data antiga, e não pode se perder.
  recebida timestamptz not null default now(),
  foreign key (conta, aluno) references alunos (conta, id) on delete cascade
);
create index partidas_aluno_quando on partidas (conta, aluno, quando);
create index partidas_conta_recebida on partidas (conta, recebida);

-- O progresso de cada jogo, a parte de cada aparelho. O total é a
-- combinação das linhas, feita no aparelho ao ler (motor/progresso.js).
create table progresso (
  conta      uuid not null references auth.users on delete cascade,
  aluno      text not null,
  jogo       text not null check (char_length(jogo) <= 40),
  aparelho   text not null check (char_length(aparelho) <= 40),
  dados      jsonb not null,
  atualizado timestamptz not null default now(),
  primary key (conta, aluno, jogo, aparelho),
  foreign key (conta, aluno) references alunos (conta, id) on delete cascade
);

create table provas (
  conta      uuid not null references auth.users on delete cascade,
  aluno      text not null,
  jogo       text not null check (char_length(jogo) <= 40),
  dia        date,                       -- null = tirada
  atualizado timestamptz not null default now(),
  primary key (conta, aluno, jogo),
  foreign key (conta, aluno) references alunos (conta, id) on delete cascade
);

alter table alunos    enable row level security;
alter table partidas  enable row level security;
alter table progresso enable row level security;
alter table provas    enable row level security;

create policy "dono lê"    on alunos for select using (auth.uid() = conta);
create policy "dono cria"  on alunos for insert with check (auth.uid() = conta);
create policy "dono muda"  on alunos for update using (auth.uid() = conta) with check (auth.uid() = conta);
create policy "dono apaga" on alunos for delete using (auth.uid() = conta);

-- Partida não se muda: só se acrescenta (e some em cascata com o aluno).
create policy "dono lê"    on partidas for select using (auth.uid() = conta);
create policy "dono cria"  on partidas for insert with check (auth.uid() = conta);

create policy "dono lê"    on progresso for select using (auth.uid() = conta);
create policy "dono cria"  on progresso for insert with check (auth.uid() = conta);
create policy "dono muda"  on progresso for update using (auth.uid() = conta) with check (auth.uid() = conta);

create policy "dono lê"    on provas for select using (auth.uid() = conta);
create policy "dono cria"  on provas for insert with check (auth.uid() = conta);
create policy "dono muda"  on provas for update using (auth.uid() = conta) with check (auth.uid() = conta);

-- O id de uma partida antiga, sem id: o mesmo cálculo de motor/progresso.js
-- (sha-256 de conta|aluno|q|jogo|missão, os 32 primeiros dígitos). Subir a
-- mesma partida de novo, daqui ou do aparelho, não duplica.
create function id_da_partida(conta uuid, aluno text, q text, jogo text, missao text) returns uuid
language sql immutable as $$
  select substr(encode(sha256(convert_to(conta::text || '|' || aluno || '|' || q || '|' || jogo || '|' || missao, 'UTF8')), 'hex'), 1, 32)::uuid
$$;

-- Abre o bloco antigo da conta nas tabelas novas. Roda pela conta dona (o
-- aparelho chama uma vez, depois de entrar), e pode rodar de novo sem
-- estrago: alunos e progresso por upsert, partidas pelo id calculado.
create function migrar_minha_familia() returns int
language plpgsql security definer set search_path = public as $$
declare
  eu uuid := auth.uid();
  d jsonb;
  n int := 0;
begin
  if eu is null then raise exception 'sem_sessao'; end if;
  if to_regclass('public.familias') is null then return 0; end if;
  execute 'select dados from familias where id = $1' into d using eu;
  if d is null then return 0; end if;

  insert into alunos (conta, id, nome, cor, bicho, criado)
  select eu, p->>'id', left(coalesce(nullif(trim(p->>'nome'), ''), 'Aluno'), 16),
         coalesce(p->>'cor', '--alt-1'), p->>'bicho',
         coalesce(to_timestamp((p->>'criado')::double precision / 1000), now())
    from jsonb_array_elements(coalesce(d->'perfis', '[]'::jsonb)) p
   where coalesce(p->>'id', '') <> ''
  on conflict (conta, id) do nothing;

  insert into partidas (id, conta, aluno, jogo, missao, trilha, acertos, total, pontos, combo, quando)
  select id_da_partida(eu, h.key, x->>'q', x->>'j', coalesce(x->>'m', 'all')),
         eu, h.key, x->>'j', coalesce(x->>'m', 'all'), x->>'t',
         (x->>'a')::int, (x->>'n')::int, coalesce((x->>'p')::int, 0), coalesce((x->>'c')::int, 0),
         to_timestamp((x->>'q')::double precision / 1000)
    from jsonb_each(coalesce(d->'historico', '{}'::jsonb)) h,
         jsonb_array_elements(h.value) x
   where exists (select 1 from alunos a where a.conta = eu and a.id = h.key)
     and (x->>'n')::int > 0 and (x->>'a')::int between 0 and (x->>'n')::int
     and coalesce(x->>'j', '') <> ''
  on conflict (id) do nothing;
  get diagnostics n = row_count;

  insert into progresso (conta, aluno, jogo, aparelho, dados)
  select eu, a.key, j.key, 'migrado', j.value
    from jsonb_each(coalesce(d->'progresso', '{}'::jsonb)) a,
         jsonb_each(a.value) j
   where exists (select 1 from alunos x where x.conta = eu and x.id = a.key)
  on conflict (conta, aluno, jogo, aparelho) do update set dados = excluded.dados, atualizado = now();

  return n;
end $$;

revoke all on function migrar_minha_familia() from public, anon;
grant execute on function migrar_minha_familia() to authenticated;

-- O bloco antigo fica só para leitura, como cópia, por 90 dias (DADOS.md):
-- sem as regras de gravar, a página antiga que ainda estiver aberta não
-- regrava por cima.
do $$
begin
  if to_regclass('public.familias') is not null then
    execute 'drop policy if exists "dono insere" on familias';
    execute 'drop policy if exists "dono altera" on familias';
  end if;
end $$;
