export const campanar = { x: -908.25, z: -233.25, name: 'El Campanar' }
export const corb = { x: -852.25, z: -175.25, name: 'El Corb' }
export const rescue = { x: -852.25, z: -163.25 }
export const stage = { x: -845.5, z: -167, width: 12, depth: 4 }
// The front of the stage faces west. The pavement is narrow at the foot of the ramp.
export const mic = { x: stage.x - 1.42, y: 1.05, z: stage.z + 0.65 }
export const drumSeat = { x: stage.x + 0.76, y: 1.32, z: stage.z - 0.84 }
export const landingZone = { x: stage.x - 4.55, z: stage.z, r: 2.35 }
export const footprint = {
  p: [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => [stage.x + (i * stage.depth) / 2, stage.z + (j * stage.width) / 2]),
}
export const amps = [-1, 1].map((side) => ({ x: stage.x - 3, z: stage.z + side * 4.5, name: 'Altavoz' }))

// Coordinates follow the long side of the terrace and its aisle, in metres.
export const terraceAngle = -1.28
export function onPlaza(u, v) {
  const c = Math.cos(terraceAngle),
    s = Math.sin(terraceAngle)
  return { x: campanar.x + c * u + s * v, z: campanar.z - s * u + c * v }
}
export const seatGap = 1.54
export const cafeTables = [
  [0, 1.66, 7],
  [-7.75, 10, 2],
  [7.45, 1.66, 2],
  [-1.45, 8.6, 2],
  [3.65, 8.65, 2],
]
