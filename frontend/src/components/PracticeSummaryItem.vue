<script setup>
import { computed } from 'vue'
import { LEVEL_LABELS } from '../utils/constants.js'
import { estaTerminada } from '../utils/practice.js'
import { formatDate } from '../utils/progress.js'

const props = defineProps({
  session: { type: Object, required: true },
})

const resultText = computed(() => {
  const { accuracyPercent, correctCount, answeredCount } = props.session
  if (accuracyPercent === null) return 'Sin respuestas'
  return `${correctCount} de ${answeredCount} correctas · ${accuracyPercent} %`
})
const stateText = computed(() => {
  const { finalLevel, answeredCount, total } = props.session
  return estaTerminada(props.session)
    ? `Nivel ${LEVEL_LABELS[finalLevel]}`
    : `En curso: ${answeredCount} de ${total} respondidas`
})
const dateText = computed(() => {
  const { startedAt, completedAt } = props.session
  return estaTerminada(props.session)
    ? `Terminada el ${formatDate(completedAt)}`
    : `Empezada el ${formatDate(startedAt)}`
})
</script>

<template>
  <li class="practica">
    <h2 class="tema">
      {{ session.topicName }}
    </h2>
    <p>{{ resultText }}</p>
    <p>{{ stateText }}</p>
    <p
      v-if="session.needsReinforcement"
      class="refuerzo"
    >
      <span aria-hidden="true">⚠</span> Necesita refuerzo
    </p>
    <p class="texto-suave">
      {{ dateText }}
    </p>
  </li>
</template>

<style scoped>
.practica {
  margin-bottom: 12px;
  padding: 10px 12px;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio);
  overflow-wrap: anywhere;
}

.practica p {
  margin: 0;
}

.tema {
  margin: 0;
  font-size: 1rem;
}

.refuerzo {
  font-weight: 600;
}
</style>
