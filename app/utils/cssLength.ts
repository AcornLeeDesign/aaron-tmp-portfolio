/**
 * Custom properties are read back unresolved (e.g. "0.5rem"), so convert rem/px
 * token values to pixels against the current root font size.
 */
export function cssLengthToPx(value: string, fallback: number) {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return fallback
  if (!value.trim().endsWith('rem')) return parsed

  const rootSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
  return parsed * (Number.isFinite(rootSize) ? rootSize : 16)
}
