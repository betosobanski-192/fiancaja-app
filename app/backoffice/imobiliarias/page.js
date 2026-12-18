import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirEquipe } from '@/lib/auth';
import { dataBR, STATUS_IMOB } from '@/lib/util';
import { statusImobiliaria } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Imobiliarias() {
  const { supabase, perfil } = await exigirEquipe();
  const { data } = await supabase.from('imobiliarias').select('*').order('created_at', { ascending: false });
  const lista = data || [];
  return (
    <Shell tipo="equipe" quem={`${perfil.nome || perfil.email} · ${perfil.papel}`} ativo="/backoffice/imobiliarias">
      <div>
        <h1>Imobiliárias</h1>
        <p className="sub">Aprove os cadastros novos para liberar o envio de propostas.</p>
      </div>
      <section className="card">
        {lista.length === 0 ? <p className="vazio">Nenhuma imobiliária cadastrada ainda.</p> : (
          <div className="tabela">
            <table>
              <thead><tr><th>Imobiliária</th><th>CNPJ / CRECI</th><th>Contato</th><th>Cidade</th><th>Desde</th><th>Situação</th><th></th></tr></thead>
              <tbody>
                {lista.map((i) => (
                  <tr key={i.id}>
                    <td style={{ fontWeight: 600 }}>{i.razao_social}</td>
                    <td>{i.cnpj}<br /><small style={{ color: 'var(--mut)' }}>{i.creci || '—'}</small></td>
                    <td>{i.responsavel || '—'}<br /><small style={{ color: 'var(--mut)' }}>{i.email} · {i.telefone || ''}</small></td>
                    <td>{i.cidade}{i.uf ? `/${i.uf}` : ''}</td>
                    <td>{dataBR(i.created_at)}</td>
                    <td><Badge valor={i.status} mapa={STATUS_IMOB} /></td>
                    <td>
                      <form action={statusImobiliaria} style={{ display: 'flex', gap: 6 }}>
                        <input type="hidden" name="id" value={i.id} />
                        {i.status !== 'ativa' && <button className="btn" name="status" value="ativa" style={{ minHeight: 36, padding: '6px 12px' }}>Aprovar</button>}
                        {i.status === 'ativa' && <button className="btn perigo" name="status" value="bloqueada" style={{ minHeight: 36, padding: '6px 12px' }}>Bloquear</button>}
                      </form>
                    </td>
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
