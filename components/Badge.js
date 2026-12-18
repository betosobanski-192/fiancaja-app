export default function Badge({ valor, mapa }) {
  const [rotulo, tom] = mapa[valor] || [valor, 'mute'];
  return <span className={`badge badge-${tom}`}>{rotulo}</span>;
}
