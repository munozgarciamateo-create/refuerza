<script setup>
import { reinforcementLabel, topicProgressText } from '../utils/progress.js'

defineProps({
  student: { type: Object, required: true },
})
const emit = defineEmits(['select'])
</script>

<template>
  <button
    type="button"
    class="opcion"
    :class="{ 'con-refuerzo': student.needsReinforcement }"
    @click="emit('select')"
  >
    <span class="linea nombre">{{ student.displayName }} <span aria-hidden="true">›</span></span>
    <span
      v-if="student.needsReinforcement"
      class="linea etiqueta"
    >
      <span aria-hidden="true">⚠</span> {{ reinforcementLabel(student.topics) }}
    </span>
    <span
      v-for="topic in student.topics"
      :key="topic.topicId"
      class="linea texto-suave"
    >
      {{ topicProgressText(topic) }}
    </span>
  </button>
</template>

<style scoped>
/* Dentro de un botón solo se permiten elementos de texto: por eso son span en bloque. */
.linea {
  display: block;
}

.nombre {
  font-weight: 600;
}

/* Se nota por el borde grueso, el icono y el texto, no solo por el color. */
.con-refuerzo {
  border-color: var(--color-aviso-borde);
  border-left-width: 6px;
}

.etiqueta {
  margin: 4px 0;
  padding: 4px 8px;
  border-radius: var(--radio);
  background: var(--color-aviso-fondo);
  font-weight: 600;
}
</style>
