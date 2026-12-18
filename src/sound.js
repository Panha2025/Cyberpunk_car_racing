const carTone = [1, 1.08, 0.94, 1.17, 0.9, 1.28, 1.12, 1.35]

export class Engine {
  start() {
    if (this.ctx) {
      this.ctx.resume()
      return
    }
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return
    const c = (this.ctx = new C())
    this.mix = c.createGain()
    this.engineBus = c.createGain()
    this.envBus = c.createGain()
    this.engineBus.connect(this.mix)
    this.envBus.connect(this.mix)
    this.mix.gain.value = 0.85
    this.mix.connect(c.destination)
    this.low = c.createBiquadFilter()
    this.low.type = 'lowpass'
    this.low.frequency.value = 520
    this.osc = [1, 2.01, 3.97, 5.98].map((ratio, i) => {
      const o = c.createOscillator(), g = c.createGain()
      o.type = i === 0 ? 'sawtooth' : 'triangle'
      g.gain.value = [0.46, 0.19, 0.09, 0.045][i]
      o.connect(g).connect(this.low)
      o.start()
      return o
    })
    this.low.connect(this.engineBus)
    this.engineBus.gain.value = 0
    this.envBus.gain.value = 0
    this.turbo = c.createOscillator()
    this.turbo.type = 'sawtooth'
    this.turboGain = c.createGain()
    this.turboGain.gain.value = 0
    this.turbo.connect(this.turboGain).connect(this.engineBus)
    this.turbo.start()
    this.siren = c.createOscillator()
    this.siren.type = 'sine'
    this.sirenVolume = c.createGain()
    this.sirenVolume.gain.value = 0
    this.siren.connect(this.sirenVolume).connect(this.envBus)
    this.siren.start()
    const buff = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const data = buff.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = c.createBufferSource(), filter = c.createBiquadFilter()
    src.buffer = buff
    src.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = 1150
    filter.Q.value = 0.6
    this.skid = c.createGain()
    this.skid.gain.value = 0
    src.connect(filter).connect(this.skid).connect(this.envBus)
    src.start()
    const delay = c.createDelay(0.08), echo = (this.echo = c.createGain())
    delay.delayTime.value = 0.045
    echo.gain.value = 0.13
    this.envBus.connect(delay).connect(echo).connect(this.envBus)
    this.wasGas = false
    this.wasBrake = false
    this.lastGear = 0
  }
  update(p, enabled, gas, rain, gap = Infinity, carId = 0, engineVolume = 78, environmentVolume = 64, tunnel = false) {
    if (!this.ctx) return
    const t = this.ctx.currentTime, v = Math.abs(p.v), rpm = v + (gas ? 10 : 0) + (p.boost ? 16 : 0)
    const active = enabled ? 1 : 0
    this.engineBus.gain.setTargetAtTime(active * engineVolume / 100 * 0.78, t, 0.055)
    this.envBus.gain.setTargetAtTime(active * environmentVolume / 100 * (tunnel ? 0.9 : 0.7), t, 0.08)
    this.echo.gain.setTargetAtTime(tunnel ? 0.34 : 0.12, t, 0.18)
    const base = (38 + Math.min(49, rpm) * 5.1 + (rpm % 8) * 2.5) * (carTone[carId] || 1)
    this.osc.forEach((o, i) => o.frequency.setTargetAtTime(base * [1, 2.01, 3.97, 5.98][i], t, 0.035))
    this.low.frequency.setTargetAtTime(300 + Math.min(1050, rpm * 18) + (gas ? 340 : 0), t, 0.045)
    this.turbo.frequency.setTargetAtTime(170 + rpm * 21, t, 0.025)
    this.turboGain.gain.setTargetAtTime(active * (p.boost ? 0.19 : 0), t, 0.04)
    this.sirenVolume.gain.setTargetAtTime(active * 0.07 * Math.max(0, 1 - gap / 80), t, 0.1)
    this.siren.frequency.setTargetAtTime(680 + 210 * Math.sin(t * 6), t, 0.022)
    this.skid.gain.setTargetAtTime(active * (p.drifting ? 0.13 + Math.min(0.13, v * 0.002) : rain ? 0.018 : 0.006), t, 0.07)
    const gear = p.v < 0 ? -1 : Math.min(7, 1 + Math.floor(v / 10))
    if (enabled && this.lastGear && gear !== this.lastGear && gear > 0) this.cue('shift')
    if (enabled && this.wasGas && !gas && v > 9 && Math.random() < 0.16) this.cue('pop')
    if (enabled && p.brake && !this.wasBrake && v > 8) this.cue('brake')
    this.lastGear = gear
    this.wasGas = gas
    this.wasBrake = !!p.brake
  }
  cue(kind = 'tap') {
    if (!this.ctx) return
    const c = this.ctx, t = c.currentTime, osc = c.createOscillator(), gain = c.createGain(), filter = c.createBiquadFilter()
    const settings = {
      shift: [190, 85, 'triangle'], nitro: [105, 640, 'sawtooth'], pop: [118, 43, 'square'],
      crash: [76, 34, 'sawtooth'], brake: [430, 160, 'triangle'], tunnel: [280, 420, 'sine'], tap: [670, 460, 'sine'],
    }[kind] || [670, 460, 'sine']
    osc.type = settings[2]
    osc.frequency.setValueAtTime(settings[0], t)
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, settings[1]), t + (kind === 'nitro' ? 0.5 : 0.16))
    filter.type = 'lowpass'
    filter.frequency.value = kind === 'crash' || kind === 'pop' ? 430 : 2100
    gain.gain.setValueAtTime(kind === 'crash' ? 0.42 : kind === 'nitro' ? 0.24 : 0.2, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + (kind === 'nitro' ? 0.52 : 0.2))
    osc.connect(filter).connect(gain).connect(this.envBus || c.destination)
    osc.start(t)
    osc.stop(t + (kind === 'nitro' ? 0.53 : 0.21))
  }
  beep(f = 670, d = 0.13) {
    if (!this.ctx) return
    const c = this.ctx, o = c.createOscillator(), g = c.createGain()
    o.frequency.value = f
    g.gain.value = 0.16
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + d)
    o.connect(g).connect(this.envBus || c.destination)
    o.start()
    o.stop(c.currentTime + d)
  }
}
