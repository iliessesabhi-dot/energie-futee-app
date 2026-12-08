// Bas de porte : vidéo de pose 3D, sans texte. Pure fonction du temps (window.seek(t)).
import * as M from './lib/motion.js'
import * as G from './lib/gl.js'
const { THREE } = G
const { W, H, E, prog, lerp, clamp, springU, SPRING, wobble, font, fill, rrect, kf } = M
const C = { navy: '#123C5A', orange: '#E2621B', cream: '#F6F1EA', good: '#2F9A5A' }

const HITS = [
  [0, 'air sous la porte', 'swell', { len: 0.6 }],
  [4, 'étape 1 : mesurer', 'pop', { pitch: 'A5' }],
  [4.4, 'mètre', 'whoosh', { len: 0.3, from: 800, to: 3000 }],
  [7.2, 'coupe', 'click'],
  [8, 'étape 2 : nettoyer', 'pop', { pitch: 'B5' }],
  [12.2, 'propre', 'bell', { pitch: 'A6' }],
  [13, 'étape 3 : coller', 'pop', { pitch: 'D6' }],
  [15.8, 'collé', 'thud'],
  [19.5, 'coche', 'bell', { pitch: 'D6' }],
  [22, 'logo', 'impact'],
]

const DW = 1.8,
  DH = 3.6,
  GAP = 0.13,
  DZ = 0.06 // porte
const STRIP_Z = 0.95,
  STRIP_Y = 0.02,
  EXTRA = 0.45,
  HS = 0.2

function planks() {
  const tex = G.canvasTexture(1024, 1024)
  tex.draw((c, w, h) => {
    for (let i = 0; i < 8; i++) {
      const y = (i * h) / 8,
        base = [196, 140, 92]
      const k = 0.88 + M.hash01(i, 5) * 0.2
      c.fillStyle = `rgb(${(base[0] * k) | 0},${(base[1] * k) | 0},${(base[2] * k) | 0})`
      c.fillRect(0, y, w, h / 8)
      c.strokeStyle = 'rgba(90,55,30,.35)'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(w, y)
      c.stroke()
      const jx = M.hash01(i, 9) * w
      c.beginPath()
      c.moveTo(jx, y)
      c.lineTo(jx, y + h / 8)
      c.stroke()
      c.strokeStyle = 'rgba(120,75,40,.18)'
      c.lineWidth = 1.5
      for (let g = 0; g < 6; g++) {
        const gy = y + 8 + g * 18
        c.beginPath()
        c.moveTo(0, gy)
        c.bezierCurveTo(w * 0.3, gy + 6, w * 0.6, gy - 6, w, gy + 3)
        c.stroke()
      }
    }
  })
  tex.texture = tex
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  return tex
}

