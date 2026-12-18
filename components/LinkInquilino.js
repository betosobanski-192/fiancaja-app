'use client';
import { useState } from 'react';

export default function LinkInquilino({ link, celular, nome }) {
  const [copiado, setCopiado] = useState(false);
  const texto = `Olá${nome ? `, ${nome.split(' ')[0]}` : ''}! Sua garantia de aluguel FiançaJá foi aprovada. Envie seus documentos e finalize pelo link: ${link}`;
  const cel = String(celular || '').replace(/\D/g, '');
  const wa = `https://wa.me/${cel ? (cel.startsWith('55') ? cel : `55${cel}`) : ''}?text=${encodeURIComponent(texto)}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Link do inquilino" />
      <div className="btns">
        <a className="btn" href={wa} target="_blank" rel="noopener noreferrer">Enviar no WhatsApp</a>
        <button type="button" className="btn sec" onClick={copiar}>{copiado ? 'Copiado!' : 'Copiar link'}</button>
      </div>
    </div>
  );
}
