'use client';
import { useActionState } from 'react';
import { salvarRegras } from '../actions';

export default function FormRegras({ c, podeEditar }) {
  const [estado, acao, salvando] = useActionState(salvarRegras, {});
  return (
    <form action={acao} className="cols">
      <section className="card lg">
        <h2>Taxas</h2>
        <div className="campos">
          <label>Taxa base mensal (% do valor locatício)<input name="taxa_base_pct" inputMode="decimal" defaultValue={c.taxa_base_pct} disabled={!podeEditar} /></label>
          <label>Taxa de adesão (R$, cobrança única)<input name="taxa_adesao" inputMode="decimal" defaultValue={c.taxa_adesao} disabled={!podeEditar} /></label>
          <label>Cobertura máxima (× o aluguel)<input name="cobertura_multiplo" inputMode="numeric" defaultValue={c.cobertura_multiplo} disabled={!podeEditar} /></label>
        </div>
        <h2>Análise híbrida</h2>
        <div className="campos">
          <label>Renda mínima (× o valor locatício)<input name="renda_min_multiplo" inputMode="decimal" defaultValue={c.renda_min_multiplo} disabled={!podeEditar} /></label>
          <label>Valor locatício máximo sem revisão (R$)<input name="valor_max_auto" inputMode="decimal" defaultValue={c.valor_max_auto} disabled={!podeEditar} /></label>
        </div>
        <label style={{ flexDirection: 'row', alignItems: 'center', gap: 10, fontSize: 15 }}>
          <input type="checkbox" name="aprovacao_automatica" defaultChecked={c.aprovacao_automatica} disabled={!podeEditar} style={{ width: 20, height: 20 }} />
          Aprovar automaticamente propostas que passam em todas as regras
        </label>
        {estado?.erro && <p className="erro">{estado.erro}</p>}
        {estado?.ok && <p className="aviso ok">{estado.ok}</p>}
        {podeEditar ? (
          <button className="btn" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar regras'}</button>
        ) : (
          <p className="sub">Somente administradores alteram as regras.</p>
        )}
      </section>
      <aside className="card sm">
        <h2>Como funciona</h2>
        <p className="sub" style={{ marginTop: 0 }}>
          Toda proposta passa pelas regras. Com a aprovação automática ligada, as que passam em tudo são aprovadas na hora;
          as demais vão para a fila da equipe. Com ela desligada, tudo vai para a fila e as regras aparecem como apoio.
        </p>
        <p className="aviso warn">
          Enquanto não houver consulta a bureau de crédito, a aprovação automática se baseia só na renda declarada. Recomendo
          mantê-la desligada até integrar o bureau.
        </p>
      </aside>
    </form>
  );
}