function doorSet() {
  const scene = new THREE.Scene()
  scene.environment = G.ENV
  const cam = G.camera(34)
  G.keyLights(scene, { key: 2.2, rim: 1.4, fill: 0.55, keyPos: [-3, 5, 5], rimPos: [4, 3, -2] })
  const sun = new THREE.DirectionalLight(0xffffff, 1.0)
  sun.position.set(-2, 6, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
  scene.add(sun)
  const warm = new THREE.PointLight(0xffb070, 0, 7)
  warm.position.set(1.2, 1.2, 2.2)
  scene.add(warm)

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9c4a2, roughness: 0.9 })
  const white = new THREE.MeshPhysicalMaterial({ color: 0xfaf9f6, roughness: 0.3, clearcoat: 0.4 })
  const doorMat = new THREE.MeshPhysicalMaterial({ color: 0xe9a568, roughness: 0.45, clearcoat: 0.3 })
  const doorDark = new THREE.MeshPhysicalMaterial({ color: 0xd38c4f, roughness: 0.5 })
  const floorMat = new THREE.MeshStandardMaterial({ map: planks(), roughness: 0.6 })
  const foam = new THREE.MeshStandardMaterial({ color: 0x5f6b76, roughness: 0.95 })
  const filmMat = new THREE.MeshStandardMaterial({ color: 0xf08a3c, roughness: 0.5, side: THREE.DoubleSide })
  const dustMat = new THREE.MeshStandardMaterial({ color: 0x6e5236, roughness: 1 })
  const airMat = new THREE.MeshBasicMaterial({ color: 0x5fb4ee, transparent: true, opacity: 0.8 })
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe9eef2, metalness: 1, roughness: 0.1 })

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, 0, 2)
  floor.receiveShadow = true
  scene.add(floor)
  // mur + plinthe, ouverture de porte
  const ww = 10,
    wh = 6
  ;[
    [-(ww / 2 + DW / 2 + 0.1) / 2, ww / 2 - DW / 2 - 0.1],
    [(ww / 2 + DW / 2 + 0.1) / 2, ww / 2 - DW / 2 - 0.1],
  ].forEach(([x, w]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, wh, 0.2), wallMat)
    m.position.set(x, wh / 2, -0.1)
    scene.add(m)
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, 0.04), white)
    b.position.set(x, 0.08, 0.02)
    scene.add(b)
  })
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(DW + 0.2, wh - DH - 0.05, 0.2), wallMat)
  lintel.position.set(0, DH + 0.05 + (wh - DH - 0.05) / 2, -0.1)
  scene.add(lintel)
  // couloir froid derrière
  const behind = new THREE.Mesh(new THREE.PlaneGeometry(3, 1), new THREE.MeshBasicMaterial({ color: 0x9fcff5 }))
  behind.position.set(0, 0.3, -0.5)
  scene.add(behind)
  // chambranle
  ;[
    [-DW / 2 - 0.06, DH / 2, 0.1, DH + 0.1],
    [DW / 2 + 0.06, DH / 2, 0.1, DH + 0.1],
    [0, DH + 0.06, DW + 0.22, 0.1],
  ].forEach(([x, y, w, h]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), white)
    m.position.set(x, y, 0.02)
    scene.add(m)
  })
  // porte
  const door = new THREE.Mesh(new THREE.BoxGeometry(DW, DH - GAP, 0.08), doorMat)
  door.position.set(0, GAP + (DH - GAP) / 2, DZ - 0.04)
  door.castShadow = true
  scene.add(door)
  ;[
    [0, 0.95, DW - 0.5, 1.2],
    [0, 2.6, DW - 0.5, 1.4],
  ].forEach(([x, y, w, h]) => {
    const fr = new THREE.Group()
    scene.add(fr)
    ;[
      [0, h / 2, w, 0.06],
      [0, -h / 2, w, 0.06],
      [-w / 2, 0, 0.06, h],
      [w / 2, 0, 0.06, h],
    ].forEach(([a, b, c2, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(c2, d, 0.04), doorDark)
      m.position.set(a, b, 0)
      fr.add(m)
    })
    fr.position.set(x, y, DZ + 0.01)
  })
  const knob = new THREE.Group()
  knob.position.set(DW / 2 - 0.18, 1.6, DZ + 0.03)
  scene.add(knob)
  knob.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 32).rotateX(Math.PI / 2), chrome))
  const lv = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.24, 6, 16), chrome)
  lv.rotation.z = Math.PI / 2
  lv.position.set(-0.13, 0, 0.05)
  knob.add(lv)

  // poussière sur le bas de porte
  const DN = 40,
    dust = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dustMat, DN)
  scene.add(dust)
  // air froid sous la porte
  const AN = 34,
    air = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1, 1, 4, 8), airMat, AN)
  scene.add(air)

  // mètre ruban
  const tape = new THREE.Group()
  scene.add(tape)
  const caseM = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.26, 0.1),
    new THREE.MeshPhysicalMaterial({ color: 0xe2621b, roughness: 0.35, clearcoat: 0.6 }),
  )
  tape.add(caseM)
  const caseDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.02, 32).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x123c5a }),
  )
  caseDot.position.z = 0.06
  tape.add(caseDot)
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.06, 0.005),
    new THREE.MeshStandardMaterial({ color: 0xf6cf45, roughness: 0.4 }),
  )
  scene.add(blade)
  const tick = G.canvasTexture(1024, 32)
  tick.draw((c, w, h) => {
    c.fillStyle = '#f6cf45'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#222'
    for (let i = 0; i < 100; i++) {
      const x = (i * w) / 100
      c.fillRect(x, 0, 2, i % 10 ? 10 : 20)
    }
  })
  blade.material.map = tick

  // bande de mousse (sur le sol, puis collée) + film orange
  const strip = new THREE.Group()
  scene.add(strip)
  const body = new THREE.Mesh(new THREE.BoxGeometry(DW, HS, 0.05), foam)
  body.castShadow = true
  strip.add(body)
  const off = new THREE.Mesh(new THREE.BoxGeometry(EXTRA, HS, 0.05), foam)
  scene.add(off)
  const FN = 40,
    filmSeg = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), filmMat, FN)
  strip.add(filmSeg)
  const curlGeo = new THREE.PlaneGeometry(1, 1, 24, 1),
    curl = new THREE.Mesh(curlGeo, filmMat)
  scene.add(curl)
  const offFilm = new THREE.Mesh(new THREE.BoxGeometry(EXTRA, HS, 0.004), filmMat)
  offFilm.position.z = 0.027
  off.add(offFilm)
  // ciseaux
  const sc = new THREE.Group()
  scene.add(sc)
  const mkHalf = (s) => {
    const g = new THREE.Group()
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.035, 0.012), chrome)
    b.position.x = -0.25
    g.add(b)
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(0.07, 0.022, 12, 32),
      new THREE.MeshPhysicalMaterial({ color: s > 0 ? 0xe2621b : 0xc2520f, roughness: 0.3, clearcoat: 0.6 }),
    )
    r.position.set(0.12, 0.07 * s, 0)
    g.add(r)
    sc.add(g)
    return g
  }
  const sA = mkHalf(1),
    sB = mkHalf(-1)
  // flacon + chiffon
  const bottle = new THREE.Group()
  scene.add(bottle)
  const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.42, 32), white)
  bottle.add(bBody)
  const bCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: 0x123c5a }),
  )
  bCap.position.y = 0.26
  bottle.add(bCap)
  const bLab = new THREE.Mesh(
    new THREE.CylinderGeometry(0.113, 0.123, 0.16, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x5aa9d6 }),
  )
  bottle.add(bLab)
  const drop = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x8cc8f0, transparent: true, opacity: 0.85, clearcoat: 1 }),
  )
  scene.add(drop)
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.2, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x2f8c9a, roughness: 0.95 }),
  )
  scene.add(cloth)

  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    s3 = new THREE.Vector3(),
    Y = new THREE.Vector3(0, 1, 0)
  const hide = new THREE.Matrix4().makeScale(0, 0, 0)
  const R = (i, k) => M.hash01(i, k)

  return {
    scene,
    camera: cam,
    update(t, u) {
      const c = kf(
        u,
        [
          [0, [2.2, 2.0, 5.4, 0, 1.0, 0]],
          [3.4, [1.8, 1.3, 4.6, 0, 0.6, 0.3]],
          [4.4, [0.9, 0.75, 2.9, 0.1, 0.2, 0.3]],
          [6.2, [1.3, 0.8, 2.8, 0.4, 0.15, 0.5]],
          [7.0, [1.6, 0.8, 2.6, 0.85, 0.05, STRIP_Z]],
          [8.2, [1.4, 0.8, 2.8, 0.6, 0.05, STRIP_Z - 0.2]],
          [9, [0.8, 0.7, 2.6, 0, 0.25, 0.1]],
          [12.6, [1.2, 0.7, 2.6, 0.1, 0.25, 0.1]],
          [13.4, [1.4, 0.9, 3.0, 0.1, 0.1, 0.6]],
          [16.2, [1.0, 0.7, 2.8, 0, 0.1, 0.2]],
          [19, [2.0, 1.8, 5.0, 0, 0.8, 0]],
          [25.6, [2.3, 2.0, 5.5, 0, 0.9, 0]],
        ],
        E.inOutCubic,
      )
      G.lookFrom(cam, c.slice(0, 3), c.slice(3, 6))
      warm.intensity = 5 * E.inOutCubic(prog(u, 16.4, 18))

      // air froid
      const airOn = 1 - prog(u, 15.8, 16.6)
      for (let i = 0; i < AN; i++) {
        if (airOn <= 0) {
          air.setMatrixAt(i, hide)
          continue
        }
        const ph = (t * (0.3 + R(i, 7) * 0.25) + R(i, 8)) % 1,
          x0 = (R(i, 9) - 0.5) * DW * 0.9
        const x = x0 * (1 + ph * 0.3),
          z = DZ + ph * 1.3,
          y = 0.04 + Math.sin(ph * 6 + i) * 0.03 + ph * 0.05
        const fade = Math.sin(Math.PI * ph) * airOn
        q.setFromUnitVectors(Y, new THREE.Vector3(x0 * 0.3, 0, 1).normalize())
        m4.compose(v.set(x, y, z), q, s3.set(0.009 * fade, 0.05 + 0.04 * fade, 0.009 * fade))
        air.setMatrixAt(i, m4)
      }
      air.instanceMatrix.needsUpdate = true

      // mètre (u 4.2-6.8)
      tape.visible = blade.visible = u > 4 && u < 7
      const ext = E.inOutCubic(prog(u, 4.5, 5.6)) - E.inCubic(prog(u, 6.3, 6.8))
      const tin = E.outBack(prog(u, 4.0, 4.4)) - E.inCubic(prog(u, 6.7, 7))
      tape.position.set(-DW / 2 - 0.16, 0.2 + (1 - tin) * -0.4, DZ + 0.08)
      blade.scale.set(Math.max(ext * DW, 0.001), 1, 1)
      blade.position.set(-DW / 2 + (ext * DW) / 2, 0.2, DZ + 0.05)

      // bande : sur le sol (u 5.8), coupe (7.2), film retiré (13.2-14.6), montée et collage (14.6-15.8)
      const show = E.outBack(prog(u, 5.6, 6.1))
      const up = E.inOutCubic(prog(u, 14.6, 15.8))
      strip.visible = u > 5.6
      const sx = -DW / 2 - 0.05 * 0
      strip.position.set(lerp(0, 0, up), lerp(STRIP_Y + 0.025, HS / 2 + 0.004, up), lerp(STRIP_Z, DZ + 0.03, up))
      strip.rotation.x = lerp(-Math.PI / 2, 0, up)
      strip.scale.setScalar(show || 0.001)
      const press = u > 15.8 ? 1 - 0.25 * Math.abs(wobble((u - 15.8) * 0.625, 2, 4)) : 1
      body.scale.z = press
      // chute coupée
      const fall = E.outCubic(prog(u, 7.4, 8.2))
      off.visible = u > 5.6 && u < 8.4
      off.scale.setScalar(show || 0.001)
      off.position.set(DW / 2 + EXTRA / 2 + fall * 0.4, STRIP_Y + 0.025, STRIP_Z + fall * 0.3)
      off.rotation.set(-Math.PI / 2, 0, fall * 0.5)
      // film en segments + boucle qui se décolle
      const peel = prog(u, 13.2, 14.6)
      for (let i = 0; i < FN; i++) {
        const s = (i + 0.5) / FN
        if (s < peel) {
          filmSeg.setMatrixAt(i, hide)
          continue
        }
        m4.compose(v.set(-DW / 2 + s * DW, 0, 0.027), q.identity(), s3.set((DW / FN) * 1.02, HS, 0.004))
        filmSeg.setMatrixAt(i, m4)
      }
      filmSeg.instanceMatrix.needsUpdate = true
      curl.visible = peel > 0 && peel < 1
      const hx = -DW / 2 + peel * DW,
        cp = curlGeo.attributes.position
      for (let i = 0; i < cp.count; i++) {
        const a = (i % 25) / 24,
          side = i < 25 ? HS / 2 : -HS / 2
        const ang = a * Math.PI * 1.1,
          r = 0.12
        const P = new THREE.Vector3(hx - Math.sin(ang) * r - a * 0.35 * peel, side, 0.03 + (1 - Math.cos(ang)) * r)
        P.applyEuler(strip.rotation).add(strip.position)
        cp.setXYZ(i, P.x, P.y, P.z)
      }
      cp.needsUpdate = true
      curlGeo.computeVertexNormals()

      // ciseaux (u 6.6-7.8)
      sc.visible = u > 6.5 && u < 8
      const sin = E.outCubic(prog(u, 6.5, 7.0)) - E.inCubic(prog(u, 7.6, 8))
      sc.position.set(DW / 2 + 0.25 + (1 - sin) * 0.6, STRIP_Y + 0.12, STRIP_Z)
      sc.rotation.set(0, Math.PI / 2, (Math.PI / 2) * 0.9)
      const cut = u > 6.9 && u < 7.4 ? Math.abs(Math.cos((u - 6.9) * Math.PI * 2)) : 1
      sA.rotation.z = 0.28 * cut
      sB.rotation.z = -0.28 * cut

      // flacon, goutte, chiffon (u 8-12.2)
      bottle.visible = u > 8 && u < 10
      const bin = E.outBack(prog(u, 8, 8.4)) - E.inCubic(prog(u, 9.4, 9.9)),
        tilt = E.inOutCubic(prog(u, 8.4, 8.8)) - E.inOutCubic(prog(u, 9, 9.3))
      bottle.position.set(0.9, 0.45 + (1 - bin) * -0.8, 0.9)
      bottle.rotation.z = tilt * 1.9
      drop.visible = u > 8.8 && u < 9.3
      const dp = prog(u, 8.8, 9.2)
      drop.position.set(0.9 - 0.32, lerp(0.42, 0.18, dp * dp), 0.9)
      cloth.visible = u > 8.4 && u < 12.6
      const wipeP = prog(u, 9.3, 12)
      const cx =
        u < 9.3
          ? lerp(1.6, 0.55, E.outCubic(prog(u, 8.4, 8.8)))
          : u < 12
            ? -0.7 * Math.cos(wipeP * Math.PI * 3) * 1.0 + 0
            : lerp(0.7, 2, E.inCubic(prog(u, 12, 12.6)))
      const cy = u < 9.3 ? 0.18 : 0.24,
        cz = u < 9.3 ? 0.9 : DZ + 0.04
      cloth.position.set(u < 9.3 ? cx : cx, cy, u < 9.3 ? lerp(0.9, 0.9, 1) : cz)
      if (u >= 9.1 && u < 9.3) cloth.position.z = lerp(0.9, DZ + 0.04, prog(u, 9.1, 9.3))
      for (let i = 0; i < DN; i++) {
        const x = (R(i, 30) - 0.5) * DW * 0.9,
          y = GAP + 0.04 + R(i, 31) * 0.18
        const gone = u > 12 || (u > 9.3 && wipeP * 3 > 0.5 + (x / DW) * 1)
        if (gone) {
          dust.setMatrixAt(i, hide)
          continue
        }
        m4.compose(v.set(x, y, DZ + 0.005), q.identity(), s3.set(0.014, 0.014, 0.006))
        dust.setMatrixAt(i, m4)
      }
      dust.instanceMatrix.needsUpdate = true
    },
  }
}

