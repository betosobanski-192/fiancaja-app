-- FiançaJá — esquema inicial (v1)
-- Perfis: admin / analista (equipe FiançaJá) e imobiliaria.
-- Inquilino acessa sem login, por link com token (funções security definer).

create extension if not exists pgcrypto;

create type public.papel as enum ('admin', 'analista', 'imobiliaria');

-- ---------------------------------------------------------------- tabelas
create table public.imobiliarias (
  id uuid primary key default gen_random_uuid(),
  razao_social text not null,
  cnpj text not null unique,
  creci text,
  cidade text,
  uf text,
  email text not null,
  telefone text,
  responsavel text,
  status text not null default 'pendente' check (status in ('pendente', 'ativa', 'bloqueada')),
  created_at timestamptz not null default now()
);

create table public.perfis (
  id uuid primary key references auth.users on delete cascade,
  nome text,
  email text,
  papel public.papel not null default 'imobiliaria',
  imobiliaria_id uuid references public.imobiliarias on delete set null,
  created_at timestamptz not null default now()
);

create table public.config (
  id int primary key default 1 check (id = 1),
  taxa_base_pct numeric not null default 10,
  renda_min_multiplo numeric not null default 3,
  valor_max_auto numeric not null default 5000,
  aprovacao_automatica boolean not null default false,
  taxa_adesao numeric not null default 0,
  cobertura_multiplo int not null default 30,
  updated_at timestamptz not null default now()
);
insert into public.config default values;

create sequence public.proposta_seq start 10001;
create sequence public.sinistro_seq start 1;

create table public.propostas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default ('FJ-' || nextval('public.proposta_seq')),
  imobiliaria_id uuid not null references public.imobiliarias,
  criado_por uuid references auth.users default auth.uid(),
  tipo_pessoa text not null default 'PF' check (tipo_pessoa in ('PF', 'PJ')),
  inquilino_nome text not null,
  inquilino_doc text not null,
  inquilino_email text,
  inquilino_celular text,
  renda numeric,
  profissao text,
  cep text,
  endereco text,
  cidade text,
  finalidade text not null default 'Residencial',
  prazo_meses int not null default 30,
  proprietario_nome text,
  aluguel numeric not null check (aluguel > 0),
  condominio numeric not null default 0 check (condominio >= 0),
  iptu numeric not null default 0 check (iptu >= 0),
  valor_total numeric generated always as (aluguel + condominio + iptu) stored,
  comissao_pct numeric not null default 0 check (comissao_pct between 0 and 3),
  taxa_base_pct numeric,
  status text not null default 'em_analise' check (status in
    ('em_analise', 'aprovada', 'corresponsavel', 'reprovada', 'aceita', 'ativa', 'encerrada', 'cancelada')),
  analise_auto jsonb,
  parecer text,
  analisado_por uuid references auth.users,
  analisado_em timestamptz,
  token uuid not null unique default gen_random_uuid(),
  aceite_em timestamptz,
  ativada_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.propostas (imobiliaria_id, created_at desc);
create index on public.propostas (status);

create table public.documentos (
  id uuid primary key default gen_random_uuid(),
  proposta_id uuid not null references public.propostas on delete cascade,
  tipo text not null check (tipo in ('doc_frente', 'doc_verso', 'renda', 'selfie')),
  caminho text not null,
  created_at timestamptz not null default now(),
  unique (proposta_id, tipo)
);

create table public.sinistros (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique default ('SN-' || lpad(nextval('public.sinistro_seq')::text, 4, '0')),
  proposta_id uuid not null references public.propostas on delete cascade,
  imobiliaria_id uuid not null references public.imobiliarias,
  competencia text not null,
  vencimento date,
  valor numeric not null check (valor > 0),
  observacao text,
  etapa text not null default 'comunicado' check (etapa in
    ('comunicado', 'pago_proprietario', 'em_cobranca', 'acordo_despejo', 'encerrado')),
  criado_por uuid references auth.users default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.sinistros (imobiliaria_id);

-- ---------------------------------------------------------------- funções auxiliares
create function public.e_equipe() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and papel in ('admin', 'analista'))
$$;

create function public.e_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = auth.uid() and papel = 'admin')
$$;

create function public.minha_imobiliaria() returns uuid
language sql stable security definer set search_path = '' as $$
  select imobiliaria_id from public.perfis where id = auth.uid()
$$;

create function public.imobiliaria_ativa() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p join public.imobiliarias i on i.id = p.imobiliaria_id
    where p.id = auth.uid() and i.status = 'ativa')
