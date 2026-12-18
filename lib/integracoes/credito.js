import 'server-only';

// Consulta de crédito via Direct Data (bureaus QUOD / Boa Vista em um só token).
// DIRECTD_CONSULTA_PF / DIRECTD_CONSULTA_PJ definem a consulta do catálogo (padrão: Score).
export const creditoAtivo = () => Boolean(process.env.DIRECTD_TOKEN);

function acharScore(obj, profundidade = 0) {
  if (!obj || typeof obj !== 'object' || profundidade > 6) return null;
  for (const [k, v] of Object.entries(obj)) {
    if (/score/i.test(k) && (typeof v === 'number' || (typeof v === 'string' && /^\d{1,4}$/.test(v.trim()))))
      return Number(v);
  }
  for (const v of Object.values(obj)) {
    const s = acharScore(v, profundidade + 1);
    if (s !== null) return s;
  }
  return null;
}

export async function consultarCredito({ doc, tipo }) {
  const pj = tipo === 'PJ';
  const consulta = (pj ? process.env.DIRECTD_CONSULTA_PJ : process.env.DIRECTD_CONSULTA_PF) || 'Score';
  const url = `https://apiv3.directd.com.br/api/${encodeURIComponent(consulta)}?${pj ? 'CNPJ' : 'CPF'}=${doc}`;
  const r = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.DIRECTD_TOKEN}` },
    cache: 'no-store',
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(dados?.metaDados?.mensagem || `Consulta de crédito ${r.status}`);
  return {
    consulta,
    score: acharScore(dados?.retorno ?? dados),
    resultado: dados?.metaDados?.resultado ?? null,
    mensagem: dados?.metaDados?.mensagem ?? null,
    retorno: dados?.retorno ?? dados,
  };
}
