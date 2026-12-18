'use client';
import { useActionState, useState } from 'react';
import { comunicarSinistro } from '../../actions';

export default function FormSinistro({ propostaId }) {
  const [aberto, setAberto] = useState(false);
  const [estado, acao, enviando] = useActionState(comunicarSinistro, {});

  if (estado?.ok) return <p className="aviso ok">{estado.ok}</p>;
  if (!aberto)
    return (
      <button type="button" className="btn perigo" onClick={() => setAberto(true)}>
        Comunicar inadimplência
      </button>
    );

  return (
    <form action={acao} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <input type="hidden" name="proposta_id" value={propostaId} />
      <div className="campos">
        <label>Competência em aberto<input name="competencia" placeholder="Ex.: Dezembro/2026" required /></label>
        <label>Vencimento<input name="vencimento" type="date" /></label>
        <label>Valor em aberto (R$)<input name="valor" inputMode="decimal" required /></label>
      </div>
      <label>Observação<textarea name="observacao" placeholder="Contatos feitos com o inquilino, acordos tentados etc." /></label>
      {estado?.erro && <p className="erro">{estado.erro}</p>}
      <div className="btns">
        <button className="btn" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar comunicação'}</button>
        <button type="button" className="btn sec" onClick={() => setAberto(false)}>Cancelar</button>
      </div>
    </form>
  );
}