$$;

create function public.tocar_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create trigger t_prop_upd before update on public.propostas for each row execute function public.tocar_updated_at();
create trigger t_sin_upd before update on public.sinistros for each row execute function public.tocar_updated_at();

-- Novo usuário: cria perfil e, se veio com dados de imobiliária, cria a imobiliária (pendente).
create function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  imob uuid;
begin
  if coalesce(m ->> 'cnpj', '') <> '' then
    insert into public.imobiliarias (razao_social, cnpj, creci, cidade, uf, email, telefone, responsavel)
    values (coalesce(m ->> 'razao_social', 'Imobiliária'), m ->> 'cnpj', m ->> 'creci', m ->> 'cidade',
            m ->> 'uf', new.email, m ->> 'telefone', m ->> 'nome')
    on conflict (cnpj) do nothing
    returning id into imob;
  end if;
  insert into public.perfis (id, nome, email, papel, imobiliaria_id)
  values (new.id, m ->> 'nome', new.email, 'imobiliaria', imob);
  return new;
end $$;

create trigger t_novo_usuario after insert on auth.users for each row execute function public.novo_usuario();

-- Antes de inserir proposta: amarra à imobiliária do usuário e roda as regras automáticas.
create function public.preparar_proposta() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  c public.config;
  total numeric;
  renda_ok boolean;
  valor_ok boolean;
begin
  select * into c from public.config where id = 1;
  if not public.e_equipe() then
    new.imobiliaria_id := public.minha_imobiliaria();
  end if;
  new.criado_por := auth.uid();
  new.taxa_base_pct := c.taxa_base_pct;
  total := new.aluguel + coalesce(new.condominio, 0) + coalesce(new.iptu, 0);
  renda_ok := coalesce(new.renda, 0) >= c.renda_min_multiplo * total;
  valor_ok := total <= c.valor_max_auto;
  new.analise_auto := jsonb_build_object(
    'renda_ok', renda_ok, 'valor_ok', valor_ok,
    'renda_multiplo', case when total > 0 then round(coalesce(new.renda, 0) / total, 2) else 0 end,
    'regra_renda', c.renda_min_multiplo, 'regra_valor', c.valor_max_auto,
    'automatica', c.aprovacao_automatica and renda_ok and valor_ok);
  if c.aprovacao_automatica and renda_ok and valor_ok then
    new.status := 'aprovada';
    new.analisado_em := now();
    new.parecer := 'Aprovada automaticamente pelas regras de crédito.';
  else
    new.status := 'em_analise';
  end if;
  return new;
end $$;

create trigger t_preparar_proposta before insert on public.propostas for each row execute function public.preparar_proposta();

-- Sinistro: amarra à imobiliária da proposta e exige que seja dela.
create function public.preparar_sinistro() returns trigger
language plpgsql security definer set search_path = '' as $$
declare imob uuid;
begin
  select imobiliaria_id into imob from public.propostas where id = new.proposta_id;
  if imob is null then raise exception 'Contrato não encontrado'; end if;
  if not public.e_equipe() and imob is distinct from public.minha_imobiliaria() then
    raise exception 'Contrato de outra imobiliária';
  end if;
  new.imobiliaria_id := imob;
  new.criado_por := auth.uid();
  return new;
end $$;

create trigger t_preparar_sinistro before insert on public.sinistros for each row execute function public.preparar_sinistro();

-- ---------------------------------------------------------------- RLS
alter table public.imobiliarias enable row level security;
alter table public.perfis enable row level security;
alter table public.config enable row level security;
alter table public.propostas enable row level security;
alter table public.documentos enable row level security;
alter table public.sinistros enable row level security;

create policy imob_ler on public.imobiliarias for select to authenticated
  using (public.e_equipe() or id = public.minha_imobiliaria());
create policy imob_editar on public.imobiliarias for update to authenticated
  using (public.e_equipe()) with check (public.e_equipe());

create policy perfil_ler on public.perfis for select to authenticated
  using (id = auth.uid() or public.e_equipe());
create policy perfil_editar on public.perfis for update to authenticated
  using (public.e_admin()) with check (public.e_admin());

create policy config_ler on public.config for select to authenticated using (true);
create policy config_editar on public.config for update to authenticated
  using (public.e_admin()) with check (public.e_admin());

create policy prop_ler on public.propostas for select to authenticated
  using (public.e_equipe() or imobiliaria_id = public.minha_imobiliaria());
