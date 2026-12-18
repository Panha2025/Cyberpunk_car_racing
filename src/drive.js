import { initPass, resetPass, updatePass } from './pass.js'
import { B, L, district, zones, makeGrid, makeTraffic, moveTraffic, extras, GP, startGP } from './grid.js'
export { B, L }
import { advanceRival, intercept } from './ai.js'
import { deckStep, enterDeck } from './track.js'
export const pi = Math.PI,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const cars = [
  ['KAZE R7', 'Street coupe', 0, 50, 15, 1.02, '#ff530d'],
  ['LUMA S', 'Hot hatch', 0, 45, 16, 1.18, '#aeff21'],
  ['RAIJIN GT', 'Grand tourer', 650, 56, 16, 1, '#823cff'],
  ['VOLT X', 'Electric sport', 1100, 53, 20, 1.07, '#1ddfea'],
  ['ONYX RS', 'Track special', 1600, 59, 19, 1.12, '#ff185c'],
]
cars.push(...extras)
export const events = [
  ['Free drive', 'Explore nine districts. Chase street crews and collect all 24 neon rings.'],
  ['Neon sprint', 'Beat seven rivals through 8 gates. Brake before the corners.'],
  ['Tunnel run', 'Reach 10 gates in under 65 seconds. Use boost on the straights.'],
  ['Drift rush', 'Score 1,500 points with controlled slides in 60 seconds.'],
  ['Pursuit', 'Stay ahead of the patrol for 60 seconds. Keep the capture bar down.'],
]
events.push(['Skyway GP', 'Beat your ghost over 2.19 km. Hit cyan boost pads and steer right on bends.'])
events.push([
  'City Grand Prix',
  'Eight cars. 5.4 km. Race from Star Harbor through 19 gates to the heart of Midtown.',
])
events.push([
  'Summit Rush',
  'Race seven rivals over 4.4 km. Steer into bends and draft behind cars to recharge nitro.',
])
const routes = [
  [],
  [
    [0, -1],
    [1, -1],
    [1, 0],
    [2, 0],
    [2, 1],
    [1, 1],
    [0, 1],
    [0, 0],
  ],
  [
    [0, -1],
    [0, -2],
    [-1, -2],
    [-2, -2],
    [-2, -1],
    [-2, 0],
    [-1, 0],
    [-1, 1],
    [0, 1],
    [0, 0],
  ],
]
routes[6] = GP
export const districts = zones
export const pickups = [
  [-2, -1.5],
  [-0.5, -2],
  [1.5, -2],
  [2, -0.5],
  [0.5, -1],
  [-0.5, 0],
  [-2, 1.5],
  [-0.5, 2],
  [1, 1.5],
  [2.5, 1],
  [-3, 0],
  [0, 2.5],
  [-5, -4.5],
  [-3.5, -5],
  [1.5, -5],
  [4, -4.5],
  [5.5, -1],
  [4, 1.5],
  [4.5, 5],
  [1, 5.5],
  [-1.5, 4],
  [-5, 3.5],
  [-4.5, 0],
  [-5, -1.5],
].map(([x, z]) => ({ x: x * 120, z: z * 120 }))
export const origin = { x: 0, z: 0, a: 0 }
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const angle = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export function pointAt(nodes, d) {
  let i = 1
  while (i < nodes.length - 1 && nodes[i].d < d) i++
  const a = nodes[i - 1],
    b = nodes[i],
    t = clamp((d - a.d) / (b.d - a.d || 1), 0, 1)
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, a: angle(a, b) }
}
function aiPath(route, start) {
  let p = [{ ...start, d: 0 }],
    pts = [start, ...route]
  const put = (x, z) => {
    let last = p[p.length - 1]
    p.push({ x, z, d: last.d + dist(last, { x, z }) })
  }
  for (let i = 1; i < pts.length - 1; i++) {
    let a = pts[i - 1],
      b = pts[i],
      c = pts[i + 1]
    if (a.x === c.x || a.z === c.z) {
      put(b.x, b.z)
      continue
    }
    const entry = 16.8 / dist(a, b),
      exit = 16.8 / dist(b, c)
    for (let j = 0; j <= 12; j++) {
      let t = j / 12,
        u = 1 - t
      put(
        b.x + ((a.x - b.x) * u * u * entry + (c.x - b.x) * t * t * exit),
        b.z + ((a.z - b.z) * u * u * entry + (c.z - b.z) * t * t * exit),
      )
    }
  }
  let end = route[route.length - 1]
  put(end.x, end.z)
  return p
}
export class Drive {
  constructor(mode = 0, id = 0, tune = 0) {
    this.mode = mode
    this.start = mode === 6 ? startGP : origin
    this.patrols = []
    this.impact = 0
    this.damage = 0
    this.heave = 0
    this.spring = 0
    this.id = id
    this.tune = tune
    this.route = (routes[mode] || []).map(([x, z]) => ({ x: x * B, z: z * B }))
    this.cp = 0
    this.time = 0
    this.count = mode ? 3 : 0
    this.score = 0
    this.slip = 0
    this.capture = 0
    this.cool = 0
    this.bumps = 0
    this.total = 0
    this.p = { boost: false, x: 0, z: 0, v: 0, a: 0, vel: 0, steer: 0, nitro: 100 }
    this.p.z = this.start.z
    this.turbo = 0
    this.padCount = 0
    this.lastPad = -Infinity
    this.sky = mode === 5
    this.record = []
    if (this.sky) enterDeck(this.p)
    this.cop = { x: 0, z: 24, a: 0, next: { x: 0, z: 0 } }
    this.rivals = []
    this.patrols = [this.cop]
    if (mode === 1 || mode === 6) {
      this.path = aiPath(this.route, this.start)
      this.rivals = makeGrid(7, this.start)
      this.lengths = [0]
      this.route.forEach((q, i) =>
        this.lengths.push(this.lengths[i] + dist(q, this.route[i - 1] || this.start)),
      )
    }
    if (mode === 7) {
      this.traffic = []
      initPass(this)
      return
    }
    this.traffic = makeTraffic()
    this.cars(0)
    for (const t of this.traffic)
      if (dist(t, this.p) < 36) {
        t.t += 95
      }
    this.cars(0)
  }
  get place() {
    if (this.pass) return 1 + this.rivals.filter((r) => r.finish || r.d > this.p.s + 0.1).length
    if (!this.rivals.length) return 1
    if (!this.next) return 1 + this.rivals.filter((r) => r.finish).length
    const l = dist(this.last, this.next)
    const along =
      ((this.p.x - this.last.x) * (this.next.x - this.last.x) +
        (this.p.z - this.last.z) * (this.next.z - this.last.z)) /
      l
    let player = this.lengths[this.cp] + clamp(along, 0, l)
    return (
      1 +
      this.rivals.filter((r) => r.finish || (r.d / this.path.at(-1).d) * this.lengths.at(-1) > player + 0.1)
        .length
    )
  }
  get next() {
    return this.route[this.cp]
  }
  get last() {
    return this.route[this.cp - 1] || this.start
  }
  cars(dt) {
    moveTraffic(this.traffic, dt)
  }
  crash(speed) {
    this.damage = Math.min(1, this.damage + Math.abs(speed) * 0.004)
    this.impact = Math.min(1, Math.abs(speed) / 30)
    this.spring = Math.min(1.5, Math.abs(speed) * 0.05)
  }
  recover() {
    this.damage = 0
    this.impact = 0
    if (this.pass) {
      resetPass(this.p, Math.floor(this.p.s / 30) * 30)
      this.cool = 1
      return
    }
    if (this.sky) {
      enterDeck(this.p, Math.floor(this.p.s / 40) * 40)
      return
    }
    let p = this.p,
      a = this.next ? angle(this.last, this.next) : (Math.round(p.a / (pi / 2)) * pi) / 2
    let q = this.next ? this.last : { x: Math.round(p.x / B) * B, z: Math.round(p.z / B) * B }
    Object.assign(p, { x: q.x, z: q.z, a, v: 0, steer: 0, vel: a })
    this.cool = 1
    if (this.mode === 4) this.end(false, 'Patrol caught up', 0)
  }
  end(win, label, reward) {
    this.result = { win, label, reward }
  }
  step(dt, k) {
    if (this.result) return
    if (this.count > 0) {
      this.count = Math.max(0, this.count - dt)
      return
    }
    this.time += dt
    this.cool -= dt
    this.cars(dt)
    let p = this.p,
      [, , , max, acc, grip] = cars[this.id],
      abs = Math.abs(p.v)
    this.impact = Math.max(0, this.impact - dt * 2.3)
    this.spring +=
      (-this.heave * 150 - this.spring * 9 + Math.sin(this.total * 1.9) * Math.min(abs * 0.08, 3)) * dt
    this.heave += this.spring * dt
    let steer = k.steer ?? (Number(!!k.right) - Number(!!k.left))
    p.steer += (steer - p.steer) * (1 - Math.exp(-10 * dt))
    acc += this.tune * 1.5
    max += this.tune * 2
    max *= 1 - this.damage * 0.095
    this.turbo = Math.max(0, this.turbo - dt)
    const pad = this.sky && this.turbo > 0
    p.boost = !!(k.gas && (pad || (k.boost && p.nitro > 0.35)) && p.v >= 0)
    p.nitro = clamp(p.nitro + (pad ? 0 : p.boost ? -26 + this.tune * 2 : k.boost ? 0 : 7) * dt, 0, 100)
    p.brake = !!(k.brake || k.drift)
    let power = k.brake ? (p.v > 0 ? -30 : -10) : k.gas ? acc * (1 - (0.37 * abs) / max) : 0
    p.v +=
      (power + (pad ? 38 : p.boost ? 24 : 0) - p.v * (0.068 + (k.drift ? 0.53 : 0)) - 0.00225 * p.v * abs) *
      dt
    if (!k.gas && !k.brake) p.v = Math.sign(p.v) * Math.max(0, Math.abs(p.v) - dt * 3.4)
    p.v = clamp(p.v, -12, p.boost ? max + 18 : Math.max(max, abs - dt * 13))
    if (this.pass) {
      updatePass(this, dt, k, grip)
      return
    }
    if (this.sky) {
      deckStep(this, dt, k)
      return
    }
    p.a +=
      p.steer *
      Math.sign(p.v) *
      clamp(abs / 7, 0, 1) *
      grip *
      (2.16 - 0.021 * Math.min(abs, 55)) *
      (k.drift ? 1.43 : 1) *
      dt
    p.vel += wrap(p.a - p.vel) * (1 - Math.exp(-(k.drift ? 3.5 : 11) * dt))
    let nx = p.x + Math.sin(p.vel) * p.v * dt,
      nz = p.z - Math.cos(p.vel) * p.v * dt
    const off = (q) => q - B * Math.round(q / B)
    let dx = off(nx),
      dz = off(nz),
      hit = false
    if (Math.abs(dx) > 8.1 && Math.abs(dz) > 8.1) {
      if (Math.abs(dx) < Math.abs(dz)) nx -= dx - Math.sign(dx) * 8.1
      else nz -= dz - Math.sign(dz) * 8.1
      hit = true
    }
    if (Math.max(Math.abs(nx), Math.abs(nz)) > L + 8) {
      nx = clamp(nx, -L - 8, L + 8)
      nz = clamp(nz, -L - 8, L + 8)
      hit = true
    }
    if (this.cool <= 0)
      for (let t of this.traffic)
        if (Math.abs(nx - t.x) < 3.1 && Math.abs(nz - t.z) < 3.1 && dist({ x: nx, z: nz }, t) < 2.54) {
          hit = true
          break
        }
    if (hit && this.cool <= 0) {
      this.crash(p.v)
      p.v *= -0.19
      this.cool = 0.37
      this.bumps++
      p.vel = p.a
      this.slip = 0
    }
    this.total += Math.hypot(nx - p.x, nz - p.z)
    p.x = nx
    p.z = nz
    p.drifting = k.drift && abs > 8 && Math.abs(wrap(p.a - p.vel)) > 0.23 && !hit
    if (p.drifting) {
      this.slip += dt
      this.score += dt * abs * 4 * (1 + Math.min(2, this.slip * 0.4))
    } else this.slip = 0
    if (this.rivals.length) for (let r of this.rivals) advanceRival(this, r, dt, pointAt)
    // A closing player can nudge an opponent sideways and shed speed without
    // getting trapped between the scripted racing line and a traffic car.
    if (this.cool <= 0)
      for (const r of this.rivals) {
        if (r.finish || Math.abs(r.x - p.x) > 5 || Math.abs(r.z - p.z) > 5) continue
        const dx = r.x - p.x,
          dz = r.z - p.z
        const forward = dx * Math.sin(p.a) - dz * Math.cos(p.a),
          side = dx * Math.cos(p.a) + dz * Math.sin(p.a)
        if (Math.abs(forward) > 4.15 || Math.abs(side) > 1.88) continue
        const closing = (p.v - r.speed * Math.cos(r.a - p.a)) * Math.sign(forward)
        if (closing <= 1.5) continue
        const direction = Math.sign(side) || 1
        r.target = clamp(r.lane + direction * 2.8, -5, 5)
        r.think = 0.42
        this.crash(closing * 0.55)
        if (forward > 0) p.v -= Math.min(closing * 0.68, Math.max(0, p.v * 0.46))
        else r.speed *= 0.68
        this.cool = 0.38
        this.bumps++
        break
      }
    if (this.next && dist(p, this.next) < 11.5) {
      this.cp++
      if (!this.next) {
        let place = 1 + this.rivals.filter((r) => r.finish).length
        this.end(
          place === 1,
          this.mode === 2
            ? 'Tunnel cleared'
            : place === 1
              ? 'Race won'
              : place === 2
                ? 'Second place'
                : place === 3
                  ? 'Third place'
                  : place + 'th place',
          this.mode === 2
            ? 620
            : Math.round((this.mode === 6 ? 1.85 : 1) * [800, 540, 400, 300, 250, 200, 150, 100][place - 1]),
        )
        return
      }
    }
    if (this.mode === 2 && this.time >= 65) this.end(false, 'Out of time', 0)
    if (this.mode === 3 && this.time >= 60)
      this.end(
        this.score >= 1500,
        this.score >= 1500 ? 'Drift target met' : 'Try a longer slide',
        this.score >= 1500 ? 650 : Math.floor(this.score * 0.1),
      )
    if (this.mode === 4) {
      if (this.time > 20 * this.patrols.length && this.patrols.length < 3) {
        let x = clamp(Math.round(p.x / 120) * 120, -L, L),
          z = clamp(Math.round(p.z / 120) * 120, -L, L)
        const side = this.patrols.length === 1 ? 1 : -1
        if (Math.abs(x + side * 120) <= L) x += side * 120
        else x -= side * 120
        this.patrols.push({ x, z, a: 0 })
      }
      for (let c of this.patrols) intercept(this, dt, c)
      const c = this.patrols.reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b))
      this.capture = clamp(this.capture + (dist(c, p) < 9.5 ? 0.29 : -0.115) * dt, 0, 1)
      if (this.capture >= 1) this.end(false, 'Caught by patrol', 0)
      else if (this.time >= 60) this.end(true, 'Patrol escaped', 900)
    }
  }
}
