import { lazy, Suspense, useState } from 'react'
import { HeartbeatPreview, WebGLFallback } from '@/visuals/WebGLFallback'
import { useGitPulseStore } from '@/store/useGitPulseStore'

const VisualCanvas = lazy(() =>
  import('@/visuals/VisualCanvas').then(
    ({ VisualCanvas }) => ({ default: VisualCanvas }),
    () => ({ default: WebGLFallback }),
  ),
)

export function VisualiserStage() {
  const isPlaying = useGitPulseStore((state) => state.isAudioPlaying)
  const [started, setStarted] = useState(false)
  if (isPlaying && !started) setStarted(true)

  return (
    <div className="heartbeat-monitor">
      <div className="monitor-grid">
        <span className="monitor-label">Heartbeat</span>
        {!started ? <span className="monitor-mode">Preview trace</span> : null}
        <div className="monitor-trace">
          {started ? (
            <Suspense fallback={<HeartbeatPreview />}>
              <VisualCanvas />
            </Suspense>
          ) : (
            <HeartbeatPreview />
          )}
        </div>
      </div>
    </div>
  )
}
