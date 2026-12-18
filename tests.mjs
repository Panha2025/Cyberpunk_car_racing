import assert from 'node:assert/strict'
import { Drive, angle, wrap, dist, cars, pickups } from './src/drive.js'
import { MobileInput } from './src/mobile.js'
const dt = 1 / 120
function simulate(mode, id, seconds, driver) {
  let d = new Drive(mode, id)
  for (let tick = 0; tick < seconds * 120 && !d.result; tick++) {
    d.step(dt, driver(d, tick))
    for (let n of [d.p.x, d.p.z, d.p.v, d.p.a, d.p.vel, d.p.nitro, d.score]) assert.ok(Number.isFinite(n))
    assert.ok(Math.abs(d.p.x) <= 728 && Math.abs(d.p.z) <= 728)
    assert.ok(d.p.nitro >= 0 && d.p.nitro <= 100)
  }
  return d
}
function steer(d, q, topSpeed = 41) {
  const p = d.p,
    delta = wrap(angle(p, q) - p.a),
    gap = dist(p, q)
  const goal = Math.min(topSpeed, Math.sqrt(43 * Math.max(gap - 11, 0) + 169))
  return {
    gas: p.v < goal,
    brake: p.v > goal + 1,
    left: delta < -0.03,
    right: delta > 0.03,
    boost: gap > 80 && Math.abs(delta) < 0.1,
  }
}
for (let mode of [1, 2])
  for (let id = 0; id < cars.length; id++) {
    let d = simulate(mode, id, 75, (g) => steer(g, g.next))
    assert.equal(d.cp, mode === 1 ? 8 : 10)
    assert.ok(d.result.win)
    console.log(cars[id][0], d.result.label, d.time.toFixed(2) + 's')
  }
assert.ok(simulate(0, 0, 1, () => ({ gas: true, right: true })).p.x > 0)
assert.ok(simulate(0, 0, 1, () => ({ gas: true, left: true })).p.x < 0)
assert.ok(simulate(0, 0, 1, () => ({ gas: true, steer: 0.45 })).p.x > 0)
assert.ok(simulate(0, 0, 1, () => ({ brake: true })).p.z > 0)
assert.ok(simulate(0, 0, 1, () => ({ gas: true, boost: true })).p.nitro < 80)
assert.equal(simulate(1, 0, 2, () => ({ gas: true })).time, 0)
for (let mode of [2, 3, 4]) assert.equal(simulate(mode, 0, 72, () => ({})).result.win, false)
assert.ok(simulate(3, 0, 65, () => ({ left: true, gas: true, drift: true })).result.win)
let loop = [
    { x: 0, z: -240 },
    { x: 240, z: -240 },
    { x: 240, z: 240 },
    { x: 0, z: 240 },
  ],
  index = 0
let escape = simulate(4, 0, 65, (d) => {
  let q = loop[index % 4]
  if (dist(d.p, q) < 11.5) index++
  return steer(d, q)
})
assert.ok(escape.result.win)
const reset = new Drive(1)
reset.cp = 2
reset.recover()
assert.equal(reset.p.x, 120)
assert.equal(reset.p.z, -120)
assert.equal(reset.p.v, 0)
assert.equal(new Set(pickups.map((p) => p.x + ',' + p.z)).size, 24)
console.log('Controls, recovery, pickups, timers, drift and pursuit passed.')
const base = new Drive(0, 0),
  tuned = new Drive(0, 0, 3)
for (let i = 0; i < 240; i++) for (let game of [base, tuned]) game.step(dt, { gas: true, boost: true })
assert.ok(tuned.p.nitro > base.p.nitro && tuned.p.v > base.p.v)
console.log('Tuning performance passed.')

