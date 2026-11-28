export default function TarjetaResumen({ titulo, valor }) {
  return <div className="panel tarjeta"><dt>{titulo}</dt><dd>{valor ?? '—'}</dd></div>
}
