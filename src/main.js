import { createRadio } from './radio.js'
import { length as passLength, roadPoint, traps } from './pass.js'
import { buildCoast } from './coast.js'
let coast,
  orbit = null,
  trimIndex = 0,
  film = [],
  playhead = 0,
  shotType = 0
import { fleetRenderer } from './fleet.js'
import { L, roster, district, makeGrid, startGP } from './grid.js'
import { skyDome } from './skyline.js'
import { deck, track, loopLength, pads, enterDeck, ghostAt, mod } from './track.js'
import * as T from 'three'
import { basic, block, add, pi, tau, clamp, rnd, environment, halo, glow } from './art.js'
import { coupe, interior } from './car.js'
import { city, pavement } from './world.js'
import { Drive, cars, events, dist, angle, wrap, districts, pickups } from './drive.js'
import { Engine } from './sound.js'
import { MobileInput, requestImmersive } from './mobile.js'

const $ = (s) => document.querySelector(s),
  on = (s, f) => ($(s).onclick = f)
let prefs = {
  cup: [],
  trims: [],
  found: [],
  tunes: [0, 0, 0, 0, 0],
  credits: 0,
  owned: [0, 1, 5],
  daylight: 0,
  id: 0,
  colors: cars.map((x) => x[6]),
  quality: innerWidth < 760 ? (navigator.deviceMemory && navigator.deviceMemory < 4 ? 0 : 1) : 2,
  rain: true,
  sound: true,
  music: true,
  volume: 40,
  track: 0,
  controlMode: 'touch',
  sensitivity: 1,
  autoAccelerate: false,
  buttonSize: 1,
  buttonOpacity: 0.72,
  batterySaver: false,
  engineVolume: 78,
  environmentVolume: 64,
  mobileTutorial: false,
  best: {},
}
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem('neon.v2') || '{}'))
} catch {}
for (let i = 0; i < cars.length; i++) {
  prefs.colors[i] ??= cars[i][6]
  prefs.tunes[i] ??= 0
}
if (!prefs.owned.includes(5)) prefs.owned.push(5)
function save() {
  try {
    localStorage.setItem('neon.v2', JSON.stringify(prefs))
  } catch {}
  $('#wallet').textContent = prefs.credits.toLocaleString()
  $('#sound').textContent = '♫ RADIO'
}
const renderer = new T.WebGLRenderer({
  canvas: $('#view'),
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
})
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(63, 1, 0.08, 650),
  target = new T.Vector3(),
  audio = new Engine()
const radio = createRadio(audio, prefs, save)
const isMobile = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
const mobileInput = new MobileInput(prefs, (value) => { keys.left = value < -0.12; keys.right = value > 0.12 })
let effectiveQuality = prefs.quality
const rear = new T.PerspectiveCamera(39, 3.4, 0.2, 320)
function drawRear(p) {
  let w = Math.min(320, innerWidth * 0.31),
    h = w / 3.4,
    x = (innerWidth - w) / 2,
    y = innerWidth < 810 ? innerHeight * 0.18 : innerHeight * 0.045
  if (innerWidth < 600) {
    w = innerWidth * 0.48
    h = w / 3.4
    x = (innerWidth - w) / 2
    y = innerHeight * 0.14
  }
  const s = Math.sin(p.a),
    c = Math.cos(p.a)
  rear.position.set(p.x - s * 2.6, 1.62, p.z + c * 2.6)
  rear.lookAt(p.x - s * 30, 1.15, p.z + c * 30)
  renderer.setScissorTest(true)
  renderer.setScissor(x, innerHeight - y - h, w, h)
  renderer.setViewport(x, innerHeight - y - h, w, h)
  cabin(false, p)
  cull(rear, 0)
  sky(rear, false)
  renderer.render(scene, rear)
  renderer.setScissorTest(false)
  renderer.setViewport(0, 0, innerWidth, innerHeight)
  ctx.strokeStyle = '#091021'
  ctx.lineWidth = 5
  ctx.strokeRect(x, y, w, h)
  ctx.strokeStyle = '#bfe0ff99'
  ctx.lineWidth = 1
  ctx.strokeRect(x, y, w, h)
}

scene.fog = new T.FogExp2(0x49487f, 0.0061)
scene.background = new T.Color(0x191639)
scene.environment = environment()
scene.add(new T.HemisphereLight(0xffeeff, 0x6c4a96, 2.25))
for (let [x, z, c] of [
  [-4, 3, 0xffebdf],
  [5, -4, 0x79beff],
]) {
  const sun = new T.DirectionalLight(c, 2.1)
  sun.position.set(x, 6, z)
  scene.add(sun)
}
const dayFog = new T.Color(0xbb7796)
const sky = skyDome(scene)
const cull = city(scene)
scene.add(cam)
const cabin = interior(cam)
const road = pavement(scene, renderer)
let car,
  game = new Drive(),
  screen = 'home',
  mode = 7,
  preview = prefs.id,
  view = 0,
  keys = {},
  clock = 0,
  notice = '',
  life = 0,
  currentColor
let wheelValue = 0
if (!['touch', 'tilt', 'wheel'].includes(prefs.controlMode)) prefs.controlMode = 'touch'
prefs.sensitivity = clamp(Number(prefs.sensitivity) || 1, 0.5, 1.8)
window.addEventListener('orientationchange', () => setTimeout(resize, 180))
window.addEventListener('resize', () => {
  document.body.classList.toggle('portrait-mobile', isMobile && innerHeight > innerWidth)
})
document.body.classList.toggle('portrait-mobile', isMobile && innerHeight > innerWidth)
const traffic = fleetRenderer(scene, cars)
const rivals = roster.map(([name, col, id]) => coupe(col, id, false))
const patrol = Array.from({ length: 3 }, () => coupe('#e2edff', 4, false, true))
const flares = patrol.map((cop) =>
  [-1, 1].map((s) => halo(cop, s * 0.36, 1.51, 0.11, 4, 2, s > 0 ? 0x0066ff : 0xff002b)),
)
scene.add(...rivals, ...patrol)
const exhibition = makeGrid(7, startGP)
for (let i = 0; i < 7; i++) exhibition[i].z -= 16 + i * 3
const rings = pickups.map((q) => {
  const ring = add(scene, new T.TorusGeometry(1.4, 0.095, 6, 32), basic(0x53ffee), q.x, 1.69, q.z)
  add(ring, new T.OctahedronGeometry(0.49), basic(0xb5fffe))
  halo(ring, 0, 0, 0, 6, 6, 0x09fff0, 0.74)
  return ring
})
const ghost = coupe('#2afdfa', 0, false)
ghost.traverse((m) => {
  if (m.isSprite) m.visible = false
  if (m.isMesh) {
    if (m.material.map) m.visible = false
    m.material = new T.MeshBasicMaterial({
      color: 0x49f5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    })
  }
})
scene.add(ghost)
const gate = new T.Group()
scene.add(gate)
let acid = basic(0xceff39),
  dark = basic(0x0c1122)
