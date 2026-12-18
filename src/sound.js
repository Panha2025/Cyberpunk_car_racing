export class Engine {
  start() {
    if (this.ctx) {
      this.ctx.resume()
      return
    }
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return
    const c = (this.ctx = new C()),
      mix = (this.mix = c.createGain())
    mix.gain.value = 0
    mix.connect(c.destination)
    let low = (this.low = c.createBiquadFilter())
    low.type = 'lowpass'
    low.frequency.value = 300
    low.connect(mix)
    this.osc = [1, 2.02, 3.98].map((n) => {
      let o = c.createOscillator(),
        g = c.createGain()
      g.gain.value = 0.24 / n
      o.type = 'sawtooth'
      o.connect(g)
      g.connect(low)
      o.start()
      return o
    })
    let buff = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
      data = buff.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    let src = c.createBufferSource()
    src.buffer = buff
    src.loop = true
    this.siren = c.createOscillator()
    this.sirenVolume = c.createGain()
    this.sirenVolume.gain.value = 0
    this.siren.connect(this.sirenVolume)
    this.sirenVolume.connect(mix)
    this.siren.start()
    this.hiss = c.createGain()
    this.hiss.gain.value = 0
    let f = c.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 1700
    src.connect(f)
    f.connect(this.hiss)
    this.hiss.connect(mix)
    src.start()
  }
  update(p, enabled, gas, rain, gap = Infinity) {
    if (!this.ctx) return
    const t = this.ctx.currentTime,
      v = Math.abs(p.v)
    this.mix.gain.setTargetAtTime(enabled ? 0.49 : 0, t, 0.05)
    if (!enabled) return
    this.sirenVolume.gain.setTargetAtTime(0.085 * Math.max(0, 1 - gap / 80), t, 0.1)
    this.siren.frequency.setTargetAtTime(680 + 210 * Math.sin(t * 6), t, 0.022)
    const freq = 39 + Math.min(v, 16) * 2 + (v % 10) * 5 + (gas ? 12 : 0)
    this.osc.forEach((o, i) => o.frequency.setTargetAtTime(freq * [1, 2.02, 3.98][i], t, 0.09))
    this.low.frequency.setTargetAtTime(160 + v * 6 + (gas ? 350 : 0), t, 0.08)
    this.hiss.gain.setTargetAtTime(
      (rain ? 0.041 : 0.008) + v * 0.0017 + (p.drifting ? 0.32 : p.boost ? 0.15 : 0),
      t,
      0.07,
    )
  }
  beep(f = 670, d = 0.13) {
    if (!this.ctx) return
    let c = this.ctx,
      o = c.createOscillator(),
      g = c.createGain()
    o.frequency.value = f
    g.gain.value = 0.27
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + d)
    o.connect(g)
    g.connect(this.mix)
    o.start()
    o.stop(c.currentTime + d)
  }
}
