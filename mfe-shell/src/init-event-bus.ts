import mitt from 'mitt'
import type { MfeEvents } from '../../shared/event-bus'

export function initEventBus() {
  if (typeof window === 'undefined') return

  if (!window.__MFE_PLATFORM_EVENT_BUS__) {
    window.__MFE_PLATFORM_EVENT_BUS__ = mitt<MfeEvents>()
  }
}
