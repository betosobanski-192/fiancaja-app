'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import Acesso from '@/components/Acesso';

export default function NovaSenha() {
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState(false);

  async function salvar(e) {
    e.preventDefault();
    const senha = String(new FormData(e.currentTarget).get('senha'));
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.');
    const { error } = await createClient().auth.updateUser({ password: senha });
    if (error) return setErro('Não foi possível trocar a senha. Peça um novo link em "Esqueci a senha".');
    setOk(true);
  }

  return (
    <Acesso titulo="Criar nova senha" texto="Escolha uma senha nova para acessar a plataforma.">
      <form onSubmit={salvar}>
        <h2 style={{ fontSize: 26 }}>Nova senha</h2>
        {ok ? (
          <>
            <p className="aviso ok">Senha alterada com sucesso.</p>
            <a className="btn" href="/">Continuar</a>
          </>
        ) : (
          <>
            <label>Nova senha<input name="senha" type="password" autoComplete="new-password" required /></label>
            {erro && <p className="erro">{erro}</p>}
            <button className="btn">Salvar</button>
          </>
        )}
      </form>
    </Acesso>
  );
}
