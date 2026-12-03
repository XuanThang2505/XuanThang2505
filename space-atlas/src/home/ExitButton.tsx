import { playPop } from '../utils/soundEffects'
import { useLayout } from '../utils/useLayout'

/** Big round button, top left: leaves a Solar System game and goes back to the free 3D view. */
export function ExitButton({ onExit }: { onExit: () => void }) {
  const { compact } = useLayout()
  return (
    <button
      data-testid="mode-exit"
      aria-label="Back to the Solar System"
      onClick={() => {
        playPop()
        onExit()
      }}
      className={`pointer-events-auto absolute z-30 flex items-center justify-center rounded-full border-2 border-white/30 bg-gradient-to-b from-sky-500 to-blue-700 shadow-xl active:scale-90 ${
        compact ? 'h-14 w-14 text-2xl' : 'h-20 w-20 text-4xl'
      }`}
      style={{ left: 'max(12px, env(safe-area-inset-left))', top: 'max(12px, env(safe-area-inset-top))' }}
    >
      🪐
    </button>
  )
}