function background(ctx) {
  const g = ctx.createRadialGradient(W * 0.42, H * 0.3, 60, W * 0.5, H * 0.5, W * 0.78)
  g.addColorStop(0, '#FBF6EE')
  g.addColorStop(0.6, '#EFE5D5')
  g.addColorStop(1, '#D9C9B0')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
}
function screenOf(cam, p) {
  const v = p.clone().project(cam)
  return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]
}
function arcArrow(ctx, cx, cy, rx, ry, dir, k, u) {
  if (k <= 0) return
  ctx.save()
  ctx.globalAlpha = k
  ctx.strokeStyle = C.orange
  ctx.fillStyle = C.orange
  ctx.lineWidth = 12
  ctx.lineCap = 'round'
  const a0 = dir > 0 ? Math.PI * 0.15 : Math.PI * 0.85,
    sweep = dir * Math.PI * 0.7 * E.outCubic(k)
  const phase = Math.sin(u * Math.PI) * 0.06 * dir
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, a0 + phase, a0 + phase + sweep, dir < 0)
  ctx.stroke()
  const ae = a0 + phase + sweep,
    ex = cx + rx * Math.cos(ae),
    ey = cy + ry * Math.sin(ae)
  const tx = -rx * Math.sin(ae) * dir,
    ty = ry * Math.cos(ae) * dir,
    L = Math.hypot(tx, ty)
  const ux = tx / L,
    uy = ty / L
  ctx.beginPath()
  ctx.moveTo(ex + ux * 26, ey + uy * 26)
  ctx.lineTo(ex - uy * 18, ey + ux * 18)
  ctx.lineTo(ex + uy * 18, ey - ux * 18)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}
