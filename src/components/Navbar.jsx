import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { cerrarSesion, esStaff } from '../api'

export default function Navbar() {
  useLocation()
  const navegar = useNavigate()
  return <header>
    <div className="contenedor cabecera">
      <Link to="/" className="marca">Observatorio de Prevención — Arica</Link>
      {localStorage.getItem('access') && <nav aria-label="Navegación principal">
        <NavLink to="/" end>Resumen</NavLink>
        <NavLink to="/casos">Casos</NavLink>
        <NavLink to="/articulos">Artículos</NavLink>
        {esStaff() && <NavLink to="/medios">Medios</NavLink>}
        <NavLink to="/exportar">Exportar</NavLink>
        <button className="secundario" onClick={() => {
          cerrarSesion()
          navegar('/login', { replace: true })
        }}>Cerrar sesión</button>
      </nav>}
    </div>
  </header>
}
