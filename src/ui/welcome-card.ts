const CLOSE_TRANSITION_MS = 320

export function initWelcomeCard(): (focusReturnTarget: HTMLElement) => void {
  const modal = document.querySelector<HTMLElement>('[data-welcome-modal]')
  const dialog = modal?.querySelector<HTMLElement>('[role="dialog"]')
  const closeButton =
    modal?.querySelector<HTMLButtonElement>('[data-welcome-close]')
  const bookButton =
    modal?.querySelector<HTMLButtonElement>('[data-book-session]')
  const contactTarget = document.querySelector<HTMLElement>(
    '#contact .contact-heading',
  )

  if (!modal || !dialog || !closeButton || !bookButton || !contactTarget) {
    throw new Error('The welcome card is missing required markup.')
  }

  let isOpen = false
  let closeTimer: number | null = null
  let openFrame: number | null = null
  let focusReturnTarget: HTMLElement | null = null

  const close = (restoreFocus = true) => {
    if (!isOpen) return

    isOpen = false
    modal.classList.remove('is-open')
    modal.setAttribute('aria-hidden', 'true')

    if (closeTimer !== null) {
      window.clearTimeout(closeTimer)
    }

    closeTimer = window.setTimeout(() => {
      closeTimer = null
      if (!isOpen) modal.hidden = true
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : CLOSE_TRANSITION_MS)

    if (restoreFocus) {
      focusReturnTarget?.focus({ preventScroll: true })
    }
  }

  const open = (returnTarget: HTMLElement) => {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer)
      closeTimer = null
    }

    if (openFrame !== null) {
      window.cancelAnimationFrame(openFrame)
    }

    focusReturnTarget = returnTarget
    isOpen = true
    modal.hidden = false
    modal.setAttribute('aria-hidden', 'false')
    openFrame = window.requestAnimationFrame(() => {
      openFrame = null
      if (!isOpen) return
      modal.classList.add('is-open')
      closeButton.focus({ preventScroll: true })
    })
  }

  const handleModalClick = (event: MouseEvent) => {
    if (event.target === modal) close()
  }

  const handleModalKeydown = (event: KeyboardEvent) => {
    if (!isOpen) return

    if (event.key === 'Escape') {
      event.preventDefault()
      close()
      return
    }

    if (event.key !== 'Tab') return

    const focusableElements = dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    )
    const firstElement = focusableElements.item(0)
    const lastElement = focusableElements.item(focusableElements.length - 1)

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault()
      lastElement?.focus()
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault()
      firstElement?.focus()
    }
  }

  const handleBookClick = () => {
    close(false)
    contactTarget.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
      block: 'center',
    })
    contactTarget.focus({ preventScroll: true })
  }

  const handleCloseClick = () => close()

  const cleanup = () => {
    isOpen = false
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer)
    }
    if (openFrame !== null) {
      window.cancelAnimationFrame(openFrame)
    }

    modal.classList.remove('is-open')
    modal.setAttribute('aria-hidden', 'true')
    modal.hidden = true
    modal.removeEventListener('click', handleModalClick)
    closeButton.removeEventListener('click', handleCloseClick)
    bookButton.removeEventListener('click', handleBookClick)
    document.removeEventListener('keydown', handleModalKeydown)
  }

  modal.addEventListener('click', handleModalClick)
  closeButton.addEventListener('click', handleCloseClick)
  bookButton.addEventListener('click', handleBookClick)
  document.addEventListener('keydown', handleModalKeydown)

  if (import.meta.hot) {
    import.meta.hot.dispose(cleanup)
  }

  return open
}
