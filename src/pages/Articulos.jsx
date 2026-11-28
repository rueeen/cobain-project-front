import { useEffect, useState } from 'react'
import api from '../api'
import Filtros, { parametros } from '../components/Filtros'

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
  const [opciones, setOpciones] = useState({ estado: [], medio: [] })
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
          const opcionesDe = campo => [...new Set(data.map(nota => nota[campo]).filter(Boolean))].sort()
          setOpciones({ estado: opcionesDe('estado'), medio: opcionesDe('medio') })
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
    { nombre: 'estado', etiqueta: 'Estado', opciones: opciones.estado },
    { nombre: 'medio', etiqueta: 'Medio', opciones: opciones.medio },
  ]

  return <>
    <h1>Artículos analizados</h1>
    <Filtros campos={campos} valores={valores} onChange={setValores} />
    {cargando ? <p role="status">Cargando artículos…</p> : error ? <p role="alert">{error}</p> :
      articulos.length === 0 ? <p>No hay artículos para estos filtros.</p> :
        <div className="panel tabla" tabIndex="0" role="region" aria-label="Artículos analizados"><table>
          <thead><tr>{['Medio', 'Fecha', 'Título', 'Tipo de nota', 'Pautas OMS', 'Línea de ayuda'].map(titulo =>
            <th key={titulo} scope="col">{titulo}</th>)}</tr></thead>
          <tbody>{articulos.map(nota => {
            const enlace = enlaceSeguro(nota.url)
            return <tr key={nota.id ?? nota.url}>
              <td>{nota.medio}</td><td>{nota.fecha}</td>
              <td>{enlace ? <a href={enlace} target="_blank" rel="noopener noreferrer">{nota.titulo}</a> : nota.titulo}</td>
              <td>{nota.tipo_nota}</td>
              <td><Indicador valor={nota.cumple_oms} /></td>
              <td><Indicador valor={nota.incluye_linea_ayuda} /></td>
            </tr>
          })}</tbody>
        </table></div>}
  </>
}
