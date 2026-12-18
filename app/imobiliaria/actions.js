'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { exigirImobiliaria } from '@/lib/auth';
import { numero, soDigitos } from '@/lib/util';

export async function criarProposta(_estado, f) {
  const { supabase } = await exigirImobiliaria();
  const aluguel = numero(f.get('aluguel'));
  if (!aluguel || aluguel <= 0) return { erro: 'Informe o valor do aluguel.' };
  const doc = soDigitos(f.get('inquilino_doc'));
  const tipo = f.get('tipo_pessoa') === 'PJ' ? 'PJ' : 'PF';
  if ((tipo === 'PF' && doc.length !== 11) || (tipo === 'PJ' && doc.length !== 14))
    return { erro: tipo === 'PF' ? 'CPF inválido (11 números).' : 'CNPJ inválido (14 números).' };

  const dados = {
    tipo_pessoa: tipo,
    inquilino_nome: String(f.get('inquilino_nome') || '').trim(),
    inquilino_doc: doc,
    inquilino_email: String(f.get('inquilino_email') || '').trim() || null,
    inquilino_celular: soDigitos(f.get('inquilino_celular')) || null,
    renda: numero(f.get('renda')),
    profissao: String(f.get('profissao') || '').trim() || null,
    cep: soDigitos(f.get('cep')) || null,
    endereco: String(f.get('endereco') || '').trim() || null,
    cidade: String(f.get('cidade') || '').trim() || null,
    finalidade: f.get('finalidade') === 'Comercial' ? 'Comercial' : 'Residencial',
    prazo_meses: Number(f.get('prazo_meses')) || 30,
    proprietario_nome: String(f.get('proprietario_nome') || '').trim() || null,
    aluguel,
    condominio: numero(f.get('condominio')) || 0,
    iptu: numero(f.get('iptu')) || 0,
    comissao_pct: Math.min(3, Math.max(0, Number(f.get('comissao_pct')) || 0)),
  };
  if (!dados.inquilino_nome) return { erro: 'Informe o nome do inquilino.' };

  const { data, error } = await supabase.from('propostas').insert(dados).select('id').single();
  if (error) return { erro: 'Não foi possível enviar a proposta. Tente de novo.' };
  revalidatePath('/imobiliaria');
  redirect(`/imobiliaria/propostas/${data.id}?nova=1`);
}

export async function comunicarSinistro(_estado, f) {
  const { supabase } = await exigirImobiliaria();
  const valor = numero(f.get('valor'));
  const proposta_id = String(f.get('proposta_id'));
  if (!valor || valor <= 0) return { erro: 'Informe o valor em aberto.' };
  const { error } = await supabase.from('sinistros').insert({
    proposta_id,
    competencia: String(f.get('competencia') || '').trim(),
    vencimento: f.get('vencimento') || null,
    valor,
    observacao: String(f.get('observacao') || '').trim() || null,
  });
  if (error) return { erro: 'Não foi possível registrar. Tente de novo.' };
  revalidatePath(`/imobiliaria/propostas/${proposta_id}`);
  revalidatePath('/imobiliaria/sinistros');
  return { ok: 'Inadimplência comunicada. A equipe FiançaJá já foi avisada.' };
}
