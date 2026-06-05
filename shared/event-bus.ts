export type MfeId = 'shell' | 'vue' | 'react' | 'angular' | 'solid'

export type ViewableMfeId = 'vue' | 'react' | 'angular' | 'solid'

export type NavMfeChangePayload = {
  mfeId: ViewableMfeId
  from: 'shell'
}

export type MfeMessagePayload = {
  from: MfeId
  to: MfeId
  message: string
  at: number
}

export type MfeEvents = {
  'card:vue:ping': { from: string; message: string; at: number }
  'card:react:ping': { from: string; message: string; at: number }
  'card:angular:ping': { from: string; message: string; at: number }
  'card:solid:ping': { from: string; message: string; at: number }
  'card:broadcast': { from: MfeId; message: string; at: number }
  'card:message': MfeMessagePayload
  'nav:mfe:change': NavMfeChangePayload
}

export type MfeEventName = keyof MfeEvents

type MfeEventBus = {
  on<Key extends MfeEventName>(type: Key, handler: (event: MfeEvents[Key]) => void): void
  off<Key extends MfeEventName>(type: Key, handler: (event: MfeEvents[Key]) => void): void
  emit<Key extends MfeEventName>(type: Key, event: MfeEvents[Key]): void
}

declare global {
  interface Window {
    __MFE_PLATFORM_EVENT_BUS__?: MfeEventBus
  }
}

export const CARD_EVENTS: MfeEventName[] = [
  'card:vue:ping',
  'card:react:ping',
  'card:angular:ping',
  'card:solid:ping',
  'card:broadcast',
  'card:message',
]

export const MFE_TARGETS: { id: MfeId; label: string }[] = [
  { id: 'shell', label: 'Shell' },
  { id: 'vue', label: 'Vue' },
  { id: 'react', label: 'React' },
  { id: 'angular', label: 'Angular' },
  { id: 'solid', label: 'Solid' },
]

export function getEventBus(): MfeEventBus {
  const bus = window.__MFE_PLATFORM_EVENT_BUS__
  if (!bus) {
    throw new Error('[MFE Platform] Event bus não inicializado. Rode pelo shell (porta 5000).')
  }
  return bus
}

export const eventBus: MfeEventBus = {
  on: (type, handler) => getEventBus().on(type, handler),
  off: (type, handler) => getEventBus().off(type, handler),
  emit: (type, event) => getEventBus().emit(type, event),
}

export function getOtherMfes(self: MfeId) {
  return MFE_TARGETS.filter((target) => target.id !== self)
}

export function isEventForMfe(mfeId: MfeId, eventName: MfeEventName, payload: MfeEvents[MfeEventName]): boolean {
  if (eventName === 'card:message') {
    return (payload as MfeMessagePayload).to === mfeId
  }
  return true
}

export function emitToMfe(from: MfeId, to: MfeId) {
  const target = MFE_TARGETS.find((t) => t.id === to)
  eventBus.emit('card:message', {
    from,
    to,
    message: `Mensagem de ${from} → ${target?.label ?? to}`,
    at: Date.now(),
  })
}

export function formatTimestamp(at: number): string {
  return new Date(at).toLocaleTimeString('pt-BR')
}

export const NAV_EVENT = 'nav:mfe:change' as const

export function emitNavChange(mfeId: ViewableMfeId, from: NavMfeChangePayload['from'] = 'shell') {
  const payload: NavMfeChangePayload = { mfeId, from }
  eventBus.emit(NAV_EVENT, payload)

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NAV_EVENT, { detail: payload }))
  }
}

export function onNavChange(handler: (payload: NavMfeChangePayload) => void) {
  eventBus.on(NAV_EVENT, handler)

  const windowHandler = (event: Event) => {
    handler((event as CustomEvent<NavMfeChangePayload>).detail)
  }

  if (typeof window !== 'undefined') {
    window.addEventListener(NAV_EVENT, windowHandler)
  }

  return () => {
    eventBus.off(NAV_EVENT, handler)
    if (typeof window !== 'undefined') {
      window.removeEventListener(NAV_EVENT, windowHandler)
    }
  }
}
