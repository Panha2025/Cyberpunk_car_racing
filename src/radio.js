const songs = ['Pacific Pulse', 'Redline', 'Afterglow']
const styles = ['118 BPM  /  SYNTHWAVE', '142 BPM  /  NIGHT RACE', '94 BPM  /  CHILLWAVE']
export function createRadio(engine, prefs, save) {
  const player = document.querySelector('#music')
  let bus,
    active = -1,
    started = false,
    failed = false,
    duck = 1
  const label = () => songs[prefs.track]
  function level() {
    if (bus) bus.gain.setTargetAtTime((prefs.volume / 100) * 0.64 * duck, engine.ctx.currentTime, 0.18)
    else player.volume = (prefs.volume / 100) * 0.64 * duck
  }
  function refresh() {
    const panel = document.querySelector('#station')
    if (!panel) return
    panel.querySelector('strong').textContent = label()
    panel.querySelector('small').textContent = failed ? 'PRESS PLAY TO RETRY' : styles[prefs.track]
    panel.classList.toggle('playing', prefs.music && !player.paused && !failed)
    document.querySelector('#toggleMusic').textContent = prefs.music && !failed ? 'Mute music' : 'Play music'
    document.querySelector('#level').textContent = prefs.volume + '%'
  }
  function sync() {
    if (document.hidden || !prefs.music) {
      player.pause()
      refresh()
      return
    }
    started = true
    engine.start()
    if (!bus && engine.ctx?.createMediaElementSource) {
      bus = engine.ctx.createGain()
      engine.ctx.createMediaElementSource(player).connect(bus).connect(engine.ctx.destination)
    }
    if (active !== prefs.track) {
      active = prefs.track
      player.src = document.querySelector('#track' + active).textContent
    }
    level()
    failed = false
    if (player.paused)
      player
        .play()
        .then(refresh)
        .catch((e) => {
          if (e.name !== 'AbortError') {
            failed = true
            refresh()
          }
        })
    refresh()
  }
  function change(delta) {
    prefs.track = (prefs.track + delta + songs.length) % songs.length
    prefs.music = true
    if (!prefs.volume) prefs.volume = 40
    save()
    sync()
    const slider = document.querySelector('#musicVolume')
    if (slider) slider.value = prefs.volume
  }
  function toggle() {
    prefs.music = !prefs.music || failed
    if (prefs.music && !prefs.volume) prefs.volume = 40
    save()
    sync()
    const slider = document.querySelector('#musicVolume')
    if (slider) slider.value = prefs.volume
  }
  player.onended = () => change(1)
  document.addEventListener('visibilitychange', () => {
    if (started) sync()
  })
  function open(dialog, back) {
    dialog(
      'NEON / FM',
      'Radio',
      `<div id="station"><div><strong></strong><small></small></div><div id="meters"><i></i><i></i><i></i><i></i><i></i></div></div>
 <label for="musicVolume">Music volume <span id="level"></span></label>
 <input type="range" min="0" max="100" step="5" id="musicVolume" value="${prefs.volume}">
 <div id="transport"><button id="previous" aria-label="Previous track">‹</button><button id="toggleMusic"></button><button id="skip" aria-label="Next track">›</button></div>
 <small>N　Next track　 /　 K　Mute music</small>`,
      [
        ['Done', back],
        [
          'Sound effects <span>' + (prefs.sound ? 'On' : 'Off') + '</span>',
          () => {
            prefs.sound = !prefs.sound
            save()
            open(dialog, back)
          },
        ],
      ],
    )
    document.querySelector('#musicVolume').oninput = (e) => {
      prefs.volume = Number(e.target.value)
      prefs.music = prefs.volume > 0
      save()
      sync()
    }
    document.querySelector('#previous').onclick = () => change(-1)
    document.querySelector('#skip').onclick = () => change(1)
    document.querySelector('#toggleMusic').onclick = toggle
    sync()
  }
  return { sync, open, toggle, next: () => change(1), label, duckTo: (value) => { duck = value; level() } }
}
