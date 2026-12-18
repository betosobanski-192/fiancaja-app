import Link from 'next/link';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirEquipe } from '@/lib/auth';
import { brl, dataBR, ETAPAS_SINISTRO, ORDEM_ETAPAS } from '@/lib/util';
import { avancarSinistro } from '../actions';

export const dynamic = 'force-dynamic';

export default async function Sinistros() {
  const { supabase, perfil } = await exigirEquipe();
  const { data } = await supabase
    .from('sinistros')
    .select('*, proposta:propostas(id,codigo,inquilino_nome,inquilino_celular), imobiliaria:imobiliarias(razao_social)')
    .order('created_at', { ascending: false });
  const lista = data || [];
  return (
    <Shell tipo="equipe" quem={`${perfil.nome || perfil.email} · ${perfil.papel}`} ativo="/backoffice/sinistros">
      <div>
        <h1>Sinistros e cobrança</h1>
        <p className="sub">Fluxo: Comunicado → Pago ao proprietário → Em cobrança → Acordo ou despejo → Encerrado.</p>
      </div>
      <section className="card">
        {lista.length === 0 ? <p className="vazio">Nenhum sinistro comunicado.</p> : (
          <div className="tabela">
            <table>
              <thead><tr><th>Sinistro</th><th>Contrato / inquilino</th><th>Imobiliária</th><th>Competência</th><th>Valor</th><th>Comunicado</th><th>Etapa</th><th></th></tr></thead>
              <tbody>
                {lista.map((s) => {
                  const prox = ORDEM_ETAPAS[ORDEM_ETAPAS.indexOf(s.etapa) + 1];
                  return (
                    <tr key={s.id}>
                      <td>{s.codigo}</td>
                      <td><Link href={`/backoffice/propostas/${s.proposta?.id}`}>{s.proposta?.codigo}</Link><br /><small style={{ color: 'var(--mut)' }}>{s.proposta?.inquilino_nome}</small></td>
                      <td>{s.imobiliaria?.razao_social}</td>
                      <td>{s.competencia}</td>
                      <td>{brl(s.valor)}</td>
                      <td>{dataBR(s.created_at)}</td>
                      <td><Badge valor={s.etapa} mapa={ETAPAS_SINISTRO} /></td>
                      <td>
                        {prox && (
                          <form action={avancarSinistro}>
                            <input type="hidden" name="id" value={s.id} />
                            <input type="hidden" name="etapa" value={s.etapa} />
                            <button className="btn sec" style={{ minHeight: 36, padding: '6px 12px' }}>→ {ETAPAS_SINISTRO[prox][0]}</button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Shell>
  );
}
