-- Cadastro aberto: conta nova sem código de convite, por e-mail, Google ou
-- Apple (no aplicativo de iPhone, pelo login nativo da Apple).
--
-- O gatilho do beta fechado recusava a conta sem convite ou sem o aceite
-- dos termos no metadado. Pelo Google e pela Apple não há onde pôr nenhum
-- dos dois, então a conta nova por eles nunca nascia. Agora o gatilho só
-- registra: a tela diz que entrar por eles vale como aceite, e é essa a
-- versão que fica gravada. Convite, se vier, ainda conta o uso, para quem
-- quiser acompanhar uma turma.

alter table cadastros alter column convite drop not null;
alter table cadastros add column provedor text;

-- Termos novos (cadastro aberto, Google e Apple): tem de bater com VERSAO
-- em build/legal.py e TERMOS_VERSAO em build/_conta.js.
create or replace function termos_versao() returns text language sql immutable as $$ select '2026-12-05' $$;

create function registrar_cadastro() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  c text := nullif(upper(regexp_replace(coalesce(new.raw_user_meta_data->>'convite', ''), '\s', '', 'g')), '');
begin
  if c is not null then
    update convites set usos = usos + 1 where codigo = c and ativo and usos < max_usos;
    if not found then c := null; end if;
  end if;
  insert into cadastros (conta, convite, termos, provedor)
  values (new.id, c,
          coalesce(nullif(new.raw_user_meta_data->>'aceite', ''), termos_versao()),
          coalesce(new.raw_app_meta_data->>'provider', 'email'));
  return new;
end $$;

revoke all on function registrar_cadastro() from public, anon, authenticated;

drop trigger exigir_convite on auth.users;
drop function exigir_convite();

create trigger registrar_cadastro after insert on auth.users
  for each row execute function registrar_cadastro();
