import { useEffect } from 'react'
import { isMobileViewport } from '../utils/isMobileViewport'

/** スマホで入力フォーカス時にビューポートがずれないよう固定する */
export function useMobileViewportLock(active: boolean) {
  useEffect(() => {
    if (!active || !isMobileViewport()) return

    const lock = () => {
      window.scrollTo(0, 0)
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }

    lock()

    const vv = window.visualViewport
    vv?.addEventListener('resize', lock)
    vv?.addEventListener('scroll', lock)
    window.addEventListener('scroll', lock, { passive: true })

    return () => {
      vv?.removeEventListener('resize', lock)
      vv?.removeEventListener('scroll', lock)
      window.removeEventListener('scroll', lock)
    }
  }, [active])
}
