<script setup>
import { computed, onMounted, ref } from 'vue'
import { LEVEL_LABELS } from '../utils/constants.js'
import { accuracyPercent } from '../utils/practice.js'

const props = defineProps({
  session: { type: Object, required: true },
  estaIniciando: { type: Boolean, default: false },
  errorMessage: { type: String, default: '' },
})
const emit = defineEmits(['continue', 'exit'])

const heading = ref(null)

// Se usan las respondidas: es el total de la sesión, salvo que se hayan archivado
// ejercicios a mitad de la práctica (RN-08).
const percent = computed(() =>
  accuracyPercent(props.session.correctCount, props.session.answeredCount),
)
const tieneRespuestas = computed(() => percent.value !== null)
const title = computed(() =>
  tieneRespuestas.value
    ? `${props.session.correctCount} de ${props.session.answeredCount} correctas`
    : 'No respondiste preguntas',
)

onMounted(() => heading.value.focus())
</script>

<template>
  <div>
    <h1
      ref="heading"
      tabindex="-1"
    >
      {{ title }}
    </h1>
    <p
      v-if="tieneRespuestas"
      class="porcentaje"
    >
      {{ percent }} %
    </p>
    <p>
      Nivel alcanzado: <strong>{{ LEVEL_LABELS[session.finalLevel] }}</strong>
    </p>

    <p
      v-if="errorMessage"
      class="alerta-error"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <button
      type="button"
      class="boton boton-primario"
      :disabled="estaIniciando"
      @click="emit('continue')"
    >
      Seguir practicando
    </button>
    <button
      type="button"
      class="boton boton-secundario"
      @click="emit('exit')"
    >
      Volver a temas
    </button>
  </div>
</template>

<style scoped>
.porcentaje {
  margin: 0;
  color: var(--color-exito);
  font-size: 3rem;
  font-weight: 700;
  line-height: 1.2;
}
</style>
