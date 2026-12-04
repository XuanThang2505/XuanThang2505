/**
 * If one screen or game breaks, only that screen is replaced by a friendly "Oops" card with a big
 * button home; the rest of the app keeps working. The error is written to the on-device log.
 */
import { Component, type ReactNode } from 'react'
import { logError } from '../utils/errorLog'

interface Props {
  /** Short name for the log, e.g. "games". */
  name: string
  /** Leave the broken screen (home, back to space, close the game). */
  onLeave: () => void
  children: ReactNode
}

export class ScreenGuard extends Component<Props, { broken: boolean }> {
  state = { broken: false }

  static getDerivedStateFromError() {
    return { broken: true }
  }

  componentDidCatch(error: unknown) {
    logError(this.props.name, error)
  }

  leave = () => {
    this.setState({ broken: false })
    this.props.onLeave()
  }

  render() {
    if (!this.state.broken) return this.props.children
    return (
      <div data-testid="screen-guard" className="absolute inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-space-board p-6 text-center font-nunito text-white">
        <span className="text-7xl" aria-hidden>
          🛸
        </span>
        <div className="text-3xl font-black">Oops! Let&apos;s fly home.</div>
        <div className="text-lg font-bold text-sky-200">Ối, có chút trục trặc. Mình về nhà nhé!</div>
        <button
          data-testid="screen-guard-home"
          onClick={this.leave}
          className="mt-2 rounded-full bg-amber-400 px-10 py-4 text-2xl font-black text-slate-900 active:scale-95"
          style={{ minHeight: 88 }}
        >
          🏠 HOME
        </button>
      </div>
    )
  }
}
