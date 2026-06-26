export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(max-width: 768px), (max-width: 1024px) and (orientation: portrait)').matches
}
