import { NextResponse } from 'next/server';
import { clienteServico, SEGREDO } from '@/lib/supabase/servico';
import { zapsignAtivo, documentoAssinado } from '@/lib/integracoes/zapsign';

export const dynamic = 'force-dynamic';

// Webhook da ZapSign. Não confiamos no corpo: confirmamos o status direto na API antes de gravar.
export async function POST(request) {
  if (!zapsignAtivo()) return NextResponse.json({ ok: true });
  const corpo = await request.json().catch(() => null);
  const token = corpo?.token;
  if (!token) return NextResponse.json({ ok: true });
  try {
    if (await documentoAssinado(token)) {
      await clienteServico().rpc('integ_assinatura', { s: SEGREDO(), doc: token });
    }
  } catch (e) {
    console.error('[webhook zapsign]', e.message);
    return NextResponse.json({ erro: 'falha' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
