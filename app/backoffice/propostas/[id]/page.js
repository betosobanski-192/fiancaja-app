import Link from 'next/link';
import { notFound } from 'next/navigation';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import LinkInquilino from '@/components/LinkInquilino';
import { exigirEquipe } from '@/lib/auth';
import { baseUrl } from '@/lib/url';
import { brl, dataBR, dataHoraBR, STATUS_PROPOSTA, STATUS_COBRANCA, TIPOS_DOC, taxaMensal, comissaoMensal } from '@/lib/util';
import { aprovarProposta, pedirCorresponsavel, reprovarProposta, mudarStatusProposta, consultarCreditoProposta } from '../../actions';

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
  const [{ data: p }, { data: docs }, { data: cobrancas }] = await Promise.all([
    supabase.from('propostas').select('*, imobiliaria:imobiliarias(razao_social,cidade,telefone,email,asaas_wallet_id)').eq('id', id).maybeSingle(),
    supabase.from('documentos').select('*').eq('proposta_id', id),
    supabase.from('cobrancas').select('*').eq('proposta_id', id).order('vencimento'),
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
            {p.credito?.erro ? (
              <p className="aviso bad">Consulta de crédito: {p.credito.erro}</p>
            ) : p.credito ? (
              <div className="aviso info" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <b>Consulta de crédito ({p.credito.consulta}) · {dataHoraBR(p.credito_consultado_em)}</b>
                <span>Score: {p.credito.score ?? 'não identificado'}{p.credito.mensagem ? ` · ${p.credito.mensagem}` : ''}</span>
                <details>
                  <summary style={{ cursor: 'pointer' }}>Ver retorno completo</summary>
                  <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, maxHeight: 280, overflow: 'auto' }}>{JSON.stringify(p.credito.retorno, null, 2)}</pre>
                </details>
              </div>
            ) : (
              <p className="aviso warn">Crédito ainda não consultado.</p>
            )}
            <form action={consultarCreditoProposta}>
              <input type="hidden" name="id" value={p.id} />
              <button className="btn sec" style={{ width: '100%' }}>{p.credito ? 'Consultar crédito de novo' : 'Consultar crédito (score e restrições)'}</button>
            </form>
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

          <section className="card">
            <h2>Assinatura e cobranças</h2>
            <div className="linha"><span>Termo</span><span>{p.assinado_em ? `Assinado em ${dataHoraBR(p.assinado_em)}` : p.link_assinatura ? 'Enviado, aguardando assinatura' : 'Ainda não enviado'}</span></div>
            <div className="linha"><span>Split da comissão</span><span>{p.imobiliaria?.asaas_wallet_id ? 'Automático (carteira Asaas cadastrada)' : 'Sem carteira — repasse manual'}</span></div>
            {(cobrancas || []).length === 0 ? (
              <p className="sub" style={{ marginTop: 0 }}>Nenhuma cobrança gerada ainda.</p>
            ) : (
              <div className="tabela">
                <table>
                  <thead><tr><th>Vencimento</th><th>Valor</th><th>Comissão</th><th>Forma</th><th>Situação</th><th></th></tr></thead>
                  <tbody>
                    {cobrancas.map((c) => (
                      <tr key={c.id}>
                        <td>{dataBR(c.vencimento)}</td>
                        <td>{brl(c.valor)}</td>
                        <td>{brl(c.comissao)}</td>
                        <td>{c.forma || '—'}</td>
                        <td><Badge valor={c.status} mapa={STATUS_COBRANCA} /></td>
                        <td>{c.link && <a href={c.link} target="_blank" rel="noopener noreferrer">Fatura</a>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="sm" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {['em_analise', 'corresponsavel', 'aprovada', 'reprovada'].includes(p.status) && (
            <form action={aprovarProposta} className="card">
              <h2>Decisão</h2>
              <input type="hidden" name="id" value={p.id} />
              <label>
                Parecer (fica no histórico e é visto pela imobiliária)
                <textarea name="parecer" defaultValue={p.parecer || ''} />
              </label>
              <button type="submit" className="btn">Aprovar</button>
              <button type="submit" className="btn alerta" formAction={pedirCorresponsavel}>Pedir corresponsável</button>
              <button type="submit" className="btn perigo" formAction={reprovarProposta}>Reprovar</button>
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
              <p className="sub" style={{ marginTop: 0 }}>Inquilino aceitou em {dataHoraBR(p.aceite_em)}. Com o Asaas ligado, a ativação é automática quando a primeira parcela é paga. Use o botão só para pagamentos recebidos por fora.</p>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="status" value="ativa" />
              <button type="submit" className="btn">Pagamento confirmado — ativar</button>
            </form>
          )}

          {p.status === 'ativa' && (
            <form action={mudarStatusProposta} className="card">
              <h2>Garantia ativa</h2>
              <p className="sub" style={{ marginTop: 0 }}>Desde {dataHoraBR(p.ativada_em)}.</p>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="status" value="encerrada" />
              <button type="submit" className="btn sec">Encerrar (entrega de chaves)</button>
            </form>
          )}

          {!['ativa', 'encerrada', 'cancelada'].includes(p.status) && (
            <form action={mudarStatusProposta}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="status" value="cancelada" />
              <button type="submit" className="btn sec" style={{ width: '100%' }}>Cancelar proposta</button>
            </form>
          )}
          <Link href="/backoffice">← Voltar à fila</Link>
        </aside>
      </div>
    </Shell>
  );
}
