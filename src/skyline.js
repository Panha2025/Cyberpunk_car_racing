import * as T from 'three'
import { basic, texture, gradient, add, pi, tau } from './art.js'
import { deck, loopLength, track, pads } from './track.js'

// The sky is panoramic. It remains stationary with respect to the horizon.
export function skyDome(scene) {
  let art = texture(4096, 1024, (c, w, h) => {
    let n = 4422
    const rand = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
    c.fillStyle = gradient(c, h * 0.62, ['#050822', '#090d36', '#182469', '#773f98', '#ff837e', '#261c55'])
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 1700; j++) {
      c.fillStyle = 'rgba(194,226,255,' + rand() * 0.82 + ')'
      c.fillRect(rand() * w, rand() * 490, rand() * 2, 1.35)
    }
    for (let x of [1012]) {
      let y = 456
      let g = c.createRadialGradient(x, y, 0, x, y, 260)
      g.addColorStop(0, '#ffbda6')
      g.addColorStop(0.31, '#ff755eb0')
      g.addColorStop(1, '#ff598000')
      c.fillStyle = g
      c.fillRect(x - 260, y - 260, 520, 520)
      c.save()
      c.beginPath()
      c.ellipse(x, y, 82, 41, 0, 0, tau)
      c.clip()
      let solar = c.createLinearGradient(0, y - 65, 0, y + 65)
      solar.addColorStop(0, '#ffffc5')
      solar.addColorStop(1, '#ff4973')
      c.fillStyle = solar
      c.fillRect(x - 88, y - 65, 176, 74)
      for (let k = 0; k < 9; k++) c.fillRect(x - 88, y + 10 + k * 7, 176, 6 - k * 0.48)
      c.restore()
    }
    for (let layer = 0; layer < 3; layer++)
      for (let x = 0; x < w; ) {
        let bw = 6 + rand() * 23,
          y = 524 + layer * 8 - rand() ** 2 * 57
        c.fillStyle = ['#532f60', '#302254', '#141a39'][layer]
        c.fillRect(x, y, bw, 620 - y)
        if (rand() < 0.32) {
          c.fillRect(x + bw * 0.5, y - 17, 1, 18)
          c.fillStyle = '#ff484f'
          c.fillRect(x + bw * 0.5, y - 17, 1.5, 2)
        }
        c.fillStyle = ['#cbb7e4', '#ffb7aa', '#42cafd'][layer]
        for (let u = 2; u < bw - 2; u += 3)
          for (let v = y + 3; v < 553; v += 4) if (rand() < 0.26) c.fillRect(x + u, v, 1.35, 1.66)
        x += bw + rand() * 5
      }
    c.fillStyle = '#151636'
    c.fillRect(0, 554, w, 500)
    for (let i = 0; i < 12000; i++) {
      let y = rand() * 150
      c.fillStyle = ['#ff5c773d', '#ffd4be46', '#42b5ff47'][i % 3]
      c.fillRect(rand() * w, 555 + y, rand() * 9, 1)
    }
  })
  const white = new T.Color(0xffffff)
  const m = basic(0xffffff, art)
  m.fog = false
  m.depthWrite = false
  m.side = T.BackSide
  const water = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader: `varying vec3 pos;uniform float clock;
 void main(){
 vec2 p=pos.xz;
 float ripple=sin(p.y*7.+clock*2.+sin(p.x*1.8))*sin(p.y*.9+clock+p.x*.8);
 float reflection=pow(max(0.,sin(p.x*.38+.2*ripple)),5.)*pow(.5+.5*ripple,2.);
 vec3 c=mix(vec3(.008,.009,.051),vec3(.097,.045,.139),max(0.,ripple));
 c+=reflection*mix(vec3(.04,.46,.68),vec3(.85,.1,.29),.5+.5*cos(p.x*.14));
 gl_FragColor=vec4(mix(c,vec3(.028,.015,.064),smoothstep(50.,340.,length(cameraPosition-pos))),1.);
 #include <colorspace_fragment>
 }`,
  })
  const harbor = add(scene, new T.PlaneGeometry(2300, 2300), water, 0, -0.85, 0)
  harbor.rotation.x = -pi / 2
  const dome = add(scene, new T.SphereGeometry(520, 80, 48), m)
  dome.renderOrder = -100
  return (cam, day) => {
    water.uniforms.clock.value = performance.now() * 0.001
    dome.position.copy(cam.position)
    m.color.set(0x525e98).lerp(white, Number(day))
  }
}

