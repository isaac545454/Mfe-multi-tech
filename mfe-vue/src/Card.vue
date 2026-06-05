<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import {
  CARD_EVENTS,
  emitToMfe,
  eventBus,
  formatTimestamp,
  getOtherMfes,
  isEventForMfe,
  type MfeEventName,
  type MfeEvents,
  type MfeId,
  type MfeMessagePayload,
} from '../../shared/event-bus'

const MFE_ID: MfeId = 'vue'

const lastEvent = ref<{ name: MfeEventName; payload: MfeEvents[MfeEventName] } | null>(null)
const targets = getOtherMfes(MFE_ID)

const handlers: Array<{ eventName: MfeEventName; handler: (payload: MfeEvents[MfeEventName]) => void }> = []

onMounted(() => {
  CARD_EVENTS.forEach((eventName) => {
    const handler = (payload: MfeEvents[MfeEventName]) => {
      if (!isEventForMfe(MFE_ID, eventName, payload)) return
      lastEvent.value = { name: eventName, payload }
    }
    eventBus.on(eventName, handler)
    handlers.push({ eventName, handler })
  })
})

onUnmounted(() => {
  handlers.forEach(({ eventName, handler }) => eventBus.off(eventName, handler))
})
</script>

<template>
  <div class="mfe-card mfe-card--vue">
    <div class="mfe-card__header">Vue MFE</div>
    <div class="mfe-card__body">
      <div class="mfe-card__details">
        <p><strong>Framework:</strong> Vue 3 + Composition API</p>
        <p><strong>Porta:</strong> 5001</p>
        <p><strong>Remote:</strong> <code>mfe_vue/Card</code></p>
        <p><strong>Render:</strong> <code>ref()</code>, <code>onMounted()</code>, SFC</p>
      </div>

      <p class="mfe-card__section-title">Comunicação entre MFEs</p>
      <div class="mfe-card__btn-group">
        <button
          v-for="target in targets"
          :key="target.id"
          type="button"
          class="mfe-card__btn mfe-card__btn--target"
          @click="emitToMfe(MFE_ID, target.id)"
        >
          → {{ target.label }}
        </button>
      </div>

      <div class="mfe-card__event-box">
        <h4>Último evento recebido</h4>
        <template v-if="lastEvent">
          <p><strong>evento:</strong> {{ lastEvent.name }}</p>
          <p><strong>from:</strong> {{ lastEvent.payload.from }}</p>
          <p v-if="lastEvent.name === 'card:message'">
            <strong>to:</strong> {{ (lastEvent.payload as MfeMessagePayload).to }}
          </p>
          <p><strong>message:</strong> {{ lastEvent.payload.message }}</p>
          <p><strong>at:</strong> {{ formatTimestamp(lastEvent.payload.at) }}</p>
        </template>
        <p v-else class="empty">Nenhum evento recebido ainda</p>
      </div>
    </div>
  </div>
</template>
