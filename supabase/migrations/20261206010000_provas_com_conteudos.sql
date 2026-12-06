-- A prova passa a ter matéria e o que cai (missões de um ou mais jogos), e
-- não só um jogo e um dia (build/_provas.js). A chave vira o id da prova.
-- As provas que já existem viram "a prova daquele jogo todo", com id
-- "jogo:<jogo>", o mesmo que o aparelho dá às provas antigas.

alter table provas
  add column id text,
  add column materia text not null default '' check (char_length(materia) <= 60),
  add column conteudos jsonb not null default '{}'::jsonb;

update provas set id = 'jogo:' || jogo,
                  conteudos = jsonb_build_object('jogos', jsonb_build_object(jogo, '[]'::jsonb), 'nota', '');

alter table provas alter column id set not null;
alter table provas add constraint provas_id_tamanho check (char_length(id) between 1 and 60);
alter table provas drop constraint provas_pkey;
alter table provas add primary key (conta, aluno, id);
-- O jogo único da prova antiga: agora os jogos estão em `conteudos`.
alter table provas alter column jogo drop not null;
