import { neighborhoods } from './districts.js'
import { bridge, deckMesh } from './skyline.js'
import * as T from 'three'
import { add, texture, facade, ad, basic, rnd, pi, palette, glow, gradient } from './art.js'
import { B, L } from './drive.js'
export function city(scene) {
  const clusters = []
  const batches = new Map(),
    obj = new T.Object3D(),
    cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry()
  const faces = Array.from({ length: 8 }, (_, i) => facade(i)),
    ads = Array.from({ length: 12 }, (_, i) => ad(i)),
    vertical = ads.map((_, i) => ad(i, true))
  function part(x, y, z, w, h, d, color, map = null, rot = 0, tilt = 0) {
    let k = (map?.uuid || '') + (d ? 'box' : 'wall')
    if (!batches.has(k)) batches.set(k, { geo: d ? cube : plane, mat: basic(0xffffff, map), items: [] })
    if (map?.userData.cutout) batches.get(k).mat.alphaTest = 0.5
    obj.position.set(x, y, z)
    obj.rotation.set(tilt, rot, 0)
    obj.scale.set(w, h, d || 1)
    obj.updateMatrix()
    batches.get(k).items.push([obj.matrix.clone(), new T.Color(color)])
  }
  let halos = []
  function light(x, y, z, w, h, color) {
    halos.push([x, y, z, w, h, color])
  }
  function finish() {
    for (let { geo, mat, items } of batches.values()) {
      if (geo === cube) mat.side = T.FrontSide
      const mesh = new T.InstancedMesh(geo, mat, items.length)
      mesh.frustumCulled = false
      for (let item of items) {
        let e = item[0].elements
        item.push(
          e[12],
          e[14],
          Math.max(Math.abs(e[0]), Math.abs(e[2]), Math.abs(e[8]), Math.abs(e[10])) * 0.72,
        )
      }
      const cells = new Map()
      for (let item of items) {
        const key = item[4] > 60 ? 'all' : Math.floor(item[2] / 120) + ':' + Math.floor(item[3] / 120)
        if (!cells.has(key))
          cells.set(key, {
            u: Math.floor(item[2] / 120) * 120 + 60,
            v: Math.floor(item[3] / 120) * 120 + 60,
            always: key === 'all',
            items: [],
          })
        cells.get(key).items.push(item)
      }
      clusters.push([mesh, Array.from(cells.values())])
      scene.add(mesh)
    }
    const m = basic(0xffffff, glow)
    Object.assign(m, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.48 })
    m.onBeforeCompile = (s) =>
      (s.vertexShader = s.vertexShader.replace(
        '#include <project_vertex>',
        `
 vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
 mvPosition.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
 gl_Position=projectionMatrix*mvPosition;`,
      ))
    const lights = new T.InstancedMesh(plane, m, halos.length)
    halos.forEach(([x, y, z, w, h, color], i) => {
      obj.position.set(x, y, z)
      obj.rotation.y = 0
      obj.scale.set(w, h, 1)
      obj.updateMatrix()
      lights.setMatrixAt(i, obj.matrix)
      lights.setColorAt(i, new T.Color(color))
    })
    scene.add(lights)
  }
  const shops = Array.from({ length: 4 }, (_, type) =>
    texture(512, 128, (c, w, h) => {
      c.fillStyle = gradient(
        c,
        h,
        [
          ['#e0fdff', '#548bb9', '#20336a', '#311742'],
          ['#ffaa44', '#ff6543', '#c33866', '#361737'],
          ['#f9f7fe', '#839aba', '#34346c', '#292846'],
          ['#95faff', '#13aace', '#195d91', '#121b43'],
        ][type],
      )
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 22; i++) {
        const x = (i * 77.72) % 512,
          y = 47 + ((i * 47) % 55)
        c.fillStyle = ['#10133398', '#121731db', '#fffadb90', '#131934a8'][i % 4]
        c.fillRect(x, y, 18 + (i % 6), 128 - y)
        if (type === 1) {
          c.fillStyle = '#ffc273'
          c.beginPath()
          c.arc(x, 32, 7, 0, pi * 2)
          c.fill()
        }
      }
      for (let i = 0; i < 8; i++) {
        c.fillStyle = '#ecffff'
        c.fillRect(9 + i * 64, 9, 47, 3)
      }
      c.fillStyle = '#090d21aa'
      c.fillRect(0, 105, w, 23)
      if (type === 2) {
        c.fillStyle = '#0b1226'
        for (let x = 0; x < 512; x += 96) c.fillRect(x, 27, 84, 101)
      }
      if (type === 3) {
        for (let y = 28; y < h; y += 5) {
          c.fillStyle = '#0b122688'
          c.fillRect(0, y, w, 3)
        }
      }
      for (let x = 0; x < w; x += 48) {
        c.fillStyle = '#090d21'
        c.fillRect(x, 0, 6, h)
        c.fillRect(x, 25, 48, 6)
      }
    }),
  )
  const dark = 0x090d21,
    steel = 0x222947
  const outer = neighborhoods(scene, part, light, faces, ads)
  for (let i = -6; i < 6; i++)
    for (let j = -6; j < 6; j++) {
      const x = (i + 0.5) * B,
        z = (j + 0.5) * B
      if (outer.block(x, z)) continue
      part(x, 0.095, z, B - 20, 0.19, B - 20, 0x2e3251)
      for (let u = -1; u <= 1; u++)
        for (let v = -1; v <= 1; v++) {
          const a = x + u * 31,
            b = z + v * 31,
            w = 29.7,
            h = 18 + Math.pow(rnd(), 2) * 92 + (u || v ? 0 : 60),
            id = (Math.floor(12 * rnd()) + Math.abs(i + 7 * j) + 6) % 12,
            col = palette[id % 6]
          part(a, h / 2, b, w, h, w, 0xffffff, faces[Math.floor(8 * rnd())])
          part(a, h - 0.3, b, w + 0.3, 0.5, w + 0.3, col)
          part(a, h + 2, b, 21, 4, 20, steel)
          if (h > 54) {
            part(a, h + 8, b, 0.32, 15, 0.32, steel)
            part(a, h + 15.6, b, 0.5, 0.7, 0.5, 0xff3355)
            light(a, h + 15.6, b, 5, 5, 0xff0044)
          }
          if (!(u || v)) continue
          for (let [dx, dz] of [
            [u, 0],
            [0, v],
          ]) {
            if (!dx && !dz) continue
            function wall(l, y, dist, width, height, depth, tint, map) {
              part(
                a + dz * l + dx * dist,
                y,
                b - dx * l + dz * dist,
                width,
                height,
                depth,
                tint,
                map,
                Math.atan2(dx, dz),
              )
            }
            wall(0, 3.9, 15, 30, 7.8, 0.7, dark)
            wall(0, 2.2, 15.39, 28.7, 3.65, 0, 0xffffff, shops[(id + Math.abs(i - j)) % 4])
            wall(0, 4.2, 15.63, 30, 0.23, 1.3, col)
            wall(0, 6, 15.4, 16, 3.35, 0, 0xffffff, ads[id])
            for (let k of [-12, 12]) wall(k, 6, 15.45, 7, 0.21, 0.1, col)
            if (id % 3 !== 0) {
              wall(-12, Math.min(19, h * 0.6), 15.7, 4, 16, 1.4, dark)
              wall(-12, Math.min(19, h * 0.6), 16.42, 3.86, 15.9, 0, 0xffffff, vertical[id])
              light(a - 12 * dz + 17 * dx, 15, b + 12 * dx + 17 * dz, 12, 26, col)
            }
            if (id % 2 === 0 || h < 40) {
              wall(2, 14, 15.32, 19, 8, 0.8, dark)
              wall(2, 14, 15.76, 18.6, 7.7, 0, 0xffffff, ads[(id + 3) % 12])
            } else {
              for (let k of [-8, 8]) wall(k, h * 0.5 + 4, 14.91, 0.32, h - 8, 0.2, col)
            }
            light(a + 17 * dx, 5, b + 17 * dz, 24, 9, col)
          }
        }
      for (let s of [-1, 1])
        for (let k of [-43, -15, 15, 43]) {
          for (let t = 0; t < 2; t++) {
            let a = x + (t ? k : s * 49),
              b = z + (t ? s * 49 : k)
            part(a, 4, b, 0.14, 8, 0.14, steel)
            part(a + (t ? 0 : s * 1.5), 8, b + (t ? s * 1.5 : 0), t ? 0.17 : 3, 0.16, t ? 3 : 0.17, steel)
            let lx = a + (t ? 0 : s * 2.6),
              lz = b + (t ? s * 2.6 : 0)
            part(lx, 7.86, lz, t ? 1.3 : 0.54, 0.16, t ? 0.54 : 1.3, 0xe4ffff)
            light(lx, 7.8, lz, 6, 5, 0x8beaff)
          }
        }
    }
  // Corner signal heads, protective bollards and vending kiosks.
  for (let x = -240; x <= 240; x += 120)
    for (let z = -240; z <= 240; z += 120) {
      for (let s of [-1, 1])
        for (let r of [-1, 1]) {
          let a = x + 10.63 * s,
            b = z + 10.63 * r
          part(a, 2.45, b, 0.13, 4.9, 0.13, steel)
          part(a, 4.6, b, 1.55, 0.67, 0.69, dark)
          for (let n = -1; n <= 1; n++)
            part(a + 0.47 * n, 4.6, b, 0.33, 0.32, 0.71, n === 1 ? 0x39ffd9 : 0x413452)
          light(a + 0.47, 4.6, b - r * 0.45, 3.8, 2.9, 0x20ffcb)
          for (let n = 1; n <= 3; n++) {
            part(a, 0.62, b + n * r * 2, 0.18, 0.95, 0.18, steel)
            part(a, 1, b + n * r * 2, 0.2, 0.11, 0.2, 0xffb438)
          }
          if (s === r) {
            part(a + 1.86 * s, 1.64, b + 9 * r, 1.6, 2.9, 2.55, dark)
            for (let n = 0; n < 6; n++)
              part(
                a + 1.04 * s,
                1.46 + n * 0.25,
                b + 9 * r,
                0.08,
                0.155,
                2.14,
                n % 3 === 0 ? 0x10fdff : 0xff45ad,
              )
          }
        }
    }
  bridge(part, light)
  // Elevated crossing and covered quay
  for (let s of [-1, 1]) {
    part(s * B, 10, 0, 17, 1.4, 720, steel)
    part(s * B, 9.24, 0, 16, 0.15, 720, dark)
    for (let side of [-1, 1]) {
      part(s * B + side * 8.45, 10.55, 0, 0.22, 0.34, 720, 0x53caff)
      part(s * B + side * 5, 9.14, 0, 0.18, 0.1, 720, 0xffaf5b)
      for (let k = -3; k < 3; k++)
        for (let n of [25, 60, 95]) part(s * B + side * 9, 4.6, k * B + n, 1.4, 9.2, 2.2, steel)
    }
  }
  for (let k = -2; k <= 1; k++) {
    let z = -B * 2,
      a = (k + 0.5) * B
    part(a, 7.9, z, B - 22, 1, 21, dark)
    for (let s of [-1, 1]) {
      part(a, 3.7, z + s * 10, B - 22, 7.4, 0.6, steel)
      part(a, 1, z + s * 9.62, B - 22, 0.25, 0.15, 0xff317e)
      for (let t = -46; t <= 46; t += 6) {
        part(a + t, 7.3, z + s * 4, 0.37, 0.12, 7, 0x85eeff)
        part(a + t, 4, z + s * 9.6, 0.25, 6.4, 0.2, 0x18dfff)
      }
    }
  }
  // Overhead gantries
  for (let a of [-2, 0, 2])
    for (let b = -3; b < 3; b++) {
      let z = b * B + 30
      for (let s of [-1, 1]) part(a * B + s * 9.8, 4.6, z, 0.25, 9.2, 0.25, steel)
      part(a * B, 9, z, 20, 0.47, 0.41, steel)
      part(a * B, 8, z, 13, 3, 0.45, 0x0b203e)
      part(a * B, 8, z + 0.24, 12.8, 2.9, 0, 0xffffff, ads[(b + 3 + a + 2) % 12])
      part(a * B, 6.5, z, 13, 0.1, 0.5, 0x41fdff)
    }
  for (let s of [-1, 1])
    for (let t = 0; t < 2; t++) {
      let a = t ? 0 : s * (L + 10),
        b = t ? s * (L + 10) : 0
      part(a, 1, b, t ? 2 * L + 22 : 1, 2, t ? 1 : 2 * L + 22, steel)
      part(a, 1.94, b, t ? 2 * L + 22 : 1.01, 0.12, t ? 1.01 : 2 * L + 22, 0xf74b83)
      for (let k = -12; k <= 12; k++) {
        let h = 30 + rnd() * 140
        if (t && Math.abs(k) <= 5) continue
        part(a * 1.14 + (t ? k * 34 : 0), h / 2, b * 1.14 + (t ? 0 : k * 34), 32, h, 32, 0xffffff, faces[3])
      }
    }
  finish()
  // Share one visibility list between the scene and its planar reflection.
  let lastX = Infinity,
    lastZ = Infinity,
    lastA = Infinity
  return function (c, quality) {
    outer.animate(performance.now() * 0.001, c.position)
    const f = new T.Vector3()
    c.getWorldDirection(f)
    let x = c.position.x,
      z = c.position.z,
      a = Math.atan2(f.x, -f.z) + quality * 10
    if (Math.abs(x - lastX) + Math.abs(z - lastZ) < 3 && Math.abs(a - lastA) < 0.08) return
    lastX = x
    lastZ = z
    lastA = a
    const cos = Math.cos(Math.atan(Math.tan((c.fov * pi) / 360) * c.aspect) + 0.21)
    for (let [mesh, cells] of clusters) {
      let n = 0
      for (let cell of cells) {
        if (!cell.always && (Math.abs(cell.u - x) > 360 || Math.abs(cell.v - z) > 360)) continue
        for (let [m, col, u, v, r] of cell.items) {
          let dx = u - x,
            dz = v - z,
            d = Math.sqrt(dx * dx + dz * dz)
          if (d - r > (quality ? 235 : 150) || dx * f.x + dz * f.z + 2 * r + 6 < d * cos) continue
          mesh.setMatrixAt(n, m)
          mesh.setColorAt(n++, col)
        }
      }
      mesh.count = n
      mesh.visible = n > 0
      if (n) {
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0, n * 16)
        mesh.instanceColor.clearUpdateRanges()
        mesh.instanceColor.addUpdateRange(0, n * 3)
      }
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
export function pavement(scene, renderer) {
  const rt = new T.WebGLRenderTarget(512, 256),
    mirror = new T.PerspectiveCamera()
  const grain = texture(512, 512, (c, w, h) => {
    const p = c.createImageData(w, h)
    for (let i = 0; i < p.data.length; i += 4) {
      p.data[i] = rnd() * 255
      p.data[i + 1] = rnd() * 255
      p.data[i + 2] = rnd() * 255
      p.data[i + 3] = 255
    }
    c.putImageData(p, 0, 0)
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.colorSpace = T.NoColorSpace
  const mat = new T.ShaderMaterial({
    uniforms: {
      image: { value: rt.texture },
      noiseMap: { value: grain },
      wet: { value: 1 },
      live: { value: 1 },
    },
    vertexShader: `varying vec3 p;varying vec4 proj;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;proj=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=proj;}`,
    fragmentShader: `uniform sampler2D image,noiseMap;uniform float wet,live;varying vec3 p;varying vec4 proj;
 float line(float x,float size){float aa=min(fwidth(x),.5);return 1.-smoothstep(size-aa*.5,size+aa*.5+.001,abs(x));}
 void main(){
 vec2 uv=proj.xy/proj.w*.5+.5;uv.x=1.-uv.x;
 vec2 q=abs(mod(p.xz+60.,120.)-60.);float s=min(q.x,q.y),d=max(q.x,q.y);
 if(abs(p.x)<230.&&abs(p.z)>370.&&s>10.&&abs(p.z)<710.)discard;
 vec2 n=texture2D(noiseMap,p.xz*vec2(.006,.054)).rg-.5;
 float grit=texture2D(noiseMap,p.xz*.17).r;
 float puddle=texture2D(noiseMap,p.xz*.0018).r;
 vec2 pos=clamp(uv+n*vec2(.013,.044)*(.45+puddle)+(grit-.5)*.018,.001,.999);
 vec3 refl=texture2D(image,pos).rgb*.46;
 for(int i=1;i<=3;i++){vec2 dy=vec2(0.,float(i)*.009);refl+=.09*(texture2D(image,pos+dy).rgb+texture2D(image,pos-dy).rgb);}
 vec3 c=vec3(.011,.016,.034)*(.7+grit);
 c+=live*refl*(.08+wet*(.23+.36*puddle))*(.58+.84*grit);
 float stripe=line(s-.16,.062)*step(13.,d);
 c+=stripe*vec3(.62,.30,.045);
 float w=line(s-9.42,.09)+line(s-4.75,.075)*step(13.,d)*step(4.6,mod(d,8.));
 w+=line(d-11.7,1.)*step(s,8.6)*step(.45,fract(s*.8));
 w+=line(d-13.6,.18)*step(s,9.);
 c+=vec3(.38,.46,.55)*w*(.35+grit*.65);
 c=mix(c,vec3(.057,.064,.17),smoothstep(45.,260.,proj.w));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
  let road = add(scene, new T.PlaneGeometry(2 * L + 20, 2 * L + 20), mat)
  road.rotation.x = -pi / 2
  const skyroad = deckMesh(scene, mat)
  const clip = [new T.Plane(new T.Vector3(0, 1, 0), -10.705)]
  return (cam, target, scale, wet, upper) => {
    let height = upper ? 10.715 : 0
    skyroad.visible = true
    mat.uniforms.wet.value = wet
    mat.uniforms.live.value = scale ? 1 : 0
    if (!scale) return
    rt.setSize(Math.floor(renderer.domElement.width * scale), Math.floor(renderer.domElement.height * scale))
    mirror.copy(cam, false)
    mirror.position.y = 2 * height - cam.position.y
    mirror.up.set(0, -1, 0)
    mirror.lookAt(target.x, 2 * height - target.y, target.z)
    road.visible = false
    skyroad.visible = false
    renderer.clippingPlanes = upper ? clip : []
    renderer.setRenderTarget(rt)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(null)
    renderer.clippingPlanes = []
    skyroad.visible = true
    road.visible = true
  }
}
