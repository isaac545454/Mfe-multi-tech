import { useEffect, useRef, useState } from 'react'
import { emitNavChange, onNavChange } from '../../shared/event-bus'
import {
  attachMfeShadow,
  createShadowMountPoint,
  getFederationCssUrls,
  injectStylesIntoShadow,
} from '../../shared/shadow-mount'

type MfeId = 'vue' | 'react' | 'angular' | 'solid'

const MFES: { id: MfeId; label: string; remoteName: string }[] = [
  { id: 'vue', label: 'Vue', remoteName: 'mfe_vue' },
  { id: 'react', label: 'React', remoteName: 'mfe_react' },
  { id: 'angular', label: 'Angular', remoteName: 'mfe_angular' },
  { id: 'solid', label: 'Solid', remoteName: 'mfe_solid' },
]

type MountFn = (container: HTMLElement) => void | (() => void) | Promise<void | (() => void)>
type RemoteModule = { mount?: MountFn; default?: { mount?: MountFn } }

function resolveMount(mod: RemoteModule): MountFn {
  const mount = mod.mount ?? mod.default?.mount
  if (typeof mount !== 'function') {
    throw new Error('Remote não exporta mount')
  }
  return mount
}

const MFE_LOADERS: Record<MfeId, () => Promise<RemoteModule>> = {
  vue: () => import('mfe_vue/Card'),
  react: () => import('mfe_react/Card'),
  angular: () => import('mfe_angular/Card'),
  solid: () => import('mfe_solid/Card'),
}

type MfeSlotProps = {
  remoteName: string
  loader: () => Promise<RemoteModule>
  label: string
  visible: boolean
  shouldLoad: boolean
}

function MfeSlot({ remoteName, loader, label, visible, shouldLoad }: MfeSlotProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const mountedRef = useRef(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!shouldLoad || mountedRef.current) return

    let cleanup: (() => void) | undefined
    let cancelled = false

    mountedRef.current = true
    setStatus('loading')
    setError(null)

    loader()
      .then(async (mod) => {
        if (cancelled || !hostRef.current) {
          throw new Error('Container não disponível')
        }

        const shadow = attachMfeShadow(hostRef.current)
        injectStylesIntoShadow(shadow, getFederationCssUrls(remoteName))
        const mountPoint = createShadowMountPoint(shadow)

        const result = resolveMount(mod)(mountPoint)
        if (result instanceof Promise) {
          cleanup = (await result) ?? undefined
        } else {
          cleanup = result ?? undefined
        }

        if (!cancelled) setStatus('ready')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        mountedRef.current = false
        const message = err instanceof Error ? err.message : String(err)
        setError(message)
        setStatus('error')
        console.error(`[MfeSlot] Falha ao carregar ${label}:`, err)
      })

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [shouldLoad, loader, label, remoteName])

  const showLoading = visible && status === 'loading'
  const showError = visible && status === 'error'

  return (
    <div className={`mfe-slot${visible ? '' : ' mfe-slot--hidden'}`}>
      {showLoading && (
        <div className="remote-loading">Carregando {label}…</div>
      )}
      {showError && (
        <div className="remote-error">
          <strong>Erro ao carregar {label}</strong>
          <p>{error}</p>
          <p className="remote-error__hint">
            Verifique se todos os remotes estão nas portas corretas (5001–5004) e reinicie com <code>npm run dev</code>
          </p>
        </div>
      )}
      <div
        ref={hostRef}
        className="remote-mount"
        style={{ display: status === 'ready' ? 'block' : 'none' }}
      />
    </div>
  )
}

export default function App() {
  const [activeMfe, setActiveMfe] = useState<MfeId>('vue')
  const [visited, setVisited] = useState<Set<MfeId>>(() => new Set(['vue']))

  useEffect(() => onNavChange(({ mfeId }) => setActiveMfe(mfeId)), [])

  useEffect(() => {
    setVisited((prev) => (prev.has(activeMfe) ? prev : new Set(prev).add(activeMfe)))
  }, [activeMfe])

  const activeLabel = MFES.find((mfe) => mfe.id === activeMfe)?.label ?? activeMfe

  return (
    <div className="shell">
      <aside className="shell__sidebar">
        <nav className="sidebar">
          <ul className="sidebar__nav">
            {MFES.map((mfe) => (
              <li key={mfe.id}>
                <button
                  type="button"
                  className={`sidebar__btn sidebar__btn--${mfe.id}${activeMfe === mfe.id ? ' sidebar__btn--active' : ''}`}
                  onClick={() => emitNavChange(mfe.id)}
                >
                  <span className="sidebar__btn-dot" />
                  {mfe.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <main className="shell__main">
        <header className="shell__header">
          <h1>{activeLabel}</h1>
          <p>Container — MFEs isolados via Shadow DOM, montados uma vez por aba</p>
        </header>

        <div className="shell__content">
          {MFES.map((mfe) => (
            <MfeSlot
              key={mfe.id}
              remoteName={mfe.remoteName}
              loader={MFE_LOADERS[mfe.id]}
              label={mfe.label}
              visible={activeMfe === mfe.id}
              shouldLoad={visited.has(mfe.id)}
            />
          ))}
        </div>
      </main>
    </div>
  )
}
