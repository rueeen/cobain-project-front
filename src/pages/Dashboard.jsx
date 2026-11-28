import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Filtros, { aliasCategoria, filtrosDemograficos, parametros } from '../components/Filtros'
import TarjetaResumen from '../components/TarjetaResumen'
import api from '../api'

const colores = ['#315676', '#608696', '#507363', '#82719c', '#9a774d']

function GraficoBarras({ titulo, filas, eje, series }) {
  return <section className="panel grafico">
    <h2>{titulo}</h2>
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
  </section>
}

export default function Dashboard() {
  const [resumen, setResumen] = useState(null)
  const [errorResumen, setErrorResumen] = useState('')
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

  const categorias = (datos?.por_categoria ?? []).flatMap(({ categoria_alias, total }, indice) => {
    const alias = aliasCategoria(categoria_alias)
    return alias === '—' || !Number.isFinite(total) || total <= 0
      ? [] : [{ alias, total, fill: colores[indice % colores.length] }]
  })

  return <>
    <h1>Resumen del observatorio</h1>
    {errorResumen && <p role="alert">{errorResumen}</p>}
    {!resumen && !errorResumen && <p role="status">Cargando resumen…</p>}
    <dl className="tarjetas">
      <TarjetaResumen titulo="Casos registrados" valor={resumen?.casos_registrados} />
      <TarjetaResumen titulo="Artículos analizados" valor={resumen?.articulos_analizados} />
      <TarjetaResumen titulo="Último pipeline" valor={resumen?.ultimo_pipeline} />
      <TarjetaResumen titulo="Consultas Serper este mes" valor={resumen?.consultas_serper_mes} />
    </dl>
    <Filtros campos={filtrosDemograficos} valores={valores} onChange={setValores} />
    {cargando && <p role="status">Cargando estadísticas…</p>}
    {error && <p role="alert">{error}</p>}
    {!cargando && !error && datos && <div className="graficos">
      <GraficoBarras titulo="Casos por año · prensa y DEIS" filas={datos.por_anio ?? []} eje="anio" series={[
        { clave: 'prensa', nombre: 'Prensa' }, { clave: 'deis', nombre: 'DEIS' },
      ]} />
      <GraficoBarras titulo="Casos por tramo etario y sexo" filas={datos.por_tramo ?? []} eje="tramo" series={[
        { clave: 'masculino', nombre: 'Masculino' }, { clave: 'femenino', nombre: 'Femenino' },
        { clave: 'sin_informacion', nombre: 'Sin información' },
      ]} />
      <section className="panel grafico">
        <h2>Distribución por categoría</h2>
        {categorias.length ? <ResponsiveContainer width="100%" height={290}>
          <PieChart><Pie data={categorias} dataKey="total" nameKey="alias" outerRadius={92} /><Tooltip /><Legend /></PieChart>
        </ResponsiveContainer> : <p>Sin categorías disponibles.</p>}
      </section>
      <GraficoBarras titulo="Notas por medio y cumplimiento OMS" filas={datos.por_medio ?? []} eje="medio" series={[
        { clave: 'notas', nombre: 'Notas' }, { clave: 'porcentaje_oms', nombre: 'Cumplimiento OMS', porcentaje: true },
      ]} />
    </div>}
    <p className="aviso">Los datos de prensa subestiman los casos reales. La fuente oficial de referencia es el DEIS (MINSAL).</p>
  </>
}
