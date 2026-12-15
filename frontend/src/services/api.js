import axios from 'axios'
import { HTTP_STATUS, LOGIN_PATH, TOKEN_STORAGE_KEY } from '../utils/constants.js'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

// main.js registra aquí qué hacer con una sesión vencida (cerrar sesión e ir al login).
// Así este módulo no importa el store ni el router y no hay dependencias circulares.
let onUnauthorized = () => {}

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

function addToken(config) {
  const token = sessionStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
}

// El 401 del login es "Credenciales inválidas": lo muestra la vista, no es una sesión vencida.
function isExpiredSession(error) {
  const esNoAutorizado = error.response?.status === HTTP_STATUS.UNAUTHORIZED
  const esLogin = error.config?.url === LOGIN_PATH
  const teniaToken = Boolean(sessionStorage.getItem(TOKEN_STORAGE_KEY))
  return esNoAutorizado && teniaToken && !esLogin
}

function handleError(error) {
  if (isExpiredSession(error)) {
    onUnauthorized()
  }
  return Promise.reject(error)
}

api.interceptors.request.use(addToken)
api.interceptors.response.use((response) => response, handleError)

export default api
