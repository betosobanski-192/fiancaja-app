import Link from 'next/link';
import { notFound } from 'next/navigation';
import Shell from '@/components/Shell';
import Badge from '@/components/Badge';
import { exigirImobiliaria } from '@/lib/auth';
import { baseUrl } from '@/lib/url';
import { brl, dataBR, dataHoraBR, STATUS_PROPOSTA, ETAPAS_SINISTRO, STATUS_COBRANCA, taxaMensal, comissaoMensal } from '@/lib/util';
import LinkInquilino from '@/components/LinkInquilino';
import FormSinistro from './FormSinistro';

export const dynamic = 'force-dynamic';

export default async function DetalheProposta({ params, searchParams }) {
  const { id } = await params;
  const { nova } = await searchParams;
  const { supabase, perfil } = await exigirImobiliaria();
  const [{ data: p }, { data: sinistros }, { data: cobrancas }] = await Promise.all([
    supabase.from('propostas').select('*').eq('id', id).maybeSingle(),
    supabase.from('sinistros').select('*').eq('proposta_id', id).order('created_at', { ascending: false }),
    supabase.from('cobrancas').select('id,vencimento,valor,comissao,status').eq('proposta_id', id).order('vencimento'),
  ]);
  if (!p) notFound();
  const link = `${await baseUrl()}/p/${p.token}`;

  return (
    <Shell tipo="imobiliaria" quem={perfil.imobiliaria.razao_social} ativo="/imobiliaria/propostas">
      <div className="topo">
        <div>
          <h1>Proposta {p.codigo}</h1>
          <p className="sub">Enviada em {dataHoraBR(p.created_at)}</p>
        </div>
        <Badge valor={p.status} mapa={STATUS_PROPOSTA} />
      </div>

      {nova && p.status === 'em_analise' && (
        <p className="aviso info">Proposta enviada! A equipe FiançaJá vai analisar e você recebe a resposta aqui.</p>
      )}

      <div className="cols">
        <div className="lg" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <section className="card">
            <h2>Inquilino</h2>
            <div className="linha"><span>{p.tipo_pessoa === 'PF' ? 'Nome' : 'Razão social'}</span><span>{p.inquilino_nome}</span></div>
            <div className="linha"><span>{p.tipo_pessoa === 'PF' ? 'CPF' : 'CNPJ'}</span><span>{p.inquilino_doc}</span></div>
            <div className="linha"><span>E-mail</span><span>{p.inquilino_email || '—'}</span></div>
            <div className="linha"><span>Celular</span><span>{p.inquilino_celular || '—'}</span></div>
            <div className="linha"><span>Renda declarada</span><span>{brl(p.renda)}</span></div>
          </section>
          <section className="card">
            <h2>Imóvel</h2>
            <div className="linha"><span>Endereço</span><span>{p.endereco || '—'}{p.cidade ? ` · ${p.cidade}` : ''}</span></div>
            <div className="linha"><span>Finalidade</span><span>{p.finalidade} · {p.prazo_meses} meses</span></div>
            <div className="linha"><span>Proprietário</span><span>{p.proprietario_nome || '—'}</span></div>
            <div className="linha"><span>Aluguel + condomínio + IPTU</span><span>{brl(p.valor_total)}</span></div>
          </section>
          {(cobrancas || []).length > 0 && (
            <section className="card">
              <h2>Pagamentos do inquilino</h2>
              {cobrancas.map((c) => (
                <div key={c.id} className="linha">
                  <span>Venc. {dataBR(c.vencimento)} · {brl(c.valor)} · sua comissão {brl(c.comissao)}</span>
                  <Badge valor={c.status} mapa={STATUS_COBRANCA} />
                </div>
              ))}
            </section>
          )}
          {['ativa', 'aceita'].includes(p.status) && (
            <section className="card">
              <h2>Inadimplência</h2>
              {(sinistros || []).map((s) => (
                <div key={s.id} className="linha">
                  <span>{s.codigo} · {s.competencia} · {brl(s.valor)}</span>
                  <Badge valor={s.etapa} mapa={ETAPAS_SINISTRO} />
                </div>
              ))}
              <FormSinistro propostaId={p.id} />
            </section>
          )}
        </div>

        <aside className="sm" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <section className="card">
            <h2>Valores</h2>
            <div className="linha"><span>Taxa mensal do inquilino</span><span>{brl(taxaMensal(p))}</span></div>
            <div className="linha"><span>Sua comissão</span><span>{p.comissao_pct}% · {brl(comissaoMensal(p))}/mês</span></div>
          </section>
          {p.parecer && (
            <section className="card">
              <h2>Parecer da análise</h2>
              <p>{p.parecer}</p>
            </section>
          )}
          {p.status === 'aprovada' && (
            <section className="card">
              <h2>Próximo passo: inquilino</h2>
              <p className="sub" style={{ marginTop: 0 }}>
                Envie este link ao inquilino. Ele manda os documentos, a selfie e dá o aceite pelo celular.
              </p>
              <LinkInquilino link={link} celular={p.inquilino_celular} nome={p.inquilino_nome} />
            </section>
          )}
          {p.status === 'corresponsavel' && (
            <p className="aviso warn">A análise pediu um corresponsável. Fale com a equipe FiançaJá para incluir os dados dele.</p>
          )}
          {p.status === 'aceita' && (
            <p className="aviso info">O inquilino aceitou em {dataBR(p.aceite_em)}.{p.assinado_em ? ' Termo assinado.' : ''} A garantia é ativada assim que a primeira parcela for paga.</p>
          )}
          {p.status === 'ativa' && <p className="aviso ok">Garantia ativa desde {dataBR(p.ativada_em)}.</p>}
          <Link href="/imobiliaria/propostas">← Voltar</Link>
        </aside>
      </div>
    </Shell>
  );
}
