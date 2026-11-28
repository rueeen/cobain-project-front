import axios from 'axios'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 30000 })
let renovacion
let versionSesion = 0

export function cerrarSesion() {
  versionSesion++
  renovacion = undefined
  localStorage.removeItem('access')
  localStorage.removeItem('refresh')
}

export function esStaff() {
  try {
    const segmento = localStorage.getItem('access').split('.')[1]
    const datos = JSON.parse(atob(segmento.replace(/-/g, '+').replace(/_/g, '/')))
    return datos.is_staff === true
  } catch {
    return false
  }
}

api.interceptors.request.use(config => {
  const token = localStorage.getItem('access')
  if (!config.sinSesion) {
    config.versionSesion = versionSesion
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(respuesta => respuesta, async error => {
  const solicitud = error.config
  if (error.response?.status !== 401 || !solicitud || solicitud.sinSesion) throw error

  const version = solicitud.versionSesion
  if (version !== versionSesion) throw error

  try {
    if (solicitud.reintentada) throw error
    solicitud.reintentada = true
    const access = localStorage.getItem('access')
    // Otra solicitud puede haber renovado ya el token que produjo el 401.
    if (!access || solicitud.headers.Authorization === `Bearer ${access}`) {
      if (!renovacion) {
        const refresh = localStorage.getItem('refresh')
        if (!refresh) throw error
        renovacion = api.post('/token/refresh/', { refresh }, { sinSesion: true })
          .then(({ data }) => {
            if (version !== versionSesion || !data.access) throw error
            localStorage.setItem('access', data.access)
            if (data.refresh) localStorage.setItem('refresh', data.refresh)
          })
          .finally(() => {
            if (version === versionSesion) renovacion = undefined
          })
      }
      await renovacion
    }
    if (version !== versionSesion) throw error
    return api(solicitud)
  } catch (fallo) {
    if (version === versionSesion) {
      cerrarSesion()
      window.location.replace('/login')
    }
    throw fallo
  }
})

export default api
