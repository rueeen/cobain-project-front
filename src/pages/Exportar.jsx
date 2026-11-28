import { useState } from 'react'
import api from '../api'

export default function Exportar() {
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function descargar() {
    setCargando(true)
    setError('')
    try {
      const { data } = await api.get('/exportar/excel/', { responseType: 'blob' })
      const fecha = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago' }).format(new Date())
      const url = URL.createObjectURL(data)
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = `observatorio_arica_${fecha}.xlsx`
      document.body.append(enlace)
      enlace.click()
      enlace.remove()
      // El navegador necesita tiempo para iniciar la descarga.
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch {
      setError('No fue posible descargar el Excel.')
    } finally {
      setCargando(false)
    }
  }

  return <>
    <h1>Exportar datos</h1>
    <section className="panel bloque">
      <h2>Libro Excel del observatorio</h2>
      <ul>
        <li><strong>Casos</strong> reúne los registros codificados y sus categorías por alias.</li>
        <li><strong>Articulos</strong> reúne las notas analizadas y los indicadores de cumplimiento de pautas OMS.</li>
        <li><strong>DEIS</strong> reúne los datos oficiales de referencia.</li>
        <li><strong>Resumen</strong> presenta los gráficos del observatorio.</li>
        <li><strong>Instrucciones</strong> explica cómo crear una tabla dinámica.</li>
      </ul>
      <button disabled={cargando} onClick={descargar}>{cargando ? 'Descargando…' : 'Descargar Excel'}</button>
      {error && <p role="alert">{error}</p>}
    </section>
  </>
}
