import { useEffect, useState } from 'react'
import api from '../api'
import Filtros, { aliasCategoria, filtrosDemograficos, parametros } from '../components/Filtros'

const columnas = [
  ['codigo', 'Código'], ['anio', 'Año'], ['mes', 'Mes'], ['sexo', 'Sexo'], ['edad', 'Edad'],
  ['tramo', 'Tramo'], ['sector', 'Sector'], ['categoria_alias', 'Categoría'],
  ['numero_fuentes', 'N.º de fuentes'], ['confianza', 'Confianza'],
]

export default function Casos() {
  const [valores, setValores] = useState({})
  const [casos, setCasos] = useState([])
  const [sectores, setSectores] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const control = new AbortController()
    async function cargarCasos() {
      setCargando(true)
      setError('')
      try {
        const params = parametros(valores)
        const { data } = await api.get('/casos/', { params, signal: control.signal })
        if (!Array.isArray(data)) throw new Error("Se esperaba una lista")
        setCasos(data)
        if (!Object.keys(params).length) setSectores([...new Set(data.map(caso => caso.sector).filter(Boolean))].sort())
      } catch {
        if (!control.signal.aborted) setError('No fue posible cargar los casos.')
      } finally {
        if (!control.signal.aborted) setCargando(false)
      }
    }
    cargarCasos()
    return () => control.abort()
  }, [valores])

  const campos = [...filtrosDemograficos, { nombre: 'sector', etiqueta: 'Sector', opciones: sectores }]

  return <>
    <h1>Casos registrados</h1>
    <Filtros campos={campos} valores={valores} onChange={setValores} />
    {cargando ? <p role="status">Cargando casos…</p> : error ? <p role="alert">{error}</p> :
      casos.length === 0 ? <p>No hay casos para estos filtros.</p> :
        <div className="panel tabla" tabIndex="0" role="region" aria-label="Casos registrados"><table>
          <thead><tr>{columnas.map(([clave, titulo]) => <th key={clave} scope="col">{titulo}</th>)}</tr></thead>
          <tbody>{casos.map(caso => <tr key={caso.codigo}>{columnas.map(([clave]) =>
            <td key={clave}>{clave === 'categoria_alias' ? aliasCategoria(caso[clave]) : caso[clave] ?? '—'}</td>
          )}</tr>)}</tbody>
        </table></div>}
  </>
}
