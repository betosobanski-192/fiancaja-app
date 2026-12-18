'use client';
import { useActionState, useState } from 'react';
import { criarProposta } from '../../actions';
import { brl, numero } from '@/lib/util';

export default function FormProposta({ taxaBase }) {
  const [estado, acao, enviando] = useActionState(criarProposta, {});
  const [tipo, setTipo] = useState('PF');
  const [v, setV] = useState({ aluguel: '', condominio: '', iptu: '' });
  const [com, setCom] = useState(2);

  const total = (numero(v.aluguel) || 0) + (numero(v.condominio) || 0) + (numero(v.iptu) || 0);
  const comissaoV = (total * com) / 100;
  const parcela = (total * taxaBase) / 100 + comissaoV;
  const muda = (k) => (e) => setV({ ...v, [k]: e.target.value });

  return (
    <form action={acao} className="cols">
      <input type="hidden" name="tipo_pessoa" value={tipo} />
      <input type="hidden" name="comissao_pct" value={com} />
      <div className="lg" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <section className="card">
          <h2>1. Inquilino</h2>
          <div className="pills">
            {['PF', 'PJ'].map((t) => (
              <button type="button" key={t} className={`pill${tipo === t ? ' on' : ''}`} onClick={() => setTipo(t)}>
                {t === 'PF' ? 'Pessoa física' : 'Pessoa jurídica'}
              </button>
            ))}
          </div>
          <div className="campos">
            <label>{tipo === 'PF' ? 'CPF' : 'CNPJ'}<input name="inquilino_doc" inputMode="numeric" required /></label>
            <label>{tipo === 'PF' ? 'Nome completo' : 'Razão social'}<input name="inquilino_nome" required /></label>
            <label>E-mail<input name="inquilino_email" type="email" /></label>
            <label>Celular (WhatsApp)<input name="inquilino_celular" type="tel" placeholder="(44) 90000-0000" /></label>
            <label>{tipo === 'PF' ? 'Renda mensal' : 'Faturamento mensal'} (R$)<input name="renda" inputMode="decimal" required /></label>
            <label>{tipo === 'PF' ? 'Profissão' : 'Ramo de atividade'}<input name="profissao" /></label>
          </div>
        </section>

        <section className="card">
          <h2>2. Imóvel e valores</h2>
          <div className="campos">
            <label>CEP<input name="cep" inputMode="numeric" /></label>
            <label>Cidade<input name="cidade" /></label>
          </div>
          <label>Endereço<input name="endereco" placeholder="Rua, número, complemento" required /></label>
          <div className="campos">
            <label>Finalidade<select name="finalidade"><option>Residencial</option><option>Comercial</option></select></label>
            <label>Prazo do contrato<select name="prazo_meses" defaultValue="30"><option value="12">12 meses</option><option value="24">24 meses</option><option value="30">30 meses</option><option value="36">36 meses</option></select></label>
            <label>Proprietário<input name="proprietario_nome" /></label>
          </div>
          <div className="campos">
            <label>Aluguel (R$)<input name="aluguel" inputMode="decimal" value={v.aluguel} onChange={muda('aluguel')} required /></label>
            <label>Condomínio (R$)<input name="condominio" inputMode="decimal" value={v.condominio} onChange={muda('condominio')} /></label>
            <label>IPTU mensal (R$)<input name="iptu" inputMode="decimal" value={v.iptu} onChange={muda('iptu')} /></label>
          </div>
        </section>

        <section className="card">
          <h2>3. Sua comissão sobre a garantia</h2>
          <p className="sub" style={{ marginTop: 0 }}>Somada à taxa do inquilino. Comissão maior aumenta a parcela dele.</p>
          <div className="pills">
            {[0, 1, 2, 3].map((c) => (
              <button type="button" key={c} className={`pill${com === c ? ' on' : ''}`} onClick={() => setCom(c)}>
                {c}%
              </button>
            ))}
          </div>
        </section>
      </div>

      <aside className="card sm" style={{ position: 'sticky', top: 20 }}>
        <h2>Resumo</h2>
        <div className="linha"><span>Valor locatício</span><span>{brl(total)}</span></div>
        <div className="linha"><span>Taxa base</span><span>{String(taxaBase).replace('.', ',')}%</span></div>
        <div className="linha"><span>Sua comissão</span><span>{com}% · {brl(comissaoV)}/mês</span></div>
        <div className="sep" />
        <div className="linha" style={{ alignItems: 'baseline' }}>
          <span>Parcela do inquilino</span>
          <span style={{ fontFamily: 'var(--f-head)', fontSize: 24, fontWeight: 800 }}>{brl(parcela)}</span>
        </div>
        {estado?.erro && <p className="erro">{estado.erro}</p>}
        <button className="btn" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar para análise'}</button>
        <p className="sub" style={{ fontSize: 13 }}>Valor estimado. A taxa final é confirmada na análise.</p>
      </aside>
    </form>
  );
}
