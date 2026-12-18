import * as T from 'three'
import { add, texture, block, basic, halo, glow, pi, tau } from './art.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// Longitudinal sections run from the nose to the tail. Each section is mirrored at the centerline.
export function coupe(color, id = 0, detail = true, cop = false) {
  let g = new T.Group(),
    body = new T.Group()
  g.add(body)
  let paint = new T.MeshStandardMaterial({
    color,
    roughness: 0.23,
    metalness: 0.48,
    envMapIntensity: 1.24,
    side: T.DoubleSide,
  })
  let glass = new T.MeshStandardMaterial({
    color: 0x16233d,
    roughness: 0.12,
    metalness: 0.83,
    side: T.DoubleSide,
  })
  let black = basic(0x080913),
    carbon = basic(0x161626),
    silver = basic(0x939fb9),
    red = basic(0xff123a),
    lit = basic(0xffb3ad),
    white = basic(0xdbffff)
  const box = (...a) => block(body, ...a)
  const wheelBase = [1.46, 1.39, 1.52, 1.44, 1.49, 1.36, 1.54, 1.57][id],
    tail = [2.34, 2.16, 2.48, 2.21, 2.42, 2.18, 2.54, 2.46][id],
    roof = [1.32, 1.43, 1.28, 1.24, 1.37, 1.46, 1.22, 1.17][id]
  const shell = [
    [-2.38, 0.75, 0.5],
    [-2.3, 1.01, 0.69],
    [-2, 1.09, 0.79],
    [-1.65, 1.12, 0.9],
    [-1.29, 1.11, 0.93],
    [-0.93, 1.07, 0.89],
    [-0.27, 1.045, 0.84],
    [0.54, 1.057, 0.88],
    [1.03, 1.11, 0.95],
    [1.48, 1.15, 1],
    [1.92, 1.13, 0.99],
    [tail - 0.06, 1.07, 0.94],
    [tail, 0.99, 0.88],
  ]
  if (id === 5)
    for (let row of shell) {
      row[1] *= 0.965
      row[2] = Math.max(row[2], 0.84)
    }
  if (id === 7)
    for (let row of shell) {
      row[1] *= 1.045
      row[2] -= 0.064
    }
  function loft(rows, m) {
    const pts = [],
      idx = [],
      n = rows[0].length
    rows.forEach((row, j) =>
      row.forEach((p, i) => {
        let k = j * n + i
        pts.push(...p)
        if (j && i) idx.push(k - n - 1, k - 1, k, k - n - 1, k, k - n)
      }),
    )
    let geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geom.setIndex(idx)
    geom.computeVertexNormals()
    return add(body, geom, m)
  }
  for (let s of [-1, 1]) {
    loft(
      shell.map(([z, w, h]) => [
        [0, h - 0.055, z],
        [s * w * 0.61, h - 0.039, z],
        [s * w * 0.84, h + 0.008, z],
        [s * w * 0.97, h - 0.04, z],
        [s * w, h - 0.125, z],
        [s * w, 0.47, z],
        [s * w * 0.93, 0.22, z],
      ]),
      paint,
    )
  }
  const top = [
    [-1.14, 0.92, 0.81],
    [-0.87, 0.887, 0.96],
    [-0.33, 0.77, roof - 0.047],
    [-0.13, 0.755, roof],
    [id === 1 ? 1.05 : 0.49, id === 1 ? 0.83 : 0.74, roof],
    [id === 1 ? 1.43 : 0.72, id === 1 ? 0.88 : 0.761, roof - 0.052],
    [id === 1 ? 1.93 : 1.61, 0.93, 0.935],
  ]
  for (let s of [-1, 1]) {
    const rows = top.map(([z, w, h]) => [
      [0, h, z],
      [s * w * 0.8, h - 0.015, z],
      [s * w, h - 0.065, z],
      [s * 1.008, 0.826, z],
    ])
    loft(rows, glass)
    loft(
      rows.slice(2, 6).map((row) => row.slice(0, 3).map(([x, y, z]) => [x, y + 0.014, z])),
      id === 3 ? black : paint,
    )
    loft(
      top.map(([z, w, h]) => [
        [s * (w - 0.034), h - 0.035, z],
        [s * (w + 0.034), h - 0.062, z],
      ]),
      paint,
    )
    if (id === 1) {
      box(black, s * 0.91, 1.071, 0.34, 0.11, 0.6, 0.085).rotation.z = -s * 0.34
      box(black, 0, roof + 0.013, 1.45, 1.85, 0.072, 0.34)
      box(red, 0, roof, 1.626, 0.95, 0.032, 0.017)
    }
    if (id !== 1)
      loft(
        [
          [
            [s * 0.74, roof - 0.049, 0.51],
            [s * 0.765, roof - 0.096, 0.76],
          ],
          [
            [s * 1.027, 0.85, 0.86],
            [s * 1.04, 0.9, 1.62],
          ],
        ],
        paint,
      )
    box(black, s * 0.97, 0.215, 0, 0.17, 0.14, 4.4)
    box(paint, s * 1.045, 0.265, 0, 0.08, 0.07, 2.14)
    box(black, s * 1.076, 0.968, -0.67, 0.21, 0.047, 0.067)
    box(paint, s * 1.19, 1.01, -0.674, 0.19, 0.1, 0.24)
    box(glass, s * 1.19, 1.017, -0.55, 0.166, 0.065, 0.012)
    box(black, s * 1.055, 0.73, 0.37, 0.02, 0.049, 0.22)
    box(white, s * 0.726, 0.654, -2.302, 0.54, 0.058, 0.064).rotation.y = -s * 0.085
    halo(body, s * 0.78, 0.65, -2.39, 1.2, 0.34, 0xa5ecff)
  }
  box(paint, 0, 0.53, tail - 0.093, 2.01, 0.665, 0.18)
  box(black, 0, 0.72, tail + 0.005, 2.018, 0.255, 0.052)
  box(black, 0, 0.352, tail, 1.98, 0.258, 0.06)
  box(carbon, 0, 0.177, tail - 0.021, 2.13, 0.093, 0.22)
  box(paint, 0, 0.48, -2.288, 1.98, 0.467, 0.09)
  box(black, 0, 0.369, -2.35, 1.48, 0.177, 0.05)
  box(black, 0, 0.199, -2.29, 2.1, 0.08, 0.22)
  let lamps = []
  for (let s of [-1, 1]) {
    if (id === 1 || id === 4) {
      for (let n of [0, 1]) {
        let x = s * (0.68 + n * 0.212)
        add(body, new T.TorusGeometry(0.081, 0.022, 6, 24), red, x, 0.72, tail + 0.045)
        add(body, new T.TorusGeometry(0.062, 0.009, 6, 24), lit, x, 0.72, tail + 0.047)
      }
    } else {
      box(red, s * 0.643, 0.75, tail + 0.039, 0.686, 0.082, 0.02)
      box(lit, s * 0.643, 0.76, tail + 0.052, 0.661, 0.018, 0.01)
      for (let i = 0; i < 3; i++)
        box(red, s * (0.854 + i * 0.055), 0.698, tail + 0.041, 0.023, 0.111, 0.02).rotation.z = -0.44 * s
    }
    lamps.push(halo(body, s * 0.719, 0.73, tail + 0.1, 1.81, 0.57, 0xff0033, 0.92))
    if (detail) {
      if (id !== 3)
        for (let x of [0.74, 0.91]) {
          add(body, new T.TorusGeometry(0.072, 0.014, 6, 20), silver, s * x, 0.319, tail + 0.061)
          add(body, new T.CircleGeometry(0.069, 20), black, s * x, 0.319, tail + 0.063)
        }
      for (let j = 1; j <= 4; j++) box(black, s * j * 0.141, 0.204, tail + 0.07, 0.035, 0.158, 0.21)
    }
  }
  if (id === 3) {
    box(red, 0, 0.75, tail + 0.04, 1.97, 0.06, 0.015)
    box(lit, 0, 0.76, tail + 0.05, 1.97, 0.02, 0.015)
    for (let i = 0; i < 6; i++) box(carbon, 0, roof - 0.076 - 0.025 * i, 0.79 + i * 0.075, 1.58, 0.027, 0.067)
  }
  if (id === 5) {
    for (let j = 0; j < 6; j++)
      box(black, 0, roof - 0.09 - j * 0.063, 0.8 + j * 0.12, 1.57 + j * 0.04, 0.035, 0.125)
    for (let s of [-1, 1]) {
      box(black, s * 1.035, 0.384, 0, 0.05, 0.158, 2.16)
      box(lit, s * 0.68, 0.671, tail + 0.043, 0.55, 0.03, 0.023)
      box(paint, s * 0.69, 0.86, -1.99, 0.53, 0.19, 0.22)
      box(white, s * 0.69, 0.86, -2.111, 0.44, 0.117, 0.018)
    }
  }
  if (id === 6 || id === 7) {
    box(carbon, 0, 0.963, 1.86, 1.3, 0.05, 0.62)
    for (let j = 0; j < 8; j++) box(black, 0, 0.998, 1.61 + j * 0.071, 1.21, 0.025, 0.034)
    for (let s of [-1, 1]) {
      box(black, s * 1.08, 0.34, 0, 0.145, 0.095, 2.12)
      box(black, s * 0.94, 1.045, 1.56, 0.07, 0.24, 1.04).rotation.x = 0.2
      if (id === 7) box(red, s * 0.51, 0.695, tail + 0.052, 0.95, 0.023, 0.02).rotation.z = 0.11 * s
    }
    if (id === 6) box(red, 0, 0.766, tail + 0.044, 1.65, 0.019, 0.02)
  }
  if (id === 0 || id === 2 || id === 4 || id === 6 || id === 7) {
    let h = id === 6 ? 1.58 : id === 7 ? 1.07 : id === 0 ? 1.145 : id === 4 ? 1.48 : 1.29
    for (let s of [-1, 1]) {
      box(black, s * 0.732, (h + 0.91) / 2, tail - 0.215, 0.049, h - 0.91, 0.129)
      box(black, s * 1.114, h, tail - 0.213, 0.038, 0.129, 0.345)
    }
    box(black, 0, h, tail - 0.21, 2.25, 0.055, 0.267)
    box(paint, 0, h + 0.024, tail - 0.21, 2.24, 0.024, 0.267)
  } else box(paint, 0, 0.949, tail - 0.078, 2.11, 0.065, 0.21)
  if (cop) {
    for (let s of [-1, 1]) box(basic(s > 0 ? 0x186aff : 0xff143d), s * 0.27, roof + 0.07, 0, 0.54, 0.105, 0.2)
  }
  if (detail) {
    for (let s of [-1, 1]) {
      for (let i = 0; i < 4; i++) box(carbon, s * 0.76, 0.528 + i * 0.023, tail + 0.02, 0.409, 0.01, 0.02)
      box(black, s * 1.06, 0.46, 0.805, 0.083, 0.24, 0.342).rotation.x = -0.41
    }
    if (id === 4 || id === 2 || id === 6) {
      for (let side of [-1, 1]) {
        const stripe = id === 4 ? white : black
        loft(
          shell.slice(0, 5).map(([z, w, h]) => [
            [side * 0.048, h - 0.048, z],
            [side * 0.235, h - 0.043, z],
          ]),
          stripe,
        )
        loft(
          top.slice(2, 6).map(([z, w, h]) => [
            [side * 0.048, h + 0.022, z],
            [side * 0.235, h + 0.018, z],
          ]),
          stripe,
        )
        loft(
          shell.slice(-3).map(([z, w, h]) => [
            [side * 0.048, h - 0.047, z],
            [side * 0.235, h - 0.041, z],
          ]),
          stripe,
        )
      }
    }
    const plate = texture(256, 72, (c) => {
      c.fillStyle = '#ecd9aa'
      c.fillRect(0, 0, 256, 72)
      c.fillStyle = '#121121'
      c.textAlign = 'center'
      c.font = 'bold 58px monospace'
      c.fillText('NEON 7', 128, 56)
    })
    add(body, new T.PlaneGeometry(0.52, 0.146), basic(0xffffff, plate), 0, 0.482, tail + 0.046)
    for (let i = 0; i < 5; i++)
      box(silver, (i - 2) * 0.05, 0.739, tail + 0.042, 0.024, 0.054, 0.012).rotation.z = -0.42
  }
  const alloyTrim = basic(0x939fb9)
  let wheels = []
  for (let s of [-1, 1])
    for (let f of [-1, 1]) {
      let wheel = new T.Group()
      g.add(wheel)
      wheel.position.set(s * 1.017, 0.408, wheelBase * f)
      let tire = add(wheel, new T.CylinderGeometry(0.411, 0.411, 0.303, detail ? 40 : 14), black)
      tire.rotation.z = pi / 2
      let x = s * 0.156
      add(wheel, new T.CircleGeometry(0.308, 28), carbon, x, 0, 0).rotation.y = pi / 2
      if (detail) {
        add(wheel, new T.TorusGeometry(0.297, 0.018, 5, 36), alloyTrim, x + s * 0.006, 0, 0).rotation.y =
          pi / 2
        for (let i = 0; i < 10; i++) {
          let a = (i * tau) / 10
          block(
            wheel,
            i % 2 ? alloyTrim : glass,
            x + s * 0.017,
            0.156 * Math.cos(a),
            0.156 * Math.sin(a),
            0.032,
            0.276,
            0.034,
          ).rotation.x = a + 0.14
        }
        add(wheel, new T.CircleGeometry(0.077, 18), black, x + s * 0.037, 0, 0).rotation.y = pi / 2
      }
      wheels.push(wheel)
    }
  // Batch rigid parts by material, leaving moving wheels and brake flares independent.
  function batch(root) {
    let groups = new Map()
    for (let m of [...root.children])
      if (m.isMesh) {
        m.updateMatrix()
        let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry
        geo.applyMatrix4(m.matrix)
        if (!m.material.map) geo.deleteAttribute('uv')
        if (!groups.has(m.material)) groups.set(m.material, [])
        groups.get(m.material).push(geo)
        root.remove(m)
      }
    for (let [m, geos] of groups) add(root, mergeGeometries(geos), m)
  }
  batch(body)
  wheels.forEach(batch)
  let shadow = basic(
    0x00000a,
    texture(128, 128, (c) => {
      let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      g.addColorStop(0, '#fff')
      g.addColorStop(0.47, '#fffffff2')
      g.addColorStop(1, '#ffffff00')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    }),
  )
  Object.assign(shadow, { transparent: true, depthWrite: false, opacity: 1 })
  add(g, new T.PlaneGeometry(4.6, 7.7), shadow, 0, 0.018, 0).rotation.x = -pi / 2
  let beams = basic(0x80dbff, glow)
  Object.assign(beams, { transparent: true, depthWrite: false, opacity: 0.37, blending: T.AdditiveBlending })
  for (let s of [-1, 1]) add(g, new T.PlaneGeometry(5, 19), beams, s, 0.019, -6).rotation.x = -pi / 2
  let flames = [-1, 1].map((s) => halo(body, s * 0.83, 0.32, tail + 0.21, 1.2, 0.6, 0x00cfff))
  let tubes = []
  if (detail) {
    let neon = basic(
      [0xff5020, 0x86ff09, 0xab40ff, 0x11dfff, 0xff1458, 0xffa709, 0x46bbfe, 0x01faff][id],
      glow,
    )
    Object.assign(neon, { blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.68 })
    for (let side of [-1, 1]) {
      const strip = add(g, new T.PlaneGeometry(2.5, 5.2), neon, side * 0.98, 0.042, 0)
      strip.rotation.x = -pi / 2
      strip.renderOrder = 3
      tubes.push(strip)
    }
  }
  const stock = tubes[0]?.material.color.clone()
  g.trim = (n) => {
    alloyTrim.color.set([0x939fb9, 0xffb934, 0x83ffff, 0xff4081][n])
    if (tubes.length) tubes[0].material.color.set([stock, 0xffb120, 0x00ebff, 0xff168f][n])
  }
  let roll = 0,
    pitch = 0,
    oldSpeed = 0
  g.tick = (dt, v, steer, brake, boost, heave = 0, damage = 0) => {
    body.position.y = heave
    body.scale.z = 1 - damage * 0.048
    body.position.z = damage * 0.085
    if (tubes.length) tubes[0].material.opacity = boost ? 1.5 : 0.72
    const acceleration = dt > 0 ? (v - oldSpeed) / dt : 0
    oldSpeed = v
    const response = 1 - Math.exp(-dt * 8)
    roll += (steer * Math.min(0.074, Math.abs(v) * 0.0023) - roll) * response
    pitch += (Math.max(-0.035, Math.min(0.04, -acceleration * 0.0018)) - pitch) * response
    body.rotation.z = roll
    body.rotation.x = pitch
    wheels.forEach((w, i) => {
      w.rotation.order = 'YXZ'
      w.rotation.x -= (v * dt) / 0.41
      if (i % 2 === 0) w.rotation.y = -steer * 0.32
    })
    lamps.forEach((m) => (m.material.opacity = brake ? 1.95 : 0.89))
    flames.forEach((m) => (m.visible = !!boost && id !== 3))
  }
  g.paint = paint
  g.tick(0, 0, 0, false, false)
  return g
}
// Interior uses camera-local coordinates, so instruments stay legible at different aspect ratios.
export function interior(camera) {
  const cab = new T.Group(),
    rim = new T.Group()
  camera.add(cab)
  cab.add(rim)
  cab.visible = false
  const charcoal = basic(0x090b15),
    trim = basic(0x21293b),
    alloy = basic(0x44506a),
    lime = basic(0xcaff36)
  block(cab, trim, 0, -0.49, -0.79, 3, 0.41, 0.38).rotation.x = 0.14
  block(cab, charcoal, 0, -0.52, -0.68, 3, 0.33, 0.46)
  block(cab, lime, 0, -0.356, -0.57, 2.6, 0.004, 0.008)
  for (let s of [-1, 1]) {
    block(cab, charcoal, s * 0.86, 0.095, -0.74, 0.11, 1.3, 0.16).rotation.z = s * 0.43
    block(cab, trim, s * 0.808, 0.1, -0.731, 0.018, 1.26, 0.124).rotation.z = s * 0.43
    for (let i = 0; i < 6; i++) block(cab, alloy, s * 0.445, -0.33 - i * 0.012, -0.536, 0.157, 0.005, 0.014)
  }
  rim.position.set(0, -0.251, -0.427)
  const ring = new T.TorusGeometry(0.165, 0.016, 10, 60)
  add(rim, ring, charcoal)
  add(rim, new T.TorusGeometry(0.15, 0.003, 6, 60), trim)
  block(rim, lime, 0, 0.165, 0.001, 0.014, 0.033, 0.033)
  for (let a of [-1, 1]) block(rim, alloy, 0.103 * a, 0, 0, 0.1, 0.025, 0.012).rotation.z = 0.14 * a
  block(rim, trim, 0, -0.1, 0, 0.026, 0.11, 0.012)
  add(rim, new T.CircleGeometry(0.066, 32), charcoal, 0, 0, 0.01)
  for (let i = -1; i < 2; i++) block(rim, lime, i * 0.013, 0, 0.014, 0.008, 0.025, 0.003).rotation.z = -0.42
  const display = texture(512, 176, (c) => {}),
    c = display.image.getContext('2d')
  add(cab, new T.PlaneGeometry(0.324, 0.111), basic(0xffffff, display), 0, -0.206, -0.69)
  return (active, p) => {
    cab.visible = active
    if (!active) return
    cab.scale.x = Math.min(1, camera.aspect * 0.84)
    rim.rotation.z = -p.steer * 0.96
    c.fillStyle = '#080c16'
    c.fillRect(0, 0, 512, 176)
    c.fillStyle = '#d1ff38'
    c.fillRect(0, 0, 512, 6)
    c.font = 'bold 82px monospace'
    c.textAlign = 'center'
    c.fillText(Math.round(Math.abs(p.v) * 3.6), 256, 106)
    c.fillStyle = 'white'
    c.font = 'bold 23px monospace'
    c.fillText('KM / H', 256, 139)
    for (let i = 0; i < 11; i++) {
      c.fillStyle = i * 10 < p.nitro ? '#55ebf7' : '#223855'
      c.fillRect(30 + i * 42, 155, 36, 12)
    }
    display.needsUpdate = true
  }
}
