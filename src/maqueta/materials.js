import * as T from 'three'

// Matte card for the city, slightly glossy plastic for the figures.
export const ground = []
export const card = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  flatShading: true,
  shadowSide: T.DoubleSide,
  clippingPlanes: ground,
})
export const curved = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  shadowSide: T.DoubleSide,
})
export const toy = new T.MeshPhongMaterial({ vertexColors: true, specular: '#2b2a29', shininess: 22 })
