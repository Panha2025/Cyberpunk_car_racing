import { makeGrid } from './grid.js'
const nodes = [
  [-470, 140, 12],
  [-470, -100, 12],
  [-470, -320, 14],
  [-405, -466, 18],
  [-222, -516, 27],
  [-122, -411, 48],
  [50, -452, 64],
  [112, -562, 78],
  [295, -541, 93],
  [351, -390, 98],
  [224, -294, 87],
  [132, -190, 78],
  [268, -87, 72],
  [472, -149, 62],
  [582, -9, 49],
  [488, 146, 33],
  [385, 309, 22],
  [418, 500, 14],
  [273, 586, 12],
  [0, 586, 12],
  [-316, 586, 12],
  [-470, 480, 12],
  [-470, 308, 12],
]
// Resample the closed Catmull-Rom centerline by horizontal distance.
const raw = []
for (let i = 0; i < nodes.length; i++)
  for (let j = 0; j < 150; j++) {
    const t = j / 150
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => nodes[(i + k + nodes.length) % nodes.length])
    const [x, z, y] = a.map(
      (v, k) =>
        b[k] +
        0.5 * t * (c[k] - v + t * (2 * v - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - v))),
    )
    const l = raw.at(-1)
    raw.push({ x, z, y, s: l ? l.s + Math.hypot(x - l.x, z - l.z) : 0 })
  }
