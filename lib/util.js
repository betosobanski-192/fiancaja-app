export const brl = (n) =>
  Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const dataBR = (d) => {
  if (!d) return '—';
  const m = typeof d === 'string' && d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return new Date(d).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
};

export const dataHoraBR = (d) =>
  d
    ? new Date(d).toLocaleString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : '—';

// [rótulo, tom]
export const STATUS_PROPOSTA = {
  em_analise: ['Em análise', 'info'],
  aprovada: ['Aprovada — aguardando inquilino', 'ok'],
  corresponsavel: ['Pede corresponsável', 'warn'],
  reprovada: ['Reprovada', 'bad'],
  aceita: ['Aceita — aguardando pagamento', 'info'],
  ativa: ['Garantia ativa', 'ok'],
  encerrada: ['Encerrada', 'mute'],
  cancelada: ['Cancelada', 'mute'],
};

export const ETAPAS_SINISTRO = {
  comunicado: ['Comunicado', 'info'],
  pago_proprietario: ['Pago ao proprietário', 'ok'],
  em_cobranca: ['Em cobrança', 'warn'],
  acordo_despejo: ['Acordo ou despejo', 'bad'],
  encerrado: ['Encerrado', 'mute'],
};
export const ORDEM_ETAPAS = Object.keys(ETAPAS_SINISTRO);

export const STATUS_IMOB = {
  pendente: ['Pendente', 'warn'],
  ativa: ['Ativa', 'ok'],
  bloqueada: ['Bloqueada', 'bad'],
};

export const TIPOS_DOC = {
  doc_frente: 'RG ou CNH — frente',
  doc_verso: 'RG ou CNH — verso',
  renda: 'Comprovante de renda',
  selfie: 'Selfie de validação',
};

export const taxaMensal = (p) =>
  (Number(p.valor_total) * (Number(p.taxa_base_pct || 0) + Number(p.comissao_pct || 0))) / 100;

export const comissaoMensal = (p) => (Number(p.valor_total) * Number(p.comissao_pct || 0)) / 100;

export const numero = (v) => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim().replace(/\s/g, '');
  if (!s) return null;
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
  return Number.isFinite(n) ? n : null;
};

export const soDigitos = (v) => String(v || '').replace(/\D/g, '');

export const STATUS_COBRANCA = {
  pendente: ['Aguardando pagamento', 'info'],
  paga: ['Paga', 'ok'],
  vencida: ['Vencida', 'bad'],
  estornada: ['Estornada', 'mute'],
  cancelada: ['Cancelada', 'mute'],
};