function chip(ctx, u, step, done, k) {
  if (k <= 0) return
  const x = 64,
    y = 64,
    s = springU(u, Math.floor(u), SPRING.snappy)
  ctx.save()
  ctx.globalAlpha = k
  ctx.shadowColor = 'rgba(40,25,10,.22)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 8
  rrect(ctx, x, y, 236, 92, 46)
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.beginPath()
  ctx.arc(x + 46, y + 46, 34, 0, Math.PI * 2)
  ctx.fillStyle = done ? C.good : C.orange
  ctx.fill()
  if (done) {
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 8
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x + 31, y + 47)
    ctx.lineTo(x + 42, y + 58)
    ctx.lineTo(x + 62, y + 35)
    ctx.stroke()
  } else {
    ctx.fillStyle = '#fff'
    ctx.font = font(46, 600, 'Display')
    ctx.textAlign = 'center'
    ctx.fillText(String(step), x + 46, y + 62)
  }
  for (let i = 0; i < 3; i++) {
    rrect(ctx, x + 98 + i * 44, y + 38, 34, 16, 8)
    ctx.fillStyle = done || i < step - 1 ? C.good : i === step - 1 ? C.orange : '#E4DDD2'
    ctx.fill()
  }
  ctx.restore()
}
function check(ctx, u) {
  const k = springU(u, 19.5, SPRING.bouncy)
  if (k <= 0) return
  ctx.save()
  ctx.translate(W - 150, 150)
  ctx.scale(k, k)
  ctx.shadowColor = 'rgba(40,25,10,.25)'
  ctx.shadowBlur = 30
  ctx.shadowOffsetY = 10
  ctx.beginPath()
  ctx.arc(0, 0, 78, 0, Math.PI * 2)
  ctx.fillStyle = C.good
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 16
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(-34, 2)
  ctx.lineTo(-10, 26)
  ctx.lineTo(36, -24)
  ctx.stroke()
  ctx.restore()
}
function endCard(ctx, u, IMG) {
  if (u < 21.6) return
  const p = E.outQuint(prog(u, 21.6, 22.4))
  // un rond crème qui s'ouvre depuis la coche et couvre l'image
  ctx.save()
  ctx.beginPath()
  ctx.arc(W - 150, 150, p * W * 1.6, 0, Math.PI * 2)
  ctx.fillStyle = C.cream
  ctx.fill()
  ctx.restore()
  const k = springU(u, 21.7, SPRING.bouncy)
  if (k <= 0) return
  const s = 0.6 + 0.4 * k,
    img = IMG.logo,
    w = 420,
    h = (w * img.height) / img.width
  ctx.save()
  ctx.translate(W / 2, H / 2)
  ctx.scale(s, s)
  ctx.globalAlpha = clamp(k)
  ctx.shadowColor = 'rgba(40,25,10,.18)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 14
  ctx.beginPath()
  ctx.arc(0, 0, 330, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.drawImage(img, -w / 2, -h / 2 - 6, w, h)
  ctx.restore()
}

function sparkles(ctx, pts, u, u0) {
  pts.forEach(([x, y], i) => {
    const p = prog(u, u0 + i * 0.12, u0 + 0.9 + i * 0.12)
    if (p <= 0 || p >= 1) return
    const s = Math.sin(p * Math.PI) * 26
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(p * 1.5)
    ctx.fillStyle = '#fff'
    ctx.shadowColor = 'rgba(255,200,120,.8)'
    ctx.shadowBlur = 16
    ctx.beginPath()
    ctx.moveTo(0, -s)
    ctx.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0)
    ctx.quadraticCurveTo(s * 0.12, s * 0.12, 0, s)
    ctx.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0)
    ctx.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s)
    ctx.fill()
    ctx.restore()
  })
}
function stopwatch(ctx, x, y, p, op) {
  if (op <= 0) return
  const r = 52,
    k = E.outBack(clamp(op))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(k, k)
  ctx.globalAlpha = clamp(op)
  ctx.shadowColor = 'rgba(40,25,10,.25)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 8
  ctx.fillStyle = C.navy
  rrect(ctx, -12, -r - 34, 24, 20, 5)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, 0, r + 16, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.lineWidth = 14
  ctx.strokeStyle = '#ECE5DA'
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = C.orange
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = C.navy
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(Math.sin(p * Math.PI * 2) * 32, -Math.cos(p * Math.PI * 2) * 32)
  ctx.stroke()
  ctx.restore()
}

