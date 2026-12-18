import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirEquipe } from '@/lib/auth';
import { dataBR, STATUS_IMOB } from '@/lib/util';
import { statusImobiliaria, salvarWallet } from '../actions';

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
              <thead><tr><th>Imobiliária</th><th>CNPJ / CRECI</th><th>Contato</th><th>Cidade</th><th>Desde</th><th>Carteira Asaas (split)</th><th>Situação</th><th></th></tr></thead>
              <tbody>
                {lista.map((i) => (
                  <tr key={i.id}>
                    <td style={{ fontWeight: 600 }}>{i.razao_social}</td>
                    <td>{i.cnpj}<br /><small style={{ color: 'var(--mut)' }}>{i.creci || '—'}</small></td>
                    <td>{i.responsavel || '—'}<br /><small style={{ color: 'var(--mut)' }}>{i.email} · {i.telefone || ''}</small></td>
                    <td>{i.cidade}{i.uf ? `/${i.uf}` : ''}</td>
                    <td>{dataBR(i.created_at)}</td>
                    <td>
                      <form action={salvarWallet} style={{ display: 'flex', gap: 6, minWidth: 220 }}>
                        <input type="hidden" name="id" value={i.id} />
                        <input name="wallet" defaultValue={i.asaas_wallet_id || ''} placeholder="walletId" aria-label="walletId Asaas" style={{ padding: '6px 10px', fontSize: 14 }} />
                        <button className="btn sec" style={{ minHeight: 36, padding: '6px 10px' }}>Salvar</button>
                      </form>
                    </td>
                    <td><Badge valor={i.status} mapa={STATUS_IMOB} /></td>
                    <td>
                      <form action={statusImobiliaria}>
                        <input type="hidden" name="id" value={i.id} />
                        <input type="hidden" name="status" value={i.status === 'ativa' ? 'bloqueada' : 'ativa'} />
                        {i.status === 'ativa' ? (
                          <button type="submit" className="btn perigo" style={{ minHeight: 36, padding: '6px 12px' }}>Bloquear</button>
                        ) : (
                          <button type="submit" className="btn" style={{ minHeight: 36, padding: '6px 12px' }}>Aprovar</button>
                        )}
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
