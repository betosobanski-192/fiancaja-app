import Shell from '@/components/Shell';
import { exigirImobiliaria } from '@/lib/auth';
import FormProposta from './FormProposta';

export const dynamic = 'force-dynamic';

export default async function NovaProposta() {
  const { supabase, perfil } = await exigirImobiliaria();
  const { data: config } = await supabase.from('config').select('taxa_base_pct,taxa_adesao').single();
  return (
    <Shell tipo="imobiliaria" quem={perfil.imobiliaria.razao_social} ativo="/imobiliaria/propostas/nova">
      <div>
        <h1>Nova proposta de garantia</h1>
        <p className="sub">Preencha os dados. A equipe FiançaJá analisa e você acompanha tudo por aqui.</p>
      </div>
      <FormProposta taxaBase={Number(config?.taxa_base_pct || 10)} />
    </Shell>
  );
}
