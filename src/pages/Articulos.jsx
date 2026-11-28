import { useEffect, useState } from 'react'
import api from '../api'
import Filtros, { parametros } from '../components/Filtros'

const estados = ['pendiente', 'descargado', 'analizado', 'descartado', 'duplicado', 'error', 'sin_coincidencia'].map(valor => ({
  valor, etiqueta: valor === 'sin_coincidencia' ? 'Sin relación con el tema' : valor[0].toUpperCase() + valor.slice(1),
}))

const tiposNota = {
  caso: 'Caso',
  estadistica: 'Estadística',
  campaña_prevencion: 'Campaña de prevención',
  opinion: 'Opinión',
  otro: 'Otro',
}

const etiquetasError = new Map([
  ['timeout', 'Tiempo agotado'],
  ['http_5xx', 'Error del sitio'],
  ['http_4xx', 'No disponible'],
  ['robots', 'Bloqueado por el sitio'],
  ['sin_texto', 'Sin texto'],
  ['api_claude', 'Error de análisis'],
])

function fechaPublicacion(fecha) {
  // Django envía una fecha de calendario ISO, sin hora ni zona horaria.
  return fecha ? fecha.split('-').reverse().join('-') : '—'
}

function enlaceSeguro(valor) {
  try {
    const url = new URL(valor)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined
  } catch {
    return undefined
  }
}

function Indicador({ valor }) {
  if (typeof valor !== 'boolean') return '—'
  return <span aria-label={valor ? 'Sí' : 'No'}>{valor ? '✓' : '✗'}</span>
}

export default function Articulos() {
  const [valores, setValores] = useState({})
  const [articulos, setArticulos] = useState([])
  const [medios, setMedios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const control = new AbortController()
    async function cargarArticulos() {
      setCargando(true)
      setError('')
      try {
        const params = parametros(valores)
        const { data } = await api.get('/articulos/', { params, signal: control.signal })
        if (!Array.isArray(data)) throw new Error('Se esperaba una lista')
        setArticulos(data)
        if (!Object.keys(params).length) {
          const nombresPorId = new Map(data.map(nota => [nota.medio, nota.medio_nombre]))
          setMedios(Array.from(nombresPorId, ([valor, etiqueta]) => ({ valor, etiqueta }))
            .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es-CL')))
        }
      } catch {
        if (!control.signal.aborted) setError('No fue posible cargar los artículos.')
      } finally {
        if (!control.signal.aborted) setCargando(false)
      }
    }
    cargarArticulos()
    return () => control.abort()
  }, [valores])

  const campos = [
    { nombre: 'estado', etiqueta: 'Estado', opciones: estados },
    { nombre: 'medio', etiqueta: 'Medio', opciones: medios },
  ]

  return <>
    <h1>Artículos analizados</h1>
    <Filtros campos={campos} valores={valores} onChange={setValores} />
    {cargando ? <p role="status">Cargando artículos…</p> : error ? <p role="alert">{error}</p> :
      articulos.length === 0 ? <p>No hay artículos para estos filtros.</p> :
        <div className="panel tabla" tabIndex="0" role="region" aria-label="Artículos analizados"><table>
          <thead><tr>{['Medio', 'Fecha', 'Título', 'Tipo de nota', 'Pautas OMS', 'Línea de ayuda', 'Intentos'].map(titulo =>
            <th key={titulo} scope="col">{titulo}</th>)}</tr></thead>
          <tbody>{articulos.map(nota => {
            const enlace = enlaceSeguro(nota.url)
            return <tr key={nota.id ?? nota.url}>
              <td>{nota.medio_nombre}</td><td>{fechaPublicacion(nota.fecha_publicacion)}</td>
              <td>{enlace ? <a href={enlace} target="_blank" rel="noopener noreferrer">{nota.titulo}</a> : nota.titulo}</td>
              <td>{tiposNota[nota.tipo_nota] ?? '—'}</td>
              <td><Indicador valor={nota.cumple_pautas_oms} /></td>
              <td><Indicador valor={nota.incluye_linea_ayuda} /></td>
              <td>
                {nota.intentos ?? '—'}
                {nota.estado === 'error' && nota.ultimo_error &&
                  <div>{etiquetasError.get(nota.ultimo_error) ?? nota.ultimo_error}</div>}
              </td>
            </tr>
          })}</tbody>
        </table></div>}
  </>
}
