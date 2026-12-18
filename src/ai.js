import { L } from './grid.js'
// Rivals assess three lanes ahead. Cars turn in later when the inside lane is occupied.
const clamp = (v, l, h) => Math.min(h, Math.max(l, v))
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export function advanceRival(g, r, dt, sample) {
  if (r.finish) return
  let path = g.path,
    d = r.d,
    at = sample(path, d),
    future = sample(path, d + 19)
  const bend = Math.abs(wrap(future.a - at.a))
  const sin = Math.sin(at.a),
    cos = Math.cos(at.a)
  let speed = Math.min(r.pace, r.pace / (1 + 1.96 * bend))
  r.think -= dt
  if (r.think <= 0) {
    const nearby = []
    for (let obj of [g.p, ...g.rivals, ...g.traffic]) {
      if (
        obj === r ||
        obj.finish ||
        Math.abs(obj.x - r.x) > 34 ||
        Math.abs(obj.z - r.z) > 34 ||
        dist(obj, r) > 34
      )
        continue
      const dx = obj.x - at.x,
        dz = obj.z - at.z
      nearby.push({ along: dx * sin - dz * cos, across: dx * cos + dz * sin })
    }
    r.nearby = nearby
    let best = Infinity
    for (let lane of [-3.5, 0, 3.5]) {
      let score = Math.abs(lane - r.n * 3.5) * 0.19 + Math.abs(r.lane - lane) * 0.15
      for (let t of r.nearby || [])
        if (t.along > -6 && t.along < 30) {
          if (Math.abs(t.across - lane) < 2.7) score += 12 / (1 + Math.abs(t.along) * 0.07)
          if (Math.abs(t.along) < 6 && (t.across - lane) * (t.across - r.lane) < 0) score += 22
        }
      if (score < best) {
        r.target = lane
        best = score
      }
    }
    r.think = 0.18 + dt
  }
  for (let t of r.nearby || [])
    if (t.along > 0 && t.along < 14 && Math.abs(t.across - r.lane) < 2.55)
      speed = Math.min(speed, Math.max(0, (t.along - 4) * 2.8))
  r.speed += clamp(speed - r.speed, -26 * dt, 11 * dt)
  let move = clamp(r.target - r.lane, -5 * dt, 5 * dt)
  r.lane += move
  r.d += r.speed * dt
  let q = sample(path, r.d)
  r.x = q.x + Math.cos(q.a) * r.lane
  r.z = q.z + Math.sin(q.a) * r.lane
  r.a = q.a + Math.atan2(move / dt, Math.max(16, r.speed)) * 0.65
  if (r.d >= path[path.length - 1].d - 11.5) r.finish = g.time
}
// Project moving targets onto the street grid. The patrol chooses a new intercept at each junction.
const node = (n) => clamp(Math.round(n / 120) * 120, -L, L)
export function intercept(g, dt, unit = g.cop) {
  const p = g.p,
    c = unit,
    gap = dist(c, p)
  const lead = clamp(gap / 80, 0, 1.65) * p.v
  let goal = { x: node(p.x + Math.sin(p.vel) * lead), z: node(p.z - Math.cos(p.vel) * lead) }
  const sameX = Math.abs(c.x - node(c.x)) < 0.2 && Math.abs(p.x - c.x) <= 8.2
  const sameZ = Math.abs(c.z - node(c.z)) < 0.2 && Math.abs(p.z - c.z) <= 8.2
  if (!c.next || dist(c, c.next) < 0.025) {
    let u = node(c.x),
      v = node(c.z)
    let choices = [
      [120, 0],
      [-120, 0],
      [0, 120],
      [0, -120],
    ]
      .map(([x, z]) => ({ x: u + x, z: v + z }))
      .filter((n) => Math.max(Math.abs(n.x), Math.abs(n.z)) <= L)
    const cost = (n) =>
      dist(n, goal) + dist(n, p) * 0.27 + Math.abs(wrap(Math.atan2(n.x - c.x, c.z - n.z) - c.a)) * 4
    c.next = choices.sort((a, b) => cost(a) - cost(b))[0]
  }
  let target = c.next
  if (sameZ && (!sameX || Math.abs(p.x - c.x) > Math.abs(p.z - c.z))) target = { x: p.x, z: c.z }
  else if (sameX) target = { x: c.x, z: p.z }
  if (target !== c.next) c.next = { x: node(target.x), z: node(target.z) }
  let d = dist(target, c)
  let speed = g.time < 3 ? 10 : Math.min(37, 20 + g.time * 0.18 + gap * 0.036)
  let dl = Math.min(speed * dt, d, Math.max(0, gap - 3.7))
  if (d > 0.0001) {
    let a = Math.atan2(target.x - c.x, c.z - target.z)
    c.a += wrap(a - c.a) * (1 - Math.exp(-dt * 11))
    c.x += Math.sin(a) * dl
    c.z -= Math.cos(a) * dl
  }
}
