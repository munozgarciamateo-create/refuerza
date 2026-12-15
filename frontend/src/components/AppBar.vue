<script setup>
defineProps({
  title: { type: String, required: true },
})
</script>

<template>
  <header class="app-bar">
    <p class="app-bar__titulo">
      {{ title }}
    </p>
  </header>
</template>

<style scoped>
.app-bar {
  background: var(--color-primario);
  color: var(--color-sobre-primario);
  border-radius: var(--radio);
  padding: 12px var(--espacio);
}

.app-bar__titulo {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
}
</style>
