import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import RutaProtegida from './components/RutaProtegida'
import Login from './pages/Login'
import Casos from './pages/Casos'
import Articulos from './pages/Articulos'
import Medios from './pages/Medios'
import Exportar from './pages/Exportar'

const Dashboard = lazy(() => import('./pages/Dashboard'))

export default function App() {
  return <>
    <Navbar />
    <main className="contenedor">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<RutaProtegida />}>
          <Route index element={<Suspense fallback={<p role="status">Cargando resumen…</p>}><Dashboard /></Suspense>} />
          <Route path="/casos" element={<Casos />} />
          <Route path="/articulos" element={<Articulos />} />
          <Route path="/exportar" element={<Exportar />} />
          <Route element={<RutaProtegida staff />}>
            <Route path="/medios" element={<Medios />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
    <Footer />
  </>
}
