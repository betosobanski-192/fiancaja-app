import Link from 'next/link';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirImobiliaria } from '@/lib/auth';
import { brl, dataBR, STATUS_PROPOSTA, comissaoMensal } from '@/lib/util';

export const dynamic = 'force-dynamic';

export default async function PainelImobiliaria() {
  const { supabase, perfil } = await exigirImobiliaria();
  const imob = perfil.imobiliaria;
  const [{ data: propostas }, { data: sinistros }] = await Promise.all([
    supabase
      .from('propostas')
      .select('id,codigo,inquilino_nome,endereco,valor_total,comissao_pct,status,created_at')
      .order('created_at', { ascending: false }),
    supabase.from('sinistros').select('id,etapa'),
  ]);
  const lista = propostas || [];
  const desde = new Date();
  desde.setDate(1);
  const doMes = lista.filter((p) => new Date(p.created_at) >= desde);
  const ativas = lista.filter((p) => p.status === 'ativa');
  const comissao = ativas.reduce((s, p) => s + comissaoMensal(p), 0);
  const garantido = ativas.reduce((s, p) => s + Number(p.valor_total), 0);
  const abertos = (sinistros || []).filter((s) => s.etapa !== 'encerrado').length;
  const pend = {
    analise: lista.filter((p) => p.status === 'em_analise').length,
    inquilino: lista.filter((p) => p.status === 'aprovada').length,
    corresp: lista.filter((p) => p.status === 'corresponsavel').length,
  };

  return (
    <Shell tipo="imobiliaria" quem={imob.razao_social} ativo="/imobiliaria">
      <div className="topo">
        <div>
          <h1>Olá{perfil.nome ? `, ${perfil.nome.split(' ')[0]}` : ''}</h1>
          <p className="sub">{imob.razao_social}</p>
        </div>
        <Link href="/imobiliaria/propostas/nova" className="btn">+ Nova proposta</Link>
      </div>

      <div className="grid">
        <div className="card kpi"><span>Propostas no mês</span><b>{doMes.length}</b><small>{pend.analise} em análise</small></div>
        <div className="card kpi"><span>Garantias ativas</span><b>{ativas.length}</b><small>{brl(garantido)}/mês garantidos</small></div>
        <div className="card kpi"><span>Sua comissão mensal</span><b>{brl(comissao)}</b><small>Sobre as garantias ativas</small></div>
        <div className="card kpi"><span>Inadimplências abertas</span><b>{abertos}</b><small><Link href="/imobiliaria/sinistros">Ver detalhes</Link></small></div>
      </div>

      <div className="cols">
        <section className="card lg">
          <div className="topo"><h2>Propostas recentes</h2><Link href="/imobiliaria/propostas">Ver todas</Link></div>
          {lista.length === 0 ? (
            <p className="vazio">Nenhuma proposta ainda. Comece em “Nova proposta”.</p>
          ) : (
            <div className="tabela">
              <table>
                <thead><tr><th>Proposta</th><th>Inquilino</th><th>Valor</th><th>Data</th><th>Situação</th></tr></thead>
                <tbody>
                  {lista.slice(0, 8).map((p) => (
                    <tr key={p.id}>
                      <td><Link href={`/imobiliaria/propostas/${p.id}`}>{p.codigo}</Link></td>
                      <td>{p.inquilino_nome}</td>
                      <td>{brl(p.valor_total)}</td>
                      <td>{dataBR(p.created_at)}</td>
                      <td><Badge valor={p.status} mapa={STATUS_PROPOSTA} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="card sm">
          <h2>Precisa da sua atenção</h2>
          {pend.inquilino > 0 && <p className="aviso info">{pend.inquilino} proposta(s) aprovada(s) aguardando o inquilino enviar documentos e aceitar.</p>}
          {pend.corresp > 0 && <p className="aviso warn">{pend.corresp} proposta(s) pedem corresponsável.</p>}
          {abertos > 0 && <p className="aviso bad">{abertos} inadimplência(s) em acompanhamento.</p>}
          {pend.inquilino + pend.corresp + abertos === 0 && <p className="sub">Tudo em dia por aqui.</p>}
        </section>
      </div>
    </Shell>
  );
}
