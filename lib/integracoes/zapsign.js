import 'server-only';

const base = () =>
  process.env.ZAPSIGN_AMBIENTE === 'producao' ? 'https://api.zapsign.com.br' : 'https://sandbox.api.zapsign.com.br';

export const zapsignAtivo = () => Boolean(process.env.ZAPSIGN_API_TOKEN);

async function chamar(caminho, { method = 'GET', body } = {}) {
  const r = await fetch(`${base()}${caminho}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.ZAPSIGN_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(dados?.detail || dados?.message || `ZapSign ${r.status}`);
  return dados;
}

export async function enviarParaAssinatura(p, pdfBase64) {
  const cel = String(p.celular || '').replace(/\D/g, '').replace(/^55/, '');
  const doc = await chamar('/api/v1/docs/', {
    method: 'POST',
    body: {
      name: `Termo de adesão FiançaJá ${p.codigo}`,
      base64_pdf: pdfBase64,
      external_id: p.id,
      lang: 'pt-br',
      brand_primary_color: '#0056FD',
      signers: [
        {
          name: p.nome,
          email: p.email || undefined,
          phone_country: cel ? '55' : undefined,
          phone_number: cel || undefined,
          auth_mode: 'assinaturaTela',
          send_automatic_email: Boolean(p.email),
          send_automatic_whatsapp: false,
          lock_name: true,
        },
      ],
    },
  });
  return { zapsign_doc_token: doc.token, link_assinatura: doc.signers?.[0]?.sign_url };
}

export async function documentoAssinado(token) {
  const d = await chamar(`/api/v1/docs/${encodeURIComponent(token)}/`);
  return d.status === 'signed';
}
