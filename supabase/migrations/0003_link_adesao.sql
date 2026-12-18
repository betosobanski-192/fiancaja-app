-- Link da cobrança de adesão (pagamento único) visível ao inquilino.
alter table public.propostas add column if not exists link_adesao text;
-- integ_salvar_proposta, proposta_por_token e integ_dados_proposta foram recriadas
-- incluindo link_adesao (mesmo corpo de 0002, com o campo novo).
