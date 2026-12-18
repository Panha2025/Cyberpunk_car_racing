import * as T from 'three'
import { coupe } from './car.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// Reuse the rigid portions of each model across the whole city's ambient fleet.
export function fleetRenderer(scene, cars) {
  const temp = new T.Object3D()
  const batches = cars.map(([, , , , , , color], id) => {
    const g = coupe(color, id, false)
    g.updateMatrixWorld(true)
    let shapes = []
    g.traverse((m) => {
      if (!m.isMesh || m.material.map) return
      const geo = m.geometry.clone().applyMatrix4(m.matrixWorld)
      const col = m.material.color
      const attr = new Float32Array(geo.attributes.position.count * 3)
      for (let j = 0; j < attr.length; j += 3) col.toArray(attr, j)
      geo.setAttribute('color', new T.BufferAttribute(attr, 3))
      shapes.push(geo)
    })
    const mesh = new T.InstancedMesh(
      mergeGeometries(shapes),
      new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
      64,
    )
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  })
  return function (fleet, p, quality) {
    batches.forEach((m) => (m.count = 0))
    for (let i = 0; i < fleet.length; i++) {
      let t = fleet[i],
        dx = t.x - p.x,
        dz = t.z - p.z
      if (dx * dx + dz * dz > (quality ? 180 : 110) ** 2) continue
      let m = batches[(i * 3 + Math.floor(i / 7)) % batches.length]
      temp.position.set(t.x, t.y || 0, t.z)
      temp.rotation.y = -t.a
      temp.updateMatrix()
      m.setMatrixAt(m.count++, temp.matrix)
    }
    batches.forEach((m) => {
      m.visible = m.count > 0
      m.instanceMatrix.needsUpdate = true
    })
  }
}
