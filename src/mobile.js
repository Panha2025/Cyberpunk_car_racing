export class MobileInput {
  constructor(prefs, onChange = () => {}) {
    this.prefs = prefs
    this.onChange = onChange
    this.offset = null
    this.filtered = 0
    this.value = 0
    this.available = false
    this.listening = false
    this.handle = (event) => this.read(event)
  }
  async enable() {
    try {
      const permission = globalThis.DeviceOrientationEvent?.requestPermission
      if (permission && (await permission.call(DeviceOrientationEvent)) !== 'granted') return false
      if (!globalThis.DeviceOrientationEvent) return false
      window.addEventListener('deviceorientation', this.handle, true)
      this.listening = true
      this.available = true
      return true
    } catch {
      return false
    }
  }
  read(event) {
    const gamma = Number(event.gamma)
    if (!Number.isFinite(gamma)) return
    this.available = true
    if (this.offset === null) this.offset = gamma
    const raw = Math.max(-1, Math.min(1, (gamma - this.offset) / 28))
    this.filtered += (raw - this.filtered) * 0.18
    this.value = Math.max(-1, Math.min(1, this.filtered * this.prefs.sensitivity))
    this.onChange(this.value)
  }
  calibrate() {
    this.offset = null
    this.filtered = 0
    this.value = 0
  }
  destroy() {
    if (this.listening) window.removeEventListener('deviceorientation', this.handle, true)
  }
}

export function requestImmersive() {
  const root = document.documentElement
  try {
    const request = root.requestFullscreen || root.webkitRequestFullscreen
    const result = request?.call(root)
    result?.catch?.(() => {})
  } catch {}
  try {
    const lock = screen.orientation?.lock
    const result = lock?.call(screen.orientation, 'landscape')
    result?.catch?.(() => {})
  } catch {}
}