let SET = null
M.film({
  fonts: [font(46, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  hits: HITS,
  samples: 6,
  async init() {
    await G.initGL({ exposure: 0.85 })
    SET = doorSet()
  },
  draw(ctx, u, t, IMG) {
    background(ctx)
    G.renderSet(ctx, SET, t, u)
    // trait de coupe orange au bout de la porte
    if (u > 6.0 && u < 7.3) {
      const [ax, ay] = screenOf(SET.camera, new THREE.Vector3(DW / 2, 0.06, STRIP_Z - 0.12)),
        [bx, by] = screenOf(SET.camera, new THREE.Vector3(DW / 2, 0.06, STRIP_Z + 0.12))
      ctx.save()
      ctx.globalAlpha = Math.min(prog(u, 6, 6.3), 1 - prog(u, 7.1, 7.3))
      ctx.strokeStyle = C.orange
      ctx.lineWidth = 7
      ctx.setLineDash([14, 10])
      ctx.beginPath()
      ctx.moveTo(ax, ay)
      ctx.lineTo(bx, by)
      ctx.stroke()
      ctx.restore()
    }
    if (u > 12 && u < 13.5)
      sparkles(
        ctx,
        [-0.6, -0.2, 0.2, 0.6].map((x) => screenOf(SET.camera, new THREE.Vector3(x, 0.25, DZ))),
        u,
        12.1,
      )
    stopwatch(ctx, W - 160, 300, prog(u, 12.2, 12.9), Math.min(prog(u, 12.1, 12.3), 1 - prog(u, 12.9, 13.1)))
    stopwatch(ctx, W - 160, 300, prog(u, 16, 18.6), Math.min(prog(u, 15.9, 16.2), 1 - prog(u, 18.6, 18.9)))
    const step = u < 8 ? 1 : u < 13 ? 2 : 3
    chip(ctx, u, step, u >= 19.5, prog(u, 3.7, 4.2))
    check(ctx, u)
    endCard(ctx, u, IMG)
  },
})