for (let s of [-1, 1]) {
  block(gate, acid, s * 8.1, 3.6, 0, 0.31, 7.2, 0.31)
  halo(gate, s * 8, 3.6, 0, 2, 10, 0xcaff2a)
  for (let j = 0; j < 4; j++) block(gate, dark, s * 8.1, 0.6 + j, 0, 0.35, 0.36, 0.35)
}
block(gate, acid, 0, 7.14, 0, 16.5, 0.28, 0.3)
for (let i = -7; i <= 7; i++) block(gate, acid, i, 0.045, 0, 0.75, 0.045, 0.36)
function select(id, color) {
  if (car) {
    car.removeFromParent()
    car.traverse((a) => {
      if (a.isMesh) a.geometry.dispose()
      if (a.material) {
        if (a.material.map && a.material.map !== glow) a.material.map.dispose()
        a.material.dispose()
      }
    })
  }
  car = coupe(color, id)
  scene.add(car)
  trimIndex = prefs.trims[id] || 0
  car.trim(trimIndex)
  currentColor = color
  $('#carName').textContent = cars[id][0]
}
const ctx = $('#weather').getContext('2d'),
  mini = $('#map').getContext('2d')
function resize() {
  let w = innerWidth,
    h = innerHeight
  cam.aspect = w / h
  const autoQuality = isMobile && ((navigator.deviceMemory && navigator.deviceMemory < 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 6)) ? Math.min(prefs.quality, 1) : prefs.quality
  effectiveQuality = autoQuality
  renderer.setPixelRatio(Math.min(devicePixelRatio, [0.68, 0.88, 1.25][autoQuality], 1500 / w))
  renderer.setSize(w, h, false)
  ctx.canvas.width = w
  ctx.canvas.height = h
}
window.addEventListener('resize', resize)
function choose(n) {
  mode = (n + events.length) % events.length
  $('#event').textContent = events[mode][0]
  $('#brief').textContent = events[mode][1]
  $('#home .eyebrow').innerHTML =
    '<i></i> ' +
    ([1, 6, 7].includes(mode)
      ? 'MIDNIGHT CUP　/　' + prefs.cup.length + ' OF 3 WINS'
      : 'MIDNIGHT SERIES　/　VOL. 06')
  $('#dots').replaceChildren(
    ...events.map(([label], i) => {
      let el = document.createElement('button')
      el.setAttribute('aria-label', label)
      el.className = i === mode ? 'active' : ''
      el.onclick = () => choose(i)
      return el
    }),
  )
  $('#play').innerHTML = (mode ? 'Start' : 'Drive') + ' <b>↗</b>'
}
function show(s) {
  $('#replay').hidden = s !== 'film'
  screen = s
  if ($('#wheelControl')) updateControlMode()
  keys = {}
  for (let b of document.querySelectorAll('.held')) b.classList.remove('held')
  for (let id of ['shop', 'home', 'hud', 'modal']) $('#' + id).hidden = id !== screen
  $('header').hidden = $('#shade').hidden = !['home', 'shop'].includes(s)
}
function home() {
  game = new Drive(0, prefs.id)
  select(prefs.id, prefs.colors[prefs.id])
  show('home')
  choose(mode)
  save()
}
function shop(id) {
  orbit = null
  preview = (id + cars.length) % cars.length
  let [name, desc, cost, max, acc, handling] = cars[preview]
  const tier = prefs.tunes[preview],
    price = 300 * (tier + 1)
  max += tier * 2
  acc += tier * 1.5
  const tune = $('#tune')
  tune.hidden = !prefs.owned.includes(preview)
  tune.textContent = tier === 3 ? 'Tuned · 3/3' : 'Tune ' + tier + '/3 · ' + price + ' CR'
  tune.disabled = tier === 3
  tune.onclick = () => {
    if (prefs.credits < price) {
      tune.textContent = 'Need ' + (price - prefs.credits) + ' CR'
      return
    }
    dialog(
      name,
      'Tune ' + (tier + 1) + '/3',
      'Adds 7.2 km/h to top speed, improves acceleration and extends your nitro boost for this car.',
      [
        [
          'Install · ' + price + ' CR',
          () => {
            prefs.credits -= price
            prefs.tunes[preview]++
            prefs.trims[preview] = trimIndex
            prefs.colors[preview] = currentColor
            save()
            shop(preview)
          },
        ],
        ['Cancel', () => show('shop')],
      ],
    )
  }
  select(preview, prefs.colors[preview])
  $('#trim').textContent = ['Trim', 'Gold', 'Ice', 'Rose'][trimIndex]
  show('shop')
  $('#model').textContent = name
  $('#category').textContent = desc + ' / ' + (preview + 1) + ' of ' + cars.length
  $('#stats').innerHTML = [
    ['Speed', max / 70],
    ['Launch', acc / 24.5],
    ['Grip', handling / 1.2],
  ]
    .map(
      ([label, n]) =>
        '<div class="stat">' + label + '<div><i style="width:' + n * 100 + '%"></i></div></div>',
    )
    .join('')
  $('#equip').textContent = prefs.owned.includes(preview) ? 'Select car' : 'Buy · ' + cost + ' CR'
  const colors = [cars[preview][6], '#f8f8ff', '#f91657', '#008bff', '#beff16', '#6912df', '#16192a']
  $('#paint').replaceChildren(
    ...colors.map((c) => {
      let b = document.createElement('button')
      b.setAttribute('aria-label', 'Paint ' + c)
      b.style.background = c
      b.onclick = () => {
        currentColor = c
        car.paint.color.set(c)
        $('#paint .selected')?.classList.remove('selected')
        b.className = 'selected'
      }
      if (c === currentColor) b.className = 'selected'
      return b
    }),
  )
}
function dialog(label, title, body, options) {
  show('modal')
  $('.sheet').scrollTop = 0
  $('#over').textContent = label
  $('#title').textContent = title
  $('#content').innerHTML = body
  $('#options').replaceChildren(
    ...options.map(([l, fn], i) => {
      let b = document.createElement('button')
      b.innerHTML = l
      b.onclick = fn
      if (!i) b.className = 'primary'
      return b
    }),
  )
}
function settings() {
  const last = screen,
    go = () => {
      if (last === 'modal') {
        show('hud')
        pause()
      } else show(last)
    }
  function render() {
    dialog(
      'System',
      'Settings',
      `<p>Choose steering and sound levels. Keyboard controls remain available on desktop.</p><label>Engine <span id="engineLevel">${prefs.engineVolume}%</span></label><input type="range" min="0" max="100" step="5" id="engineVolume" value="${prefs.engineVolume}"><label>Environment <span id="environmentLevel">${prefs.environmentVolume}%</span></label><input type="range" min="0" max="100" step="5" id="environmentVolume" value="${prefs.environmentVolume}">`,
      [
        ['Done', go],
        ['Radio', () => radio.open(dialog, render)],
        [
          'Mobile steering <span>' + ({ touch: 'Touch', tilt: 'Tilt', wheel: 'Wheel' }[prefs.controlMode]) + '</span>',
          async () => {
            const next = { touch: 'wheel', wheel: 'tilt', tilt: 'touch' }[prefs.controlMode]
            if (next === 'tilt' && !(await mobileInput.enable())) {
              prefs.controlMode = 'touch'
              save()
              dialog('Controls', 'Touch steering enabled', 'Motion sensors are unavailable or permission was denied. Touch steering is ready.', [['Done', render]])
              return
            }
            prefs.controlMode = next
            save()
            render()
          },
        ],
        [
          'Recalibrate tilt',
          () => { mobileInput.calibrate(); dialog('Controls', 'Tilt calibrated', 'Hold your phone in your preferred neutral position, then resume driving.', [['Done', render]]) },
        ],
        [
          'Steering sensitivity <span>' + prefs.sensitivity.toFixed(1) + '×</span>',
          () => { prefs.sensitivity = prefs.sensitivity >= 1.8 ? 0.5 : Math.round((prefs.sensitivity + 0.1) * 10) / 10; save(); render() },
        ],
        [
          'Automatic acceleration <span>' + (prefs.autoAccelerate ? 'On' : 'Off') + '</span>',
          () => { prefs.autoAccelerate = !prefs.autoAccelerate; save(); render() },
        ],
        [
          'Touch size / opacity <span>' + Math.round(prefs.buttonSize * 100) + '% / ' + Math.round(prefs.buttonOpacity * 100) + '%</span>',
          () => { prefs.buttonSize = prefs.buttonSize >= 1.25 ? 0.85 : prefs.buttonSize + 0.1; prefs.buttonOpacity = prefs.buttonOpacity >= 0.9 ? 0.45 : prefs.buttonOpacity + 0.1; save(); applyTouchPrefs(); render() },
        ],
        [
          'Battery saver <span>' + (prefs.batterySaver ? '30 FPS' : '60 FPS') + '</span>',
          () => { prefs.batterySaver = !prefs.batterySaver; save(); render() },
        ],
        [
          'Sky <span>' + ['Cycle', 'Midnight', 'Sunset'][prefs.daylight] + '</span>',
          () => {
            prefs.daylight = (prefs.daylight + 1) % 3
            save()
            render()
          },
        ],
        [
          'Graphics <span>' + ['Low', 'Medium', 'High'][prefs.quality] + '</span>',
          () => {
            prefs.quality = (prefs.quality + 1) % 3
            resize()
            save()
            render()
          },
        ],
        [
          'Rain <span>' + (prefs.rain ? 'On' : 'Off') + '</span>',
          () => {
            prefs.rain = !prefs.rain
            save()
            render()
          },
        ],
        [
          'Sound effects <span>' + (prefs.sound ? 'On' : 'Off') + '</span>',
          () => {
            prefs.sound = !prefs.sound
            save()
            render()
          },
        ],
      ],
    )
    for (const [id, pref, label] of [['engineVolume', 'engineVolume', 'engineLevel'], ['environmentVolume', 'environmentVolume', 'environmentLevel']]) {
      const slider = $('#' + id)
      slider.oninput = () => { prefs[pref] = Number(slider.value); $('#' + label).textContent = slider.value + '%'; save() }
    }
  }
  render()
}
function start() {
  if (isMobile) requestImmersive()
  if (isMobile && prefs.controlMode === 'tilt') mobileInput.calibrate()
  if (isMobile && prefs.controlMode === 'tilt' && !mobileInput.listening) mobileInput.enable().then((ok) => {
    if (!ok) { prefs.controlMode = 'touch'; save(); updateControlMode(); say('Touch steering enabled') }
  })
  radio.sync()
  if (prefs.sound) audio.start()
  film = []
  game = new Drive(mode, prefs.id, prefs.tunes[prefs.id])
  acc = 0
  show('hud')
  document.activeElement.blur()
  life = 0
  view = 0
  notice = ''
  applyTouchPrefs()
  updateControlMode()
  if (isMobile && !prefs.mobileTutorial) {
    prefs.mobileTutorial = true
    save()
    dialog('First race', 'Your controls', 'Hold the large left and right pads to steer. Gas is automatic when enabled in Settings. Tap DRIFT, NOS and BRAKE when needed. Open Settings from pause to choose tilt or wheel steering.', [['Let’s race', resume], ['Settings', settings]])
  }
}
function pause() {
  if (screen !== 'hud') return
  dialog(events[mode][0], 'Paused', 'Your run is paused.', [
    ['Resume', resume],
    ['Restart', start],
    ...(mode === 4
      ? []
      : [
          [
            'Recover car',
            () => {
              game.recover()
              resume()
            },
          ],
        ]),
    [
      'Radio',
      () =>
        radio.open(dialog, () => {
          show('hud')
          pause()
        }),
    ],
    ['Settings', settings],
    ['Main menu', home],
  ])
}
function resume() {
  radio.sync()
  if (prefs.sound) audio.start()
  show('hud')
  document.activeElement.blur()
}
function updateControlMode() {
  const touch = $('#touch'), wheel = $('#wheelControl')
  touch.dataset.mode = prefs.controlMode
  touch.classList.toggle('auto-gas', prefs.autoAccelerate)
  touch.style.setProperty('--touch-opacity', prefs.buttonOpacity)
  touch.style.setProperty('--touch-scale', prefs.buttonSize)
  wheel.hidden = !(isMobile && prefs.controlMode === 'wheel' && screen === 'hud')
}
function applyTouchPrefs() {
  if (!$('#touch')) return
  $('#touch').style.setProperty('--touch-opacity', prefs.buttonOpacity)
  $('#touch').style.setProperty('--touch-scale', prefs.buttonSize)
}
// Show the order at the player's finish, without inventing times for racers still on course.
function standings() {
  if (!game.rivals.length) return ''
  const finish = game.pass ? passLength : game.path.at(-1).d - 11.5
  const field = game.rivals
    .map((r, i) => ({ ...r, color: roster[i][1], id: roster[i][2] }))
    .sort((a, b) => (a.finish || Infinity) - (b.finish || Infinity) || b.d - a.d)
  field.splice(game.place - 1, 0, {
    name: 'You',
    color: '#d1ff38',
    id: game.id,
    finish: game.time,
    player: true,
  })
  return (
    '<div class="results"><div>Order at your finish</div>' +
    field
      .map((r, i) => {
        let gap = r.finish ? r.finish.toFixed(2) + ' s' : Math.ceil(finish - r.d) + ' m left'
        return (
          '<div class="rank ' +
          (r.player ? 'yours' : '') +
          '"><b>' +
          (i + 1) +
          '</b><span><i style="background:' +
          r.color +
          '"></i>' +
          r.name +
          '</span><span>' +
          cars[r.id][0] +
          '</span><span>' +
          gap +
          '</span></div>'
        )
      })
      .join('') +
    '</div>'
  )
}
function finish() {
  const { label, reward, win } = game.result
  const cupEvent = [1, 6, 7].includes(mode)
  let bonus = 0
  if (win && cupEvent && !prefs.cup.includes(mode)) {
    prefs.cup.push(mode)
    if (prefs.cup.length === 3) bonus = 1000
  }
  let value = mode === 3 ? Math.floor(game.score) : +game.time.toFixed(2),
    best = prefs.best[mode]
  if (win && (!best || (mode === 3 ? value > best : value < best))) prefs.best[mode] = value
  if (mode === 5 && win && (!best || value < best)) {
    prefs.ghost = game.record
  }
  prefs.credits += reward + bonus
  save()
  audio.beep(win ? 920 : 120, 0.6)
  const fmt = (n) => n + (mode === 3 ? ' pts' : ' s')
  dialog(
    events[mode][0],
    label,
    fmt(value) +
      (game.pass
        ? ' • ' + game.speeds.filter((x) => x >= 160).length + '/3 traps'
        : mode === 5
          ? ' • ' + game.padCount + ' pads'
          : '') +
      '　 /　 +' +
      reward +
      ' CR' +
      (prefs.best[mode] ? '<br>Personal best　' + fmt(prefs.best[mode]) : '') +
      (cupEvent ? '<br>Midnight Cup　' + prefs.cup.length + '/3' + (bonus ? '　+1,000 CR' : '') : '') +
      standings(),
    [
      ['Run again', start],
      ...(game.pass && film.length > 1
        ? [
            [
              'Watch replay',
              () => {
                playhead = 0
                shotType = 0
                show('film')
              },
            ],
          ]
        : []),
      ...(win && [1, 6, 7].includes(mode)
        ? [
            [
              'Next race · ' + events[mode === 7 ? 1 : mode === 1 ? 6 : 7][0],
              () => {
                choose(mode === 7 ? 1 : mode === 1 ? 6 : 7)
                start()
              },
            ],
          ]
        : []),
      ['Main menu', home],
    ],
  )
}
on('#prev', () => choose(mode - 1))
on('#next', () => choose(mode + 1))
on('#garage', () => {
  radio.sync()
  shop(prefs.id)
})
on('#exit', home)
on('#play', start)
on('#pause', pause)
on('#settings', settings)
on('#sound', () => {
  const last = screen
  radio.open(dialog, () => show(last))
})
on('#radioHUD', () => radio.open(dialog, resume))
on('#backCar', () => shop(preview - 1))
on('#forwardCar', () => shop(preview + 1))
on('#trim', () => {
  trimIndex = (trimIndex + 1) % 4
  car.trim(trimIndex)
  $('#trim').textContent = ['Trim', 'Gold', 'Ice', 'Rose'][trimIndex]
})
let dragX
$('#shop').onpointerdown = (e) => {
  if (e.target.closest('button')) return
  $('#shop').setPointerCapture(e.pointerId)
  dragX = e.clientX
  orbit ??= 0.57
}
$('#shop').onpointermove = (e) => {
  if (dragX == null) return
  orbit += (e.clientX - dragX) * 0.014
  dragX = e.clientX
}
$('#shop').onlostpointercapture = () => (dragX = null)
on('#equip', () => {
  if (!prefs.owned.includes(preview)) {
    let cost = cars[preview][2]
    if (prefs.credits < cost) {
      $('#equip').textContent = 'Need ' + (cost - prefs.credits) + ' CR'
      return
    }
    prefs.credits -= cost
    prefs.owned.push(preview)
  }
  prefs.trims[preview] = trimIndex
  prefs.id = preview
  prefs.colors[preview] = currentColor
  save()
  home()
})
function camera() {
  view = (view + 1) % 3
  say(['Chase', 'Cockpit', 'Wide'][view])
}
on('#cam', camera)
function say(s) {
  notice = s
  life = 1.12
}
function fullMap() {
  dialog(
    'Navigation',
    game.pass ? 'Summit Rush' : game.sky ? 'Skyway map' : 'City map',
    (game.pass
      ? 'Gold markers pay 125 CR at 160 km/h or faster.'
      : game.sky
        ? 'Cyan dots mark boost pads.'
        : mode
          ? ''
          : 'Select a district to travel. Cyan dots mark rings.') +
      '<canvas width="600" height="600"></canvas>',
    [
      ['Resume', resume],
      ...(mode
        ? []
        : [
            [
              game.sky ? 'Return to city' : 'Enter Skyway',
              () => {
                if (game.sky) {
                  game.sky = false
                  Object.assign(game.p, { x: 0, y: 0, z: 0, a: 0, v: 0, vel: 0, steer: 0, boost: false })
                } else {
                  game.sky = true
                  enterDeck(game.p)
                }
                resume()
                say(game.sky ? 'Skyway' : 'Midtown')
              },
            ],
          ]),
    ],
  )
  const map = $('#content canvas')
  drawMap(map.getContext('2d'), true)
  if (!mode && !game.sky)
    map.onclick = (e) => {
      let b = map.getBoundingClientRect(),
        scale = 600 / Math.min(b.width, b.height),
        x = (e.clientX - b.left - b.width / 2) * scale,
        z = (e.clientY - b.top - b.height / 2) * scale
      for (let [name, u, v] of districts)
        if (Math.abs(x - u * 0.382) < 83 && Math.abs(z - v * 0.382) < 34) {
          game.sky = false
          Object.assign(game.p, { y: 0, x: u, z: v, v: 0, vel: 0, a: 0, steer: 0 })
          game.cool = 1
          resume()
          say(name)
          break
        }
    }
}
on('#map', fullMap)
const controls = {
  KeyW: 'gas',
  ArrowUp: 'gas',
  ArrowDown: 'brake',
  KeyS: 'brake',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'drift',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
}
window.addEventListener('keydown', (e) => {
  let c = e.code
  if (!e.repeat && (c === 'KeyN' || c === 'KeyK') && (screen !== 'modal' || !$('#content canvas'))) {
    if (c === 'KeyN') radio.next()
    else radio.toggle()
    if (screen === 'hud') say(prefs.music ? radio.label() : 'Music off')
    return
  }
  if (screen === 'film') {
    if (c === 'Escape') endFilm()
    if (c === 'KeyC' && !e.repeat) changeAngle()
    return
  }
  if (screen === 'hud') {
    if (controls[c]) {
      keys[controls[c]] = 1
      e.preventDefault()
    }
    if (e.repeat) return
    if (c === 'KeyC') camera()
    if (c === 'KeyR' && mode !== 4) game.recover()
    if (c === 'KeyM') fullMap()
    if (c === 'Escape') pause()
  } else if (!e.repeat && screen === 'home' && !(c === 'Enter' && e.target.tagName === 'BUTTON')) {
    if (c === 'ArrowRight') choose(mode + 1)
    if (c === 'ArrowLeft') choose(mode - 1)
    if (c === 'Enter') {
      e.preventDefault()
      start()
    }
  } else if (!e.repeat && screen === 'modal' && (c === 'Escape' || (c === 'KeyM' && $('#content canvas'))))
    $(
      '#options button' + (game.result || $('#title').textContent.startsWith('Tune ') ? ':last-child' : ''),
    ).click()
  else if (c === 'Escape' && screen === 'shop') home()
})
window.addEventListener('keyup', (e) => (keys[controls[e.code]] = 0))
window.addEventListener('blur', pause)
for (const gesture of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(gesture, (e) => e.preventDefault(), { passive: false })
document.querySelectorAll('[data-key]').forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    keys[b.dataset.key] = 1
    b.classList.add('held')
  }
  b.onlostpointercapture =
    b.onpointercancel =
    b.onpointerup =
      () => {
        keys[b.dataset.key] = 0
        b.classList.remove('held')
      }
})
const wheelControl = $('#wheelControl')
let wheelPointer = null
function setWheelFromEvent(e) {
  const r = wheelControl.getBoundingClientRect()
  const dx = (e.clientX - (r.left + r.width / 2)) / (r.width * 0.46)
  wheelValue = clamp(dx, -1, 1)
  wheelControl.style.setProperty('--wheel-turn', (wheelValue * 105) + 'deg')
}
wheelControl.onpointerdown = (e) => { wheelPointer = e.pointerId; wheelControl.setPointerCapture(e.pointerId); setWheelFromEvent(e) }
wheelControl.onpointermove = (e) => { if (wheelPointer === e.pointerId) setWheelFromEvent(e) }
wheelControl.onpointerup = wheelControl.onpointercancel = () => { wheelPointer = null; wheelValue = 0; wheelControl.style.setProperty('--wheel-turn', '0deg') }
function drawMap(c, full) {
  if (game.pass) {
    const p = game.p,
      r = c.canvas.width / 2
    c.clearRect(0, 0, r * 2, r * 2)
    c.save()
    c.translate(r, r)
    if (!full) {
      c.beginPath()
      c.arc(0, 0, r - 4, 0, tau)
      c.clip()
    }
    c.fillStyle = '#080c21df'
    c.fillRect(-r, -r, 2 * r, 2 * r)
    if (full) c.scale(0.46, 0.46)
    else {
      c.rotate(-p.a)
      c.translate(-p.x, -p.z)
    }
    c.beginPath()
    for (let d = 0; d < passLength; d += 6) {
      let q = roadPoint(d)
      c.lineTo(q.x, q.z)
    }
    c.closePath()
    c.lineWidth = full ? 19 : 22
    c.strokeStyle = '#636381'
    c.stroke()
    c.lineWidth = full ? 6 : 3
    c.strokeStyle = '#bdff34'
    c.stroke()
    function mark(q, color, size) {
      c.fillStyle = color
      c.beginPath()
      c.arc(q.x, q.z, size * (full ? 2 : 1), 0, tau)
      c.fill()
    }
    for (let d of traps) mark(roadPoint(d), '#ffbc32', 11)
    game.rivals.forEach((t, i) => {
      if (!t.finish) mark(t, roster[i][1], 7)
    })
    mark(p, '#ffffff', 11)
    c.restore()
    return
  }

  const p = game.p,
    size = c.canvas.width,
    r = size / 2,
    zoom = full ? (game.sky ? 0.575 : 0.382) : game.sky ? 1.13 : 1.35
  c.clearRect(0, 0, size, size)
  c.save()
  if (!full) {
    c.beginPath()
    c.arc(r, r, r - 5, 0, tau)
    c.clip()
  }
  c.fillStyle = '#070e21de'
  c.fillRect(0, 0, size, size)
  c.translate(r, r)
  c.scale(zoom, zoom)
  if (!full) {
    c.rotate(-p.a)
    c.translate(-p.x, -p.z)
  }
  c.strokeStyle = '#485375'
  c.lineWidth = 12
  c.beginPath()
  for (let i = -L; i <= L; i += 120) {
    c.moveTo(i, -L)
    c.lineTo(i, L)
    c.moveTo(-L, i)
    c.lineTo(L, i)
  }
  c.stroke()
  if (full || game.sky) {
    c.strokeStyle = game.sky ? '#d0ff31' : '#a16af9'
    c.lineWidth = game.sky ? 12 : 6
    c.beginPath()
    for (let j = 0; j <= 128; j++) {
      let q = track((loopLength * j) / 128)
      c.lineTo(q.x, q.z)
    }
    c.stroke()
    if (game.sky) {
      let a = track(0)
      c.fillStyle = 'white'
      c.fillRect(a.x - 14, -4, 28, 8)
    }
  }
  c.strokeStyle = '#d0ff31'
  c.lineWidth = 5
  c.beginPath()
  c.moveTo(game.last.x, game.last.z)
  game.route.slice(game.cp).forEach((q) => c.lineTo(q.x, q.z))
  c.stroke()
  function dot(a, color, sz) {
    c.fillStyle = color
    c.beginPath()
    c.arc(a.x, a.z, sz, 0, tau)
    c.fill()
  }
  if (full && !game.sky) {
    c.textAlign = 'center'
    c.font = 'bold 45px monospace'
    for (let [name, x, z] of districts) {
      c.fillStyle = '#080e21ea'
      c.fillRect(x - 192, z - 43, 384, 86)
      c.fillStyle = mode ? '#fff' : '#cdff3b'
      c.fillText(name.toUpperCase(), x, z + 15, 361)
    }
  }
  if (!mode && !game.sky)
    pickups.forEach((q, i) => {
      if (!prefs.found.includes(i)) dot(q, '#28f9ff', full ? 10 : 7)
    })
  if (mode === 5) {
    let car = ghostAt(prefs.ghost, game.time)
    if (car) dot(car, '#41fdff', 8)
  }
  if (game.next) dot(game.next, 'white', 11)
  if (game.sky) for (const [d, lane] of pads) dot(track(d, lane), '#08eafa', 5)
  if (mode === 4) game.patrols.forEach((t) => dot(t, '#ff1456', 11))
  if (!game.sky && !full)
    for (let t of game.traffic)
      if (Math.abs(p.x - t.x) < 155 && Math.abs(p.z - t.z) < 155)
        dot(t, t.fast ? '#fb8e39' : '#afbdd5', t.fast ? 5 : 3)
  game.rivals.forEach((r, i) => {
    if (!r.finish) dot(r, roster[i][1], 8)
  })
  c.translate(p.x, p.z)
  c.rotate(p.a)
  c.beginPath()
  c.moveTo(0, -18)
  c.lineTo(12, 14)
  c.lineTo(0, 9)
  c.lineTo(-12, 14)
  c.closePath()
  c.fillStyle = '#fff'
  c.fill()
  c.strokeStyle = '#18305e'
  c.lineWidth = 3
  c.stroke()
  c.restore()
  if (!full) {
    c.strokeStyle = '#93b9fa95'
    c.lineWidth = 3
    c.beginPath()
    c.arc(r, r, r - 6, 0, tau)
    c.stroke()
  }
}
function hud() {
  let { p, time, score, cp, next, route, count, capture } = game,
    seconds = Math.max(0, (mode === 2 ? 65 : 60) - time).toFixed(1)
  $('#km').textContent = String(Math.round(Math.abs(p.v) * 3.6)).padStart(3, '0')
  $('#gear').textContent =
    (p.v < 0 ? 'R' : Math.min(7, 1 + Math.floor(p.v / 10))) + '   /   NITRO ' + Math.floor(p.nitro) + '%'
  $('#boost').style.width = p.nitro + '%'
  $('#label').textContent = events[mode][0]
  const hint = mode === 4 ? baseHint.split('　 R')[0] : baseHint
  if ($('#hint').textContent !== hint) $('#hint').textContent = hint
  $('#objective').textContent = [
    district(p.x, p.z),
    time.toFixed(2) + ' s',
    seconds + ' s',
    Math.floor(score) + ' pts',
    seconds + ' s',
    null,
    time.toFixed(2) + ' s',
  ][mode]
  $('#second').textContent = next
    ? 'GATE ' + (cp + 1) + ' / ' + route.length
    : mode === 3
      ? seconds + ' S   /   TARGET 1500'
      : mode === 4
        ? 'Capture ' + Math.floor(capture * 100) + '%'
        : prefs.found.length + '/24 rings   /   ' + prefs.credits + ' CR'
  if (mode === 4) $('#second').textContent += ' / ' + game.patrols.length + ' POLICE'
  if (game.rivals.length) {
    $('#objective').textContent = 'P' + game.place + ' / 8'
    $('#second').textContent += '  •  ' + time.toFixed(1) + ' s'
  }
  $('#damage').textContent = game.damage > 0.02 ? 'DAMAGE ' + Math.round(game.damage * 100) + '%' : ''
  $('#damage').hidden = game.damage < 0.02
  if (!mode && !game.sky && p.drifting)
    $('#second').textContent = Math.floor(score) + ' DRIFT PTS   /   ' + prefs.credits + ' CR'
  $('#bar').hidden = mode < 3 || mode === 6
  $('#bar i').style.width = clamp(mode === 3 ? score / 1500 : capture) * 100 + '%'
  $('#nav').hidden = !next
  if (next) {
    let a = wrap(angle(p, next) - p.a),
      delta = route[cp + 1] ? wrap(angle(next, route[cp + 1]) - angle(game.last, next)) : 0
    let arrow = Math.abs(a) > 2.3 ? '↶' : Math.abs(a) > 0.48 ? (a > 0 ? '→' : '←') : '↑'
    $('#nav').textContent =
      arrow +
      ' ' +
      Math.round(dist(p, next)) +
      ' M' +
      (route[cp + 1]
        ? '  /  ' + (Math.abs(delta) < 0.15 ? 'STRAIGHT' : delta > 0 ? 'THEN RIGHT' : 'THEN LEFT')
        : '  /  FINISH')
  }
  if (game.sky) {
    const left = loopLength - mod(p.s, loopLength)
    $('#objective').textContent = mode === 5 ? time.toFixed(2) + ' s' : 'Skyway'
    $('#second').textContent =
      Math.round(left) +
      ' M LEFT  /  ' +
      (prefs.best[5] ? 'PB ' + prefs.best[5].toFixed(2) + ' S' : '2.19 KM')
    $('#bar').hidden = false
    $('#bar i').style.width = (100 * mod(p.s, loopLength)) / loopLength + '%'
    const replay = mode === 5 ? ghostAt(prefs.ghost, time) : null
    const bend = Math.abs(track(p.s + 40).z) > 360
    $('#nav').hidden = false
    $('#nav').textContent =
      left < 65
        ? 'FINISH'
        : bend
          ? '↱  RIGHT BEND'
          : replay
            ? (p.s >= replay.s ? '+' : '') + Math.round(p.s - replay.s) + ' M VS GHOST'
            : '↑  STRAIGHT'
  }
  if (game.pass) {
    const delta = roadPoint(p.s + 44).k
    const left = passLength - p.s
    $('#second').textContent =
      (Math.max(0, left) / 1000).toFixed(2) + ' KM LEFT  /  ' + game.time.toFixed(1) + ' S'
    $('#nav').hidden = false
    $('#nav').textContent =
      left < 85
        ? 'FINISH'
        : Math.abs(delta) > 0.004
          ? (delta > 0 ? '↱ RIGHT' : '↰ LEFT') + (Math.abs(delta) > 0.009 ? ' / BRAKE' : ' / BEND')
          : game.draft > 0.25
            ? 'DRAFT + NITRO'
            : p.s < 540
              ? 'PACIFIC BRIDGE'
              : p.s < 1810
                ? 'KIRI PASS'
                : p.s < 2120
                  ? 'TUNNEL'
                  : p.s < 3180
                    ? 'COAST ROAD'
                    : p.s < 3910
                      ? 'RUNWAY 09'
                      : 'FINAL SECTOR'
    $('#bar i').style.width = (100 * p.s) / passLength + '%'
  }
  $('#message').textContent = count
    ? Math.ceil(count)
    : life > 0
      ? notice
      : p.drifting
        ? 'DRIFT +' + Math.floor(game.slip * 100)
        : ''
  drawMap(mini, false)
}
const baseHint = $('#hint').textContent
const drops = Array.from({ length: 700 }, () => [rnd(), rnd(), 0.45 + rnd()])
function weather(p, menu) {
  let w = ctx.canvas.width,
    h = ctx.canvas.height
  ctx.clearRect(0, 0, w, h)
  if (prefs.rain && !game.pass && mode !== 7 && !game.sky && !(menu && mode === 5)) {
    ctx.strokeStyle = '#bddaff38'
    ctx.lineWidth = 0.84
    ctx.beginPath()
    for (let i = 0; i < Math.min(drops.length, w * 0.46); i++) {
      let [u, v, l] = drops[i],
        x = ((u + clock * 0.059 * l) % 1) * w,
        y = ((v + clock * 0.78 * l) % 1) * h
      ctx.moveTo(x, y)
      ctx.lineTo(x + 1.8 * l + (menu ? 0 : (x - w / 2) * Math.abs(p.v) * 0.00032), y + 13 * l)
    }
    ctx.stroke()
  }
  if (!menu && p.drifting && view !== 1) {
    let s = h * (view === 0 ? 0.165 : 0.116)
    for (let side of [-1, 1])
      for (let i = 0; i < 9; i++) {
        let n = (clock * 2 + i / 9) % 1,
          x = w * 0.5 + (side * (1 + n * 0.8) - p.steer * 0.8 * n) * s,
          y = h * (view === 0 ? 0.86 : 0.82) + n * s * 0.7
        const g = ctx.createRadialGradient(x, y, 0, x, y, s * (0.2 + n * 0.9))
        g.addColorStop(0, 'rgba(175,202,238,' + 0.19 * (1 - n) + ')')
        g.addColorStop(1, 'rgba(171,205,239,0)')
        ctx.fillStyle = g
        ctx.fillRect(x - s * 1.1, y - s * 1.1, s * 2.2, s * 2.2)
      }
  }
  if (!menu && game.impact > 0) {
    ctx.strokeStyle = 'rgba(255,184,60,' + game.impact + ')'
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < 32; i++) {
      let u = i % 2 ? 1 : -1,
        x = w * 0.5 + u * (0.18 + (1 - game.impact) * 0.2) * h,
        y = h * (0.7 + 0.12 * Math.sin(i * 4.27))
      ctx.moveTo(x, y)
      ctx.lineTo(x + u * 27 * Math.sin(i * 54), y + 24 * Math.cos(i * 67))
    }
    ctx.stroke()
  }
  if (!menu && p.boost) {
    ctx.strokeStyle = '#aafaff88'
    ctx.beginPath()
    for (let i = 0; i < 66; i++) {
      let a = i * 2.4,
        t = 0.32 + ((i * 0.133 + clock * 1.4) % 0.42)
      ctx.moveTo(w * (0.5 + t * Math.sin(a)), h * (0.44 + t * Math.cos(a)))
      ctx.lineTo(w * (0.5 + (t + 0.09) * Math.sin(a)), h * (0.44 + (t + 0.09) * Math.cos(a)))
    }
    ctx.stroke()
  }
}
function place(m, t) {
  m.position.set(t.x, t.y || 0, t.z)
  m.rotation.y = -t.a
}
// Keep a compact in-memory record of the latest three minutes of Summit Rush.
function capture() {
  if (!game.pass || game.count || game.time < (game.nextFrame || 0)) return
  game.nextFrame = game.time + 0.065
  const p = game.p
  film.push([
    p.s,
    p.lane,
    p.yaw,
    p.v,
    p.steer,
    +p.boost,
    ...game.rivals.flatMap((t) => [t.d, t.lane, t.speed]),
  ])
  if (film.length > 2700) film.shift()
}
function endFilm() {
  show('modal')
}
function changeAngle() {
  shotType = (shotType + 1) % 3
}
on('#angle', changeAngle)
on('#closeReplay', endFilm)
function playback() {
  const i = Math.floor(playhead),
    b = film[Math.min(i + 1, film.length - 1)]
  const f = film[i].map((x, j) => x + (b[j] - x) * (playhead - i))
  const [s, lane, yaw, v, steer, boost] = f,
    q = roadPoint(s, lane)
  return [
    { ...q, s, lane, yaw, v, steer, boost: boost > 0.5, a: q.a + yaw },
    game.rivals.map((r, j) => {
      const d = f[6 + 3 * j]
      return { ...roadPoint(d, f[7 + 3 * j]), speed: f[8 + 3 * j], finish: d >= passLength }
    }),
  ]
}
function renderCoast(dt, menu, small) {
  coast ??= buildCoast(scene.environment)
  const world = coast.scene
  if (cam.parent !== world) world.add(cam, ...rivals)
  if (car.parent !== world) world.add(car)
  const replay = screen === 'film'
  const [hero, field] = replay ? playback() : menu ? [roadPoint(2), exhibition] : [game.p, game.rivals]
  car.position.set(hero.x, hero.y + 0.035, hero.z)
  car.rotation.set(
    hero.pitch,
    menu ? (screen === 'shop' ? (orbit ?? 0.6 + 0.7 * Math.sin(clock * 0.6)) : 0.54) : -hero.a,
    0,
    'YXZ',
  )
  car.tick(dt, hero.v || 0, hero.steer || 0, hero.brake, hero.boost, game.heave, game.damage)
  rivals.forEach((m, i) => {
    const t = menu ? roadPoint(field[i].d + 16 + i * 2, field[i].lane) : field[i]
    m.visible = !t.finish && dist(hero, t) < 270
    if (!m.visible) return
    m.position.set(t.x, t.y + 0.04, t.z)
    m.rotation.set(t.pitch, -t.a, 0, 'YXZ')
    m.tick(dt, t.speed || 0, 0, Math.abs(t.k) > 0.01, false)
  })
  if (menu) {
    const r = small ? Math.max(9, 6.65 / cam.aspect) : 8.2
    cam.position.set(hero.x - 1.15, hero.y + (small ? 2.44 : 1.67), hero.z + r)
    target.set(
      hero.x - (small ? 0 : 1.74),
      hero.y + (small ? (screen === 'shop' ? -r * 0.22 : 0.44) : 1.36),
      hero.z,
    )
    cam.fov = small ? 54 : Math.min(73, Math.max(31, 75 / cam.aspect))
  } else {
    let d = view === 1 ? -1.06 : view === 2 ? 11 : 7.95
    if (small && view !== 1) d += 2.8
    const eye = roadPoint(hero.s - d, hero.lane),
      aim = roadPoint(hero.s + 13, hero.lane + hero.yaw * 5)
    cam.position.set(eye.x, eye.y + (view === 1 ? 1.38 : view === 2 ? 4.65 : 2.91), eye.z)
    target.set(aim.x, aim.y + (view === 1 ? 1.2 : 0.95), aim.z)
    cam.fov = (small ? 73 : 61) + Math.abs(hero.v) * 0.13 + (hero.boost ? 6 : 0)
  }
  if (replay) {
    const angle = (shotType + Math.floor(playhead / 90)) % 3
    const eye = roadPoint(
      hero.s + [10, -13, -7][angle],
      Math.max(-7.5, Math.min(7.5, hero.lane + [4, -5, 1][angle])),
    )
    const aim = roadPoint(hero.s + [0, 4, 7][angle], hero.lane)
    cam.position.set(eye.x, eye.y + [3.34, hero.s > 1795 && hero.s < 2140 ? 6 : 11, 2.35][angle], eye.z)
    target.set(aim.x, aim.y + 0.85, aim.z)
    cam.fov = [43, 54, 65][angle]
  }
  cam.lookAt(target)
  cam.updateProjectionMatrix()
  coast.update(
    cam,
    clock,
    prefs.daylight === 1
      ? 1
      : prefs.daylight === 2 || menu
        ? 0
        : 0.65 * Math.sin((Math.PI * hero.s) / passLength) ** 2,
  )
  cabin(!replay && !menu && view === 1, hero)
  renderer.render(world, cam)
  weather(game.p, menu)
}
function render(dt) {
  let p = game.p,
    menu = screen === 'home' || screen === 'shop',
    small = cam.aspect < 0.86
  if (menu ? mode === 7 : game.pass) return renderCoast(dt, menu, small)
  if (cam.parent !== scene) scene.add(cam, ...rivals)
  if (car.parent !== scene) scene.add(car)
  car.rotation.x = 0
  for (let r of rivals) r.rotation.x = 0
  const upper = game.sky || (menu && mode === 5)
  scene.fog.density = upper ? 0.00415 : 0.0061
  const replay = game.mode === 5 ? ghostAt(prefs.ghost, game.time) : null
  ghost.visible = !!replay && dist(p, replay) > 3
  if (ghost.visible) place(ghost, replay)
  place(car, p)
  car.tick(dt, p.v, p.steer, p.brake, p.boost, game.heave, game.damage)
  traffic(menu ? [] : game.traffic, p, effectiveQuality)
  const field = menu && mode === 6 ? exhibition : game.rivals
  rivals.forEach((m, i) => {
    const t = field[i]
    m.visible = !!t && !t.finish && (menu || dist(t, p) < 212)
    if (m.visible) place(m, t)
  })
  patrol.forEach((cop, j) => {
    cop.visible = game.mode === 4 && !!game.patrols[j]
    if (cop.visible) {
      place(cop, game.patrols[j])
      flares[j].forEach((s, i) => (s.visible = Math.floor(clock * 7) % 2 === i))
    }
  })
  rings.forEach((m, i) => {
    m.visible = !menu && !upper && !game.mode && !prefs.found.includes(i) && dist(p, pickups[i]) < 130
    if (m.visible) {
      m.rotation.y = -angle(p, pickups[i])
      m.children[0].rotation.y = clock * 2
      m.children[0].position.y = Math.sin(clock * 3) * 0.15
    }
  })
  gate.visible = !!game.next
  if (gate.visible) {
    gate.position.set(game.next.x, 0, game.next.z)
    gate.rotation.y = -angle(game.last, game.next)
  }
  if (menu) {
    let r = small ? Math.max(8.6, 6.65 / cam.aspect) : 8.16,
      a = 0.6 + Math.sin(clock * 0.21) * 0.081
    car.position.z = 18
    car.rotation.y = screen === 'shop' ? (orbit ?? 0.57 + Math.sin(clock * 0.45) * 0.62) : 0.57
    a -= 0.48
    cam.position.set(-Math.sin(a) * r, small ? 2.2 : 1.67, 18 + Math.cos(a) * r)
    target.set(
      -Math.cos(a) * (small ? 0 : 1.63),
      small ? (screen === 'shop' ? -r * 0.23 : 0.48) : 1.36,
      18 - Math.sin(a) * (small ? 0 : 1.63),
    )
    if (mode === 6) {
      car.position.z = startGP.z
      cam.position.z += startGP.z - 18
      target.z += startGP.z - 18
    }
    if (upper) {
      let q = track(248)
      cam.position.x += q.x
      cam.position.z += q.z - 18
      cam.position.y += deck
      target.x += q.x
      target.y += deck
      target.z += q.z - 18
      car.position.set(q.x, deck, q.z)
    }
    cam.fov = small ? 54 : Math.min(73, Math.max(31, 75 / cam.aspect))
  } else {
    let a = p.a - 0.29 * wrap(p.a - p.vel),
      s = Math.sin(a),
      c = Math.cos(a),
      d = view === 1 ? -1.03 : view === 2 ? 10.5 : 7.75
    if (small && view !== 1) d += 2.8
    let x = p.x - s * d,
      z = p.z + c * d
    if (view !== 1 && !upper) {
      for (let t = 1; t <= 12; t++) {
        let u = p.x - (s * d * t) / 12,
          v = p.z + (c * d * t) / 12
        if (
          Math.min(Math.abs(u - Math.round(u / 120) * 120), Math.abs(v - Math.round(v / 120) * 120)) > 12 ||
          Math.max(Math.abs(u), Math.abs(v)) > L + 9
        ) {
          x = p.x - (s * d * (t - 1)) / 12
          z = p.z + (c * d * (t - 1)) / 12
          break
        }
      }
    }
    cam.position.set(x, view === 1 ? 1.38 : view === 2 ? 5 : 2.95, z)
    target.set(p.x + s * 10, view === 1 ? 1.01 : view === 2 ? 0.02 : 1.08, p.z - c * 10)
    if (upper) {
      cam.position.y += deck
      target.y += deck
    }
    cam.fov = (small ? 73 : 61) + Math.abs(p.v) * 0.14 + (p.boost ? 6 : 0)
  }
  const daylight =
    prefs.daylight === 1
      ? 0
      : prefs.daylight === 2
        ? 1
        : upper
          ? 1
          : menu
            ? 0.35
            : 0.5 - 0.5 * Math.cos(game.time * 0.039)
  sky(cam, daylight)
  scene.fog.color.set(0x383962).lerp(dayFog, daylight)
  scene.fog.density = upper ? 0.00415 : Math.abs(cam.position.z) > 355 ? 0.0039 : 0.0061
  if (game.impact > 0) {
    cam.position.x += Math.sin(clock * 77) * 0.118 * game.impact
    cam.position.y += Math.cos(clock * 93) * 0.095 * game.impact
  }
  cam.lookAt(target)
  cam.updateProjectionMatrix()
  cabin(false, p)
  cull(cam, effectiveQuality)
  road(cam, target, [0, 0.38, 0.62][effectiveQuality], prefs.rain ? 1 : 0.12, upper)
  cabin(!menu && view === 1, p)
  renderer.render(scene, cam)
  weather(p, menu)
  if (!menu && game.mode === 4) drawRear(p)
}
let last = performance.now(),
  acc = 0
