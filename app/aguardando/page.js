import { redirect } from 'next/navigation';
import { sessao, eEquipe } from '@/lib/auth';
import Acesso from '@/components/Acesso';

export default async function Aguardando() {
  const { perfil } = await sessao();
  if (eEquipe(perfil)) redirect('/backoffice');
  if (perfil?.imobiliaria?.status === 'ativa') redirect('/imobiliaria');
  const bloqueada = perfil?.imobiliaria?.status === 'bloqueada';
  return (
    <Acesso titulo="Quase lá!" texto="Seu acesso está sendo preparado pela equipe FiançaJá.">
      <div style={{ maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ fontSize: 24 }}>{perfil?.imobiliaria?.razao_social || 'Sua conta'}</h2>
        {bloqueada ? (
          <p className="aviso bad">O acesso desta imobiliária está suspenso. Fale com contato@fiancaja.com.br.</p>
        ) : perfil?.imobiliaria ? (
          <p className="aviso warn">
            Cadastro em análise. Assim que nossa equipe aprovar, você poderá enviar propostas. Dúvidas:
            contato@fiancaja.com.br.
          </p>
        ) : (
          <p className="aviso warn">
            Sua conta ainda não está ligada a uma imobiliária. Fale com contato@fiancaja.com.br para liberarmos o
            acesso.
          </p>
        )}
        <form action="/sair" method="post">
          <button className="btn sec" style={{ width: '100%' }}>Sair</button>
        </form>
      </div>
    </Acesso>
  );
}
