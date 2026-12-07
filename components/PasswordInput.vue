<script setup lang="ts">
import { ref } from 'vue';
import { t } from '../lib/i18n';

const model = defineModel<string>({ required: true });
const visible = ref(false);

defineExpose({ hide: () => (visible.value = false) });
</script>

<template>
  <span class="password">
    <input v-model="model" :type="visible ? 'text' : 'password'" />
    <button
      type="button"
      :title="visible ? t('hidePassword') : t('showPassword')"
      :aria-label="visible ? t('hidePassword') : t('showPassword')"
      :aria-pressed="visible"
      @click="visible = !visible"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        <path v-if="visible" d="M4 4l16 16" />
      </svg>
    </button>
  </span>
</template>

<style scoped>
.password {
  position: relative;
  display: flex;
}

input {
  padding-right: 36px;
  /* Hides Firefox's own reveal button (layout.forms.reveal-password-button.enabled). */
  appearance: textfield;
}

input::-ms-reveal {
  display: none;
}

button {
  position: absolute;
  top: 50%;
  right: 4px;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  background: none;
  color: var(--muted);
  transform: translateY(-50%);
}

button:hover {
  color: var(--fg);
}

svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
}
</style>