create policy prop_criar on public.propostas for insert to authenticated
  with check (public.e_equipe() or (public.imobiliaria_ativa() and imobiliaria_id = public.minha_imobiliaria()));
create policy prop_editar on public.propostas for update to authenticated
  using (public.e_equipe()) with check (public.e_equipe());

create policy doc_ler on public.documentos for select to authenticated using (public.e_equipe());

create policy sin_ler on public.sinistros for select to authenticated
  using (public.e_equipe() or imobiliaria_id = public.minha_imobiliaria());
create policy sin_criar on public.sinistros for insert to authenticated
  with check (public.e_equipe() or public.imobiliaria_ativa());
create policy sin_editar on public.sinistros for update to authenticated
  using (public.e_equipe()) with check (public.e_equipe());

-- ---------------------------------------------------------------- inquilino (link com token, sem login)
create function public.token_valido(t text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.propostas
                 where token::text = t and status in ('aprovada', 'corresponsavel'))
$$;

create function public.proposta_por_token(t uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'codigo', p.codigo, 'status', p.status, 'inquilino_nome', p.inquilino_nome,
    'imobiliaria', i.razao_social, 'endereco', p.endereco, 'cidade', p.cidade,
    'finalidade', p.finalidade, 'valor_total', p.valor_total,
    'taxa_mensal', round(p.valor_total * (coalesce(p.taxa_base_pct, 0) + p.comissao_pct) / 100, 2),
    'taxa_adesao', c.taxa_adesao, 'cobertura_multiplo', c.cobertura_multiplo,
    'aceite_em', p.aceite_em,
    'documentos', coalesce((select jsonb_agg(d.tipo) from public.documentos d where d.proposta_id = p.id), '[]'::jsonb))
  from public.propostas p
  join public.imobiliarias i on i.id = p.imobiliaria_id
  cross join public.config c
  where p.token = t
$$;

create function public.registrar_documento(t uuid, tp text, cam text) returns void
language plpgsql security definer set search_path = '' as $$
declare pid uuid;
begin
  if cam not like (t::text || '/%') then raise exception 'Caminho inválido'; end if;
  select id into pid from public.propostas where token = t and status in ('aprovada', 'corresponsavel');
  if pid is null then raise exception 'Link inválido ou expirado'; end if;
  insert into public.documentos (proposta_id, tipo, caminho) values (pid, tp, cam)
  on conflict (proposta_id, tipo) do update set caminho = excluded.caminho, created_at = now();
end $$;

create function public.aceitar_proposta(t uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare pid uuid; faltam int;
begin
  select id into pid from public.propostas where token = t and status = 'aprovada';
  if pid is null then raise exception 'Proposta não está disponível para aceite'; end if;
  select 3 - count(*) into faltam from public.documentos
   where proposta_id = pid and tipo in ('doc_frente', 'doc_verso', 'selfie');
  if faltam > 0 then raise exception 'Envie os documentos obrigatórios antes do aceite'; end if;
  update public.propostas set status = 'aceita', aceite_em = now() where id = pid;
end $$;

revoke all on function public.proposta_por_token(uuid) from public;
revoke all on function public.registrar_documento(uuid, text, text) from public;
revoke all on function public.aceitar_proposta(uuid) from public;
grant execute on function public.proposta_por_token(uuid) to anon, authenticated;
grant execute on function public.registrar_documento(uuid, text, text) to anon, authenticated;
grant execute on function public.aceitar_proposta(uuid) to anon, authenticated;
grant execute on function public.token_valido(text) to anon, authenticated;

-- ---------------------------------------------------------------- armazenamento de documentos (privado)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documentos', 'documentos', false, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;

create policy docs_enviar on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'documentos' and public.token_valido((storage.foldername(name))[1]));
create policy docs_ler_equipe on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and public.e_equipe());

-- ---------------------------------------------------------------- restrições de execução
revoke execute on function public.novo_usuario() from public, anon, authenticated;
revoke execute on function public.preparar_proposta() from public, anon, authenticated;
revoke execute on function public.preparar_sinistro() from public, anon, authenticated;
revoke execute on function public.e_equipe() from public, anon;
revoke execute on function public.e_admin() from public, anon;
revoke execute on function public.minha_imobiliaria() from public, anon;
revoke execute on function public.imobiliaria_ativa() from public, anon;
grant execute on function public.e_equipe() to authenticated;
grant execute on function public.e_admin() to authenticated;
grant execute on function public.minha_imobiliaria() to authenticated;
grant execute on function public.imobiliaria_ativa() to authenticated;
