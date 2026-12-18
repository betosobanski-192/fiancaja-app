import Link from 'next/link';

export default function NaoEncontrado() {
  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, textAlign: 'center' }}>
      <img src="/logo-escuro.png" alt="FiançaJá" width="196" height="34" style={{ height: 34, width: 'auto' }} />
      <h1>Página não encontrada</h1>
      <p className="sub">O endereço pode estar errado ou o item não existe mais.</p>
      <Link className="btn" href="/">Ir para o início</Link>
    </main>
  );
}
