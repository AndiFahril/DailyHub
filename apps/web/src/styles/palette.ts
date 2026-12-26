export function defaultColor() {
  return getComputedStyle(document.documentElement).getPropertyValue('--new-color').trim()
}
