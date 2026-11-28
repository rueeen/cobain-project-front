import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Filtros, { aliasCategoria, filtrosDemograficos, opcionesSexo, parametros, tramos } from '../components/Filtros'
import TarjetaResumen from '../components/TarjetaResumen'
import api from '../api'
import EstadoDeis from '../components/EstadoDeis'

const colores = ['#315676', '#608696', '#507363', '#82719c', '#9a774d']

const formatoPipeline = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Santiago',
})

function textoPipeline(pipeline) {
  if (!pipeline) return '—'
  const fecha = new Date(pipeline.fin ?? pipeline.inicio)
  return Number.isNaN(fecha.getTime()) ? pipeline.estado : `${formatoPipeline.format(fecha)} · ${pipeline.estado}`
}

function agruparTramos(filas) {
  const grupos = new Map()
  for (const { tramo, sexo, cantidad } of filas) {
    const fila = grupos.get(tramo) ?? { tramo, M: 0, F: 0, 'Sin dato': 0 }
    fila[sexo] = cantidad
    grupos.set(tramo, fila)
  }
  return tramos.filter(tramo => grupos.has(tramo)).map(tramo => grupos.get(tramo))
}

function GraficoBarras({ titulo, filas, eje, series, children, nota }) {
  return <section className="panel grafico">
    <h2>{titulo}</h2>
    {children}
    {filas.length ? <ResponsiveContainer width="100%" height={290}>
      <BarChart data={filas} margin={{ bottom: 22 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey={eje} interval="preserveStartEnd" />
        <YAxis yAxisId="cantidad" allowDecimals={false} width={42} />
        {series.some(serie => serie.porcentaje) && <YAxis yAxisId="porcentaje" orientation="right" width={50} domain={[0, 100]} unit="%" />}
        <Tooltip />
        <Legend />
        {series.map(({ clave, nombre, porcentaje }, indice) =>
          <Bar key={clave} dataKey={clave} name={nombre} yAxisId={porcentaje ? 'porcentaje' : 'cantidad'} unit={porcentaje ? '%' : undefined} fill={colores[indice]} />)}
      </BarChart>
    </ResponsiveContainer> : <p>Sin datos para mostrar.</p>}
    {nota && <p>{nota}</p>}
  </section>
}

export default function Dashboard() {
  const [resumen, setResumen] = useState(null)
  const [errorResumen, setErrorResumen] = useState('')
  const [deis, setDeis] = useState(null)
  const [errorDeis, setErrorDeis] = useState('')
  const [cargandoDeis, setCargandoDeis] = useState(true)
  const [tipoMedio, setTipoMedio] = useState('')
  const [valores, setValores] = useState({})
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const control = new AbortController()
    async function cargarResumen() {
      try {
        const { data } = await api.get('/resumen/', { signal: control.signal })
        setResumen(data)
      } catch {
        if (!control.signal.aborted) setErrorResumen('No fue posible cargar el resumen.')
      }
    }
    cargarResumen()
    return () => control.abort()
  }, [])

  useEffect(() => {
    const control = new AbortController()
    async function cargarDeis() {
      try {
        const { data } = await api.get('/deis/estado/', { signal: control.signal })
        setDeis(data)
      } catch {
        if (!control.signal.aborted) setErrorDeis('No fue posible consultar el estado del DEIS.')
      } finally {
        if (!control.signal.aborted) setCargandoDeis(false)
      }
    }
    cargarDeis()
    return () => control.abort()
  }, [])

  useEffect(() => {
    const control = new AbortController()
    async function cargarEstadisticas() {
      setCargando(true)
      setError('')
      try {
        const { data } = await api.get('/estadisticas/', { params: parametros(valores), signal: control.signal })
        setDatos(data)
      } catch {
        if (!control.signal.aborted) setError('No fue posible cargar las estadísticas.')
      } finally {
        if (!control.signal.aborted) setCargando(false)
      }
    }
    cargarEstadisticas()
    return () => control.abort()
  }, [valores])

  const casosPorAnio = (datos?.por_anio ?? []).map(fila => ({
    ...fila, deis: fila.deis ?? 0, etiquetaAnio: `${fila.anio}${fila.deis_preliminar ? '*' : ''}`,
  }))
  const categorias = (datos?.por_alias ?? []).flatMap(({ alias: valor, cantidad }, indice) => {
    const alias = aliasCategoria(valor)
    return alias === '—' || !Number.isFinite(cantidad) || cantidad <= 0
      ? [] : [{ alias, cantidad, fill: colores[indice % colores.length] }]
  })

  return <>
    <h1>Resumen del observatorio</h1>
    {errorResumen && <p role="alert">{errorResumen}</p>}
    {!resumen && !errorResumen && <p role="status">Cargando resumen…</p>}
    <dl className="tarjetas">
      <TarjetaResumen titulo="Casos registrados" valor={resumen?.casos} />
      <TarjetaResumen titulo="Artículos analizados" valor={resumen?.articulos_analizados} />
      <TarjetaResumen titulo="Último pipeline" valor={textoPipeline(resumen?.ultimo_pipeline)} />
      <TarjetaResumen titulo="Consultas Serper este mes" valor={resumen?.consultas_serper_mes} />
      <TarjetaResumen titulo="Duplicados evitados" valor={resumen?.articulos_duplicados} />
      <TarjetaResumen titulo="Pendientes de reintento" valor={resumen?.pendientes_reintento} />
      <TarjetaResumen titulo="Notas descartadas por prefiltro" valor={resumen?.articulos_sin_coincidencia} />
    </dl>
    <EstadoDeis datos={deis} error={errorDeis} cargando={cargandoDeis} />
    <Filtros campos={filtrosDemograficos} valores={valores} onChange={setValores} />
    {cargando && <p role="status">Cargando estadísticas…</p>}
    {error && <p role="alert">{error}</p>}
    {!cargando && !error && datos && <div className="graficos">
      <GraficoBarras titulo="Casos por año · prensa y DEIS" filas={casosPorAnio} eje="etiquetaAnio"
        nota={casosPorAnio.some(fila => fila.deis_preliminar) ? '* Cifras DEIS preliminares.' : undefined} series={[
        { clave: 'prensa', nombre: 'Prensa' }, { clave: 'deis', nombre: 'DEIS' },
      ]} />
      <GraficoBarras titulo="Casos por tramo etario y sexo" filas={agruparTramos(datos.por_tramo_sexo ?? [])} eje="tramo"
        series={opcionesSexo.map(({ valor, etiqueta }) => ({ clave: valor, nombre: etiqueta }))} />
      <section className="panel grafico">
        <h2>Distribución por categoría</h2>
        {categorias.length ? <ResponsiveContainer width="100%" height={290}>
          <PieChart><Pie data={categorias} dataKey="cantidad" nameKey="alias" outerRadius={92} /><Tooltip /><Legend /></PieChart>
        </ResponsiveContainer> : <p>Sin categorías disponibles.</p>}
      </section>
      <GraficoBarras titulo="Notas por medio y cumplimiento OMS" filas={(datos.por_medio ?? []).filter(medio => !tipoMedio || medio.tipo === tipoMedio)} eje="medio" series={[
        { clave: 'notas', nombre: 'Notas' }, { clave: 'porcentaje_oms', nombre: 'Cumplimiento OMS', porcentaje: true },
      ]}>
        <label className="filtro-grafico">Tipo de medio
          <select value={tipoMedio} onChange={e => setTipoMedio(e.target.value)}>
            <option value="">Todos</option>
            <option value="local">Locales</option>
            <option value="nacional">Nacionales</option>
          </select>
        </label>
      </GraficoBarras>
    </div>}
    <p className="aviso">Los datos de prensa subestiman los casos reales. La fuente oficial de referencia es el DEIS (MINSAL).</p>
  </>
}
