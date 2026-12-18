import { redirect } from 'next/navigation';
import { sessao, eEquipe } from '@/lib/auth';

export default async function Inicio() {
  const { perfil } = await sessao();
  if (eEquipe(perfil)) redirect('/backoffice');
  if (perfil?.imobiliaria?.status === 'ativa') redirect('/imobiliaria');
  redirect('/aguardando');
}
