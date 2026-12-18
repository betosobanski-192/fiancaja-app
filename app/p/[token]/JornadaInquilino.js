'use client';
import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { brl, dataHoraBR } from '@/lib/util';

const DOCS = [
  ['doc_frente', 'RG ou CNH — frente', 'Foto nítida do documento', true, 'environment'],
  ['doc_verso', 'RG ou CNH — verso', 'Foto nítida do documento', true, 'environment'],
  ['renda', 'Comprovante de renda', 'Opcional · holerite, extrato ou IR (foto ou PDF)', false, null],
  ['selfie', 'Selfie de validação', 'Foto do seu rosto, de frente e sem óculos', true, 'user'],
];

const PASSOS = ['Proposta', 'Documentos', 'Aceite', 'Pronto'];

export default function JornadaInquilino({ token }) {
  const [p, setP] = useState(null);
  const [erro, setErro] = useState('');
  const [passo, setPasso] = useState(0);
  const [enviando, setEnviando] = useState('');
  const [aceite, setAceite] = useState(false);
  const [carregado, setCarregado] = useState(false);
  const [links, setLinks] = useState({});

  const carregar = useCallback(async () => {
    const { data, error } = await createClient().rpc('proposta_por_token', { t: token });
    setCarregado(true);
    if (error || !data) {
      setP(null);
      return null;
    }
    setP(data);
    return data;
  }, [token]);

  useEffect(() => {
    carregar().then((d) => {
      if (d && ['aceita', 'ativa'].includes(d.status)) {
        setPasso(3);
        if (d.status === 'aceita' && !d.link_pagamento) finalizar();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregar]);

  async function enviar(tipo, arquivo) {
    if (!arquivo) return;
    if (arquivo.size > 10 * 1024 * 1024) return setErro('Arquivo muito grande (máximo 10 MB).');
    setErro('');
    setEnviando(tipo);
    const supabase = createClient();
    const ext = (arquivo.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const caminho = `${token}/${tipo}-${Date.now()}.${ext}`;
    const up = await supabase.storage.from('documentos').upload(caminho, arquivo, { contentType: arquivo.type || undefined });
    if (up.error) {
      setEnviando('');
      return setErro('Não foi possível enviar o arquivo. Tente uma foto em JPG ou PNG.');
    }
    const reg = await supabase.rpc('registrar_documento', { t: token, tp: tipo, cam: caminho });
    setEnviando('');
    if (reg.error) return setErro('Não foi possível registrar o arquivo. Tente de novo.');
    await carregar();
  }

  async function aceitar() {
    setErro('');
    setEnviando('aceite');
    const { error } = await createClient().rpc('aceitar_proposta', { t: token });
    setEnviando('');
    if (error) return setErro(error.message || 'Não foi possível registrar o aceite.');
    setPasso(3);
    await finalizar();
  }

  async function finalizar() {
    setEnviando('finalizar');
    try {
      const r = await fetch('/api/inquilino/finalizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (r.ok) setLinks(await r.json());
    } catch {
      // segue com os links já gravados
    }
    setEnviando('');
    await carregar();
  }

  const enviados = p?.documentos || [];
  const docsOk = ['doc_frente', 'doc_verso', 'selfie'].every((d) => enviados.includes(d));
  const disponivel = p && ['aprovada', 'corresponsavel'].includes(p.status);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header style={{ background: 'var(--navy)', padding: '16px 20px', display: 'flex', justifyContent: 'center' }}>
        <img src="/logo-claro.png" alt="FiançaJá" width="150" height="26" style={{ height: 26, width: 'auto' }} />
      </header>
      <main style={{ maxWidth: 560, margin: '0 auto', padding: '24px 16px 48px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {!carregado ? (
          <p className="vazio">Carregando sua proposta…</p>
        ) : !p ? (
          <section className="card">
            <h1 style={{ fontSize: 24 }}>Link inválido</h1>
            <p className="sub">Não encontramos esta proposta. Confira o link com a sua imobiliária.</p>
          </section>
        ) : (
          <>
            <div style={{ display: 'flex', gap: 6 }} aria-label="Etapas">
              {PASSOS.map((n, i) => (
                <div key={n} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ height: 6, borderRadius: 999, background: i <= passo ? 'var(--blue)' : 'var(--line)' }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: i <= passo ? 'var(--ink)' : 'var(--mut)' }}>{n}</span>
                </div>
              ))}
            </div>

            {passo === 0 && (
              <section className="card">
                {disponivel ? (
                  <span className="badge badge-ok" style={{ alignSelf: 'flex-start' }}>Garantia aprovada</span>
                ) : (
                  <span className="badge badge-warn" style={{ alignSelf: 'flex-start' }}>Proposta indisponível para aceite</span>
                )}
                <h1 style={{ fontSize: 24 }}>Olá, {String(p.inquilino_nome).split(' ')[0]}!</h1>
                <p className="sub" style={{ marginTop: 0 }}>
                  A {p.imobiliaria} enviou sua proposta de garantia FiançaJá ({p.codigo}). Confira os dados antes de seguir.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16, borderRadius: 14, background: 'var(--bg)' }}>
                  <div className="linha"><span>Imóvel</span><span>{p.endereco || '—'}{p.cidade ? `, ${p.cidade}` : ''}</span></div>
                  <div className="linha"><span>Valor locatício</span><span>{brl(p.valor_total)}/mês</span></div>
                  {Number(p.taxa_adesao) > 0 && <div className="linha"><span>Taxa de adesão</span><span>{brl(p.taxa_adesao)}</span></div>}
                  <div className="linha" style={{ alignItems: 'baseline' }}>
                    <span>Taxa mensal da garantia</span>
                    <span style={{ fontFamily: 'var(--f-head)', fontSize: 22, fontWeight: 800 }}>{brl(p.taxa_mensal)}</span>
                  </div>
                </div>
                {p.status === 'corresponsavel' && (
                  <p className="aviso warn">A análise pediu um corresponsável. Fale com a sua imobiliária antes de seguir.</p>
                )}
                {disponivel && p.status === 'aprovada' && (
                  <button className="btn" onClick={() => setPasso(1)}>Continuar</button>
                )}
              </section>
            )}

            {passo === 1 && (
              <section className="card">
                <h1 style={{ fontSize: 22 }}>Documentos e selfie</h1>
                <p className="sub" style={{ marginTop: 0 }}>Tire fotos nítidas. Seus dados ficam protegidos e só a equipe FiançaJá tem acesso.</p>
                {DOCS.map(([tipo, nome, desc, obrig, captura]) => {
                  const ok = enviados.includes(tipo);
                  return (
                    <label
                      key={tipo}
                      style={{
                        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 16,
                        borderRadius: 14, cursor: 'pointer', border: `1px dashed ${ok ? '#16a34a' : '#98a2b3'}`,
                        background: ok ? '#f0fdf4' : '#fff',
                      }}
                    >
                      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 15 }}>{nome}{obrig ? '' : ' (opcional)'}</span>
                        <span style={{ fontWeight: 400, color: 'var(--mut)' }}>{desc}</span>
                      </span>
                      <span style={{ color: ok ? 'var(--ok)' : 'var(--blue)', whiteSpace: 'nowrap' }}>
                        {enviando === tipo ? 'Enviando…' : ok ? 'Enviado ✓' : 'Enviar'}
                      </span>
                      <input
                        type="file"
                        accept={tipo === 'renda' ? 'image/*,application/pdf' : 'image/*'}
                        {...(captura ? { capture: captura } : {})}
                        style={{ display: 'none' }}
                        disabled={!!enviando}
                        onChange={(e) => enviar(tipo, e.target.files?.[0])}
                      />
                    </label>
                  );
                })}
                {erro && <p className="erro">{erro}</p>}
                <button className="btn" disabled={!docsOk || !!enviando} onClick={() => setPasso(2)}>
                  {docsOk ? 'Continuar' : 'Envie os documentos obrigatórios'}
                </button>
              </section>
            )}

            {passo === 2 && (
              <section className="card">
                <h1 style={{ fontSize: 22 }}>Termo de adesão</h1>
                <div style={{ maxHeight: 240, overflowY: 'auto', padding: 16, borderRadius: 12, background: 'var(--bg)', fontSize: 14, color: 'var(--txt)' }}>
                  <p style={{ fontWeight: 700, marginBottom: 8 }}>TERMO DE ADESÃO À GARANTIA LOCATÍCIA FIANÇAJÁ</p>
                  <p>
                    Ao aceitar, você contrata a FiançaJá como garantidora do contrato de locação do imóvel indicado, mediante o
                    pagamento da taxa mensal informada, com cobertura de até {p.cobertura_multiplo} vezes o valor do aluguel
                    nos termos do contrato. Em caso de inadimplência, a FiançaJá poderá pagar ao proprietário os valores
                    cobertos e cobrá-los de você. Seus dados e documentos são tratados conforme a Lei Geral de Proteção de
                    Dados (LGPD), apenas para análise, contratação e gestão desta garantia.
                  </p>
                  <p style={{ marginTop: 8, color: 'var(--mut)' }}>Versão completa do termo enviada por e-mail junto com o certificado.</p>
                </div>
                <label style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, fontWeight: 400, fontSize: 14 }}>
                  <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} style={{ width: 20, height: 20, flex: 'none', marginTop: 2 }} />
                  Li e aceito o termo de adesão e autorizo o tratamento dos meus dados para esta garantia.
                </label>
                {erro && <p className="erro">{erro}</p>}
                <button className="btn" disabled={!aceite || !!enviando} onClick={aceitar}>
                  {enviando === 'aceite' ? 'Registrando…' : 'Aceitar e concluir'}
                </button>
                <button className="btn sec" onClick={() => setPasso(1)}>Voltar</button>
              </section>
            )}

            {passo === 3 && (
              <section className="card" style={{ alignItems: 'center', textAlign: 'center', padding: '32px 22px' }}>
                <img src="/escudo.png" alt="" width="80" height="80" />
                <h1 style={{ fontSize: 24 }}>{p.status === 'ativa' ? 'Garantia ativa!' : 'Aceite registrado!'}</h1>
                <p className="sub" style={{ marginTop: 0 }}>
                  {p.status === 'ativa'
                    ? 'Sua garantia está ativa. A imobiliária já pode seguir com o contrato de locação.'
                    : `Recebemos seu aceite${p.aceite_em ? ` em ${dataHoraBR(p.aceite_em)}` : ''}. Falta pouco: assine o termo e pague a primeira parcela para ativar a garantia.`}
                </p>
                {p.status === 'aceita' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>
                    {enviando === 'finalizar' && <p className="sub">Preparando assinatura e pagamento…</p>}
                    {(links.link_assinatura || p.link_assinatura) && !p.assinado_em && (
                      <a className="btn" href={links.link_assinatura || p.link_assinatura} target="_blank" rel="noopener noreferrer">1. Assinar o termo</a>
                    )}
                    {p.assinado_em && <p className="aviso ok">Termo assinado ✓</p>}
                    {(links.link_adesao || p.link_adesao) && (
                      <a className="btn sec" href={links.link_adesao || p.link_adesao} target="_blank" rel="noopener noreferrer">Pagar taxa de adesão</a>
                    )}
                    {(links.link_pagamento || p.link_pagamento) ? (
                      <a className="btn" href={links.link_pagamento || p.link_pagamento} target="_blank" rel="noopener noreferrer">
                        {(links.link_assinatura || p.link_assinatura) ? '2. ' : ''}Pagar primeira parcela ({brl(p.taxa_mensal)})
                      </a>
                    ) : (
                      enviando !== 'finalizar' && <p className="aviso info">A equipe FiançaJá vai enviar o link de pagamento para você.</p>
                    )}
                    <p className="sub" style={{ fontSize: 13 }}>Pagamento por PIX, boleto ou cartão. A garantia é ativada automaticamente após a confirmação.</p>
                  </div>
                )}
              </section>
            )}
          </>
        )}
        <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--mut)' }}>Dúvidas? contato@fiancaja.com.br</p>
      </main>
    </div>
  );
}