import { track, pads, loopLength, ghostAt, deck } from './src/track.js'
import { advanceRival, intercept } from './src/ai.js'
import { pointAt } from './src/drive.js'
assert.ok(dist(track(0), track(loopLength)) < 1e-5)
for (let i = 0; i < cars.length; i++) {
  const g = new Drive(5, i),
    p = g.p
  for (let frame = 0; frame < 12000 && !g.result; frame++) {
    const inBend = Math.abs(track(p.s).z) > 360
    let lane = pads.find((a) => a[0] > p.s)?.[1] || 0
    const delta = lane - p.lane - p.yaw * p.v * 0.18
    const turn = delta * 0.4 + (inBend ? (Math.max(p.v - 32, 0) * 0.005) / 0.31 : 0)
    g.step(dt, { gas: true, boost: true, left: turn < -0.02, right: turn > 0.02 })
    assert.ok(Math.abs(p.lane) <= 6.7 && p.y === deck)
  }
  assert.ok(g.result?.win)
  assert.equal(g.bumps, 0)
  assert.equal(g.padCount, 12)
  const saved = JSON.parse(JSON.stringify(g.record))
  const replay = ghostAt(saved, 5.05)
  assert.ok(replay.s >= saved[50][0] && replay.s <= saved[51][0])
  assert.ok(ghostAt(saved, g.time + 1) === null)
  console.log(cars[i][0], g.result.label, g.time.toFixed(2) + 's, all pads, zero wall hits')
}
const blocked = new Drive(1)
const r = blocked.rivals[0]
blocked.p.x = r.x
blocked.p.z = -10
advanceRival(blocked, r, dt, pointAt)
assert.notEqual(r.target, r.lane)
const hunt = new Drive(4)
Object.assign(hunt.p, { x: 120, z: 0 })
for (let i = 0; i < 1200; i++) {
  hunt.time += dt
  intercept(hunt, dt)
}
assert.ok(dist(hunt.cop, hunt.p) < 6)
const guard = new Drive(5)
for (let i = 0; i < 1200; i++) guard.step(dt, { gas: true, left: true })
assert.ok(guard.bumps > 0)
const before = guard.p.s
guard.recover()
assert.ok(guard.p.s <= before && guard.p.v === 0 && guard.p.lane === 0)
console.log('Lane avoidance, patrol intercept, barriers and recovery passed')
import { makeTraffic, moveTraffic, zones, district } from './src/grid.js'
const traffic = makeTraffic()
assert.equal(traffic.length, 256)
assert.equal(traffic.filter((t) => t.fast).length, 48)
for (const [name, x, z] of zones) assert.equal(district(x, z), name)
for (let i = 0; i < 1200; i++) {
  moveTraffic(traffic, 0.25)
  for (const t of traffic) assert.ok(Math.abs(t.x) <= 726 && Math.abs(t.z) <= 726 && Number.isFinite(t.a))
}
for (let id = 0; id < cars.length; id++) {
  // Use the hypercar's extra straight-line speed on the long route.
  const g = simulate(6, id, 240, (d) => steer(d, d.next, cars[id][1] === 'Hypercar' ? 46 : 41))
  assert.equal(g.cp, 19)
  assert.equal(g.lengths.at(-1), 5400)
  assert.equal(g.rivals.length, 7)
  assert.ok(g.result.win)
  console.log(cars[id][0], g.result.label, g.time.toFixed(2) + 's, 19 gates')
}
for (const mode of [1, 6]) {
  const g = simulate(mode, 0, 245, () => ({}))
  assert.equal(g.place, 8)
  assert.ok(g.rivals.every((r) => r.finish > 0))
  assert.equal(new Set(g.rivals.map((r) => r.name)).size, 7)
}
const hurt = new Drive(6)
hurt.crash(46)
assert.ok(hurt.damage > 0)
hurt.recover()
assert.equal(hurt.damage, 0)
assert.equal(hurt.p.z, 600)
assert.equal(escape.patrols.length, 3)
console.log('Full fields finished, recovery and patrol reinforcements passed.')

// Check the runner-up path with a speed-limited hypercar.
const runnerUp = simulate(6, 7, 240, (d) => steer(d, d.next))
assert.equal(runnerUp.place, 2)
assert.equal(runnerUp.result.win, false)
assert.equal(runnerUp.result.reward, 999)
console.log('Runner-up standings and credits passed.')

import { roadPoint, length as distance, traps } from './src/pass.js'
assert.equal(distance, 4397)
assert.deepEqual(roadPoint(0), roadPoint(distance))
for (let s = 0; s < distance; s++) {
  const a = roadPoint(s),
    b = roadPoint(s + 1)
  assert.ok(Math.abs(a.y - b.y) < 0.28)
  assert.ok(dist(a, b) < 1.2)
  assert.ok(Math.abs(wrap(a.a - b.a)) < 0.05)
}
for (let id = 0; id < cars.length; id++) {
  const g = simulate(7, id, 180, (d) => {
    const p = d.p
    assert.ok(Math.abs(p.lane) <= 7.6)
    const bend = roadPoint(p.s + 25).k
    const steer = bend * 37 - p.lane * 0.17 - p.yaw * 1.4
    const goal = Math.min(59, Math.sqrt(19 / (Math.abs(bend) + 0.0001)))
    return {
      gas: p.v < goal,
      brake: p.v > goal + 2,
      boost: goal > 50,
      left: steer < -0.07,
      right: steer > 0.07,
    }
  })
  assert.ok(g.result.win)
  assert.equal(g.place, 1)
  assert.equal(g.speeds.length, traps.length)
  assert.equal(g.result.reward, 1600 + 125 * g.speeds.filter((v) => v >= 160).length)
  console.log(cars[id][0], g.result.label, g.time.toFixed(2), g.speeds)
}
const field = simulate(7, 0, 180, () => ({}))
assert.ok(field.rivals.every((r) => r.finish))
const rail = simulate(7, 0, 9, () => ({ gas: true, right: true }))
assert.ok(rail.bumps > 0)
const previous = rail.p.s
rail.recover()
assert.equal(rail.p.lane, 0)
assert.ok(rail.p.s <= previous && rail.p.s > previous - 30)
console.log('Summit rivals, continuity, barriers, recovery and speed traps passed.')

const eventListeners = new Map()
globalThis.window = {
  addEventListener: (name, fn) => eventListeners.set(name, fn),
  removeEventListener: (name) => eventListeners.delete(name),
}
globalThis.DeviceOrientationEvent = class DeviceOrientationEvent {
  static async requestPermission() { return 'granted' }
}
const tilt = new MobileInput({ sensitivity: 1.2 })
assert.equal(await tilt.enable(), true)
tilt.read({ gamma: 0 })
tilt.read({ gamma: 14 })
assert.ok(tilt.value > 0 && tilt.value <= 0.7)
tilt.calibrate()
tilt.read({ gamma: 14 })
assert.equal(tilt.value, 0)
tilt.read({ gamma: 32 })
assert.ok(tilt.value > 0)
tilt.destroy()
assert.equal(eventListeners.has('deviceorientation'), false)
console.log('Mobile tilt permission, calibration, filtering, and cleanup passed.')
