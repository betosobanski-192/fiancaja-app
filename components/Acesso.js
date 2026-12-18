export default function Acesso({ titulo, texto, children }) {
  return (
    <div className="acesso">
      <div className="lado">
        <a href="https://fiancaja.com.br" aria-label="FiançaJá — site">
          <img src="/logo-claro.png" alt="FiançaJá" width="196" height="34" />
        </a>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h1>{titulo}</h1>
          <p>{texto}</p>
        </div>
        <span style={{ color: '#94a3b8', fontSize: 13 }}>Garantia que abre portas</span>
      </div>
      <div className="form">{children}</div>
    </div>
  );
}
