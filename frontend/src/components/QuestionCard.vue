<script setup>
import { computed, onMounted, ref } from 'vue'
import { LEVEL_LABELS } from '../utils/constants.js'
import { optionLabel } from '../utils/practice.js'

const props = defineProps({
  question: { type: Object, required: true },
  // Nivel del estudiante: puede ser distinto de question.level si ese nivel se agotó (RN-05).
  level: { type: Number, required: true },
  estaEnviando: { type: Boolean, default: false },
  errorMessage: { type: String, default: '' },
})
const emit = defineEmits(['answer'])

const chosenOption = ref(null)
const heading = ref(null)

const haElegido = computed(() => chosenOption.value !== null)
const progressText = computed(() => {
  const { number, total } = props.question
  return `Pregunta ${number} de ${total} · Nivel ${LEVEL_LABELS[props.level]}`
})

onMounted(() => heading.value.focus())
</script>

<template>
  <div>
    <p class="texto-suave avance">
      {{ progressText }}
    </p>
    <progress
      class="barra"
      :value="question.number"
      :max="question.total"
      aria-label="Avance de la práctica"
    />

    <h1
      id="enunciado"
      ref="heading"
      tabindex="-1"
      class="enunciado"
    >
      {{ question.statement }}
    </h1>

    <div
      role="group"
      aria-labelledby="enunciado"
    >
      <button
        v-for="(option, index) in question.options"
        :key="index"
        type="button"
        class="opcion"
        :class="{ 'opcion-elegida': chosenOption === index }"
        :aria-pressed="chosenOption === index"
        :disabled="estaEnviando"
        @click="chosenOption = index"
      >
        {{ optionLabel(index, option) }}
      </button>
    </div>

    <p
      v-if="errorMessage"
      class="alerta-error"
      role="alert"
    >
      {{ errorMessage }}
    </p>

    <button
      type="button"
      class="boton"
      :class="haElegido ? 'boton-primario' : 'boton-secundario sin-elegir'"
      :disabled="!haElegido || estaEnviando"
      @click="emit('answer', chosenOption)"
    >
      {{ estaEnviando ? 'Enviando…' : 'Responder' }}
    </button>
  </div>
</template>

<style scoped>
.avance {
  margin: var(--espacio) 0 4px;
}

.barra {
  display: block;
  width: 100%;
  height: 8px;
  border: none;
  border-radius: 4px;
  overflow: hidden;
  appearance: none;
  background: var(--color-secundario-fondo);
}

.barra::-webkit-progress-bar {
  background: var(--color-secundario-fondo);
}

.barra::-webkit-progress-value {
  background: var(--color-primario);
}

.barra::-moz-progress-bar {
  background: var(--color-primario);
}

.enunciado {
  font-size: 1.25rem;
  overflow-wrap: anywhere;
  white-space: pre-line;
}

/* La elegida se nota por el borde y la negrita, no solo por el color. */
.opcion-elegida {
  border-color: var(--color-primario);
  box-shadow: inset 0 0 0 2px var(--color-primario);
  background: var(--color-elegida-fondo);
  font-weight: 600;
}

.sin-elegir:disabled {
  cursor: not-allowed;
}
</style>
