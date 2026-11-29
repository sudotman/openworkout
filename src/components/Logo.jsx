import { MARK_PATH, WORDMARK_PATH, WORDMARK_VIEWBOX } from '../lib/logo-paths.js'

const WORDMARK_RATIO = WORDMARK_VIEWBOX[2] / WORDMARK_VIEWBOX[3]

export function LogoMark({ size = 24, className = '' }) {
  return (
    <svg className={'logo-mark ' + className} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path fill="currentColor" d={MARK_PATH} />
    </svg>
  )
}

export function Wordmark({ height = 14, className = '' }) {
  return (
    <svg
      className={'wordmark ' + className}
      viewBox={WORDMARK_VIEWBOX.join(' ')}
      height={height}
      width={Math.round(height * WORDMARK_RATIO * 10) / 10}
      role="img"
      aria-label="OpenWorkout"
    >
      <path fill="currentColor" d={WORDMARK_PATH} />
    </svg>
  )
}