function frame(t) {
  let dt = clamp((t - last) * 0.001, 0, 0.1)
  last = t
  clock += dt
  if (screen === 'film') {
    playhead += dt * 15
    if (playhead >= film.length - 1) endFilm()
  }
  if (screen === 'hud') {
    const padsHit = game.padCount
    const wasBoosting = game.p.boost
    let cameras = game.speeds?.length
    let old = game.cp,
      n = Math.ceil(game.count),
      hits = game.bumps,
      cr = Math.floor(game.score / 100)
    life -= dt
    acc += dt
    while (acc >= 1 / 120) {
      const driving = { ...keys, gas: keys.gas || prefs.autoAccelerate }
      if (isMobile && prefs.controlMode === 'tilt') driving.steer = mobileInput.value
      if (isMobile && prefs.controlMode === 'wheel') driving.steer = wheelValue
      game.step(1 / 120, driving)
      capture()
      acc -= 1 / 120
    }
    if (game.pass && game.speeds.length > cameras) {
      const v = game.speeds.at(-1)
      say(v + ' KM/H' + (v >= 160 ? ' +125 CR' : ''))
      audio.beep(v >= 160 ? 950 : 330, 0.2)
    }
    if (padsHit !== game.padCount) {
      say('Boost +')
      audio.beep(825, 0.2)
    }
    if (old !== game.cp) {
      say('Gate ' + game.cp + ' / ' + game.route.length)
      audio.beep()
    }
    if (n !== Math.ceil(game.count)) {
      audio.beep(game.count ? 410 : 930)
      if (!game.count) say('Go')
    }
    if (hits !== game.bumps) {
      audio.beep(68, 0.27)
      audio.cue('crash')
      if (game.sky) say('Guardrail')
    }
    if (!wasBoosting && game.p.boost) audio.cue('nitro')
    if (!mode && !game.sky)
      pickups.forEach((q, i) => {
        if (!prefs.found.includes(i) && dist(game.p, q) < 2.84) {
          prefs.found.push(i)
          let gain = prefs.found.length === 24 ? 560 : 160
          prefs.credits += gain
          save()
          audio.beep(1110, 0.33)
          say('Ring ' + prefs.found.length + '/24   +' + gain + ' CR')
        }
      })
    if (!mode && !game.sky && Math.floor(game.score / 100) > cr) {
      prefs.credits += 25
      save()
    }
    if (game.result) finish()
    else hud()
  }
  audio.update(
    game.p,
    screen === 'hud' && prefs.sound,
    keys.gas || (prefs.autoAccelerate && screen === 'hud'),
    prefs.rain && !game.sky && !game.pass,
    game.mode === 4 ? Math.min(...game.patrols.map((c) => dist(c, game.p))) : Infinity,
    prefs.id,
    prefs.engineVolume,
    prefs.environmentVolume,
    game.pass && game.p.s > 760 && game.p.s < 930,
  )
  radio.duckTo(screen === 'hud' && (game.p.boost || (Math.abs(game.p.v) > 39 && (keys.gas || prefs.autoAccelerate))) ? 0.62 : 1)
  const renderEvery = prefs.batterySaver ? 1000 / 30 : 1000 / 60
  if (screen !== 'modal' && t - (frame.lastRender || 0) >= renderEvery) {
    frame.lastRender = t
    render(dt)
  }
  $('#boot').hidden = true
  requestAnimationFrame(frame)
}
resize()
home()
requestAnimationFrame(frame)
