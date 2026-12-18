import Link from 'next/link';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirImobiliaria } from '@/lib/auth';
import { brl, dataBR, STATUS_PROPOSTA } from '@/lib/util';

export const dynamic = 'force-dynamic';

const FILTROS = [
  ['todas', 'Todas', null],
  ['andamento', 'Em andamento', ['em_analise', 'aprovada', 'corresponsavel', 'aceita']],
  ['ativas', 'Garantias ativas', ['ativa']],
  ['encerradas', 'Encerradas / reprovadas', ['encerrada', 'cancelada', 'reprovada']],
];

export default async function Propostas({ searchParams }) {
  const { f = 'todas' } = await searchParams;
  const { supabase, perfil } = await exigirImobiliaria();
  const filtro = FILTROS.find((x) => x[0] === f) || FILTROS[0];
  let q = supabase
    .from('propostas')
    .select('id,codigo,inquilino_nome,endereco,valor_total,status,created_at')
    .order('created_at', { ascending: false });
  if (filtro[2]) q = q.in('status', filtro[2]);
  const { data } = await q;
  const lista = data || [];

  return (
    <Shell tipo="imobiliaria" quem={perfil.imobiliaria.razao_social} ativo="/imobiliaria/propostas">
      <div className="topo">
        <h1>Propostas e contratos</h1>
        <Link href="/imobiliaria/propostas/nova" className="btn">+ Nova proposta</Link>
      </div>
      <div className="pills">
        {FILTROS.map(([id, rotulo]) => (
          <Link key={id} href={`/imobiliaria/propostas?f=${id}`} className={`pill${id === filtro[0] ? ' on' : ''}`}>
            {rotulo}
          </Link>
        ))}
      </div>
      <section className="card">
        {lista.length === 0 ? (
          <p className="vazio">Nada por aqui.</p>
        ) : (
          <div className="tabela">
            <table>
              <thead><tr><th>Proposta</th><th>Inquilino</th><th>Imóvel</th><th>Valor</th><th>Data</th><th>Situação</th></tr></thead>
              <tbody>
                {lista.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/imobiliaria/propostas/${p.id}`}>{p.codigo}</Link></td>
                    <td>{p.inquilino_nome}</td>
                    <td style={{ color: 'var(--mut)' }}>{p.endereco || '—'}</td>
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
    </Shell>
  );
}
