'use client';
import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import Acesso from '@/components/Acesso';
import { soDigitos } from '@/lib/util';

export default function Cadastro() {
  const [erro, setErro] = useState('');
  const [pronto, setPronto] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function cadastrar(e) {
    e.preventDefault();
    setErro('');
    const f = new FormData(e.currentTarget);
    const cnpj = soDigitos(f.get('cnpj'));
    if (cnpj.length !== 14) return setErro('Informe um CNPJ válido (14 números).');
    if (String(f.get('senha')).length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.');
    setCarregando(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signUp({
      email: String(f.get('email')).trim(),
      password: String(f.get('senha')),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          nome: f.get('nome'),
          razao_social: f.get('razao_social'),
          cnpj,
          creci: f.get('creci'),
          cidade: f.get('cidade'),
          uf: f.get('uf'),
          telefone: f.get('telefone'),
        },
      },
    });
    setCarregando(false);
    if (error) {
      setErro(
        error.message.includes('registered')
          ? 'Este e-mail já tem cadastro. Use "Entrar".'
          : 'Não foi possível cadastrar agora. Confira os dados e tente de novo.'
      );
      return;
    }
    setPronto(true);
  }

  return (
    <Acesso
      titulo="Seja uma imobiliária parceira"
      texto="Ofereça aluguel sem fiador aos seus clientes e receba comissão sobre cada garantia. O cadastro é gratuito e passa por aprovação da nossa equipe."
    >
      {pronto ? (
        <div style={{ maxWidth: 480, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 26 }}>Cadastro recebido!</h2>
          <p className="aviso ok">
            Enviamos um link de confirmação para o seu e-mail. Depois de confirmar, nossa equipe aprova a imobiliária e
            você já pode enviar propostas.
          </p>
          <Link href="/entrar" className="btn">Ir para o login</Link>
        </div>
      ) : (
        <form onSubmit={cadastrar}>
          <div>
            <h2 style={{ fontSize: 26 }}>Cadastrar imobiliária</h2>
            <p className="sub">
              Já tem conta? <Link href="/entrar">Entrar</Link>
            </p>
          </div>
          <label>Razão social<input name="razao_social" required /></label>
          <div className="campos">
            <label>CNPJ<input name="cnpj" inputMode="numeric" placeholder="00.000.000/0001-00" required /></label>
            <label>CRECI<input name="creci" /></label>
          </div>
          <div className="campos">
            <label>Cidade<input name="cidade" required /></label>
            <label>UF<input name="uf" maxLength={2} placeholder="PR" required /></label>
          </div>
          <label>Seu nome (responsável)<input name="nome" autoComplete="name" required /></label>
          <div className="campos">
            <label>Telefone / WhatsApp<input name="telefone" type="tel" autoComplete="tel" required /></label>
            <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
          </div>
          <label>Senha (mínimo 8 caracteres)<input name="senha" type="password" autoComplete="new-password" required /></label>
          {erro && <p className="erro">{erro}</p>}
          <button className="btn" disabled={carregando}>{carregando ? 'Enviando…' : 'Cadastrar'}</button>
        </form>
      )}
    </Acesso>
  );
}
