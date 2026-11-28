import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import api from '../api'

export default function Login() {
  const [usuario, setUsuario] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const navegar = useNavigate()

  async function entrar(evento) {
    evento.preventDefault()
    setCargando(true)
    setError('')
    try {
      const { data } = await api.post('/token/', { username: usuario, password: contrasena }, { sinSesion: true })
      if (!data.access || !data.refresh) throw new Error('Respuesta de autenticación incompleta')
      localStorage.setItem('access', data.access)
      localStorage.setItem('refresh', data.refresh)
      navegar('/', { replace: true })
    } catch (fallo) {
      setError(fallo.response?.status === 401 ? 'Usuario o contraseña incorrectos.' : 'No fue posible iniciar sesión.')
    } finally {
      setCargando(false)
    }
  }

  if (localStorage.getItem('access')) return <Navigate to="/" replace />
  return <section className="panel login">
    <h1>Iniciar sesión</h1>
    <form onSubmit={entrar}>
      <label>Usuario<input autoComplete="username" required value={usuario} onChange={e => setUsuario(e.target.value)} /></label>
      <label>Contraseña<input type="password" autoComplete="current-password" required value={contrasena} onChange={e => setContrasena(e.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={cargando}>{cargando ? 'Ingresando…' : 'Ingresar'}</button>
    </form>
  </section>
}
