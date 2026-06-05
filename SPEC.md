# Spec — Micro Frontends com Module Federation (Polyrepo)

> **Objetivo:** demonstração simples de composição de micro frontends em repositórios independentes, usando [`@originjs/vite-plugin-federation`](https://github.com/originjs/vite-plugin-federation), com comunicação via event bus (`mitt`).

---

## 1. Visão geral

| Item | Decisão |
|------|---------|
| Arquitetura | **Polyrepo** — 1 repo por aplicação + 1 repo compartilhado |
| Orquestração | **App Shell (Host)** carrega os remotes em runtime |
| Bundler | **Vite** em todos os projetos |
| Federation | **`@originjs/vite-plugin-federation`** |
| Comunicação | **`mitt`** via pacote compartilhado `@mfe-platform/event-bus` |
| UI | Cards que **emitem** e **escutam** eventos, exibindo na tela o último evento recebido |

### Observação sobre quantidade de MFEs

Você mencionou **3 MFEs**, mas listou **4 frameworks** (Vue, React, Angular, Solid.js). Esta spec adota **4 remotes** (um por framework) + **1 shell**, totalizando **5 apps** e **6 repos** (incluindo o pacote de event bus).

Se preferir manter apenas 3 MFEs, remova um remote (sugestão: Angular, por exigir setup Vite adicional) e ajuste portas/remotes no shell.

---

## 2. Estrutura polyrepo

```
mfe-platform/                    # org ou pasta local (não é monorepo de código)
├── mfe-shell/                   # Host — React + Vite
├── mfe-vue/                     # Remote — Vue 3 + Vite
├── mfe-react/                   # Remote — React + Vite
├── mfe-angular/                 # Remote — Angular + Vite (AnalogJS)
├── mfe-solid/                   # Remote — Solid.js + Vite
└── mfe-event-bus/               # Pacote npm compartilhado (mitt)
```

Cada pasta é um **repositório Git independente**, com CI/CD, versionamento e deploy próprios.

---

## 3. Mapa de portas e URLs (dev local)

| App | Repo | Porta | `remoteEntry.js` |
|-----|------|-------|------------------|
| Shell (host) | `mfe-shell` | `5000` | — |
| Vue MFE | `mfe-vue` | `5001` | `http://localhost:5001/assets/remoteEntry.js` |
| React MFE | `mfe-react` | `5002` | `http://localhost:5002/assets/remoteEntry.js` |
| Angular MFE | `mfe-angular` | `5003` | `http://localhost:5003/assets/remoteEntry.js` |
| Solid MFE | `mfe-solid` | `5004` | `http://localhost:5004/assets/remoteEntry.js` |

> **Dev mode (vite-plugin-federation):** o **host** roda com `vite dev`. Os **remotes** precisam de build contínuo: `vite build --watch` (ou preview do build). O remote não expõe `remoteEntry.js` no dev server bundleless.

---

## 4. Pacote compartilhado — `@mfe-platform/event-bus`

Repo: **`mfe-event-bus`**

```ts
// src/index.ts
import mitt from 'mitt'

/** Eventos tipados da plataforma */
export type MfeEvents = {
  'card:vue:ping': { from: string; message: string; at: number }
  'card:react:ping': { from: string; message: string; at: number }
  'card:angular:ping': { from: string; message: string; at: number }
  'card:solid:ping': { from: string; message: string; at: number }
  'card:broadcast': { from: string; message: string; at: number }
}

export const eventBus = mitt<MfeEvents>()
```

| Campo | Valor |
|-------|-------|
| Dependência | `mitt` (^3.x) |
| Build | `tsup` ou `vite build` (ESM + types) |
| Publicação | npm privado, GitHub Packages, ou `npm link` / `file:` local em dev |

**Requisito crítico:** todos os MFEs devem resolver **a mesma instância** do `eventBus`. No Module Federation, configurar o pacote como `shared` com `singleton: true` em host e remotes.

---

## 5. Contrato de eventos

Cada card emite **apenas seu evento específico** e escuta **todos os eventos de card** (ou um subset) para exibir na UI.

| Evento | Emissor | Payload | Quem escuta |
|--------|---------|---------|-------------|
| `card:vue:ping` | Card Vue | `{ from: 'vue', message, at }` | Shell + todos os cards |
| `card:react:ping` | Card React | `{ from: 'react', message, at }` | Shell + todos os cards |
| `card:angular:ping` | Card Angular | `{ from: 'angular', message, at }` | Shell + todos os cards |
| `card:solid:ping` | Card Solid | `{ from: 'solid', message, at }` | Shell + todos os cards |
| `card:broadcast` | Shell (opcional) | `{ from: 'shell', message, at }` | Todos os cards |

### Comportamento da UI (por card)

1. **Header:** nome do framework + cor identificadora.
2. **Botão "Emitir evento":** dispara o evento específico do card (ex.: Vue → `card:vue:ping`).
3. **Área "Último evento recebido":** lista o último payload recebido (qualquer evento escutado), com:
   - nome do evento
   - `from`
   - `message`
   - timestamp formatado (`at`)

Exemplo visual do card:

```
┌─────────────────────────────┐
│  Vue MFE                    │
│  [ Emitir card:vue:ping ]   │
│                             │
│  Último evento recebido:    │
│  card:react:ping            │
│  from: react                │
│  message: "Olá do React"    │
│  at: 14:32:01               │
└─────────────────────────────┘
```

---

## 6. App Shell (`mfe-shell`)

### Stack

- Vite + React 18 + TypeScript
- `@originjs/vite-plugin-federation` (host)
- `@mfe-platform/event-bus`

### Responsabilidades

- Layout da página (grid 2×2 ou coluna responsiva).
- Carregar dinamicamente os 4 remotes via federation.
- Opcional: card do shell que emite `card:broadcast`.
- Log global de eventos (painel lateral simples — nice-to-have, não obrigatório na v1).

### Federation (host)

```ts
// vite.config.ts (trecho)
federation({
  name: 'shell',
  remotes: {
    mfe_vue: 'http://localhost:5001/assets/remoteEntry.js',
    mfe_react: 'http://localhost:5002/assets/remoteEntry.js',
    mfe_angular: 'http://localhost:5003/assets/remoteEntry.js',
    mfe_solid: 'http://localhost:5004/assets/remoteEntry.js',
  },
  shared: {
    react: { singleton: true, requiredVersion: '^18.0.0' },
    'react-dom': { singleton: true, requiredVersion: '^18.0.0' },
    '@mfe-platform/event-bus': { singleton: true, requiredVersion: '^1.0.0' },
  },
})
```

### Consumo dos remotes

```tsx
const VueCard = lazy(() => import('mfe_vue/Card'))
const ReactCard = lazy(() => import('mfe_react/Card'))
const AngularCard = lazy(() => import('mfe_angular/Card'))
const SolidCard = lazy(() => import('mfe_solid/Card'))
```

Cada remote expõe **um único módulo:** `./Card`.

---

## 7. Remotes (MFEs)

Padrão comum a todos:

| Campo | Valor |
|-------|-------|
| Expõe | `./Card` → componente principal |
| `filename` | `remoteEntry.js` |
| `shared` | framework próprio + `@mfe-platform/event-bus` (singleton) |
| Dev | `vite build --watch` + servir `dist/` (ex.: `vite preview --port 500X`) |

### 7.1 `mfe-vue`

- Vue 3 + `<script setup>` + TypeScript
- Card consome `eventBus` do pacote compartilhado
- `onMounted` → `eventBus.on('*', handler)` ou listeners individuais
- `onUnmounted` → `eventBus.off(...)` (cleanup)

```ts
federation({
  name: 'mfe_vue',
  filename: 'remoteEntry.js',
  exposes: { './Card': './src/Card.vue' },
  shared: {
    vue: { singleton: true },
    '@mfe-platform/event-bus': { singleton: true },
  },
})
```

### 7.2 `mfe-react`

- React 18 + TSX
- Hook `useEffect` para subscribe/unsubscribe
- Mesmo contrato visual e de eventos

```ts
federation({
  name: 'mfe_react',
  filename: 'remoteEntry.js',
  exposes: { './Card': './src/Card.tsx' },
  shared: {
    react: { singleton: true },
    'react-dom': { singleton: true },
    '@mfe-platform/event-bus': { singleton: true },
  },
})
```

### 7.3 `mfe-angular`

- **Angular 17+** com **Vite** via [`@analogjs/vite-plugin-angular`](https://analogjs.org/) (ou stack equivalente compatível com vite-plugin-federation)
- Componente standalone `CardComponent` exposto via wrapper de bootstrap federation
- `ngOnInit` / `ngOnDestroy` para listeners do `eventBus`

> Angular com webpack + `@angular-architects/module-federation` é alternativa válida, mas quebra a uniformidade Vite. Manter Vite em todos os remotes é preferível para esta POC.

### 7.4 `mfe-solid`

- Solid.js + Vite
- `createEffect` + `onCleanup` para listeners
- Mesmo layout de card

```ts
federation({
  name: 'mfe_solid',
  filename: 'remoteEntry.js',
  exposes: { './Card': './src/Card.tsx' },
  shared: {
    'solid-js': { singleton: true },
    '@mfe-platform/event-bus': { singleton: true },
  },
})
```

---

## 8. Fluxo de comunicação

```mermaid
sequenceDiagram
  participant Vue as mfe-vue Card
  participant Bus as eventBus (mitt)
  participant React as mfe-react Card
  participant Shell as mfe-shell

  Vue->>Bus: emit('card:vue:ping', payload)
  Bus->>React: on('card:vue:ping', handler)
  Bus->>Shell: on('card:vue:ping', handler)
  Note over React: UI atualiza "Último evento recebido"
```

- **Desacoplamento:** cards não importam uns aos outros; só o bus compartilhado.
- **Polyrepo:** o bus vive em pacote npm versionado (`@mfe-platform/event-bus@1.x`).
- **Sem props drilling** entre frameworks.

---

## 9. Scripts de desenvolvimento (por repo)

### Shell

```json
{
  "scripts": {
    "dev": "vite --port 5000",
    "build": "vite build",
    "preview": "vite preview --port 5000"
  }
}
```

### Cada remote

```json
{
  "scripts": {
    "dev": "vite build --watch",
    "serve": "vite preview --port 500X",
    "start": "concurrently \"npm run dev\" \"npm run serve\""
  }
}
```

### Ordem de subida (local)

1. Build/watch dos 4 remotes (portas 5001–5004)
2. Shell na porta 5000
3. Abrir `http://localhost:5000`

---

## 10. Deploy (produção — simplificado)

Cada repo publica `dist/` em CDN ou storage estático:

| Repo | Artefato | URL exemplo |
|------|----------|-------------|
| `mfe-vue` | `remoteEntry.js` + chunks | `https://cdn.example.com/vue/assets/remoteEntry.js` |
| `mfe-react` | idem | `https://cdn.example.com/react/assets/remoteEntry.js` |
| … | … | … |
| `mfe-shell` | `index.html` + host bundles | `https://app.example.com` |

O shell recebe URLs dos remotes via **variáveis de ambiente** (`VITE_MFE_VUE_URL`, etc.) injetadas no build — nunca hardcode de produção no código.

```ts
remotes: {
  mfe_vue: env.VITE_MFE_VUE_URL,
  // ...
}
```

---

## 11. Escopo v1 (MVP)

### Incluído

- [ ] 5 repos polyrepo (shell + 4 MFEs + event-bus package)
- [ ] Module Federation host/remote funcional
- [ ] 4 cards com emit/listen via `mitt`
- [ ] Exibição do último evento recebido em cada card
- [ ] Eventos específicos por framework (`card:*:ping`)
- [ ] README mínimo por repo (como rodar)

### Fora de escopo (v1)

- Autenticação / roteamento avançado
- Design system compartilhado
- Testes E2E
- CI/CD completo
- Versionamento semver automático de remotes
- Error boundaries sofisticados
- i18n

---

## 12. Riscos e mitigações

| Risco | Mitigação |
|-------|-----------|
| Instâncias duplicadas do `eventBus` | `shared.singleton: true` + mesma versão do pacote em todos os apps |
| Angular + Vite menos maduro | Documentar setup AnalogJS; fallback para 3 MFEs sem Angular |
| Remote não sobe antes do shell | Script `start:all` na doc ou docker-compose opcional |
| React compartilhado entre shell e mfe-react | `singleton: true` para react/react-dom |
| CORS em dev | `server.cors: true` no Vite de cada remote |

---

## 13. Critérios de aceite

1. Com shell + 4 remotes rodando, a página exibe **4 cards** visíveis.
2. Clicar em **"Emitir"** no card Vue dispara `card:vue:ping` e **todos os outros cards** mostram o evento recebido.
3. O mesmo vale para React, Angular e Solid com seus eventos respectivos.
4. Nenhum MFE importa código de outro MFE diretamente — apenas `@mfe-platform/event-bus` e federation.
5. Cada app roda e faz build **de forma independente** em seu próprio repo.

---

## 14. Próximos passos (implementação)

1. Criar repo `mfe-event-bus` e publicar/local-link v1.0.0
2. Scaffold dos 4 remotes + shell (Vite templates oficiais)
3. Configurar federation em cada `vite.config.ts`
4. Implementar componente `Card` em cada framework
5. Validar fluxo local (build watch + shell dev)
6. Documentar URLs de produção e env vars

---

## Referências

- [vite-plugin-federation](https://github.com/originjs/vite-plugin-federation)
- [mitt](https://github.com/developit/mitt)
- [Module Federation — Webpack docs](https://webpack.js.org/concepts/module-federation/) (conceito base, compatível com o plugin)