export function bridge(part, light) {
  const steel = 0x22223e,
    pink = 0xff3959,
    cyan = 0x64faff
  let signs = ['SKYWAY   /   GP', 'TURN  →', 'FULL   BOOST', 'FINISH'].map((name, i) =>
    texture(768, 112, (c, w, h) => {
      c.fillStyle = '#0b1225'
      c.fillRect(0, 0, w, h)
      c.fillStyle = i === 1 ? '#ff9956' : '#d1ff38'
      c.fillRect(0, 0, w, 5)
      c.fillRect(0, 107, w, 5)
      c.font = 'italic bold 78px sans-serif'
      c.textAlign = 'center'
      c.fillText(name, 384, 84, 640)
      for (let j = 0; j < 4; j++) for (let k of [0, 1]) c.fillRect(14 + j * 13 + k * 690, 18, 6, 76)
    }),
  )
  for (const [d, lane] of pads) {
    for (let j = 0; j < 7; j++)
      for (let sign of [-1, 1]) {
        let q = track(d + j * 1.3 - 4, lane + sign * 0.86)
        part(q.x, deck + 0.05, q.z, 2.11, 0.036, 0.44, j % 2 ? 0xcdffff : 0x00fafa, null, -q.a - sign * 0.54)
        if (j === 3) light(q.x, deck + 0.21, q.z, 6, 2, 0x00f9ff)
      }
  }
  const step = loopLength / 400
  for (let j = 0; j < 400; j++) {
    let d = (j + 0.5) * step,
      q = track(d)
    for (let s of [-1, 1]) {
      let a = track(d, s * 8.52),
        tint = s === 1 ? cyan : pink
      part(a.x, deck + 0.49, a.z, 0.43, 1.09, step * 1.1, steel, null, -q.a)
      part(a.x, deck + 1.05, a.z, 0.46, 0.097, step * 1.1, tint, null, -q.a)
      let foot = track(d, s * 8.22)
      part(foot.x, deck + 0.18, foot.z, 0.21, 0.13, step * 1.1, j % 2 === 0 ? tint : 0x71477e, null, -q.a)
      if (j % 5 === 0) {
        let b = track(d, s * 7.24)
        part(a.x, deck + 3.7, a.z, 0.12, 7.4, 0.12, steel)
        part(b.x, deck + 7.4, b.z, 2.88, 0.115, 0.2, 0xe7fcff, null, -q.a)
        light(b.x, deck + 7.2, b.z, 6, 5, tint)
      }
    }
    if (Math.abs(q.z) > 360) part(q.x, deck - 0.76, q.z, 17.2, 1.4, step * 1.115, steel, null, -q.a)
    if (j % 20 === 0 && Math.abs(q.z) > 360) part(q.x, 4.5, q.z, 4, 10, 3, steel)
  }
  for (const [d, id] of [
    [0, 3],
    [150, 0],
    [315, 1],
    [760, 2],
    [1120, 0],
    [1410, 1],
    [2010, 2],
  ]) {
    let q = track(d)
    for (let s of [-1, 1]) {
      let b = track(d, s * 8.33)
      part(b.x, deck + 4, b.z, 0.36, 8, 0.36, steel)
    }
    part(q.x, deck + 7.34, q.z, 17, 2.5, 0.4, steel, null, -q.a)
    const p = track(d - 0.24)
    part(p.x, deck + 7.34, p.z, 16.6, 2.35, 0, 0xffffff, signs[id], -q.a)
  }
  // Cable stays along each approach.
  for (let s of [-1, 1])
    for (let z of [-316, 316]) {
      let x = s * 120
      for (let side of [-1, 1]) {
        let u = x + side * 9.55
        part(u, 27, z, 1.7, 54, 2.3, 0x332545)
        part(u, 33, z, 1.78, 39, 0.42, pink)
        part(u, 54, z, 1.92, 0.52, 2.6, 0xffbc9a)
        light(u, 54, z, 8, 8, pink)
        for (let f of [-1, 1])
          for (let j = 1; j <= 7; j++) {
            let v = 6 + j * 2.08,
              reach = 6 + j * 4
            part(
              u,
              v + deck,
              z + (f * reach) / 2,
              0.117,
              0.14,
              Math.hypot(v * 2, reach),
              j % 2 ? 0xfc877e : 0xfdc5bd,
              null,
              0,
              -f * Math.atan2(2 * v, reach),
            )
          }
      }
      for (let y of [25, 48]) {
        part(x, y, z, 18, 1.7, 2, steel)
        part(x, y - 0.68, z, 18, 0.16, 2.16, pink)
      }
    }
}
export function deckMesh(scene, material) {
  let v = [],
    uv = [],
    idx = []
  for (let i = 0; i <= 600; i++) {
    let d = (loopLength * i) / 600
    for (let lane of [-8.6, 8.6]) {
      let q = track(d, lane)
      v.push(q.x, deck + 0.015, q.z)
      uv.push(lane, d)
    }
    let j = i * 2
    if (i) idx.push(j - 2, j - 1, j, j - 1, j + 1, j)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  let m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: material.uniforms,
    vertexShader: material.vertexShader.replace(
      'void main(){',
      'varying vec2 coords; void main(){coords=uv;',
    ),
    fragmentShader: material.fragmentShader
      .replace('void main(){', 'varying vec2 coords; void main(){')
      .replace(
        /float stripe=[\s\S]*?gl_FragColor=/,
        `
 float lateral=abs(coords.x);
 float lane=line(lateral-2.8,.087)*step(4.5,mod(coords.y,9.5));
 float rim=line(lateral-7.84,.105);
 float end=min(coords.y,${loopLength.toFixed(3)}-coords.y);
 float check=step(end,1.8)*mod(floor(coords.y*2.)+floor(coords.x*2.),2.);
 c+=vec3(.65,.71,.8)*(lane+rim+check)*(.32+.61*grit);
 c+=vec3(.15,.015,.08)*pow(lateral/8.6,6.);
 c=mix(c,vec3(.12,.073,.19),smoothstep(55.,230.,proj.w));
 gl_FragColor=`,
      ),
  })
  return add(scene, geo, m)
}
