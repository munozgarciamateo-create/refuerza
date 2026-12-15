import { defineStore } from 'pinia'
import api from '../services/api.js'
import { LOGIN_PATH, ROLES, TOKEN_STORAGE_KEY } from '../utils/constants.js'

// El token va en sessionStorage y no en localStorage: muchos estudiantes usan un celular
// prestado y así la sesión se borra al cerrar la pestaña, en vez de quedar abierta para
// quien use el celular después. Solo se guarda el token; el usuario se pide a /auth/me
// para no dejar el nombre del menor en el navegador.
export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: sessionStorage.getItem(TOKEN_STORAGE_KEY),
    user: null,
  }),

  getters: {
    estaAutenticado: (state) => Boolean(state.token && state.user),
    esDocente: (state) => state.user?.role === ROLES.TEACHER,
    esEstudiante: (state) => state.user?.role === ROLES.STUDENT,
  },

  actions: {
    async login(login, password) {
      const { data } = await api.post(LOGIN_PATH, { login, password })
      sessionStorage.setItem(TOKEN_STORAGE_KEY, data.token)
      this.token = data.token
      this.user = data.user
    },

    async loadMe() {
      const { data } = await api.get('/auth/me')
      this.user = data.user
    },

    logout() {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY)
      this.token = null
      this.user = null
    },
  },
})
