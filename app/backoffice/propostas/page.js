import Link from 'next/link';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirEquipe } from '@/lib/auth';
import { brl, dataBR, STATUS_PROPOSTA } from '@/lib/util';

export const dynamic = 'force-dynamic';

export default async function TodasPropostas({ searchParams }) {
  const { s = 'todas', q = '' } = await searchParams;
  const { supabase, perfil } = await exigirEquipe();
  let consulta = supabase
    .from('propostas')
    .select('id,codigo,inquilino_nome,inquilino_doc,valor_total,status,created_at,imobiliaria:imobiliarias(razao_social)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (s !== 'todas' && STATUS_PROPOSTA[s]) consulta = consulta.eq('status', s);
  const termo = String(q).replace(/[%,()]/g, '').trim();
  if (termo) consulta = consulta.or(`codigo.ilike.%${termo}%,inquilino_nome.ilike.%${termo}%,inquilino_doc.ilike.%${termo}%`);
  const { data } = await consulta;
  const lista = data || [];

  return (
    <Shell tipo="equipe" quem={`${perfil.nome || perfil.email} · ${perfil.papel}`} ativo="/backoffice/propostas">
      <h1>Todas as propostas</h1>
      <form className="card" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <label style={{ flex: '2 1 240px' }}>Buscar<input name="q" defaultValue={termo} placeholder="Código, nome ou CPF/CNPJ" /></label>
        <label style={{ flex: '1 1 200px' }}>
          Situação
          <select name="s" defaultValue={s}>
            <option value="todas">Todas</option>
            {Object.entries(STATUS_PROPOSTA).map(([k, [r]]) => <option key={k} value={k}>{r}</option>)}
          </select>
        </label>
        <button className="btn" style={{ flex: '0 0 auto' }}>Filtrar</button>
      </form>
      <section className="card">
        {lista.length === 0 ? <p className="vazio">Nenhuma proposta encontrada.</p> : (
          <div className="tabela">
            <table>
              <thead><tr><th>Proposta</th><th>Inquilino</th><th>Imobiliária</th><th>Valor</th><th>Data</th><th>Situação</th></tr></thead>
              <tbody>
                {lista.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/backoffice/propostas/${p.id}`}>{p.codigo}</Link></td>
                    <td>{p.inquilino_nome}</td>
                    <td>{p.imobiliaria?.razao_social}</td>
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
