import { createSignal, onCleanup, onMount } from 'solid-js'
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

const MFE_ID: MfeId = 'solid'

export default function Card() {
  const [lastEvent, setLastEvent] = createSignal<{
    name: MfeEventName
    payload: MfeEvents[MfeEventName]
  } | null>(null)

  const targets = getOtherMfes(MFE_ID)

  onMount(() => {
    const handlers = CARD_EVENTS.map((eventName) => {
      const handler = (payload: MfeEvents[MfeEventName]) => {
        if (!isEventForMfe(MFE_ID, eventName, payload)) return
        setLastEvent({ name: eventName, payload })
      }
      eventBus.on(eventName, handler)
      return { eventName, handler }
    })

    onCleanup(() => {
      handlers.forEach(({ eventName, handler }) => eventBus.off(eventName, handler))
    })
  })

  return (
    <div class="mfe-card mfe-card--solid">
      <div class="mfe-card__header">Solid MFE</div>
      <div class="mfe-card__body">
        <div class="mfe-card__details">
          <p><strong>Framework:</strong> SolidJS + Signals</p>
          <p><strong>Porta:</strong> 5004</p>
          <p><strong>Remote:</strong> <code>mfe_solid/Card</code></p>
          <p><strong>Render:</strong> <code>createSignal</code>, fine-grained reactivity</p>
        </div>

        <p class="mfe-card__section-title">Comunicação entre MFEs</p>
        <div class="mfe-card__btn-group">
          {targets.map((target) => (
            <button
              type="button"
              class="mfe-card__btn mfe-card__btn--target"
              onClick={() => emitToMfe(MFE_ID, target.id)}
            >
              → {target.label}
            </button>
          ))}
        </div>

        <div class="mfe-card__event-box">
          <h4>Último evento recebido</h4>
          {lastEvent() ? (
            <>
              <p><strong>evento:</strong> {lastEvent()!.name}</p>
              <p><strong>from:</strong> {lastEvent()!.payload.from}</p>
              {lastEvent()!.name === 'card:message' && (
                <p><strong>to:</strong> {(lastEvent()!.payload as MfeMessagePayload).to}</p>
              )}
              <p><strong>message:</strong> {lastEvent()!.payload.message}</p>
              <p><strong>at:</strong> {formatTimestamp(lastEvent()!.payload.at)}</p>
            </>
          ) : (
            <p class="empty">Nenhum evento recebido ainda</p>
          )}
        </div>
      </div>
    </div>
  )
}
