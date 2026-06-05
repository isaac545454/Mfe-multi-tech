import { render } from 'solid-js/web'
import Card from './Card'
import './card.css'

export function mount(container: HTMLElement): () => void {
  const dispose = render(() => <Card />, container)
  return dispose
}
