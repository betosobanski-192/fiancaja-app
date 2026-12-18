-- FiançaJá — integrações: Asaas (cobrança), ZapSign (assinatura), consulta de crédito.
-- O servidor (Vercel) chama as funções integ_* com um segredo guardado em privado.segredos
-- (o valor é gravado fora deste arquivo, nunca no repositório).

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;
create table if not exists privado.segredos (nome text primary key, valor text not null);

alter table public.imobiliarias add column if not exists asaas_wallet_id text;

alter table public.propostas
  add column if not exists asaas_customer_id text,
  add column if not exists asaas_subscription_id text,
  add column if not exists link_pagamento text,
  add column if not exists zapsign_doc_token text,
  add column if not exists link_assinatura text,
  add column if not exists assinado_em timestamptz,
  add column if not exists credito jsonb,
  add column if not exists credito_consultado_em timestamptz;

create table if not exists public.cobrancas (
  id uuid primary key default gen_random_uuid(),
  proposta_id uuid not null references public.propostas on delete cascade,
  imobiliaria_id uuid references public.imobiliarias,
  asaas_id text not null unique,
  descricao text,
  valor numeric not null,
  valor_liquido numeric,
  comissao numeric not null default 0,
  forma text,
  vencimento date,
  status text not null default 'pendente',
  link text,
  pago_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cobrancas_prop on public.cobrancas (proposta_id);
create index if not exists cobrancas_venc on public.cobrancas (vencimento);
create trigger t_cob_upd before update on public.cobrancas for each row execute function public.tocar_updated_at();

alter table public.cobrancas enable row level security;
create policy cob_ler on public.cobrancas for select to authenticated
  using (public.e_equipe() or imobiliaria_id = public.minha_imobiliaria());

-- ---------------------------------------------------------------- funções do servidor
create function privado.segredo_ok(s text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from privado.segredos where nome = 'integracao' and valor = s)
$$;

-- Dados que o servidor precisa para cobrar e enviar o termo (por token do inquilino).
create function public.integ_dados_proposta(s text, t uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r jsonb;
begin
  if not privado.segredo_ok(s) then raise exception 'não autorizado'; end if;
  select jsonb_build_object(
    'id', p.id, 'codigo', p.codigo, 'status', p.status, 'tipo_pessoa', p.tipo_pessoa,
    'nome', p.inquilino_nome, 'doc', p.inquilino_doc, 'email', p.inquilino_email,
    'celular', p.inquilino_celular, 'cep', p.cep, 'endereco', p.endereco, 'cidade', p.cidade,
    'finalidade', p.finalidade, 'prazo_meses', p.prazo_meses, 'proprietario', p.proprietario_nome,
    'valor_total', p.valor_total,
    'taxa_mensal', round(p.valor_total * (coalesce(p.taxa_base_pct, 0) + p.comissao_pct) / 100, 2),
    'comissao', round(p.valor_total * p.comissao_pct / 100, 2),
    'imobiliaria', i.razao_social, 'imobiliaria_cnpj', i.cnpj, 'wallet', i.asaas_wallet_id,
    'taxa_adesao', c.taxa_adesao, 'cobertura_multiplo', c.cobertura_multiplo,
    'aceite_em', p.aceite_em, 'asaas_customer_id', p.asaas_customer_id,
    'asaas_subscription_id', p.asaas_subscription_id, 'link_pagamento', p.link_pagamento,
    'zapsign_doc_token', p.zapsign_doc_token, 'link_assinatura', p.link_assinatura,
    'assinado_em', p.assinado_em)
  into r
  from public.propostas p
  join public.imobiliarias i on i.id = p.imobiliaria_id
  cross join public.config c
  where p.token = t;
  return r;
end $$;

-- Grava os identificadores devolvidos pelo Asaas / ZapSign.
create function public.integ_salvar_proposta(s text, pid uuid, d jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.segredo_ok(s) then raise exception 'não autorizado'; end if;
  update public.propostas set
    asaas_customer_id = coalesce(d ->> 'asaas_customer_id', asaas_customer_id),
    asaas_subscription_id = coalesce(d ->> 'asaas_subscription_id', asaas_subscription_id),
    link_pagamento = coalesce(d ->> 'link_pagamento', link_pagamento),
    zapsign_doc_token = coalesce(d ->> 'zapsign_doc_token', zapsign_doc_token),
    link_assinatura = coalesce(d ->> 'link_assinatura', link_assinatura)
  where id = pid;
end $$;

-- Registra/atualiza uma cobrança a partir do webhook do Asaas. Pagou → ativa a garantia aceita.
create function public.integ_registrar_cobranca(s text, pg jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid;
  imob uuid;
  st text;
  pago boolean;
  com numeric;
begin
  if not privado.segredo_ok(s) then raise exception 'não autorizado'; end if;
  begin
    pid := (pg ->> 'externalReference')::uuid;
  exception when others then
    pid := null;
  end;
  if pid is null then
    select id into pid from public.propostas where asaas_subscription_id = pg ->> 'subscription';
  end if;
  if pid is null then return; end if;
  select imobiliaria_id into imob from public.propostas where id = pid;

  st := case upper(coalesce(pg ->> 'status', ''))
    when 'RECEIVED' then 'paga' when 'CONFIRMED' then 'paga' when 'RECEIVED_IN_CASH' then 'paga'
    when 'OVERDUE' then 'vencida' when 'REFUNDED' then 'estornada' when 'DELETED' then 'cancelada'
    else 'pendente' end;
  pago := st = 'paga';
  select coalesce(sum((x ->> 'fixedValue')::numeric), 0) into com from jsonb_array_elements(coalesce(pg -> 'split', '[]'::jsonb)) x;

  insert into public.cobrancas (proposta_id, imobiliaria_id, asaas_id, descricao, valor, valor_liquido, comissao,
                                forma, vencimento, status, link, pago_em)
  values (pid, imob, pg ->> 'id', pg ->> 'description', (pg ->> 'value')::numeric, (pg ->> 'netValue')::numeric, com,
          pg ->> 'billingType', (pg ->> 'dueDate')::date, st, pg ->> 'invoiceUrl',
          case when pago then coalesce((pg ->> 'paymentDate')::timestamptz, now()) end)
  on conflict (asaas_id) do update set
    valor = excluded.valor, valor_liquido = excluded.valor_liquido, comissao = excluded.comissao,
    forma = excluded.forma, vencimento = excluded.vencimento, status = excluded.status,
    link = coalesce(excluded.link, public.cobrancas.link),
    pago_em = coalesce(excluded.pago_em, public.cobrancas.pago_em);

  if pago then
    update public.propostas set status = 'ativa', ativada_em = now() where id = pid and status = 'aceita';
  end if;
end $$;

-- Assinatura do termo confirmada pela ZapSign.
create function public.integ_assinatura(s text, doc text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.segredo_ok(s) then raise exception 'não autorizado'; end if;
  update public.propostas set assinado_em = coalesce(assinado_em, now()) where zapsign_doc_token = doc;
end $$;

revoke all on function privado.segredo_ok(text) from public, anon, authenticated;
revoke all on function public.integ_dados_proposta(text, uuid) from public;
revoke all on function public.integ_salvar_proposta(text, uuid, jsonb) from public;
revoke all on function public.integ_registrar_cobranca(text, jsonb) from public;
revoke all on function public.integ_assinatura(text, text) from public;
grant execute on function public.integ_dados_proposta(text, uuid) to anon, authenticated;
grant execute on function public.integ_salvar_proposta(text, uuid, jsonb) to anon, authenticated;
grant execute on function public.integ_registrar_cobranca(text, jsonb) to anon, authenticated;
grant execute on function public.integ_assinatura(text, text) to anon, authenticated;

-- O inquilino passa a ver os links de pagamento e assinatura.
create or replace function public.proposta_por_token(t uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'codigo', p.codigo, 'status', p.status, 'inquilino_nome', p.inquilino_nome,
    'imobiliaria', i.razao_social, 'endereco', p.endereco, 'cidade', p.cidade,
    'finalidade', p.finalidade, 'valor_total', p.valor_total,
    'taxa_mensal', round(p.valor_total * (coalesce(p.taxa_base_pct, 0) + p.comissao_pct) / 100, 2),
    'taxa_adesao', c.taxa_adesao, 'cobertura_multiplo', c.cobertura_multiplo,
    'aceite_em', p.aceite_em, 'link_pagamento', p.link_pagamento,
    'link_assinatura', p.link_assinatura, 'assinado_em', p.assinado_em,
    'documentos', coalesce((select jsonb_agg(d.tipo) from public.documentos d where d.proposta_id = p.id), '[]'::jsonb))
  from public.propostas p
  join public.imobiliarias i on i.id = p.imobiliaria_id
  cross join public.config c
  where p.token = t
$$;
