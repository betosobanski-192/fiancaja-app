import Link from 'next/link';

const MENUS = {
  imobiliaria: [
    ['/imobiliaria', 'Painel'],
    ['/imobiliaria/propostas/nova', 'Nova proposta'],
    ['/imobiliaria/propostas', 'Propostas e contratos'],
    ['/imobiliaria/sinistros', 'Inadimplência'],
  ],
  equipe: [
    ['/backoffice', 'Fila de análise'],
    ['/backoffice/propostas', 'Todas as propostas'],
    ['/backoffice/financeiro', 'Financeiro'],
    ['/backoffice/sinistros', 'Sinistros e cobrança'],
    ['/backoffice/imobiliarias', 'Imobiliárias'],
    ['/backoffice/regras', 'Regras e taxas'],
  ],
};

export default function Shell({ tipo, quem, ativo, children }) {
  const menu = MENUS[tipo] || [];
  return (
    <div className="shell">
      <aside className="side">
        <img src="/logo-claro.png" alt="FiançaJá" width="150" height="26" />
        <span className="quem">{quem}</span>
        <nav aria-label="Menu">
          {menu.map(([href, rotulo]) => (
            <Link key={href} href={href} className={ativo === href ? 'ativo' : ''}>
              {rotulo}
            </Link>
          ))}
        </nav>
        <form action="/sair" method="post">
          <button type="submit">Sair</button>
        </form>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
