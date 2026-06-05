# MFE Platform

Demo polyrepo de Micro Frontends com [vite-plugin-federation](https://github.com/originjs/vite-plugin-federation) e event bus [`mitt`](https://github.com/developit/mitt).

## Estrutura

```
├── mfe-event-bus/   # @mfe-platform/event-bus (pacote compartilhado)
├── mfe-shell/       # Host React — porta 5000
├── mfe-vue/         # Remote Vue — porta 5001
├── mfe-react/       # Remote React — porta 5002
├── mfe-angular/     # Remote Angular — porta 5003
└── mfe-solid/       # Remote Solid — porta 5004
```

## Setup

```bash
# Na raiz do projeto
npm install
npm run install:all
```

## Rodar tudo

```bash
npm run dev
```

Abra [http://localhost:5000](http://localhost:5000).

> **Nota:** os remotes precisam de build antes do shell consumir o `remoteEntry.js`. O script `dev` faz o build inicial e sobe watch + preview em cada remote.

## Rodar individualmente

```bash
# 1. Event bus
cd mfe-event-bus && npm install && npm run build

# 2. Cada remote (build watch + preview)
cd mfe-vue && npm install && npm run start

# 3. Shell
cd mfe-shell && npm install && npm run dev
```

## Eventos

| Evento | Emissor |
|--------|---------|
| `card:vue:ping` | Vue MFE |
| `card:react:ping` | React MFE |
| `card:angular:ping` | Angular MFE |
| `card:solid:ping` | Solid MFE |
| `card:broadcast` | App Shell |

Cada card emite seu evento e escuta todos, exibindo o último recebido na tela.

## Spec completa

Ver [SPEC.md](./SPEC.md).
