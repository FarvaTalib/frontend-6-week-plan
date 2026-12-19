export function recordRender(id, phase, actualDuration, baseDuration) {
  window.__renders ??= []
  window.__renders.push({ id, phase, actual: Math.round(actualDuration * 10) / 10, base: Math.round(baseDuration * 10) / 10 })
}
