import { useEffect, useState } from 'react'
import api from '../api'

export default function Medios() {
  const [medios, setMedios] = useState([])
  const [nombre, setNombre] = useState('')
  const [url, setUrl] = useState('')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [ejecutando, setEjecutando] = useState(false)
  const [resumen, setResumen] = useState(null)
  const [error, setError] = useState('')
  const [errorPipeline, setErrorPipeline] = useState('')

  useEffect(() => {
    const control = new AbortController()
    async function cargarMedios() {
      try {
        const { data } = await api.get('/medios/', { signal: control.signal })
        if (!Array.isArray(data)) throw new Error('Se esperaba una lista')
        setMedios(data)
      } catch {
        if (!control.signal.aborted) setError('No fue posible cargar los medios.')
      } finally {
        if (!control.signal.aborted) setCargando(false)
      }
    }
    cargarMedios()
    return () => control.abort()
  }, [])

  async function agregar(evento) {
    evento.preventDefault()
    setGuardando(true)
    setError('')
    try {
      const direccion = new URL(url)
      if (!['http:', 'https:'].includes(direccion.protocol) || !nombre.trim()) {
        setError('Ingresa un nombre y una URL HTTP o HTTPS.')
        return
      }
      const dominio = direccion.hostname.toLowerCase().replace(/^www\./, '')
      const { data } = await api.post('/medios/', { nombre: nombre.trim(), dominio, activo: true })
      setMedios(lista => [...lista, data])
      setNombre('')
      setUrl('')
    } catch (fallo) {
      const respuesta = fallo.response
      const datos = respuesta?.status === 400 ? respuesta.data : null
      const mensaje = typeof datos === 'string' ? datos : Object.entries(datos ?? {})
        .map(([campo, errores]) => `${campo}: ${[errores].flat().join(', ')}`).join(' ')
      setError(mensaje || 'No fue posible agregar el medio.')
    } finally {
      setGuardando(false)
    }
  }

  async function alternar(medio) {
    setGuardando(true)
    setError('')
    try {
      const { data } = await api.patch(`/medios/${encodeURIComponent(medio.id)}/`, { activo: !medio.activo })
      setMedios(lista => lista.map(item => item.id === medio.id ? { ...item, ...data } : item))
    } catch {
      setError('No fue posible actualizar el estado del medio.')
    } finally {
      setGuardando(false)
    }
  }

  async function ejecutar() {
    setEjecutando(true)
    setResumen(null)
    setErrorPipeline('')
    try {
      const { data } = await api.post('/pipeline/ejecutar/', null, { timeout: 120000 })
      setResumen(data)
    } catch (fallo) {
      const respuesta = fallo.response
      const detalle = respuesta?.status === 503 ? respuesta.data?.detail : null
      setErrorPipeline(detalle || 'No fue posible obtener el resultado del pipeline.')
    } finally {
      setEjecutando(false)
    }
  }

  return <>
    <h1>Administrar medios</h1>
    <section className="panel bloque">
      <h2>Agregar medio</h2>
      <form className="formulario-linea" onSubmit={agregar}>
        <label>Nombre<input required value={nombre} onChange={e => setNombre(e.target.value)} /></label>
        <label>URL<input type="url" required value={url} onChange={e => setUrl(e.target.value)} /></label>
        <button disabled={cargando || guardando}>Agregar medio</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {cargando ? <p role="status">Cargando medios…</p> : medios.length > 0 &&
        <div className="tabla" tabIndex="0" role="region" aria-label="Medios registrados"><table>
          <thead><tr><th scope="col">Medio</th><th scope="col">Estado</th><th scope="col">Acción</th></tr></thead>
          <tbody>{medios.map(medio => <tr key={medio.id}>
            <td>{medio.nombre}</td><td>{medio.activo ? 'Activo' : 'Inactivo'}</td>
            <td><button className="secundario" disabled={guardando} onClick={() => alternar(medio)}>
              {medio.activo ? 'Desactivar' : 'Activar'}
            </button></td>
          </tr>)}</tbody>
        </table></div>}
      {!cargando && !error && medios.length === 0 && <p>No hay medios registrados.</p>}
    </section>
    <section className="panel bloque">
      <h2>Pipeline de análisis</h2>
      <button disabled={ejecutando} onClick={ejecutar}>Ejecutar pipeline ahora</button>
      {ejecutando && <p role="status"><span className="spinner" aria-hidden="true" /> Ejecutando pipeline…</p>}
      {errorPipeline && <p role="alert">{errorPipeline}</p>}
      {resumen && <div role="status">
        <p>Estado: {resumen.estado}</p>
        <dl>{[
          ['consultas_serper', 'Consultas Serper'],
          ['articulos_nuevos', 'Artículos nuevos'],
          ['descargados', 'Artículos descargados'],
          ['analizados', 'Artículos analizados'],
          ['descartados', 'Artículos descartados'],
          ['casos_creados', 'Casos creados'],
          ['casos_fusionados', 'Casos fusionados'],
          ['errores_serper', 'Errores de Serper'],
          ['errores_descarga', 'Errores de descarga'],
          ['errores_analisis', 'Errores de análisis'],
        ].map(([clave, etiqueta]) => Number.isFinite(resumen[clave]) &&
          <div key={clave}><dt>{etiqueta}</dt><dd>{resumen[clave]}</dd></div>)}</dl>
      </div>}
    </section>
  </>
}
