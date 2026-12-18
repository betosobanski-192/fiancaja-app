import JornadaInquilino from './JornadaInquilino';

export const metadata = { title: 'FiançaJá — Sua garantia de aluguel' };

export default async function PaginaInquilino({ params }) {
  const { token } = await params;
  return <JornadaInquilino token={token} />;
}
