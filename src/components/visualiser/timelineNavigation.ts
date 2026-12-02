import type { KeyboardEvent } from 'react'

export function moveTimelineFocus(event: KeyboardEvent<HTMLElement>, daysPerColumn: number) {
  const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'))
  const index = buttons.findIndex((button) => button === event.target)
  if (index < 0) return

  const nextIndexByKey: Record<string, number> = {
    ArrowLeft: index - daysPerColumn,
    ArrowRight: index + daysPerColumn,
    ArrowUp: index - 1,
    ArrowDown: index + 1,
    Home: 0,
    End: buttons.length - 1,
  }
  const nextIndex = nextIndexByKey[event.key]
  if (nextIndex === undefined) return

  event.preventDefault()
  buttons[Math.min(buttons.length - 1, Math.max(0, nextIndex))]?.focus()
}
