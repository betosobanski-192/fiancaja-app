'use client';
import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import Acesso from '@/components/Acesso';

export default function Entrar() {
  const [erro, setErro] = useState('');
  const [msg, setMsg] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setErro('');
    setMsg('');
    setCarregando(true);
    const f = new FormData(e.currentTarget);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: String(f.get('email')).trim(),
      password: String(f.get('senha')),
    });
    if (error) {
      setCarregando(false);
      setErro(
        error.message.includes('Email not confirmed')
          ? 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
          : 'E-mail ou senha incorretos.'
      );
      return;
    }
    window.location.href = '/';
  }

  async function esqueci() {
    const email = document.getElementById('email').value.trim();
    setErro('');
    if (!email) {
      setErro('Digite seu e-mail no campo acima e clique de novo em "Esqueci a senha".');
      return;
    }
    const supabase = createClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/nova-senha`,
    });
    setMsg('Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.');
  }

  return (
    <Acesso
      titulo="Bem-vindo à plataforma FiançaJá"
      texto="Imobiliárias parceiras enviam propostas e acompanham contratos. A equipe FiançaJá analisa e acompanha cada garantia."
    >
      <form onSubmit={entrar}>
        <div>
          <h2 style={{ fontSize: 26 }}>Entrar</h2>
          <p className="sub">Acesse com o e-mail cadastrado.</p>
        </div>
        <label>
          E-mail
          <input id="email" name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Senha
          <input name="senha" type="password" autoComplete="current-password" required />
        </label>
        {erro && <p className="erro">{erro}</p>}
        {msg && <p className="aviso ok">{msg}</p>}
        <button className="btn" disabled={carregando}>
          {carregando ? 'Entrando…' : 'Entrar'}
        </button>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 14 }}>
          <button type="button" onClick={esqueci} style={{ background: 'none', border: 0, color: 'var(--blue)', cursor: 'pointer', font: 'inherit', padding: 0 }}>
            Esqueci a senha
          </button>
          <Link href="/cadastro">Cadastrar minha imobiliária</Link>
        </div>
      </form>
    </Acesso>
  );
}
