const formatoFecha = new Intl.DateTimeFormat('es-CL', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Santiago',
})

function fechaDeis(valor) {
  if (!valor) return ''
  // Una fecha de publicación sin hora representa un día de calendario.
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor.split('-').reverse().join('-')
  const fecha = new Date(valor)
  return Number.isNaN(fecha.getTime()) ? '' : formatoFecha.format(fecha)
}

export function periodoDeis(datos) {
  const anios = Array.isArray(datos.anios) ? datos.anios : [
    datos.anio_desde ?? datos.anio_min, datos.anio_hasta ?? datos.anio_max,
  ]
  const disponibles = anios.filter(Number.isInteger)
  if (!disponibles.length) return ''
  const primero = Math.min(...disponibles)
  const ultimo = Math.max(...disponibles)
  return primero === ultimo ? String(primero) : `${primero}–${ultimo}`
}

export default function EstadoDeis({ datos, error, cargando }) {
  if (error) return <p role="alert">{error}</p>
  if (cargando) return <p role="status">Consultando datos DEIS…</p>

  const publicacion = fechaDeis(datos?.fecha_publicacion)
  const actualizado = fechaDeis(datos?.actualizado_en ?? datos?.fecha_importacion)
  const periodo = datos ? periodoDeis(datos) : ''
  if (!datos || datos.hay_datos === false || (!publicacion && !periodo && !actualizado && !datos.hay_datos)) {
    return <p>Aún no hay datos DEIS importados.</p>
  }
  const detalles = [
    publicacion && `publicación del ${publicacion}`,
    periodo && `años ${periodo}`,
    datos.preliminar && 'cifras preliminares',
    actualizado && `actualizado el ${actualizado}`,
  ].filter(Boolean)
  return <p>Datos DEIS{detalles.length ? `: ${detalles.join(' · ')}` : ' importados.'}</p>
}
