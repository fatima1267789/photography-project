const FINE_POINTER_QUERY = '(pointer: fine) and (hover: hover)'
const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], .project-card, .about-camera-showcase, .contact-heading'
const NATIVE_CURSOR_SELECTOR =
  'input, textarea, select, [contenteditable="true"]'

const CAMERA_ICON = `
  <svg
    class="camera-cursor__icon"
    viewBox="0 0 34 28"
    width="34"
    height="28"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M11 7.2 12.9 4h8.2L23 7.2h5.2A2.8 2.8 0 0 1 31 10v12.2a2.8 2.8 0 0 1-2.8 2.8H5.8A2.8 2.8 0 0 1 3 22.2V10a2.8 2.8 0 0 1 2.8-2.8H11Z"
      stroke="currentColor"
      stroke-width="1.25"
      stroke-linejoin="round"
    />
    <circle cx="17" cy="16" r="5.1" stroke="currentColor" stroke-width="1.25" />
    <circle cx="17" cy="16" r="2.1" fill="currentColor" />
    <circle cx="27" cy="10" r="0.9" fill="currentColor" />
  </svg>
`

export function initCameraCursor(): () => void {
  if (!window.matchMedia(FINE_POINTER_QUERY).matches) {
    return () => {}
  }

  const cursor = document.createElement('div')
  cursor.className = 'camera-cursor'
  cursor.setAttribute('aria-hidden', 'true')
  cursor.innerHTML = `<div class="camera-cursor__inner">${CAMERA_ICON}</div>`
  document.body.append(cursor)

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const root = document.documentElement

  let targetX = 0
  let targetY = 0
  let currentX = 0
  let currentY = 0
  let lastFrameTime = 0
  let animationFrame: number | null = null
  let hasStarted = false
  let isActive = false
  let isNative = false
  let disposed = false

  const renderPosition = () => {
    cursor.style.transform = `translate3d(${currentX - 17}px, ${currentY - 16}px, 0)`
  }

  const setActive = (nextActive: boolean) => {
    if (nextActive === isActive) return
    isActive = nextActive
    cursor.classList.toggle('is-active', nextActive)
  }

  const setNative = (nextNative: boolean) => {
    if (nextNative === isNative) return
    isNative = nextNative
    cursor.classList.toggle('is-native', nextNative)
  }

  const animate = (time: number) => {
    animationFrame = null

    if (disposed) return

    if (!lastFrameTime) lastFrameTime = time
    const delta = Math.min((time - lastFrameTime) / 1000, 0.05)
    lastFrameTime = time

    const easing = reducedMotion.matches
      ? 1
      : 1 - Math.exp(-delta * (isActive ? 20 : 27))

    currentX += (targetX - currentX) * easing
    currentY += (targetY - currentY) * easing
    renderPosition()

    if (
      Math.abs(targetX - currentX) > 0.05 ||
      Math.abs(targetY - currentY) > 0.05
    ) {
      animationFrame = window.requestAnimationFrame(animate)
    } else {
      lastFrameTime = 0
    }
  }

  const requestAnimation = () => {
    if (animationFrame !== null) return
    lastFrameTime = 0
    animationFrame = window.requestAnimationFrame(animate)
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (
      event.pointerType !== 'mouse' &&
      event.pointerType !== 'pen'
    ) {
      return
    }

    targetX = event.clientX
    targetY = event.clientY

    if (!hasStarted) {
      hasStarted = true
      currentX = targetX
      currentY = targetY
      renderPosition()
    }

    root.classList.add('has-camera-cursor')
    cursor.classList.add('is-visible')

    const target = event.target instanceof Element ? event.target : null
    setActive(Boolean(target?.closest(INTERACTIVE_SELECTOR)))
    setNative(Boolean(target?.closest(NATIVE_CURSOR_SELECTOR)))

    requestAnimation()
  }

  const handlePointerDown = () => cursor.classList.add('is-pressed')
  const handlePointerUp = () => cursor.classList.remove('is-pressed')

  const hideCursor = () => {
    cursor.classList.remove('is-visible')
    root.classList.remove('has-camera-cursor')
  }

  const handlePointerLeave = () => hideCursor()
  const handleBlur = () => hideCursor()
  const handleVisibilityChange = () => {
    if (document.visibilityState !== 'visible') {
      hideCursor()
    }
  }

  const cleanup = () => {
    if (disposed) return
    disposed = true

    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame)
      animationFrame = null
    }

    root.classList.remove('has-camera-cursor')
    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('pointerdown', handlePointerDown)
    window.removeEventListener('pointerup', handlePointerUp)
    window.removeEventListener('pointerleave', handlePointerLeave)
    window.removeEventListener('blur', handleBlur)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    cursor.remove()
  }

  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('pointerdown', handlePointerDown, { passive: true })
  window.addEventListener('pointerup', handlePointerUp, { passive: true })
  window.addEventListener('pointerleave', handlePointerLeave)
  window.addEventListener('blur', handleBlur)
  document.addEventListener('visibilitychange', handleVisibilityChange)

  if (import.meta.hot) {
    import.meta.hot.dispose(cleanup)
  }

  return cleanup
}
