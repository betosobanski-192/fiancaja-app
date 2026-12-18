import Link from 'next/link';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirEquipe } from '@/lib/auth';
import { brl, dataBR, STATUS_COBRANCA } from '@/lib/util';

export const dynamic = 'force-dynamic';

function mesAtual() {
  const agora = new Date(Date.now() - 3 * 3600 * 1000);
  const ini = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), 1));
  const fim = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() + 1, 1));
  return [ini.toISOString().slice(0, 10), fim.toISOString().slice(0, 10)];
}

export default async function Financeiro() {
  const { supabase, perfil } = await exigirEquipe();
  const [ini, fim] = mesAtual();
  const [{ data: cobrancas }, { data: ativas }, { data: sinistros }] = await Promise.all([
    supabase
      .from('cobrancas')
      .select('*, proposta:propostas(id,codigo,inquilino_nome), imobiliaria:imobiliarias(razao_social)')
      .order('vencimento', { ascending: false })
      .limit(300),
    supabase.from('propostas').select('valor_total,taxa_base_pct,comissao_pct').eq('status', 'ativa'),
    supabase.from('sinistros').select('valor,etapa'),
  ]);
  const lista = cobrancas || [];
  const doMes = lista.filter((c) => c.vencimento >= ini && c.vencimento < fim);
  const soma = (arr, campo = 'valor') => arr.reduce((s, c) => s + Number(c[campo] || 0), 0);
  const recebido = doMes.filter((c) => c.status === 'paga');
  const aReceber = doMes.filter((c) => c.status === 'pendente');
  const vencidas = lista.filter((c) => c.status === 'vencida');
  const receitaRecorrente = (ativas || []).reduce(
    (s, p) => s + (Number(p.valor_total) * (Number(p.taxa_base_pct || 0) + Number(p.comissao_pct || 0))) / 100,
    0
  );
  const comissoesRecorrentes = (ativas || []).reduce((s, p) => s + (Number(p.valor_total) * Number(p.comissao_pct || 0)) / 100, 0);
  const sinPagos = (sinistros || []).filter((s) => s.etapa !== 'comunicado');

  return (
    <Shell tipo="equipe" quem={`${perfil.nome || perfil.email} · ${perfil.papel}`} ativo="/backoffice/financeiro">
      <div>
        <h1>Financeiro</h1>
        <p className="sub">Cobranças vindas do Asaas. Mês de referência: {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' })} (por vencimento).</p>
      </div>

      <div className="grid">
        <div className="card kpi"><span>Recebido no mês</span><b>{brl(soma(recebido))}</b><small>{recebido.length} cobrança(s) · líquido {brl(soma(recebido, 'valor_liquido'))}</small></div>
        <div className="card kpi"><span>A receber no mês</span><b>{brl(soma(aReceber))}</b><small>{aReceber.length} cobrança(s)</small></div>
        <div className="card kpi"><span>Taxas vencidas (inadimplência)</span><b>{brl(soma(vencidas))}</b><small>{vencidas.length} cobrança(s)</small></div>
        <div className="card kpi"><span>Receita recorrente mensal</span><b>{brl(receitaRecorrente)}</b><small>{(ativas || []).length} garantias ativas · comissões {brl(comissoesRecorrentes)}</small></div>
        <div className="card kpi"><span>Comissões do mês (split)</span><b>{brl(soma(recebido, 'comissao'))}</b><small>Já repassadas às imobiliárias</small></div>
        <div className="card kpi"><span>Sinistros em andamento</span><b>{brl(soma(sinPagos))}</b><small>{sinPagos.length} após pagamento ao proprietário</small></div>
      </div>

      <section className="card">
        <h2>Cobranças</h2>
        {lista.length === 0 ? (
          <p className="vazio">Nenhuma cobrança ainda. Elas aparecem aqui assim que o Asaas gerar a primeira.</p>
        ) : (
          <div className="tabela">
            <table>
              <thead><tr><th>Vencimento</th><th>Proposta</th><th>Inquilino</th><th>Imobiliária</th><th>Valor</th><th>Comissão</th><th>Situação</th><th></th></tr></thead>
              <tbody>
                {lista.map((c) => (
                  <tr key={c.id}>
                    <td>{dataBR(c.vencimento)}</td>
                    <td><Link href={`/backoffice/propostas/${c.proposta?.id}`}>{c.proposta?.codigo}</Link></td>
                    <td>{c.proposta?.inquilino_nome}</td>
                    <td>{c.imobiliaria?.razao_social}</td>
                    <td>{brl(c.valor)}</td>
                    <td>{brl(c.comissao)}</td>
                    <td><Badge valor={c.status} mapa={STATUS_COBRANCA} /></td>
                    <td>{c.link && <a href={c.link} target="_blank" rel="noopener noreferrer">Fatura</a>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Shell>
  );
}
