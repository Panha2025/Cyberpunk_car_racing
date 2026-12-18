// Grid dimensions are shared by the renderer, minimap, traffic and pursuit logic.
export const B = 120,
  L = 720
const bands = [
  'Sakura',
  'North Pier',
  'Foundry',
  'West Quay',
  'Midtown',
  'Neon Heights',
  'Sunset Park',
  'Star Harbor',
  'East Docks',
]
export const zones = bands.map((name, i) => [name, ((i % 3) - 1) * 480, (Math.floor(i / 3) - 1) * 480])
export function district(x, z) {
  const band = (v) => (v < -240 ? 0 : v > 240 ? 2 : 1)
  return zones[band(x) + 3 * band(z)][0]
}
export const startGP = { x: 0, z: 600, a: 0 }
export const GP = [
  [0, 3],
  [0, 1],
  [0, -1],
  [0, -3],
  [0, -5],
  [2, -5],
  [5, -5],
  [5, -3],
  [5, 0],
  [5, 3],
  [5, 5],
  [2, 5],
  [0, 5],
  [-3, 5],
  [-5, 5],
  [-5, 3],
  [-5, 0],
  [-3, 0],
  [0, 0],
]
export const roster = [
  ['Mika', '#ca54fc', 2],
  ['Jett', '#cdff30', 1],
  ['Iris', '#08d6ff', 3],
  ['Kai', '#ff2656', 4],
  ['Nox', '#ffffff', 6],
  ['Rei', '#ffac21', 5],
  ['Ari', '#3078ff', 7],
]
export const extras = [
  ['RYU 86', 'Retro fastback', 0, 49, 16, 1.19, '#ffb21d'],
  ['ASTRA V', 'Endurance GT', 950, 58, 17.5, 1.05, '#f5faff'],
  ['SHINOBI', 'Hypercar', 2100, 63, 20, 1.04, '#1e61ff'],
]
export function makeGrid(count, start) {
  return Array.from({ length: count }, (_, i) => {
    let n = [-1, 1, -1, 0, 1, -1, 1][i]
    let d = [0, 0, 9, 9, 9, 18, 18][i]
    return {
      n,
      name: roster[i][0],
      d,
      a: 0,
      x: n * 3.6,
      z: start.z - d,
      lane: n * 3.6,
      target: n * 3.6,
      think: 0,
      speed: 0,
      pace: [29, 30, 31.5, 28.5, 32, 33.5, 35][i],
    }
  })
}
// Four cars per lane with different speeds across lanes. Groups of faster drivers follow rounded block loops.
export function makeTraffic() {
  const fleet = []
  for (let axis = 0; axis < 2; axis++)
    for (let line = -6; line <= 6; line++)
      for (let sign of [-1, 1]) {
        let hash = (line + 7) * 29 + axis * 17 + sign * 11
        for (let j = 0; j < 4; j++) {
          let t = ((hash * 73 + j * 360) % 1440) - 720
          if (line === 0 && Math.abs(t) < 45) t += 109
          fleet.push({
            axis,
            sign,
            t,
            lane: line * B + sign * 5.95,
            v: 10 + (hash % 7),
            a: axis ? (sign * Math.PI) / 2 : sign === 1 ? 0 : Math.PI,
          })
        }
      }
  for (let i = 0; i < 12; i++) {
    let [x, z, w, h] = [
      [0, 0, 2, 2],
      [-2, -2, 2, 2],
      [-4, -4, 2, 2],
      [2, -4, 2, 2],
      [-4, 2, 2, 2],
      [2, 2, 2, 2],
      [-1, -6, 2, 2],
      [-1, 4, 2, 2],
      [-6, -1, 2, 2],
      [4, -1, 2, 2],
      [-3, -3, 6, 6],
      [-5, -5, 10, 10],
    ][i]
    const pts = [],
      length = w * B - 30
    for (let j = 0; j < 4; j++) {
      let cx = (x + (j === 0 || j === 3 ? 0 : w)) * B + (j === 0 || j === 3 ? 15 : -15)
      let cz = (z + (j < 2 ? 0 : h)) * B + (j < 2 ? 15 : -15)
      const radius = 12.3
      for (let k = 0; k < 9; k++) {
        let a = ((j + k / 9) * Math.PI) / 2
        pts.push({ x: cx - radius * Math.cos(a), z: cz - radius * Math.sin(a), a })
      }
      let a = ((j + 1) * Math.PI) / 2
      pts.push({ x: cx - radius * Math.cos(a), z: cz - radius * Math.sin(a), a })
    }
    pts.push({ ...pts[0] })
    let d = 0
    pts[0].d = 0
    for (let j = 1; j < pts.length; j++) {
      d += Math.hypot(pts[j].x - pts[j - 1].x, pts[j].z - pts[j - 1].z)
      pts[j].d = d
    }
    for (let j = 0; j < 4; j++)
      fleet.push({
        loop: pts,
        len: d,
        t: (i * 83 + j * (j < 2 ? 13 : 0.25 * d) + length * 0.6) % d,
        v: 20 + (i % 5),
        fast: true,
      })
  }
  return fleet
}
export function moveTraffic(fleet, dt) {
  for (let t of fleet) {
    if (t.loop) {
      t.t = (t.t + dt * t.v) % t.len
      let j = t.segment || 1
      if (t.t < t.loop[j - 1].d) j = 1
      while (t.loop[j].d < t.t) j++
      t.segment = j
      const a = t.loop[j - 1],
        b = t.loop[j],
        q = (t.t - a.d) / (b.d - a.d)
      t.x = a.x + (b.x - a.x) * q
      t.z = a.z + (b.z - a.z) * q
      t.a = a.a + Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a)) * q
    } else {
      t.t += dt * t.v * t.sign
      if (t.t > L + 6) t.t = -L - 6
      if (t.t < -L - 6) t.t = L + 6
      t.x = t.axis ? t.t : t.lane
      t.z = t.axis ? t.lane : -t.t
    }
  }
}
