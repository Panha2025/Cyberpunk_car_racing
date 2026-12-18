// Stadium circuit. Distances start halfway along the west straight. Positive offset is to the right.
const PI = Math.PI,
  arc = 120 * PI
export const loopLength = 1440 + 2 * arc
export const deck = 10.7
export const mod = (v, n) => ((v % n) + n) % n
export function track(d, lane = 0) {
  d = mod(d, loopLength)
  let a, x, z
  if (d < 360) {
    x = -120
    z = -d
    a = 0
  } else if (d < 360 + arc) {
    a = (d - 360) / 120
    x = -120 * Math.cos(a)
    z = -360 - 120 * Math.sin(a)
  } else if (d < 1080 + arc) {
    a = PI
    x = 120
    z = d - 720 - arc
  } else if (d < 1080 + arc * 2) {
    a = PI + (d - 1080 - arc) / 120
    x = -120 * Math.cos(a)
    z = 360 - 120 * Math.sin(a)
  } else {
    a = 2 * PI
    x = -120
    z = loopLength - d
  }
  return { x: x + Math.cos(a) * lane, z: z + Math.sin(a) * lane, a, y: deck }
}
export function enterDeck(p, at = 0) {
  Object.assign(p, track(at), {
    s: at,
    lane: 0,
    vel: track(at).a,
    v: 0,
    steer: 0,
    boost: false,
    drifting: false,
    yaw: 0,
  })
}
export const pads = [
  [90, 0],
  [235, 4.6],
  [465, 3],
  [675, -3],
  [815, 4],
  [1000, -4.5],
  [1190, 4.5],
  [1380, 0],
  [1570, 2.8],
  [1800, -3.5],
  [1980, 4.5],
  [2130, 0],
]
export function deckStep(g, dt, k) {
  const p = g.p,
    speed = Math.abs(p.v)
  let bend = Math.abs(track(p.s).z) > 360
  let target = p.steer * (k.drift ? 0.52 : 0.31)
  // The road frame supplies the curve tangent. At high speed bends require countering outward slip.
  const outward = bend ? Math.max(0, speed - 32) * 0.005 : 0
  p.yaw += (target - outward - p.yaw) * (1 - Math.exp(-dt * (k.drift ? 3.6 : 9)))
  p.lane += Math.sin(p.yaw) * p.v * dt
  if (Math.abs(p.lane) > 6.7) {
    p.lane = Math.sign(p.lane) * 6.7
    p.yaw = -Math.sign(p.lane) * 0.04
    if (g.cool <= 0) {
      g.crash?.(p.v * 0.5)
      p.v *= 0.69
      g.bumps++
      g.cool = 0.47
    }
  }
  const prev = p.s
  p.s += (Math.cos(p.yaw) * p.v * dt) / (bend ? 1 - p.lane / 120 : 1)
  if (g.mode === 5 && p.s < 0) {
    p.s = 0
    p.v = 0
  }
  for (let [d, lane] of pads) {
    const mark = d + loopLength * Math.floor((p.s - d) / loopLength)
    if (prev < mark && p.s >= mark && Math.abs(p.lane - lane) < 2.1 && mark > g.lastPad) {
      g.lastPad = mark
      g.padCount++
      p.nitro = 100
      g.turbo = 1.35
    }
  }
  const q = track(p.s, p.lane)
  Object.assign(p, q, { vel: q.a + p.yaw, a: q.a + p.yaw * (k.drift ? 1.66 : 1) })
  p.drifting = !!k.drift && speed > 8 && Math.abs(p.steer) > 0.3
  g.total += Math.abs(p.s - prev)
  if (g.mode !== 5) return
  if (g.time >= 240) {
    g.end(false, 'Time expired', 0)
    return
  }
  if (g.time >= g.record.length * 0.1)
    g.record.push([+p.s.toFixed(2), +p.lane.toFixed(2), +(p.a - q.a).toFixed(3)])
  if (p.s >= loopLength) {
    g.record.push([loopLength, p.lane, 0])
    g.end(
      true,
      g.time <= 42 ? 'Gold lap' : g.time <= 50 ? 'Silver lap' : 'Bronze lap',
      Math.max(300, Math.round(1350 - g.time * 12)) + g.padCount * 30,
    )
  }
}
export function ghostAt(record, t) {
  if (!record || t < 0 || t * 10 >= record.length - 1) return null
  let i = Math.floor(t * 10),
    part = t * 10 - i
  let [d, lane, yaw] = record[i].map((v, j) => v + (record[i + 1][j] - v) * part)
  let q = track(d, lane)
  q.a += yaw
  q.s = d
  return q
}
