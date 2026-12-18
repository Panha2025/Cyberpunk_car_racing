import * as T from 'three'
export const pi = Math.PI,
  tau = pi * 2,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
let seed = 98572
export const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function gradient(c, h, colors) {
  const g = c.createLinearGradient(0, 0, 0, h)
  colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s))
  return g
}
export const basic = (col, map = null) => new T.MeshBasicMaterial({ color: col, map, side: T.DoubleSide })
export const glow = texture(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [x, a] of [
    [0, 1],
    [0.07, 0.77],
    [0.2, 0.33],
    [0.5, 0.085],
    [1, 0],
  ])
    g.addColorStop(x, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export function halo(parent, x, y, z, w, h, color, opacity = 0.7) {
  let s = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      transparent: true,
      opacity,
      color,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  s.scale.set(w, h, 1)
  s.position.set(x, y, z)
  parent.add(s)
  return s
}
export function add(g, geo, m, x = 0, y = 0, z = 0) {
  let a = new T.Mesh(geo, m)
  a.position.set(x, y, z)
  g.add(a)
  return a
}
export function block(g, m, x, y, z, w, h, d) {
  return add(g, new T.BoxGeometry(w, h, d), m, x, y, z)
}
export function environment() {
  let env = texture(1024, 512, (c, w, h) => {
    c.fillStyle = gradient(c, h, ['#6973ac', '#2c4485', '#a0bcdd', '#0a0b21', '#12172e'])
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 110; i++) {
      let x = rnd() * w,
        y = 80 + rnd() * 155
      c.fillStyle = ['#101434', '#12183e', '#2d3567'][i % 3]
      c.fillRect(x, y, 12 + rnd() * 60, 300 - y)
      c.fillStyle = ['#02d5fa', '#ff318e', '#ffc6bb', '#f8ffff'][i % 4]
      c.fillRect(x, y, 4 + rnd() * 9, 287 - y)
    }
    c.fillStyle = '#fff'
    c.fillRect(0, 188, w, 9)
    c.fillRect(0, 232, w, 3)
  })
  env.mapping = T.EquirectangularReflectionMapping
  return env
}
export function facade(id) {
  return texture(512, 1024, (c, w, h) => {
    c.fillStyle = gradient(c, h, ['#1a2450', '#111732', '#080e23', '#181634'])
    c.fillRect(0, 0, w, h)
    const dx = [32, 64, 16, 32][id % 4],
      dy = [32, 24, 40, 20][id % 4]
    for (let y = 0; y < h; y += dy) {
      let light = rnd() < 0.13
      for (let x = 0; x < w; x += dx) {
        c.fillStyle = ['#131b3c', '#19254b', '#0a1025', '#21315c'][Math.floor(rnd() * 4)]
        if (rnd() < (light ? 0.84 : 0.18))
          c.fillStyle = ['#5073ab', '#79b5d7', '#d6d8e2', '#ffd8aa', '#326499', '#7791ca'][
            Math.floor(rnd() * 6)
          ]
        c.fillRect(x + 2, y + 2, dx - 3, dy * 0.61)
        c.fillStyle = '#05081a80'
        c.fillRect(x + 2, y + 4, dx - 3, dy * 0.21)
        c.fillRect(x + dx * 0.65, y, 2, dy)
      }
      c.fillStyle = '#030718aa'
      c.fillRect(0, y + dy * 0.76, w, dy * 0.23)
    }
    if (id % 2)
      for (let x = 0; x < w; x += 128) {
        c.fillStyle = '#12172b'
        c.fillRect(x, 0, 9, h)
        c.fillStyle = '#354274'
        c.fillRect(x, 0, 2, h)
      }
  })
}
export const palette = ['#00e8ff', '#ff227c', '#8c63ff', '#ff7945', '#058cff', '#ff2ad6']
const labels = [
  'KAIRO',
  'NOVA',
  'ECHO',
  'TURBO',
  'VECTOR',
  'ORBIT',
  'APEX',
  'HOTEL',
  'HYPER',
  'WAVE',
  'SORA',
  'NIGHT',
]
const kana = [
  '未来都市',
  'ネオン',
  '夜間走行',
  '高速道路',
  '光速',
  'モーター',
  '電波',
  'ホテル',
  '真夜中',
  '音楽',
  '空色',
  '夜空',
]
export function ad(i, tall = false) {
  const col = palette[i % 6]
  return texture(tall ? 128 : 512, tall ? 512 : 192, (c, w, h) => {
    c.fillStyle = i % 3 === 1 ? col : '#0a1030'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = col
    c.lineWidth = 5
    c.strokeRect(5, 5, w - 10, h - 10)
    c.fillStyle = i % 3 === 1 ? 'white' : col
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.shadowBlur = 9
    c.shadowColor = col
    if (tall) {
      let str = kana[i]
      c.font = 'bold 76px sans-serif'
      ;[...str].forEach((a, j) => c.fillText(a, 64, 50 + ((j + 0.5) * 400) / str.length, 102))
      c.fillRect(17, 18, 94, 7)
      c.fillRect(17, 487, 94, 7)
    } else {
      for (let j = 0; j < 7; j++) c.fillRect(26 + j * 19, 19, 10, 12)
      c.font = 'italic 900 108px sans-serif'
      c.fillText(labels[i], 256, 100, 460)
      c.fillStyle = 'white'
      c.font = 'bold 23px monospace'
      c.fillText('NIGHT    /    ' + (i + 12) + '    /    T O K Y O', 256, 161, 460)
    }
    for (let y = 0; y < h; y += 4) {
      c.fillStyle = '#05062626'
      c.fillRect(0, y, w, 1)
    }
  })
}
