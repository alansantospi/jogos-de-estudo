-- Os desenhos que mais aparecem nas questões de um jogo, do mais usado para
-- o menos: viram os adesivos da capa (build/_capa.js). É um campo calculado
-- do PostgREST (`select=titulo,desenhos`), para a página inicial não baixar
-- as questões todas só por causa da capa. Não grava nada; lê a linha que a
-- própria RLS de `jogos` já deixou ler.

create function desenhos(j jogos) returns text[]
language sql stable set search_path = public as $$
  select coalesce(array_agg(icone order by n desc, primeira), '{}')
  from (
    select q->>'icone' as icone, count(*) as n, min(ordem) as primeira
    from jsonb_array_elements(case when jsonb_typeof(j.conteudo->'questoes') = 'array'
                                   then j.conteudo->'questoes' else '[]'::jsonb end)
         with ordinality as t(q, ordem)
    where q->>'icone' is not null
    group by 1
    order by 2 desc, 3
    limit 12
  ) x
$$;
revoke all on function desenhos(jogos) from public, anon;
grant execute on function desenhos(jogos) to authenticated;
notify pgrst, 'reload schema';
