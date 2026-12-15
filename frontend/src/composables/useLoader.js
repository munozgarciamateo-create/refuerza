import { ref } from 'vue'
import { messageForError } from '../utils/errorMessages.js'

// Carga datos para una pantalla. Solo cuenta la última carga pedida: si mientras tanto se
// abrió otro curso o estudiante, la respuesta anterior se ignora.
export function useLoader(fetchData, messagesByStatus) {
  const data = ref(null)
  const estaCargando = ref(true)
  const loadError = ref('')
  let latestRequest = 0

  async function load() {
    latestRequest += 1
    const request = latestRequest
    const sigueVigente = () => request === latestRequest
    estaCargando.value = true
    loadError.value = ''
    try {
      const result = await fetchData()
      if (sigueVigente()) data.value = result
    } catch (error) {
      if (sigueVigente()) loadError.value = messageForError(error, messagesByStatus)
    } finally {
      if (sigueVigente()) estaCargando.value = false
    }
  }

  return { data, estaCargando, loadError, load }
}
