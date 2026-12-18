import Link from 'next/link';
import { notFound } from 'next/navigation';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import LinkInquilino from '@/components/LinkInquilino';
import { exigirEquipe } from '@/lib/auth';
import { baseUrl } from '@/lib/url';
import { brl, dataHoraBR, STATUS_PROPOSTA, TIPOS_DOC, taxaMensal, comissaoMensal } from '@/lib/util';
import { decidirProposta, mudarStatusProposta } from '../../actions';

export const dynamic = 'force-dynamic';

function Regra({ ok, texto }) {
  return (
    <div className={`aviso ${ok ? 'ok' : 'warn'}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
      <span>{texto}</span>
      <b>{ok ? 'OK' : 'Atenção'}</b>
    </div>
  );
}

export default async function AnaliseProposta({ params }) {
  const { id } = await params;
  const { supabase, perfil } = await exigirEquipe();
  const [{ data: p }, { data: docs }] = await Promise.all([
    supabase.from('propostas').select('*, imobiliaria:imobiliarias(razao_social,cidade,telefone,email)').eq('id', id).maybeSingle(),
    supabase.from('documentos').select('*').eq('proposta_id', id),
  ]);
  if (!p) notFound();

  const arquivos = await Promise.all(
    (docs || []).map(async (d) => {
      const { data } = await supabase.storage.from('documentos').createSignedUrl(d.caminho, 600);
      return { ...d, url: data?.signedUrl };
    })
  );
  const a = p.analise_auto || {};
  const link = `${await baseUrl()}/p/${p.token}`;

  return (
    <Shell tipo="equipe" quem={`${perfil.nome || perfil.email} · ${perfil.papel}`} ativo="/backoffice">
      <div className="topo">
        <div>
          <h1>{p.codigo} · {p.inquilino_nome}</h1>
          <p className="sub">{p.imobiliaria?.razao_social} · recebida em {dataHoraBR(p.created_at)}</p>
        </div>
        <Badge valor={p.status} mapa={STATUS_PROPOSTA} />
      </div>

      <div className="grid">
        <div className="card kpi"><span>Valor locatício</span><b>{brl(p.valor_total)}</b></div>
        <div className="card kpi"><span>Renda declarada</span><b>{brl(p.renda)}</b></div>
        <div className="card kpi"><span>Renda ÷ valor</span><b>{a.renda_multiplo ?? '—'}×</b></div>
        <div className="card kpi"><span>Taxa mensal</span><b>{brl(taxaMensal(p))}</b><small>{p.taxa_base_pct}% + {p.comissao_pct}% imobiliária</small></div>
      </div>

      <div className="cols">
        <div className="lg" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <section className="card">
            <h2>Regras automáticas</h2>
            <Regra ok={a.renda_ok} texto={`Renda ≥ ${a.regra_renda ?? '—'}× o valor locatício`} />
            <Regra ok={a.valor_ok} texto={`Valor locatício até ${brl(a.regra_valor)}`} />
            <p className="aviso info">Consulta a bureau de crédito (score, restrições) ainda não integrada: confira manualmente.</p>
          </section>

          <section className="card">
            <h2>Dados</h2>
            <div className="linha"><span>{p.tipo_pessoa === 'PF' ? 'CPF' : 'CNPJ'}</span><span>{p.inquilino_doc}</span></div>
            <div className="linha"><span>E-mail / celular</span><span>{p.inquilino_email || '—'} · {p.inquilino_celular || '—'}</span></div>
            <div className="linha"><span>Profissão / atividade</span><span>{p.profissao || '—'}</span></div>
            <div className="linha"><span>Imóvel</span><span>{p.endereco || '—'}{p.cidade ? ` · ${p.cidade}` : ''}</span></div>
            <div className="linha"><span>Finalidade / prazo</span><span>{p.finalidade} · {p.prazo_meses} meses</span></div>
            <div className="linha"><span>Aluguel · condomínio · IPTU</span><span>{brl(p.aluguel)} · {brl(p.condominio)} · {brl(p.iptu)}</span></div>
            <div className="linha"><span>Proprietário</span><span>{p.proprietario_nome || '—'}</span></div>
            <div className="linha"><span>Comissão imobiliária</span><span>{p.comissao_pct}% · {brl(comissaoMensal(p))}/mês</span></div>
          </section>

          <section className="card">
            <h2>Documentos do inquilino</h2>
            {arquivos.length === 0 ? (
              <p className="sub" style={{ marginTop: 0 }}>Nenhum documento enviado ainda.</p>
            ) : (
              arquivos.map((d) => (
                <div key={d.id} className="linha">
                  <span>{TIPOS_DOC[d.tipo] || d.tipo} · {dataHoraBR(d.created_at)}</span>
                  {d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer">Abrir</a> : <span>—</span>}
                </div>
              ))
            )}
          </section>
        </div>

        <aside className="sm" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {['em_analise', 'corresponsavel', 'aprovada', 'reprovada'].includes(p.status) && (
            <form action={decidirProposta} className="card">
              <h2>Decisão</h2>
              <input type="hidden" name="id" value={p.id} />
              <label>
                Parecer (fica no histórico e é visto pela imobiliária)
                <textarea name="parecer" defaultValue={p.parecer || ''} />
              </label>
              <button className="btn" name="decisao" value="aprovada">Aprovar</button>
              <button className="btn alerta" name="decisao" value="corresponsavel">Pedir corresponsável</button>
              <button className="btn perigo" name="decisao" value="reprovada">Reprovar</button>
              {p.analisado_em && <p className="sub" style={{ fontSize: 13 }}>Última decisão em {dataHoraBR(p.analisado_em)}</p>}
            </form>
          )}

          {p.status === 'aprovada' && (
            <section className="card">
              <h2>Link do inquilino</h2>
              <LinkInquilino link={link} celular={p.inquilino_celular} nome={p.inquilino_nome} />
            </section>
          )}

          {p.status === 'aceita' && (
            <form action={mudarStatusProposta} className="card">
              <h2>Ativar garantia</h2>
              <p className="sub" style={{ marginTop: 0 }}>Inquilino aceitou em {dataHoraBR(p.aceite_em)}. Ative depois de confirmar o pagamento da primeira parcela.</p>
              <input type="hidden" name="id" value={p.id} />
              <button className="btn" name="status" value="ativa">Pagamento confirmado — ativar</button>
            </form>
          )}

          {p.status === 'ativa' && (
            <form action={mudarStatusProposta} className="card">
              <h2>Garantia ativa</h2>
              <p className="sub" style={{ marginTop: 0 }}>Desde {dataHoraBR(p.ativada_em)}.</p>
              <input type="hidden" name="id" value={p.id} />
              <button className="btn sec" name="status" value="encerrada">Encerrar (entrega de chaves)</button>
            </form>
          )}

          {!['ativa', 'encerrada', 'cancelada'].includes(p.status) && (
            <form action={mudarStatusProposta}>
              <input type="hidden" name="id" value={p.id} />
              <button className="btn sec" name="status" value="cancelada" style={{ width: '100%' }}>Cancelar proposta</button>
            </form>
          )}
          <Link href="/backoffice">← Voltar à fila</Link>
        </aside>
      </div>
    </Shell>
  );
}
