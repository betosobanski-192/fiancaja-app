import Link from 'next/link';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirEquipe } from '@/lib/auth';
import { brl, dataHoraBR, STATUS_PROPOSTA } from '@/lib/util';

export const dynamic = 'force-dynamic';

export default async function Fila() {
  const { supabase, perfil } = await exigirEquipe();
  const [{ data: fila }, { data: aceitas }, { count: imobPend }, { count: sinAbertos }] = await Promise.all([
    supabase
      .from('propostas')
      .select('id,codigo,inquilino_nome,valor_total,renda,analise_auto,status,created_at,imobiliaria:imobiliarias(razao_social)')
      .eq('status', 'em_analise')
      .order('created_at'),
    supabase
      .from('propostas')
      .select('id,codigo,inquilino_nome,valor_total,status,aceite_em,imobiliaria:imobiliarias(razao_social)')
      .eq('status', 'aceita')
      .order('aceite_em'),
    supabase.from('imobiliarias').select('id', { count: 'exact', head: true }).eq('status', 'pendente'),
    supabase.from('sinistros').select('id', { count: 'exact', head: true }).neq('etapa', 'encerrado'),
  ]);

  return (
    <Shell tipo="equipe" quem={`${perfil.nome || perfil.email} · ${perfil.papel}`} ativo="/backoffice">
      <div>
        <h1>Fila de análise</h1>
        <p className="sub">Propostas que aguardam decisão da equipe, da mais antiga para a mais nova.</p>
      </div>

      <div className="grid">
        <div className="card kpi"><span>Aguardando análise</span><b>{fila?.length || 0}</b></div>
        <div className="card kpi"><span>Aceitas, aguardando pagamento</span><b>{aceitas?.length || 0}</b></div>
        <div className="card kpi"><span>Imobiliárias pendentes</span><b>{imobPend || 0}</b><small><Link href="/backoffice/imobiliarias">Aprovar</Link></small></div>
        <div className="card kpi"><span>Sinistros abertos</span><b>{sinAbertos || 0}</b><small><Link href="/backoffice/sinistros">Acompanhar</Link></small></div>
      </div>

      <section className="card">
        <h2>Em análise</h2>
        {!fila?.length ? (
          <p className="vazio">Fila vazia. Nenhuma proposta aguardando análise.</p>
        ) : (
          <div className="tabela">
            <table>
              <thead><tr><th>Proposta</th><th>Inquilino</th><th>Imobiliária</th><th>Valor</th><th>Renda ÷ valor</th><th>Recebida</th></tr></thead>
              <tbody>
                {fila.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/backoffice/propostas/${p.id}`}>{p.codigo}</Link></td>
                    <td>{p.inquilino_nome}</td>
                    <td>{p.imobiliaria?.razao_social}</td>
                    <td>{brl(p.valor_total)}</td>
                    <td>{p.analise_auto?.renda_multiplo ?? '—'}×</td>
                    <td>{dataHoraBR(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {aceitas?.length > 0 && (
        <section className="card">
          <h2>Aceitas pelo inquilino — confirmar pagamento e ativar</h2>
          <div className="tabela">
            <table>
              <thead><tr><th>Proposta</th><th>Inquilino</th><th>Imobiliária</th><th>Valor</th><th>Aceite</th><th>Situação</th></tr></thead>
              <tbody>
                {aceitas.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/backoffice/propostas/${p.id}`}>{p.codigo}</Link></td>
                    <td>{p.inquilino_nome}</td>
                    <td>{p.imobiliaria?.razao_social}</td>
                    <td>{brl(p.valor_total)}</td>
                    <td>{dataHoraBR(p.aceite_em)}</td>
                    <td><Badge valor={p.status} mapa={STATUS_PROPOSTA} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </Shell>
  );
}
