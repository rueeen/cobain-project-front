import { Fragment, useEffect, useState } from 'react'
import api from '../api'
import Filtros from '../components/Filtros'
import EstadoDeis, { periodoDeis } from '../components/EstadoDeis'

const periodos = {
  d: 'Último día', w: 'Última semana', m: 'Último mes', y: 'Último año',
}
const zona = 'America/Santiago'
const formatoFecha = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'short', timeStyle: 'short', timeZone: zona,
})
const formatoDia = new Intl.DateTimeFormat('sv-SE', { timeZone: zona })

function textoPeriodo(tbs) {
  const relativo = /^qdr:([dwmy])$/.exec(tbs ?? '')
  if (relativo) return periodos[relativo[1]]
  const rango = /^cdr:1,cd_min:(\d{1,2})\/(\d{1,2})\/(\d{4}),cd_max:(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(tbs ?? '')
  if (!rango) return '—'
  const [, mesDesde, diaDesde, anioDesde, mesHasta, diaHasta, anioHasta] = rango
  const fecha = (dia, mes, anio) => `${dia.padStart(2, '0')}-${mes.padStart(2, '0')}-${anio}`
  return `${fecha(diaDesde, mesDesde, anioDesde)} a ${fecha(diaHasta, mesHasta, anioHasta)}`
}

function mensajeApi(fallo, alternativo) {
  const { status, data } = fallo.response ?? {}
  if (status === 503) return data?.detail || alternativo
  if (status !== 400 || !data) return alternativo
  if (typeof data === 'string') return data
  return Object.entries(data)
    .map(([campo, errores]) => `${campo}: ${[errores].flat().join(', ')}`).join(' ') || alternativo
}

function TipoMedio(props) {
  return <select {...props}>
    <option value="local">Local</option>
    <option value="nacional">Nacional</option>
  </select>
}

function nombreMedio(busqueda) {
  return busqueda.medio_nombre ?? busqueda.medio ?? ''
}

function opcionesHistorial(valores) {
  return [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es-CL'))
}

const tiposFuente = { html: 'Página', rss: 'RSS', wordpress_api: 'WordPress', id_secuencial: 'IDs correlativos' }

function EnlaceFuente({ url }) {
  // Solo los enlaces web se pueden abrir desde la tabla.
  return typeof url === 'string' && /^https?:\/\//i.test(url)
    ? <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>
    : url || '—'
}

export default function Medios() {
  const [medios, setMedios] = useState([])
  const [fuentes, setFuentes] = useState([])
  const [cargandoFuentes, setCargandoFuentes] = useState(true)
  const [operacionFuente, setOperacionFuente] = useState(null)
  const [errorFuentes, setErrorFuentes] = useState('')
  const [resultadosFuente, setResultadosFuente] = useState({})
  const [deis, setDeis] = useState(null)
  const [errorDeis, setErrorDeis] = useState('')
  const [cargandoDeis, setCargandoDeis] = useState(true)
  const [versionDeis, setVersionDeis] = useState(0)
  const [actualizandoDeis, setActualizandoDeis] = useState(false)
  const [resumenDeis, setResumenDeis] = useState(null)
  const [errorActualizacionDeis, setErrorActualizacionDeis] = useState('')
  const [nombre, setNombre] = useState('')
  const [url, setUrl] = useState('')
  const [tipo, setTipo] = useState('local')
  const [ruta, setRuta] = useState('')
  const [periodo, setPeriodo] = useState('w')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [busquedas, setBusquedas] = useState([])
  const [filtrosHistorial, setFiltrosHistorial] = useState({})
  const [versionHistorial, setVersionHistorial] = useState(0)
  const [cargandoHistorial, setCargandoHistorial] = useState(true)
  const [errorHistorial, setErrorHistorial] = useState('')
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

  useEffect(() => {
    const control = new AbortController()
    async function cargarFuentes() {
      try {
        const { data } = await api.get('/fuentes/', { signal: control.signal })
        if (!Array.isArray(data)) throw new Error('Se esperaba una lista')
        setFuentes(data)
      } catch {
        if (!control.signal.aborted) setErrorFuentes('No fue posible cargar las fuentes.')
      } finally {
        if (!control.signal.aborted) setCargandoFuentes(false)
      }
    }
    cargarFuentes()
    return () => control.abort()
  }, [])

  useEffect(() => {
    const control = new AbortController()
    async function cargarHistorial() {
      setCargandoHistorial(true)
      setErrorHistorial('')
      try {
        const { data } = await api.get('/busquedas/', { signal: control.signal })
        if (!Array.isArray(data)) throw new Error('Se esperaba una lista')
        setBusquedas(data)
      } catch {
        if (!control.signal.aborted) setErrorHistorial('No fue posible cargar las búsquedas.')
      } finally {
        if (!control.signal.aborted) setCargandoHistorial(false)
      }
    }
    cargarHistorial()
    return () => control.abort()
  }, [versionHistorial])

  useEffect(() => {
    const control = new AbortController()
    async function cargarDeis() {
      setCargandoDeis(true)
      setErrorDeis('')
      try {
        const { data } = await api.get('/deis/estado/', { signal: control.signal })
        setDeis(data)
      } catch (fallo) {
        if (!control.signal.aborted) {
          setErrorDeis(fallo.response?.data?.detail || 'No fue posible consultar el estado del DEIS.')
        }
      } finally {
        if (!control.signal.aborted) setCargandoDeis(false)
      }
    }
    cargarDeis()
    return () => control.abort()
  }, [versionDeis])

  async function actualizarDeis() {
    setActualizandoDeis(true)
    setResumenDeis(null)
    setErrorActualizacionDeis('')
    try {
      const { data } = await api.post('/deis/actualizar/', null, { timeout: 300000 })
      setResumenDeis(data)
      setVersionDeis(version => version + 1)
    } catch (fallo) {
      setErrorActualizacionDeis(fallo.response?.data?.detail || 'No fue posible actualizar los datos DEIS.')
    } finally {
      setActualizandoDeis(false)
    }
  }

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
      const seccion = ruta.trim() || (direccion.pathname === '/' ? '' : direccion.pathname)
      const { data } = await api.post('/medios/', {
        nombre: nombre.trim(), dominio, tipo, ruta: seccion, activo: true,
      })
      setMedios(lista => [...lista, data])
      setNombre('')
      setUrl('')
      setTipo('local')
      setRuta('')
    } catch (fallo) {
      setError(mensajeApi(fallo, 'No fue posible agregar el medio.'))
    } finally {
      setGuardando(false)
    }
  }

  async function actualizar(medio, cambios) {
    setGuardando(true)
    setError('')
    try {
      const { data } = await api.patch(`/medios/${encodeURIComponent(medio.id)}/`, cambios)
      setMedios(lista => lista.map(item => item.id === medio.id ? { ...item, ...data } : item))
    } catch (fallo) {
      setError(mensajeApi(fallo, 'No fue posible actualizar el medio.'))
    } finally {
      setGuardando(false)
    }
  }

  function guardar(evento, medio) {
    evento.preventDefault()
    const campos = new FormData(evento.currentTarget)
    actualizar(medio, { tipo: campos.get('tipo'), ruta: campos.get('ruta').trim() })
  }

  async function ejecutar(evento) {
    evento.preventDefault()
    setResumen(null)
    setErrorPipeline('')
    const cuerpo = periodo === 'personalizado' ? { desde, hasta } : { periodo }

    if (periodo === 'personalizado') {
      let mensaje
      // Las fechas ISO representan días de calendario, separados aquí en UTC.
      if (!desde || !hasta) mensaje = 'Ingresa ambas fechas.'
      else if (desde > hasta) mensaje = 'Desde debe ser anterior o igual a Hasta.'
      else if (hasta > formatoDia.format(new Date())) mensaje = 'Hasta no puede ser una fecha futura.'
      else if ((Date.parse(hasta) - Date.parse(desde)) / 86400000 > 366) {
        mensaje = 'El rango no puede superar 366 días.'
      }
      if (mensaje) {
        setErrorPipeline(mensaje)
        return
      }
    }

    setEjecutando(true)
    try {
      const { data } = await api.post('/pipeline/ejecutar/', cuerpo, { timeout: 120000 })
      setResumen(data)
    } catch (fallo) {
      setErrorPipeline(mensajeApi(fallo, 'No fue posible obtener el resultado del pipeline.'))
    } finally {
      setEjecutando(false)
      setVersionHistorial(version => version + 1)
    }
  }

  async function agregarFuente(evento) {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const campos = new FormData(formulario)
    setOperacionFuente('agregar')
    setErrorFuentes('')
    try {
      const { data } = await api.post('/fuentes/', {
        medio: Number(campos.get('medio')),
        tipo: campos.get('tipo'),
        url_listado: campos.get('url_listado').trim(),
        patron_paginacion: campos.get('patron_paginacion').trim(),
        patron_url_nota: campos.get('patron_url_nota').trim(),
        patron_excluir: campos.get('patron_excluir').trim(),
        parametros_conservados: campos.get('parametros_conservados').trim(),
        max_paginas_diario: Number(campos.get('max_paginas_diario')),
        max_paginas_historico: Number(campos.get('max_paginas_historico')),
      })
      setFuentes(lista => [...lista, data])
      formulario.reset()
    } catch (fallo) {
      setErrorFuentes(mensajeApi(fallo, 'No fue posible agregar la fuente.'))
    } finally {
      setOperacionFuente(null)
    }
  }

  async function alternarFuente(fuente) {
    setOperacionFuente('activar')
    setErrorFuentes('')
    try {
      const { data } = await api.patch(`/fuentes/${encodeURIComponent(fuente.id)}/`, { activa: !fuente.activa })
      setFuentes(lista => lista.map(item => item.id === fuente.id ? { ...item, ...data } : item))
    } catch (fallo) {
      setErrorFuentes(mensajeApi(fallo, 'No fue posible cambiar el estado de la fuente.'))
    } finally {
      setOperacionFuente(null)
    }
  }

  async function probarFuente(fuente) {
    setOperacionFuente(fuente.id)
    setResultadosFuente(resultados => ({ ...resultados, [fuente.id]: null }))
    try {
      const { data } = await api.post(`/fuentes/${encodeURIComponent(fuente.id)}/probar/`)
      setResultadosFuente(resultados => ({ ...resultados, [fuente.id]: { datos: data } }))
    } catch (fallo) {
      const error = mensajeApi(fallo, 'No fue posible probar la fuente.')
      setResultadosFuente(resultados => ({ ...resultados, [fuente.id]: { error } }))
    } finally {
      setOperacionFuente(null)
    }
  }

  const camposHistorial = [
    { nombre: 'medio', etiqueta: 'Medio', opciones: opcionesHistorial(busquedas.map(nombreMedio)) },
    { nombre: 'termino', etiqueta: 'Término', opciones: opcionesHistorial(busquedas.map(busqueda => busqueda.termino)) },
  ]
  const visibles = busquedas.filter(busqueda =>
    (!filtrosHistorial.medio || nombreMedio(busqueda) === filtrosHistorial.medio) &&
    (!filtrosHistorial.termino || busqueda.termino === filtrosHistorial.termino)
  )
  const nuevos = visibles.reduce((total, busqueda) => total + (busqueda.nuevos ?? 0), 0)
  const sinResultados = visibles.filter(busqueda => busqueda.resultados === 0).length

  return <>
    <h1>Administrar medios</h1>
    <section className="panel bloque">
      <h2>Agregar medio</h2>
      <form className="formulario-linea" onSubmit={agregar}>
        <label>Nombre<input required value={nombre} onChange={e => setNombre(e.target.value)} /></label>
        <label>URL<input type="url" required value={url} onChange={e => setUrl(e.target.value)} /></label>
        <label>Tipo<TipoMedio value={tipo} onChange={e => setTipo(e.target.value)} /></label>
        <label>Sección (ruta)<input value={ruta} onChange={e => setRuta(e.target.value)} placeholder="/aqui-arica" /></label>
        <button disabled={cargando || guardando}>Agregar medio</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {cargando ? <p role="status">Cargando medios…</p> : medios.length > 0 &&
        <div className="tabla" tabIndex="0" role="region" aria-label="Medios registrados"><table>
          <thead><tr>{['Medio', 'Tipo', 'Sección', 'Estado', 'Acción'].map(titulo =>
            <th key={titulo} scope="col">{titulo}</th>)}</tr></thead>
          <tbody>{medios.map(medio => {
            const formulario = `editar-medio-${medio.id}`
            return <tr key={medio.id}>
              <td>{medio.nombre}</td>
              <td><TipoMedio form={formulario} name="tipo" defaultValue={medio.tipo}
                aria-label={`Tipo de ${medio.nombre}`} /></td>
              <td><input form={formulario} name="ruta" defaultValue={medio.ruta ?? ''}
                aria-label={`Sección de ${medio.nombre}`} placeholder="—" /></td>
              <td>{medio.activo ? 'Activo' : 'Inactivo'}</td>
              <td><form id={formulario} className="acciones-medio" onSubmit={e => guardar(e, medio)}>
                <button disabled={guardando}>Guardar</button>
                <button type="button" className="secundario" disabled={guardando}
                  onClick={() => actualizar(medio, { activo: !medio.activo })}>
                  {medio.activo ? 'Desactivar' : 'Activar'}
                </button>
              </form></td>
            </tr>
          })}</tbody>
        </table></div>}
      {!cargando && !error && medios.length === 0 && <p>No hay medios registrados.</p>}
    </section>
    <section className="panel bloque">
      <h2>Fuentes</h2>
      <h3>Agregar fuente</h3>
      <form className="formulario-linea" onSubmit={agregarFuente}>
        <div className="campo-filtro">
          <label htmlFor="fuente-medio">Medio</label>
          <select id="fuente-medio" name="medio" defaultValue="" required>
            <option value="" disabled>Selecciona un medio</option>
            {medios.map(medio => <option key={medio.id} value={medio.id}>{medio.nombre}</option>)}
          </select>
        </div>
        <div className="campo-filtro">
          <label htmlFor="fuente-tipo">Tipo de fuente</label>
          <select id="fuente-tipo" name="tipo" defaultValue="html">
            {Object.entries(tiposFuente).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
          </select>
        </div>
        <label>URL del listado<input name="url_listado" type="url" required /></label>
        <label>Patrón de paginación
          <input name="patron_paginacion" aria-describedby="ayuda-paginacion-fuente" />
          <small id="ayuda-paginacion-fuente">Usa {'{n}'} para el número de página</small>
        </label>
        <label>Patrón de URL de nota (regex)<input name="patron_url_nota" required /></label>
        <div className="campo-filtro">
          <label htmlFor="fuente-excluir">URLs a excluir (regex)</label>
          <input id="fuente-excluir" name="patron_excluir" aria-describedby="ayuda-excluir-fuente" />
          <small id="ayuda-excluir-fuente">Ej.: /(page|category|author)(/|$) para no confundir secciones con notas.</small>
        </div>
        <div className="campo-filtro">
          <label htmlFor="fuente-parametros">Parámetros a conservar</label>
          <input id="fuente-parametros" name="parametros_conservados" aria-describedby="ayuda-parametros-fuente" />
          <small id="ayuda-parametros-fuente">Ej.: id, para sitios con URLs tipo page.php?id=123.</small>
        </div>
        <label>Páginas máximas por día<input name="max_paginas_diario" type="number" min="1" defaultValue="1" required /></label>
        <label>Páginas máximas para el histórico<input name="max_paginas_historico" type="number" min="1" defaultValue="1" required /></label>
        <button disabled={cargando || cargandoFuentes || operacionFuente !== null}>Agregar fuente</button>
      </form>
      {errorFuentes && <p role="alert">{errorFuentes}</p>}
      {cargandoFuentes ? <p role="status">Cargando fuentes…</p> : fuentes.length ? (
        <div className="tabla" tabIndex="0" role="region" aria-label="Fuentes registradas"><table>
          <thead><tr>{['Medio', 'Tipo', 'URL del listado', 'Activa', 'Última lectura', 'Último estado', 'Acciones'].map(titulo =>
            <th key={titulo} scope="col">{titulo}</th>
          )}</tr></thead>
          <tbody>{fuentes.map(fuente => {
            const resultado = resultadosFuente[fuente.id]
            const datos = resultado?.datos
            return <Fragment key={fuente.id}>
              <tr>
                <td>{fuente.medio_nombre ?? '—'}</td>
                <td>{tiposFuente[fuente.tipo] ?? '—'}</td>
                <td>
                  <EnlaceFuente url={fuente.url_listado} />
                  {fuente.patron_excluir && <div><small>Excluye: {fuente.patron_excluir}</small></div>}
                </td>
                <td><span aria-label={fuente.activa ? 'Sí' : 'No'}>{fuente.activa ? '✓' : '✗'}</span></td>
                <td>{fuente.ultima_lectura ? formatoFecha.format(new Date(fuente.ultima_lectura)) : '—'}</td>
                <td>
                  {fuente.ultimo_estado ?? '—'}
                  {fuente.ultimo_error_detalle && <div><small>{fuente.ultimo_error_detalle}</small></div>}
                </td>
                <td><div className="acciones-medio">
                  <button type="button" className="secundario" disabled={operacionFuente !== null}
                    onClick={() => alternarFuente(fuente)}>{fuente.activa ? 'Desactivar' : 'Activar'}</button>
                  <button type="button" disabled={operacionFuente !== null}
                    onClick={() => probarFuente(fuente)}>Probar</button>
                </div></td>
              </tr>
              {(operacionFuente === fuente.id || resultado) && <tr><td colSpan={7}>
                {operacionFuente === fuente.id && <p role="status">Probando fuente…</p>}
                {resultado?.error && <p role="alert">{resultado.error}</p>}
                {datos && <div role="status">
                  <dl>
                    <div><dt>URLs encontradas</dt><dd>{datos.urls_encontradas ?? datos.encontradas ?? '—'}</dd></div>
                    <div><dt>URLs que cumplen el patrón</dt><dd>{datos.urls_validas ?? datos.validas ?? '—'}</dd></div>
                    <div><dt>Nuevas</dt><dd>{datos.urls_nuevas ?? datos.nuevas ?? '—'}</dd></div>
                  </dl>
                  {Array.isArray(datos.ejemplos) && datos.ejemplos.length > 0 && <ul>{datos.ejemplos.slice(0, 5).map(url =>
                    <li key={url}><EnlaceFuente url={url} /></li>
                  )}</ul>}
                </div>}
              </td></tr>}
            </Fragment>
          })}</tbody>
        </table></div>
      ) : !errorFuentes && <p>No hay fuentes registradas.</p>}
    </section>
    <section className="panel bloque">
      <h2>Datos oficiales DEIS</h2>
      <EstadoDeis datos={deis} error={errorDeis} cargando={cargandoDeis} />
      <button type="button" disabled={actualizandoDeis} onClick={actualizarDeis}>Buscar y actualizar</button>
      {actualizandoDeis && <p role="status"><span className="spinner" aria-hidden="true" /> Actualizando datos DEIS…</p>}
      {errorActualizacionDeis && <p role="alert">{errorActualizacionDeis}</p>}
      {resumenDeis && (
        resumenDeis.estado === 'ya_importada' || resumenDeis.ya_importada === true
          ? <p role="status">La base más reciente ya está importada.</p>
          : <div role="status">
            <dl>
              <div><dt>URL usada</dt><dd><EnlaceFuente url={resumenDeis.url ?? resumenDeis.url_descarga} /></dd></div>
              <div><dt>Años</dt><dd>{periodoDeis(resumenDeis) || '—'}</dd></div>
              <div><dt>Filas leídas</dt><dd>{resumenDeis.filas_leidas ?? '—'}</dd></div>
              <div><dt>Defunciones incluidas</dt><dd>{resumenDeis.defunciones_incluidas ?? '—'}</dd></div>
            </dl>
          </div>
      )}
    </section>
    <section className="panel bloque">
      <h2>Pipeline de análisis</h2>
      <form onSubmit={ejecutar} noValidate>
        <div className="formulario-linea">
          <label>Periodo de búsqueda
            <select value={periodo} onChange={e => setPeriodo(e.target.value)}>
              {Object.entries(periodos).map(([valor, texto]) => <option value={valor} key={valor}>{texto}</option>)}
              <option value="personalizado">Rango personalizado</option>
            </select>
          </label>
          {periodo === 'personalizado' && <>
            <label>Desde<input type="date" required value={desde} onChange={e => setDesde(e.target.value)} /></label>
            <label>Hasta<input type="date" required value={hasta} onChange={e => setHasta(e.target.value)} /></label>
          </>}
        </div>
        <p>El periodo aplica a Serper (opcional). Las fuentes directas leen siempre las notas más recientes.</p>
        <p>La búsqueda diaria automática revisa cada combinación de medio y término una vez cada 7 días. La ejecución manual procesa como máximo 2 búsquedas y 10 artículos.</p>
        {errorPipeline && <p role="alert">{errorPipeline}</p>}
        <button disabled={ejecutando}>Ejecutar pipeline ahora</button>
      </form>
      {ejecutando && <p role="status"><span className="spinner" aria-hidden="true" /> Ejecutando pipeline…</p>}
      {resumen?.estado === 'sin_fuentes' ? (
        <p role="status">No hay fuentes activas. Activa una fuente o habilita Serper en el servidor.</p>
      ) : resumen?.estado === 'sin_consultas' ? (
        <p role="status">No hay consultas activas. Ejecuta <code>sembrar_consultas</code> en el servidor.</p>
      ) : resumen && <div role="status">
        {resumen.estado && <p>Estado: {resumen.estado}</p>}
        <dl>{[
          ['fuentes_leidas', 'Fuentes leídas'],
          ['paginas_leidas', 'Páginas leídas'],
          ['urls_nuevas_listados', 'Notas nuevas en listados'],
          ['sin_coincidencia', 'Notas sin relación con el tema'],
          ['errores_fuente', 'Errores de fuentes'],
          ['consultas_serper', 'Consultas Serper'],
          ['consultas_omitidas', 'Búsquedas omitidas (ya realizadas)'],
          ['duplicados', 'Notas duplicadas evitadas'],
          ['urls_invalidas', 'URLs inválidas'],
          ['urls_fuera_de_medio', 'Resultados de otros sitios'],
          ['urls_redireccion_resueltas', 'Redirecciones de Google resueltas'],
          ['urls_no_resueltas', 'Redirecciones sin resolver'],
          ['consultas_pendientes_hoy', 'Consultas pendientes hoy'],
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
    <section className="panel bloque">
      <h2>Últimas búsquedas</h2>
      {cargandoHistorial ? <p role="status">Cargando búsquedas…</p> :
        errorHistorial ? <p role="alert">{errorHistorial}</p> :
          busquedas.length === 0 ? <p>Serper está desactivado o sin uso</p> : <>
          <Filtros campos={camposHistorial} valores={filtrosHistorial} onChange={setFiltrosHistorial} />
          <p role="status">
            Búsquedas: {visibles.length} · Nuevos: {nuevos} · Búsquedas con 0 resultados: {sinResultados}
          </p>
          {visibles.length === 0 ? (
            <p>No hay búsquedas que coincidan con los filtros.</p>
          ) : (
            <div className="tabla" tabIndex="0" role="region" aria-label="Últimas búsquedas"><table>
              <thead><tr>{[
                'Fecha', 'Medio', 'Término', 'Periodo', 'Página', 'Resultados', 'Nuevos',
                'Redirecciones (resueltas / sin resolver)', 'Otros sitios', 'Estado HTTP',
              ].map(titulo => <th key={titulo} scope="col">{titulo}</th>)}</tr></thead>
              <tbody>{visibles.map((busqueda, indice) => <tr key={busqueda.id ?? `fila-${indice}`}>
                <td>{busqueda.fecha ? formatoFecha.format(new Date(busqueda.fecha)) : '—'}</td>
                <td>{nombreMedio(busqueda) || '—'}</td>
                <td>{busqueda.termino || '—'}</td>
                <td>{textoPeriodo(busqueda.tbs)}</td>
                <td>{busqueda.pagina ?? '—'}</td>
                <td>{busqueda.resultados ?? '—'}</td>
                <td>{busqueda.nuevos ?? '—'}</td>
                <td>{busqueda.resueltas ?? '—'} / {busqueda.no_resueltas ?? '—'}</td>
                <td>{busqueda.fuera_de_medio ?? '—'}</td>
                <td>{busqueda.estado_http ?? busqueda.status_http ?? busqueda.http_status ?? '—'}</td>
              </tr>)}</tbody>
            </table></div>
          )}
        </>}
    </section>
  </>
}
