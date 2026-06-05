import { useEffect, useState } from 'react'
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

const MFE_ID: MfeId = 'react'

export default function Card() {
  const [lastEvent, setLastEvent] = useState<{
    name: MfeEventName
    payload: MfeEvents[MfeEventName]
  } | null>(null)

  const targets = getOtherMfes(MFE_ID)

  useEffect(() => {
    const handlers = CARD_EVENTS.map((eventName) => {
      const handler = (payload: MfeEvents[MfeEventName]) => {
        if (!isEventForMfe(MFE_ID, eventName, payload)) return
        setLastEvent({ name: eventName, payload })
      }
      eventBus.on(eventName, handler)
      return { eventName, handler }
    })

    return () => {
      handlers.forEach(({ eventName, handler }) => eventBus.off(eventName, handler))
    }
  }, [])

  return (
    <div className="mfe-card mfe-card--react">
      <div className="mfe-card__header">React MFE</div>
      <div className="mfe-card__body">
        <div className="mfe-card__details">
          <p><strong>Framework:</strong> React 18 + Hooks</p>
          <p><strong>Porta:</strong> 5002</p>
          <p><strong>Remote:</strong> <code>mfe_react/Card</code></p>
          <p><strong>Render:</strong> <code>useState</code>, <code>useEffect</code>, JSX</p>
        </div>

        <p className="mfe-card__section-title">Comunicação entre MFEs</p>
        <div className="mfe-card__btn-group">
          {targets.map((target) => (
            <button
              key={target.id}
              type="button"
              className="mfe-card__btn mfe-card__btn--target"
              onClick={() => emitToMfe(MFE_ID, target.id)}
            >
              → {target.label}
            </button>
          ))}
        </div>

        <div className="mfe-card__event-box">
          <h4>Último evento recebido</h4>
          {lastEvent ? (
            <>
              <p><strong>evento:</strong> {lastEvent.name}</p>
              <p><strong>from:</strong> {lastEvent.payload.from}</p>
              {lastEvent.name === 'card:message' && (
                <p><strong>to:</strong> {(lastEvent.payload as MfeMessagePayload).to}</p>
              )}
              <p><strong>message:</strong> {lastEvent.payload.message}</p>
              <p><strong>at:</strong> {formatTimestamp(lastEvent.payload.at)}</p>
            </>
          ) : (
            <p className="empty">Nenhum evento recebido ainda</p>
          )}
        </div>
      </div>
    </div>
  )
}
