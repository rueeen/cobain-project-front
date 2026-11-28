import { useEffect, useState } from 'react'
import api from '../api'
import Filtros, { aliasCategoria, filtrosDemograficos, opcionesSexo, parametros } from '../components/Filtros'

const columnas = [
  ['codigo', 'Código'], ['anio', 'Año'], ['mes', 'Mes'], ['sexo', 'Sexo'], ['edad', 'Edad'],
  ['tramo_etario', 'Tramo'], ['sector', 'Sector'], ['alias_categoria', 'Categoría'],
  ['n_fuentes', 'N.º de fuentes'], ['confianza', 'Confianza'],
]

const sectores = ['Arica urbano', 'Valle de Azapa', 'Valle de Lluta', 'Otra comuna', 'Sin dato']
const formatoConfianza = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 2 })

function valorColumna(caso, clave) {
  const valor = caso[clave]
  if (clave === 'alias_categoria') return aliasCategoria(valor)
  if (clave === 'sexo') return opcionesSexo.find(opcion => opcion.valor === valor)?.etiqueta ?? '—'
  if (clave === 'confianza') return Number.isFinite(valor) ? `${formatoConfianza.format(valor * 100)} %` : '—'
  return valor ?? '—'
}

export default function Casos() {
  const [valores, setValores] = useState({})
  const [casos, setCasos] = useState([])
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
            <td key={clave}>{valorColumna(caso, clave)}</td>
          )}</tr>)}</tbody>
        </table></div>}
  </>
}
