<script setup>
import { computed, onMounted, ref } from 'vue'
import { optionLabel } from '../utils/practice.js'

const props = defineProps({
  question: { type: Object, required: true },
  result: { type: Object, required: true },
  levelMessage: { type: String, default: '' },
  esUltima: { type: Boolean, default: false },
})
const emit = defineEmits(['next'])

const heading = ref(null)

const correctAnswer = computed(() => {
  const { correctOption } = props.result
  return optionLabel(correctOption, props.question.options[correctOption])
})

onMounted(() => heading.value.focus())
</script>

<template>
  <div>
    <h1
      ref="heading"
      tabindex="-1"
      class="veredicto"
      :class="result.isCorrect ? 'veredicto-correcto' : 'veredicto-incorrecto'"
    >
      {{ result.isCorrect ? '✓ ¡Correcto!' : '✗ No es correcta' }}
    </h1>

    <p class="destacado">
      Respuesta correcta: {{ correctAnswer }}
    </p>
    <p class="destacado titulo-explicacion">
      Por qué:
    </p>
    <p class="explicacion">
      {{ result.explanation }}
    </p>

    <p
      v-if="!result.isCorrect"
      class="nota"
    >
      Ahora intenta uno parecido para comprobar que entendiste.
    </p>

    <p
      v-if="levelMessage"
      class="nota destacado"
    >
      {{ levelMessage }}
    </p>

    <button
      type="button"
      class="boton boton-primario"
      @click="emit('next')"
    >
      {{ esUltima ? 'Ver resumen' : 'Siguiente pregunta' }}
    </button>
  </div>
</template>

<style scoped>
.veredicto {
  padding: 12px;
  border: 1px solid currentcolor;
  border-radius: var(--radio);
  font-size: 1.125rem;
}

.veredicto-correcto {
  background: var(--color-exito-fondo);
  color: var(--color-exito);
}

.veredicto-incorrecto {
  background: var(--color-error-fondo);
  color: var(--color-error);
}

.destacado {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.titulo-explicacion {
  margin-bottom: 4px;
}

.explicacion {
  margin-top: 0;
  overflow-wrap: anywhere;
  white-space: pre-line;
}
</style>
