import { Component, Suspense, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { cn } from '@/lib-utils'
import { useReducedMotion } from './useReducedMotion'
import { VisualScene } from './VisualScene'
import { visualTheme } from './visualTheme'
import { WebGLFallback } from './WebGLFallback'

export function VisualCanvas({ className }: { className?: string }) {
  const prefersReducedMotion = useReducedMotion()
  const [hasWebGLSupport] = useState(checkWebGLSupport)

  if (!hasWebGLSupport) return <WebGLFallback />

  return (
    <VisualCanvasErrorBoundary fallback={<WebGLFallback />}>
      <div
        className={cn('relative h-full w-full overflow-hidden', className)}
        role="img"
        aria-label="Live GitPulse audio-reactive heartbeat visualizer"
        data-testid="visual-field-canvas"
      >
        <span className="monitor-mode monitor-live" aria-hidden>
          Live trace
        </span>
        <Canvas
          orthographic
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 10], zoom: 94 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => gl.setClearColor(visualTheme.palette.base, 0)}
          fallback={<WebGLFallback />}
        >
          <Suspense fallback={null}>
            <VisualScene reducedMotion={prefersReducedMotion} />
          </Suspense>
        </Canvas>
      </div>
    </VisualCanvasErrorBoundary>
  )
}

function checkWebGLSupport() {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl')
    context?.getExtension?.('WEBGL_lose_context')?.loseContext()
    return Boolean(context)
  } catch {
    return false
  }
}

class VisualCanvasErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }> {
  override state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  override render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}
