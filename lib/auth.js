import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function sessao() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/entrar');
  const { data: perfil } = await supabase
    .from('perfis')
    .select('*, imobiliaria:imobiliarias(*)')
    .eq('id', user.id)
    .single();
  return { supabase, user, perfil };
}

export function eEquipe(perfil) {
  return perfil && (perfil.papel === 'admin' || perfil.papel === 'analista');
}

export async function exigirEquipe() {
  const s = await sessao();
  if (!eEquipe(s.perfil)) redirect('/');
  return s;
}

export async function exigirImobiliaria() {
  const s = await sessao();
  if (eEquipe(s.perfil)) redirect('/backoffice');
  if (!s.perfil?.imobiliaria || s.perfil.imobiliaria.status !== 'ativa') redirect('/aguardando');
  return s;
}
