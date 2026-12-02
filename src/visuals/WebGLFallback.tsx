import { useId } from 'react'

export function HeartbeatPreview() {
  const gradientId = useId()

  return (
    <svg className="heartbeat-preview" viewBox="0 0 760 240" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={gradientId}>
          <stop offset="0%" stopColor="#45cfdf" stopOpacity=".18" />
          <stop offset="30%" stopColor="#56e6e9" stopOpacity=".72" />
          <stop offset="67%" stopColor="#adffff" />
          <stop offset="100%" stopColor="#ecc0ed" />
        </linearGradient>
      </defs>
      <path
        d="M0 125 H72 L88 123 L99 127 L116 125 H146 L156 117 L164 132 L173 125 H209 L222 123 L230 127 L246 125 H278 L291 111 L301 143 L310 60 L321 176 L331 113 L343 125 H387 L399 122 L410 129 L422 125 H451 L464 115 L473 131 L482 125 H509 L522 114 L532 140 L545 30 L556 205 L569 106 L581 125 H621 L634 121 L645 129 L659 125 H760"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="2.4"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export function WebGLFallback() {
  return (
    <div className="heartbeat-fallback" role="img" aria-label="Static GitPulse heartbeat fallback">
      <HeartbeatPreview />
      <p>Static view · Audio playback is available</p>
    </div>
  )
}
