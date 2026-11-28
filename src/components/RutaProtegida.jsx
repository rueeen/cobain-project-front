import { Navigate, Outlet } from 'react-router-dom'
import { esStaff } from '../api'

export default function RutaProtegida({ staff = false }) {
  if (!localStorage.getItem('access')) return <Navigate to="/login" replace />
  if (staff && !esStaff()) return <Navigate to="/" replace />
  return <Outlet />
}
