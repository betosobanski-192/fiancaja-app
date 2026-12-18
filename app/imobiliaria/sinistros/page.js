import Link from 'next/link';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirImobiliaria } from '@/lib/auth';
import { brl, dataBR, ETAPAS_SINISTRO } from '@/lib/util';

export const dynamic = 'force-dynamic';

export default async function SinistrosImob() {
  const { supabase, perfil } = await exigirImobiliaria();
  const { data } = await supabase
    .from('sinistros')
    .select('*, proposta:propostas(id,codigo,inquilino_nome)')
    .order('created_at', { ascending: false });
  const lista = data || [];
  return (
    <Shell tipo="imobiliaria" quem={perfil.imobiliaria.razao_social} ativo="/imobiliaria/sinistros">
      <div>
        <h1>Inadimplência</h1>
        <p className="sub">Para comunicar um atraso, abra o contrato em “Propostas e contratos”.</p>
      </div>
      <section className="card">
        {lista.length === 0 ? (
          <p className="vazio">Nenhuma inadimplência comunicada.</p>
        ) : (
          <div className="tabela">
            <table>
              <thead><tr><th>Sinistro</th><th>Contrato</th><th>Inquilino</th><th>Competência</th><th>Valor</th><th>Comunicado em</th><th>Etapa</th></tr></thead>
              <tbody>
                {lista.map((s) => (
                  <tr key={s.id}>
                    <td>{s.codigo}</td>
                    <td><Link href={`/imobiliaria/propostas/${s.proposta?.id}`}>{s.proposta?.codigo}</Link></td>
                    <td>{s.proposta?.inquilino_nome}</td>
                    <td>{s.competencia}</td>
                    <td>{brl(s.valor)}</td>
                    <td>{dataBR(s.created_at)}</td>
                    <td><Badge valor={s.etapa} mapa={ETAPAS_SINISTRO} /></td>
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
