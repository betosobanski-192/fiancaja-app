'use server';
import { revalidatePath } from 'next/cache';
import { exigirEquipe } from '@/lib/auth';
import { numero, ORDEM_ETAPAS } from '@/lib/util';
import { creditoAtivo, consultarCredito } from '@/lib/integracoes/credito';
import { asaasAtivo, cancelarAssinatura } from '@/lib/integracoes/asaas';

const DECISOES = ['aprovada', 'corresponsavel', 'reprovada'];

export async function aprovarProposta(f) {
  return decidir(f, 'aprovada');
}
export async function pedirCorresponsavel(f) {
  return decidir(f, 'corresponsavel');
}
export async function reprovarProposta(f) {
  return decidir(f, 'reprovada');
}

async function decidir(f, status) {
  const { supabase, user } = await exigirEquipe();
  const id = String(f.get('id'));
  if (!DECISOES.includes(status)) return;
  const { error } = await supabase
    .from('propostas')
    .update({
      status,
      parecer: String(f.get('parecer') || '').trim() || null,
      analisado_por: user.id,
      analisado_em: new Date().toISOString(),
    })
    .eq('id', id);
  if (error) console.error('[decidir]', error.message);
  revalidatePath(`/backoffice/propostas/${id}`);
  revalidatePath('/backoffice');
}

export async function mudarStatusProposta(f) {
  const { supabase } = await exigirEquipe();
  const id = String(f.get('id'));
  const status = String(f.get('status'));
  const permitidos = { ativa: { ativada_em: new Date().toISOString() }, encerrada: {}, cancelada: {}, em_analise: {} };
  if (!(status in permitidos)) return;
  if (['encerrada', 'cancelada'].includes(status) && asaasAtivo()) {
    const { data: p } = await supabase.from('propostas').select('asaas_subscription_id').eq('id', id).single();
    try {
      await cancelarAssinatura(p?.asaas_subscription_id);
    } catch (e) {
      console.error('[cancelar assinatura]', e.message);
    }
  }
  await supabase.from('propostas').update({ status, ...permitidos[status] }).eq('id', id);
  revalidatePath(`/backoffice/propostas/${id}`);
  revalidatePath('/backoffice');
}

export async function avancarSinistro(f) {
  const { supabase } = await exigirEquipe();
  const id = String(f.get('id'));
  const atual = String(f.get('etapa'));
  const i = ORDEM_ETAPAS.indexOf(atual);
  if (i < 0 || i >= ORDEM_ETAPAS.length - 1) return;
  await supabase.from('sinistros').update({ etapa: ORDEM_ETAPAS[i + 1] }).eq('id', id);
  revalidatePath('/backoffice/sinistros');
}

export async function statusImobiliaria(f) {
  const { supabase } = await exigirEquipe();
  const status = String(f.get('status'));
  if (!['ativa', 'bloqueada', 'pendente'].includes(status)) return;
  const { error } = await supabase.from('imobiliarias').update({ status }).eq('id', String(f.get('id')));
  if (error) console.error('[status imobiliaria]', error.message);
  revalidatePath('/backoffice/imobiliarias');
  revalidatePath('/backoffice');
}

export async function salvarRegras(_estado, f) {
  const { supabase, perfil } = await exigirEquipe();
  if (perfil.papel !== 'admin') return { erro: 'Só administradores podem alterar as regras.' };
  const dados = {
    taxa_base_pct: numero(f.get('taxa_base_pct')),
    renda_min_multiplo: numero(f.get('renda_min_multiplo')),
    valor_max_auto: numero(f.get('valor_max_auto')),
    taxa_adesao: numero(f.get('taxa_adesao')) || 0,
    cobertura_multiplo: Math.round(numero(f.get('cobertura_multiplo')) || 0),
    aprovacao_automatica: f.get('aprovacao_automatica') === 'on',
    updated_at: new Date().toISOString(),
  };
  if (!dados.taxa_base_pct || !dados.renda_min_multiplo || !dados.valor_max_auto)
    return { erro: 'Preencha taxa base, renda mínima e valor máximo.' };
  const { error } = await supabase.from('config').update(dados).eq('id', 1);
  if (error) return { erro: 'Não foi possível salvar.' };
  revalidatePath('/backoffice/regras');
  return { ok: 'Regras salvas. Valem para as próximas propostas.' };
}

export async function consultarCreditoProposta(f) {
  const { supabase } = await exigirEquipe();
  const id = String(f.get('id'));
  const { data: p } = await supabase.from('propostas').select('inquilino_doc,tipo_pessoa').eq('id', id).single();
  if (!p) return;
  let credito;
  if (!creditoAtivo()) {
    credito = { erro: 'Consulta de crédito ainda não configurada (falta o token da Direct Data).' };
  } else {
    try {
      credito = await consultarCredito({ doc: p.inquilino_doc, tipo: p.tipo_pessoa });
    } catch (e) {
      credito = { erro: e.message };
    }
  }
  await supabase
    .from('propostas')
    .update({ credito, credito_consultado_em: new Date().toISOString() })
    .eq('id', id);
  revalidatePath(`/backoffice/propostas/${id}`);
}

export async function salvarWallet(f) {
  const { supabase } = await exigirEquipe();
  const wallet = String(f.get('wallet') || '').trim() || null;
  await supabase.from('imobiliarias').update({ asaas_wallet_id: wallet }).eq('id', String(f.get('id')));
  revalidatePath('/backoffice/imobiliarias');
}
