import 'server-only';

const BASES = {
  sandbox: 'https://api-sandbox.asaas.com/v3',
  producao: 'https://api.asaas.com/v3',
};

export const asaasAtivo = () => Boolean(process.env.ASAAS_API_KEY);

async function chamar(caminho, { method = 'GET', body } = {}) {
  const base = BASES[process.env.ASAAS_AMBIENTE === 'producao' ? 'producao' : 'sandbox'];
  const r = await fetch(`${base}${caminho}`, {
    method,
    headers: {
      access_token: process.env.ASAAS_API_KEY,
      'Content-Type': 'application/json',
      'User-Agent': 'fiancaja-app',
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = dados?.errors?.map((e) => e.description).join('; ') || `Asaas ${r.status}`;
    throw new Error(msg);
  }
  return dados;
}

const hojeMais = (dias) => {
  const d = new Date(Date.now() - 3 * 3600 * 1000); // horário de Brasília
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};

// Cria (se ainda não existir) o cliente, a assinatura mensal com split e a cobrança de adesão.
export async function prepararCobranca(p) {
  const saida = {};
  let cliente = p.asaas_customer_id;
  if (!cliente) {
    const c = await chamar('/customers', {
      method: 'POST',
      body: {
        name: p.nome,
        cpfCnpj: p.doc,
        email: p.email || undefined,
        mobilePhone: p.celular || undefined,
        postalCode: p.cep || undefined,
        externalReference: p.id,
      },
    });
    cliente = c.id;
    saida.asaas_customer_id = cliente;
  }

  if (!p.asaas_subscription_id) {
    const split =
      p.wallet && Number(p.comissao) > 0 ? [{ walletId: p.wallet, fixedValue: Number(p.comissao) }] : undefined;
    const s = await chamar('/subscriptions', {
      method: 'POST',
      body: {
        customer: cliente,
        billingType: 'UNDEFINED',
        value: Number(p.taxa_mensal),
        nextDueDate: hojeMais(3),
        cycle: 'MONTHLY',
        description: `Garantia locatícia FiançaJá ${p.codigo} — ${p.endereco || ''}`.slice(0, 500),
        externalReference: p.id,
        split,
      },
    });
    saida.asaas_subscription_id = s.id;
    const pags = await chamar(`/subscriptions/${s.id}/payments`);
    const primeira = (pags.data || []).sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))[0];
    if (primeira?.invoiceUrl) saida.link_pagamento = primeira.invoiceUrl;
  }

  if (!p.link_adesao && Number(p.taxa_adesao) > 0) {
    const a = await chamar('/payments', {
      method: 'POST',
      body: {
        customer: cliente,
        billingType: 'UNDEFINED',
        value: Number(p.taxa_adesao),
        dueDate: hojeMais(3),
        description: `Taxa de adesão FiançaJá ${p.codigo}`,
        externalReference: p.id,
      },
    });
    if (a.invoiceUrl) saida.link_adesao = a.invoiceUrl;
  }
  return saida;
}

export async function cancelarAssinatura(id) {
  if (!id) return;
  await chamar(`/subscriptions/${id}`, { method: 'DELETE' });
}
