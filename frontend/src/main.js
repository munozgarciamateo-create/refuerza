import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler } from './services/api.js'
import { useAuthStore } from './stores/auth.js'
import './styles/main.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)

// Un 401 con sesión (token vencido o inválido) cierra la sesión y vuelve al login.
setUnauthorizedHandler(() => {
  useAuthStore().logout()
  router.push({ name: 'login' })
})

app.mount('#app')
