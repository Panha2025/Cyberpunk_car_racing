import * as T from 'three'
import { add, basic, texture, pi, tau, glow } from './art.js'
import { district } from './grid.js'
export function neighborhoods(scene, part, light, faces, ads) {
  const dark = 0x10162f,
    pink = 0xff3785,
    blue = 0x39eeff,
    gold = 0xffb040
  const tree = texture(256, 256, (c) => {
    let seed = 5622,
      rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    c.fillStyle = '#351e3f'
    c.fillRect(122, 98, 13, 158)
    for (let j = 0; j < 14; j++) {
      const x = 42 + rand() * 170,
        y = 49 + rand() * 90
      c.strokeStyle = '#422239'
      c.lineWidth = 6
      c.beginPath()
      c.moveTo(128, 204)
      c.lineTo(x, y)
      c.stroke()
      for (let k = 0; k < 150; k++) {
        let a = rand() * tau,
          r = rand() * 43
        c.fillStyle = ['#c85892', '#f997ba', '#ffe4ea', '#ab486f', '#ffbabb'][k % 5]
        c.beginPath()
        c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, 3 + rand() * 6, 0, tau)
        c.fill()
      }
    }
  })
  tree.userData.cutout = true
  const wheel = new T.Group()
  scene.add(wheel)
  wheel.position.set(56, 47, 435)
  wheel.rotation.y = -0.24
  const rotor = new T.Group()
  wheel.add(rotor)
  const bulbs = basic(0xffffff)
  bulbs.fog = false
  const neon = basic(0xff43ae)
  neon.fog = false
  const ice = basic(0x50ecff)
  ice.fog = false
  for (let [r, col, t] of [
    [43, neon, 0.36],
    [42, bulbs, 0.13],
    [39, ice, 0.27],
    [32, neon, 0.18],
    [15, ice, 0.26],
    [6, neon, 0.48],
    [4, bulbs, 0.3],
  ]) {
    add(rotor, new T.TorusGeometry(r, t, 6, 128), col)
  }
  const beams = new T.InstancedMesh(new T.BoxGeometry(), bulbs, 36 * 5)
  const tmp = new T.Object3D()
  function beam(i, x, y, z, w, h, d, a, col) {
    tmp.position.set(x, y, z)
    tmp.rotation.set(0, 0, a)
    tmp.scale.set(w, h, d)
    tmp.updateMatrix()
    beams.setMatrixAt(i, tmp.matrix)
    beams.setColorAt(i, new T.Color(col))
  }
  for (let j = 0; j < 36; j++) {
    let a = (j * tau) / 36,
      x = Math.cos(a),
      y = Math.sin(a)
    beam(j * 5, x * 23, y * 23, 0, 40, 0.17, 0.3, a, j % 2 ? 0xff46b5 : 0xc3ffff)
    beam(j * 5 + 1, x * 42, y * 42, 0.12, 1.1, 2.35, 1.2, a, 0xffffff)
    beam(j * 5 + 2, x * 43, y * 43, 0.15, 2.6, 3.6, 1.8, a, 0x1b2357)
    beam(j * 5 + 3, x * 43, y * 43, 1.12, 2.2, 2.8, 0.42, a, j % 3 ? 0xff3784 : 0x21efff)
    beam(j * 5 + 4, x * 28, y * 28, 0.2, 20, 0.14, 0.15, a + 0.38, 0x1cbcff)
  }
  rotor.add(beams)
  for (let s of [-1, 1]) {
    let leg = add(wheel, new T.BoxGeometry(1.8, 51, 2), basic(0x525f89), s * 10, -23, 2)
    leg.rotation.z = s * 0.41
    add(wheel, new T.BoxGeometry(0.32, 51, 0.15), ice, s * 10, -23, 3.1).rotation.z = s * 0.41
  }
  function block(x, z) {
    let name = district(x, z),
      alt = Math.abs(x / 60 + (2 * z) / 60),
      accent = [pink, 0xff6432, blue, 0xb680ff][alt % 4]
    if (Math.abs(x) < 240 && Math.abs(z) < 240) return false
    if (Math.abs(x) === 300 && Math.abs(z) < 360) return false
    if (Math.abs(x) < 240 && Math.abs(z) === 300) return false
    const harbor = Math.abs(x) < 240 && Math.abs(z) > 360
    if (!harbor) part(x, 0.1, z, 99, 0.2, 99, 0x171e39)
    for (let s of [-1, 1]) {
      for (let q of [-1, 1]) {
        let u = x + 48 * s,
          v = z + 48 * q
        part(u, 4, v, 0.19, 8, 0.19, 0x242c54)
        part(u, 8, v, 1.24, 0.27, 1.24, 0xffe9a3)
        light(u, 8, v, 8, 8, 0xffd084)
      }
      for (let side of [0, 1]) {
        const u = x + (side ? 49 * s : 0),
          v = z + (side ? 0 : 49 * s)
        part(u, 0.42, v, side ? 1 : 98, 0.87, side ? 98 : 1, dark)
        part(u, 0.89, v, side ? 1.04 : 98, 0.12, side ? 98 : 1.04, harbor ? blue : accent)
      }
    }
    if (harbor) {
      if (Math.abs(z) === 420) return true
      if (x === 60 && z === 540) return true
      for (let k = 0; k < 4; k++) {
        let u = x - 33 + k * 21,
          v = z + (k % 2 ? 22 : -22)
        part(u, 0.54, v, 8, 1.2, 22, 0x30345a)
        part(u, 2, v, 7, 2, 10, 0xbfd8ef)
        part(u, 3, v, 7.1, 0.7, 9.6, 0x1d2b48)
        part(u, 9, v, 0.18, 16, 0.18, 0xffffff)
        part(u, 16.9, v, 0.47, 0.47, 0.47, pink)
        light(u, 16.9, v, 5, 5, pink)
      }
      return true
    }
    if (name === 'Sakura' || name === 'Sunset Park') {
      for (let k = -2; k <= 2; k++)
        for (let side of [-1, 1]) {
          for (let [u, v] of [
            [x + side * 41, z + k * 16],
            [x + k * 16, z + side * 41],
          ]) {
            for (let a of [0, pi * 0.5]) part(u, 6.5, v, 14, 13, 0, 0xffffff, tree, a)
          }
        }
      let floors = name === 'Sakura' ? 4 : 2
      for (let j = 0; j < floors; j++) {
        let w = 38 - j * 6,
          y = j * 7 + 3.5
        part(x, y, z, w, 7, w, 0x472039)
        part(x, y, z, w + 0.5, 2.5, w + 0.5, 0xff9147)
        part(x, y + 3, z, w + 10, 1.4, w + 10, dark)
        part(x, y + 2.1, z, w + 10, 0.26, w + 10, pink)
        for (let s of [-1, 1])
          for (let a of [-1, 0, 1]) {
            part(x + a * (w / 2), y, z + (s * w) / 2, 0.75, 6, 1, 0x8f2026)
            part(x + (s * w) / 2, y, z + a * (w / 2), 1, 6, 0.75, 0x8f2026)
          }
      }
      return true
    }
    if (name === 'Foundry' || name === 'East Docks') {
      for (let k = 0; k < 6; k++)
        for (let j = 0; j < 3; j++) {
          let u = x - 36 + 14 * k,
            v = z - 30 + j * 30,
            h = 4 + ((alt + k + j) % 4) * 4
          part(u, h * 0.5, v, 12, h, 26, [0x115984, 0xad402c, 0x38516e, 0x603864][(alt + j + k) % 4])
          part(u, h, v, 12.2, 0.17, 26.2, gold)
        }
      for (let s of [-1, 1]) {
        let u = x + s * 28
        part(u, 19, z, 2.6, 38, 3, 0x905628)
        part(u, 37, z, 3, 2.7, 79, gold)
        part(u, 35, z, 3, 0.31, 79, 0xfffcac)
        part(u, 28, z + s * 31, 0.2, 17, 0.2, dark)
        part(u, 20, z + s * 31, 4, 2, 4, 0x292441)
        light(u, 37, z, 12, 12, gold)
      }
      return true
    }
    for (let side of [-1, 1])
      for (let q of [-1, 1]) {
        let u = x + side * 23,
          v = z + q * 23,
          h = 29 + ((alt * 19 + q * 16 + side * 8 + 108) % 84)
        part(u, h / 2, v, 42, h, 42, 0xffffff, faces[(alt + q + side + 8) % 8])
        for (let j = 1; j <= 4; j++) part(u, (j * h) / 4, v, 42.7, 0.35, 42.7, accent)
        part(u, 9, v + 21.42 * q, 32, 11, 0, 0xffffff, ads[(alt + 12 + q) % 12], q === 1 ? 0 : pi)
        part(u + 21.42 * side, 9, v, 32, 11, 0, 0xffffff, ads[(alt + 12 + side) % 12], (side * pi) / 2)
        light(u, 8, v + 22 * q, 22, 10, accent)
      }
    return true
  }
  // Lit waterfront approach
  for (let z of [390, 510, 566, 640])
    for (let side of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const u = side * (10.6 + j * 0.04),
          v = z + j * 3
        part(u, 4, v, 0.21, 8, 0.21, dark)
        part(u, 6, v, 0.87, 2, 0.87, j % 2 ? pink : gold)
        light(u, 6, v, 5, 6, j % 2 ? pink : gold)
      }
    }
  return {
    block,
    animate(t, p) {
      wheel.visible = Math.hypot(p.x - 56, p.z - 435) < 340
      rotor.rotation.z = -t * 0.075
    },
  }
}
