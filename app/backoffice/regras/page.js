import Shell from '@/components/Shell';
import { exigirEquipe } from '@/lib/auth';
import { dataHoraBR } from '@/lib/util';
import FormRegras from './FormRegras';

export const dynamic = 'force-dynamic';

export default async function Regras() {
  const { supabase, perfil } = await exigirEquipe();
  const { data: c } = await supabase.from('config').select('*').single();
  return (
    <Shell tipo="equipe" quem={`${perfil.nome || perfil.email} · ${perfil.papel}`} ativo="/backoffice/regras">
      <div>
        <h1>Regras e taxas</h1>
        <p className="sub">Última alteração: {dataHoraBR(c?.updated_at)}</p>
      </div>
      <FormRegras c={c || {}} podeEditar={perfil.papel === 'admin'} />
    </Shell>
  );
}
