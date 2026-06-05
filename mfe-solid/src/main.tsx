import { render } from 'solid-js/web'
import Card from './Card'
import './card.css'
import './dev.css'

const root = document.getElementById('root')!
root.innerHTML = `
  <div class="dev-preview dev-preview--solid">
    <div class="dev-preview__banner">
      <strong>Porta 5004 — Solid MFE</strong><br />
      Preview isolado do card Solid. Container completo: <a href="http://localhost:5000">localhost:5000</a>
    </div>
    <div class="dev-preview__content" id="mount"></div>
  </div>
`
render(() => <Card />, document.getElementById('mount')!)
