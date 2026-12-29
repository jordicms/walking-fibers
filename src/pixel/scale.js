// One standing figure occupies about 38 rows of its original 46-pixel sheet.
// Use the camera's projected metres, with a floor for readability in landscape on a phone.
export function figureScale(pixelsPerMetre) {
  return Math.max(19, Math.round(pixelsPerMetre * 1.86)) / 38
}
export function sizeOf(kind) {
  return kind === 'robe' ? 1.45 : kind === 'boss' ? 1.55 : kind?.startsWith('kid') ? 0.8 : 1
}

// Widen a narrow view on the approach to El Corb, with at most 15% of the
// screen as look-ahead. Keep enough street behind the player to see attackers.
export function stageFraming(width, baseScale, range, side) {
  const span = width / baseScale
  if (span >= 20 || range >= 22) return { zoom: baseScale, pan: 0 }
  const blend = Math.min(1, (22 - range) / 10)
  const meters = span + (20 - span) * blend
  const pan = Math.max(-3, Math.min(3, side * 0.33)) * blend * Math.min(1, (20 - span) / 3)
  return { zoom: width / meters, pan }
}
