import * as T from 'three'
import { texture, basic, add } from './art.js'
import { length, roadPoint, traps } from './pass.js'
export function buildCoast(env) {
  const scene = new T.Scene()
  scene.environment = env
  scene.fog = new T.FogExp2(0xbe658d, 0.00285)
  scene.add(new T.HemisphereLight(0xffdeef, 0x726bbb, 2.35))
  const key = new T.DirectionalLight(0xffbb98, 3.3)
  key.position.set(-3, 3, -4)
  scene.add(key)
  const sky = new T.Mesh(
    new T.SphereGeometry(550, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time: { value: 0 }, night: { value: 0 } },
      vertexShader:
        'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 ray;uniform float time,night;
 void main(){vec3 d=normalize(ray);float h=abs(d.y);
 vec3 sun=normalize(vec3(-.205,.153,-1.));
 float dist=distance(d,sun);
 vec3 c=mix(vec3(1.,.39,.245),vec3(.38,.075,.45),smoothstep(.0,.31,h));
 c=mix(c,vec3(.027,.022,.19),smoothstep(.22,.62,h));
 c=mix(c,vec3(.016,.025,.113)+vec3(.18,.04,.22)*exp(-h*10.),night);
 c+=vec3(1.,.36,.038)*.72*exp(-5.*dist);
 if(dist<.111&&(d.y>.15||fract(d.y*83.)>.21))c=mix(vec3(1.,.32,.11),vec3(1.,1.,.55),smoothstep(.05,.235,d.y));
 if(d.y<0.){
 float w=sin(401.*h+sin(88.*d.x+time)+time)*.5+sin(1221.*h+sin(d.x*219.-time))* .5;
 float f=exp(-abs(d.x+.2+w*.053)*14.)*max(0.,-d.z);
 c=mix(vec3(.21,.065,.26),vec3(.016,.026,.118),smoothstep(0.,.17,h))+f*vec3(.95,.25,.08)*(.7+w*.6)+vec3(.033,.015,.078)*w;
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  sky.renderOrder = -10
  scene.add(sky)
  const pink = 0xff286a,
    cyan = 0x40f3ff,
    ink = 0x171532,
    gold = 0xffce61,
    white = 0xffefea
  let seed = 311
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const geo = [
    new T.BoxGeometry(),
    new T.ConeGeometry(0.5, 1, 7),
    new T.BoxGeometry(),
    new T.DodecahedronGeometry(0.5),
  ]
  const batches = geo.map(() => [])
  const obj = new T.Object3D()
  function item(type, x, y, z, w, h, d, color, a = 0, pitch = 0) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(pitch, -a, 0, 'YXZ')
    obj.updateMatrix()
    batches[type].push([obj.matrix.clone(), color])
  }
  function part(s, l, y, w, h, d, col, type = 0) {
    const q = roadPoint(s, l)
    item(type, q.x, q.y + y, q.z, w, h, d, col, q.a, type === 1 ? 0 : q.pitch)
  }
  function wire(a, b, r, color) {
    const v = new T.Vector3().subVectors(b, a)
    obj.position.copy(a).lerp(b, 0.5)
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize())
    obj.scale.set(r, v.length(), r)
    obj.updateMatrix()
    batches[2].push([obj.matrix.clone(), color])
  }
  const at = (s, l, y) => {
    const q = roadPoint(s, l)
    return new T.Vector3(q.x, q.y + y, q.z)
  }
  const surface = texture(512, 512, (c, w, h) => {
    c.fillStyle = '#36314c'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 69000; i++) {
      c.fillStyle = rand() > 0.5 ? '#a883bb29' : '#09081b44'
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 2)
    }
    for (let i = 0; i < 4; i++)
      for (let j of [-1, 1]) {
        c.fillStyle = '#13102644'
        c.fillRect(64 + i * 128 + j * 24 - 6, 0, 12, h)
      }
  })
  surface.wrapT = T.RepeatWrapping
  function ribbon(l, r, y1, y2, mat) {
    const pos = [],
      uv = [],
      idx = [],
      steps = Math.ceil(length / 3)
    for (let i = 0; i <= steps; i++) {
      let s = (i * length) / steps
      for (let [lane, y, t] of [
        [l, y1, 0],
        [r, y2, 1],
      ]) {
        let q = roadPoint(s, lane)
        pos.push(q.x, q.y + y, q.z)
        uv.push(t, s / 17)
      }
      if (i) {
        let n = 2 * i
        idx.push(n - 2, n - 1, n, n, n - 1, n + 1)
      }
    }
    const g = new T.BufferGeometry()
    g.setIndex(idx)
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    add(scene, g, mat)
  }
  ribbon(
    -9.6,
    9.6,
    0,
    0,
    new T.MeshStandardMaterial({ map: surface, side: T.DoubleSide, roughness: 0.52, metalness: 0.18 }),
  )
  for (let sign of [-1, 1]) {
    const band = (a, b, h, col) => ribbon(a * sign, b * sign, h, h, basic(col))
    band(8.05, 8.21, 0.016, white)
    band(0.08, 0.15, 0.018, gold)
    ribbon(sign * 9, sign * 9, -1, 0.92, basic(0x292543))
    ribbon(sign * 9, sign * 9, 0.73, 0.89, basic(sign === 1 ? pink : cyan))
    band(8.9, 9.25, 0.94, 0x9991be)
  }
  for (let s = 0; s < length; s += 6) {
    const q = roadPoint(s)
    for (let dir of [-1, 1]) {
      part(s, dir * 4.2, 0.022, 0.135, 0.018, 2.9, 0xc9bdd5, 2)
      part(s, dir * 8.56, 0.024, 0.64, 0.028, 6.1, s % 12 ? 0xdf315c : 0xe5dcff, 2)
      if (s % 18 === 0) part(s, dir * 8.95, 1.16, 0.15, 0.64, 0.18, dir === 1 ? pink : cyan, 2)
      if (Math.abs(q.k) > 0.006 && dir * q.k < 0 && s % 12 === 0) {
        part(s, dir * 9.3, 2.16, 1.9, 1.8, 0.24, ink)
        for (let i of [-1, 1])
          wire(at(s - 0.18, dir * 9.65, 2.16 + i * 0.62), at(s - 0.18, dir * 8.92, 2.16), 0.23, gold)
      }
      if (s > 555 && s < 3100 && s % 12 === 0) {
        const high = dir === 1 ? 34 : 6
        part(s, dir * 23, -40, 29, 79, 18, 0x30254e)
        for (let j = 0; j < 3; j++) {
          let height = 6 + rand() * high,
            offset = dir * ((dir === 1 ? 25 : 16) + rand() * 16)
          if (dir === 1) part(s + j * 3, offset, -6, 26, height + 14, 22, 0x594063, 3)
          const base = dir === 1 ? height * 0.42 : 0
          part(s + j * 3, offset, base + height * 0.14, 0.69, height * 0.44, 0.69, 0x37233c)
          for (let tier = 0; tier < 3; tier++) {
            const w = height * (0.52 - tier * 0.095)
            part(
              s + j * 3,
              offset,
              base + height * (0.37 + tier * 0.245),
              w,
              height * 0.53,
              w,
              [0x102136, 0x16374b, 0x255065][tier],
              1,
            )
          }
        }
      }
    }
    if (s > 1820 && s < 2110) {
      for (let side of [-1, 1]) {
        part(s, 9.8 * side, 4, 1.1, 9, 8, ink)
        part(s, 9.14 * side, 4, 0.19, 0.32, 6.8, cyan, 2)
      }
      part(s, 0, 8.5, 21, 1, 8, ink)
      part(s, 0, 7.88, 18, 0.15, 0.4, s % 24 ? 0xaa66ff : pink, 2)
    }
    if (s > 3210 && s < 3900) {
      part(s, 0, -0.6, 148, 1, 7, 0x37364c)
      for (const sign of [-1, 1]) {
        part(s, sign * 21, 0, 0.46, 0.2, 4, white, 2)
        part(s, sign * 42, 0.3, 0.56, 0.54, 0.62, cyan, 2)
      }
    }
  }
  // Suspension towers and split cable spans.
  for (let s of [76, 280]) {
    for (let sign of [-1, 1]) {
      part(s, sign * 10.9, 13, 3.2, 62, 4, 0xb93250)
      part(s - 2.09, sign * 10.9, 21, 0.4, 45, 0.22, gold, 2)
      part(s, sign * 10.9, 44, 3.25, 0.37, 4.1, pink, 2)
    }
    for (let h of [13, 34, 41]) part(s, 0, h, 21, 2, 3.7, 0xd4494d)
  }
  for (let side of [-1, 1])
    for (let s = -26; s < 382; s += 6) {
      const rise = (u) => 4 + 38 * Math.pow(Math.abs(((u + 230) % 204) - 102) / 102, 2)
      const top = (u) => at(u, side * 10.6, rise(u))
      wire(top(s), top(s + 6), 0.38, gold)
      wire(top(s), at(s, side * 10.6, 0), 0.098, 0xf68088)
    }
  for (let i = 0; i < 130; i++) {
    const a = rand() * Math.PI * 2,
      r = 750 + rand() * 200,
      h = 90 + rand() * 210
    item(1, r * Math.sin(a), -57, r * Math.cos(a), 200 + rand() * 320, h, 245, 0x332146)
  }
  for (let i = 0; i < 72; i++) {
    let x = -220 + rand() * 345,
      z = rand() * 322 - 145,
      h = rand() * 109 + 12
    item(0, x, h / 2 - 10, z, 21, h, 22, 0x393054)
    item(2, x, h - 10, z, 21.3, 0.85, 22.3, i % 2 ? pink : cyan)
    for (let n = 0; n < h / 5; n++)
      item(2, x - 10.6, n * 5 - 9, z, 0.21, 0.95, 18, i % 2 ? 0xffb067 : 0x849cff)
  }
  for (let s of [3370, 3490, 3610, 3730]) {
    part(s, 60, 6, 36, 14, 85, 0x40385d)
    part(s, 60, 13, 38, 1, 88, white)
    part(s, 41, 7, 1, 6, 81, 0x15152d)
    part(s, 40, 12, 1, 0.48, 83, gold, 2)
  }
  for (let s of [3300, 3428, 3568, 3698, 3830]) {
    const l = -37
    part(s, l, 3, 4, 4, 37, 0xe3e8fd, 3)
    part(s, l, 3, 38, 0.55, 5, 0xc9d4f8)
    part(s - 15, l, 5.4, 0.54, 7, 5.6, pink)
    part(s - 13, l, 4, 14, 0.54, 3, 0xe3e8fd)
    for (const side of [-1, 1]) {
      part(s + 2, l + side * 8, 1.98, 2.2, 2.2, 5, 0x5679bd, 3)
      part(s, l + side * 19, 3, 0.53, 0.8, 1.2, side === 1 ? pink : cyan, 2)
      for (let j = 0; j < 11; j++) part(s - 7 + j * 1.52, l + side * 1.95, 3.6, 0.15, 0.45, 0.8, 0x14274f, 2)
    }
  }
  part(3510, 62, 24, 9, 50, 9, 0x60668f)
  part(3510, 62, 49, 23, 6, 22, 0x272443)
  part(3510, 62, 52, 24, 0.7, 24, pink, 2)
  for (let s of [688, 712, 736, 1428, 1452, 1476, 1500, 1524, 1548, 1572, 1596, 1770, 2730, 2754]) {
    for (let side of [-1, 1]) {
      part(s, side * 9.9, 5, 1, 12, 1, 0xd72b35)
      part(s, side * 9.9, 5.2, 1.02, 0.4, 1.02, gold, 2)
    }
    part(s, 0, 9, 24, 0.72, 1, 0xde3137)
    part(s, 0, 11, 27, 1.3, 1.8, ink)
    part(s, 0, 10.3, 27, 0.18, 1.82, gold, 2)
  }
  for (let [s, label] of [
    [0, 'SUMMIT   /   FINISH'],
    [114, '01    /    PACIFIC BRIDGE'],
    [810, '02    /    KIRI PASS'],
    [3150, '03    /    RUNWAY  09'],
    ...traps.map((s) => [s, '⚡   160 KM/H    /    +125 CR']),
  ]) {
    const q = roadPoint(s)
    for (let sign of [-1, 1]) part(s, sign * 9.6, 4, 0.7, 9, 0.8, ink)
    part(s, 0, 8, 20, 2.6, 0.7, ink)
    const tex = texture(1024, 128, (c, w, h) => {
      c.fillStyle = '#111325'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d1ff38'
      c.fillRect(0, 121, w, 7)
      c.font = 'italic bold 74px sans-serif'
      c.textAlign = 'center'
      c.fillText(label, 512, 91, 967)
    })
    const sign = add(scene, new T.PlaneGeometry(19.8, 2.46), basic(0xffffff, tex), q.x, q.y + 8, q.z)
    sign.rotation.y = -q.a
    sign.translateZ(0.68)
  }
  batches.forEach((b, i) => {
    const mesh = new T.InstancedMesh(
      geo[i],
      i === 2 ? basic(0xffffff) : new T.MeshLambertMaterial(),
      b.length,
    )
    b.forEach(([matrix, c], idx) => {
      mesh.setMatrixAt(idx, matrix)
      mesh.setColorAt(idx, new T.Color(c))
    })
    scene.add(mesh)
  })
  return {
    scene,
    update(cam, t, night) {
      sky.position.copy(cam.position)
      sky.material.uniforms.time.value = t
      sky.material.uniforms.night.value = night
      scene.fog.color.set(0xbe658d).lerp(new T.Color(0x36306e), night)
    },
  }
}
