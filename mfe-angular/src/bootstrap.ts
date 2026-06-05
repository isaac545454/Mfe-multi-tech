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
import './card.css'

const MFE_ID: MfeId = 'angular'

export async function mount(container: HTMLElement): Promise<() => void> {
  const targets = getOtherMfes(MFE_ID)

  container.innerHTML = `
    <div class="mfe-card mfe-card--angular">
      <div class="mfe-card__header">Angular MFE</div>
      <div class="mfe-card__body">
        <div class="mfe-card__details">
          <p><strong>Framework:</strong> Angular (Vanilla TS bootstrap)</p>
          <p><strong>Porta:</strong> 5003</p>
          <p><strong>Remote:</strong> <code>mfe_angular/Card</code></p>
          <p><strong>Render:</strong> DOM imperativo, sem runtime Angular</p>
        </div>

        <p class="mfe-card__section-title">Comunicação entre MFEs</p>
        <div class="mfe-card__btn-group" data-btn-group>
          ${targets.map((target) => `
            <button type="button" class="mfe-card__btn mfe-card__btn--target" data-target="${target.id}">
              → ${target.label}
            </button>
          `).join('')}
        </div>
        <div class="mfe-card__event-box">
          <h4>Último evento recebido</h4>
          <div data-event-display>
            <p class="empty">Nenhum evento recebido ainda</p>
          </div>
        </div>
      </div>
    </div>
  `

  const display = container.querySelector('[data-event-display]')!
  const targetButtons = container.querySelectorAll<HTMLButtonElement>('[data-target]')

  const handlers = CARD_EVENTS.map((eventName) => {
    const handler = (payload: MfeEvents[MfeEventName]) => {
      if (!isEventForMfe(MFE_ID, eventName, payload)) return

      const toLine = eventName === 'card:message'
        ? `<p><strong>to:</strong> ${(payload as MfeMessagePayload).to}</p>`
        : ''

      display.innerHTML = `
        <p><strong>evento:</strong> ${eventName}</p>
        <p><strong>from:</strong> ${payload.from}</p>
        ${toLine}
        <p><strong>message:</strong> ${payload.message}</p>
        <p><strong>at:</strong> ${formatTimestamp(payload.at)}</p>
      `
    }
    eventBus.on(eventName, handler)
    return { eventName, handler }
  })

  const onTargetClick = (event: Event) => {
    const target = (event.currentTarget as HTMLButtonElement).dataset.target as MfeId
    emitToMfe(MFE_ID, target)
  }

  targetButtons.forEach((btn) => btn.addEventListener('click', onTargetClick))

  return () => {
    handlers.forEach(({ eventName, handler }) => eventBus.off(eventName, handler))
    targetButtons.forEach((btn) => btn.removeEventListener('click', onTargetClick))
    container.innerHTML = ''
  }
}
