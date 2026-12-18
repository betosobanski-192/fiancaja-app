import { NextResponse } from 'next/server';
import { clienteServico, SEGREDO } from '@/lib/supabase/servico';
import { asaasAtivo, prepararCobranca } from '@/lib/integracoes/asaas';
import { zapsignAtivo, enviarParaAssinatura } from '@/lib/integracoes/zapsign';
import { gerarTermoPdf } from '@/lib/integracoes/termo';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Depois do aceite: gera o termo para assinatura (ZapSign) e a cobrança (Asaas). Idempotente.
export async function POST(request) {
  const { token } = await request.json().catch(() => ({}));
  if (!UUID.test(String(token || ''))) return NextResponse.json({ erro: 'Link inválido' }, { status: 400 });

  const sb = clienteServico();
  const { data: p, error } = await sb.rpc('integ_dados_proposta', { s: SEGREDO(), t: token });
  if (error || !p) return NextResponse.json({ erro: 'Proposta não encontrada' }, { status: 404 });
  if (!['aceita', 'ativa'].includes(p.status))
    return NextResponse.json({ erro: 'Proposta ainda não aceita' }, { status: 409 });

  const novos = {};
  const avisos = [];

  if (zapsignAtivo() && !p.zapsign_doc_token) {
    try {
      const pdf = await gerarTermoPdf(p);
      Object.assign(novos, await enviarParaAssinatura(p, pdf));
    } catch (e) {
      avisos.push(`assinatura: ${e.message}`);
    }
  }

  if (asaasAtivo() && p.status === 'aceita' && !p.asaas_subscription_id) {
    try {
      Object.assign(novos, await prepararCobranca(p));
    } catch (e) {
      avisos.push(`cobrança: ${e.message}`);
    }
  }

  if (Object.keys(novos).length) {
    await sb.rpc('integ_salvar_proposta', { s: SEGREDO(), pid: p.id, d: novos });
  }
  if (avisos.length) console.error('[finalizar]', p.codigo, avisos.join(' | '));

  return NextResponse.json({
    link_assinatura: novos.link_assinatura || p.link_assinatura || null,
    link_pagamento: novos.link_pagamento || p.link_pagamento || null,
    link_adesao: novos.link_adesao || p.link_adesao || null,
    pendente: avisos.length > 0,
  });
}
