import { NextResponse } from 'next/server';
import { clienteServico, SEGREDO } from '@/lib/supabase/servico';

export const dynamic = 'force-dynamic';

// Webhook do Asaas: registra cada cobrança e ativa a garantia quando a primeira é paga.
export async function POST(request) {
  const recebido = request.headers.get('asaas-access-token');
  if (!process.env.ASAAS_WEBHOOK_TOKEN || recebido !== process.env.ASAAS_WEBHOOK_TOKEN) {
    return NextResponse.json({ erro: 'não autorizado' }, { status: 401 });
  }
  const evento = await request.json().catch(() => null);
  const pagamento = evento?.payment;
  if (pagamento?.id) {
    const { error } = await clienteServico().rpc('integ_registrar_cobranca', { s: SEGREDO(), pg: pagamento });
    if (error) {
      console.error('[webhook asaas]', evento?.event, error.message);
      return NextResponse.json({ erro: 'falha ao registrar' }, { status: 500 });
    }
  }
  return NextResponse.json({ recebido: true });
}