const last = raw.at(-1)
export const length = Math.round(last.s + Math.hypot(last.x - raw[0].x, last.z - raw[0].z))
raw.push({ ...raw[0], s: length })
const strip = []
let cursor = 1
for (let s = 0; s < length; s++) {
  while (raw[cursor].s < s) cursor++
  const l = raw[cursor - 1],
    r = raw[cursor],
    t = (s - l.s) / (r.s - l.s)
  strip.push({ x: l.x + (r.x - l.x) * t, z: l.z + (r.z - l.z) * t, y: l.y + (r.y - l.y) * t })
}
const sample = (s) => strip[((s % length) + length) % length]
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
strip.forEach((p, i) => {
  const l = sample(i - 3),
    r = sample(i + 3)
  p.a = Math.atan2(r.x - l.x, l.z - r.z)
  p.pitch = Math.atan((r.y - l.y) / 6)
})
strip.forEach((p, i) => (p.k = wrap(sample(i + 10).a - sample(i - 10).a) / 20))
export function roadPoint(s, lane = 0) {
  const i = Math.floor(s),
    p = sample(i),
    q = sample(i + 1),
    t = s - i,
    a = p.a + t * wrap(q.a - p.a)
  return {
    x: p.x + t * (q.x - p.x) + Math.cos(a) * lane,
    z: p.z + t * (q.z - p.z) + Math.sin(a) * lane,
    y: p.y + t * (q.y - p.y),
    pitch: p.pitch + t * (q.pitch - p.pitch),
    a,
    k: p.k,
  }
}
export const traps = [360, Math.round(length * 0.515), length - 640]
export function resetPass(p, s = 0) {
  const q = roadPoint(s)
  Object.assign(p, q, { s, lane: 0, v: 0, steer: 0, yaw: 0, vel: q.a, boost: false, drifting: false })
}
export function initPass(g) {
  g.pass = true
  resetPass(g.p)
  g.rivals = makeGrid(7, { z: 0 })
  g.rivals.forEach((r, i) => Object.assign(r, roadPoint(r.d, r.lane), { pace: 38 + i * 1.52, think: 0 }))
  g.speeds = []
  g.draft = 0
}
const limit = (v, n) => Math.min(n, Math.max(-n, v))
export function updatePass(g, dt, k, grip) {
  const p = g.p,
    prev = p.s,
    curve = sample(Math.round(p.s)).k
  const speed = Math.abs(p.v)
  const drift = k.drift && speed > 11
  const slip = limit((curve * speed * speed) / (grip * 10), 2.5)
  p.yaw +=
    ((drift ? 0.61 : 0.335) * p.steer * grip - 0.099 * slip - p.yaw) * (1 - Math.exp(-dt * (drift ? 3.9 : 8)))
  p.lane += Math.sin(p.yaw) * p.v * dt
  p.drifting = drift && Math.abs(p.yaw) > 0.14
  if (p.drifting) {
    g.slip += dt
    g.score += dt * speed * 4
    p.nitro = Math.min(100, p.nitro + dt * 16)
  } else g.slip = 0
  if (Math.abs(p.lane) > 7.6) {
    p.lane = limit(p.lane, 7.6)
    p.yaw = -Math.sign(p.lane) * 0.06
    if (g.cool <= 0) {
      p.v *= 0.68
      g.crash(speed * 0.48)
      g.bumps++
      g.cool = 0.48
    }
  }
  p.s = Math.max(0, p.s + (Math.cos(p.yaw) * p.v * dt) / (1 - p.lane * curve))
  if (p.s === 0 && p.v < 0) p.v = 0
  const q = roadPoint(p.s, p.lane)
  Object.assign(p, q, { vel: q.a + p.yaw, a: q.a + p.yaw * (drift ? 1.63 : 1) })
  g.total += Math.abs(p.s - prev)
  if (prev < traps[g.speeds.length] && p.s >= traps[g.speeds.length]) g.speeds.push(Math.round(speed * 3.6))
  let drafting = false
  for (const [i, r] of g.rivals.entries()) {
    if (r.finish) continue
    const bend = sample(Math.round(r.d + 31)).k
    let goal = Math.min(r.pace, Math.sqrt((11 + i * 0.6) / (Math.abs(bend) + 0.0001)))
    r.think -= dt
    const neighbors = g.rivals.filter((t) => t !== r && !t.finish && Math.abs(t.d - r.d) < 38)
    if (Math.abs(p.s - r.d) < 38) neighbors.push({ lane: p.lane, d: p.s })
    if (r.think <= 0) {
      const line = limit(bend * 280, 4) + r.n * 1.6
      let best = Infinity
      for (let x of [-5.7, -1.9, 1.9, 5.7]) {
        let cost = Math.abs(x - line) + 0.6 * Math.abs(x - r.lane)
        for (let t of neighbors)
          if (t.d > r.d - 5) {
            if (Math.abs(t.lane - x) < 2.65) cost += Math.max(0, 32 - (t.d - r.d))
            if (Math.abs(t.d - r.d) < 5 && (t.lane - x) * (t.lane - r.lane) < 0) cost += 40
          }
        if (cost < best) {
          best = cost
          r.target = x
        }
      }
      r.think = 0.18 + i * 0.011
    }
    for (let t of neighbors)
      if (t.d > r.d && Math.abs(t.lane - r.lane) < 2.24 && t.d - r.d < 11)
        goal = Math.min(goal, Math.max(0, (t.d - r.d - 4) * 6))
    r.speed += limit(goal - r.speed, (goal < r.speed ? 25 : 12 + i * 0.49) * dt)
    const dx = limit(r.target - r.lane, dt * 4)
    r.lane += dx
    r.d += r.speed * dt
    const gap = r.d - p.s
    if (Math.abs(r.lane - p.lane) < 2.2) {
      if (gap > 4 && gap < 26) drafting = true
      if (Math.abs(gap) < 4.45 && g.cool <= 0 && (p.v - r.speed) * Math.sign(gap) > 1) {
        if (gap > 0) p.v = Math.max(0, r.speed - 2)
        else r.speed = Math.max(0, p.v - 1)
        r.target = limit(r.lane + (r.lane > p.lane ? 3 : -3), 6)
        r.think = 0.52
        g.cool = 0.3
        g.bumps++
        g.crash(8)
      }
    }
    Object.assign(r, roadPoint(r.d, r.lane))
    r.a += Math.atan2(dx / dt, Math.max(r.speed, 18)) * 0.7
    if (r.d >= length) r.finish = g.time
  }
  g.draft = Math.max(0, Math.min(1, g.draft + dt * (drafting ? 1.45 : -0.8)))
  p.nitro = Math.min(100, p.nitro + dt * g.draft * 15)
  if (k.gas) p.v += g.draft * dt * 4.4
  if (p.s >= length) {
    const pos = g.place
    g.end(
      pos === 1,
      pos === 1
        ? 'Summit champion'
        : pos === 2
          ? 'Second place'
          : pos === 3
            ? 'Third place'
            : pos + 'th place',
      Math.round(1600 / pos) + g.speeds.filter((n) => n >= 160).length * 125,
    )
  }
}
