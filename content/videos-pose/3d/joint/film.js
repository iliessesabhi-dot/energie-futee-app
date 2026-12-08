// Joint de fenêtre : vidéo de pose 3D, sans texte. Pure fonction du temps (window.seek(t)).
import * as M from './lib/motion.js'
import * as G from './lib/gl.js'
const { THREE } = G
const { W, H, E, prog, lerp, clamp, springU, SPRING, wobble, font, fill, rrect, kf } = M
const C = { navy: '#123C5A', orange: '#E2621B', cream: '#F6F1EA', good: '#2F9A5A' }

const HITS = [
  [0, 'air froid', 'swell', { len: 0.6 }],
  [4, 'étape 1 : la fuite', 'pop', { pitch: 'A5' }],
  [8, 'étape 2 : fenêtre ouverte', 'whoosh', { len: 0.4 }],
  [9, 'éponge', 'tick'],
  [12.5, 'propre', 'bell', { pitch: 'A6' }],
  [13, 'étape 3 : joint', 'pop', { pitch: 'D6' }],
  [19, 'fenêtre fermée', 'thud'],
  [19.5, 'coche', 'bell', { pitch: 'D6' }],
  [22, 'logo', 'impact'],
]

// rectangle de la feuillure (où se colle le joint), parcouru dans le sens horaire depuis le haut gauche
const FX = 1.02,
  FY = 1.32,
  FZ = 0.1
const PER = 4 * FX + 4 * FY
function per(s) {
  let d = (((s % 1) + 1) % 1) * PER
  if (d < 2 * FX) return { p: new THREE.Vector3(-FX + d, FY, FZ), h: true }
  d -= 2 * FX
  if (d < 2 * FY) return { p: new THREE.Vector3(FX, FY - d, FZ), h: false }
  d -= 2 * FY
  if (d < 2 * FX) return { p: new THREE.Vector3(FX - d, -FY, FZ), h: true }
  d -= 2 * FX
  return { p: new THREE.Vector3(-FX, -FY + d, FZ), h: false }
}
const LEAK = new THREE.Vector3(FX + 0.02, 0.35, FZ)

function skyTexture() {
  const tex = G.canvasTexture(512, 512)
  tex.draw((c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#7fa9cc')
    g.addColorStop(0.65, '#cfe0ee')
    g.addColorStop(1, '#eef4f8')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#a9bfd2'
    c.beginPath()
    c.moveTo(0, 330)
    c.lineTo(90, 290)
    c.lineTo(170, 320)
    c.lineTo(260, 270)
    c.lineTo(360, 310)
    c.lineTo(512, 280)
    c.lineTo(512, 512)
    c.lineTo(0, 512)
    c.fill()
    c.fillStyle = '#ffffff'
    c.beginPath()
    c.moveTo(0, 390)
    c.quadraticCurveTo(140, 350, 260, 380)
    c.quadraticCurveTo(390, 410, 512, 370)
    c.lineTo(512, 512)
    c.lineTo(0, 512)
    c.fill()
    c.fillStyle = '#5d7a92'
    ;[
      [60, 300, 70],
      [420, 290, 80],
    ].forEach(([x, y, s]) => {
      c.beginPath()
      c.moveTo(x, y - s)
      c.lineTo(x - s * 0.4, y + 40)
      c.lineTo(x + s * 0.4, y + 40)
      c.fill()
    })
  })
  return tex
}

function windowSet() {
  const scene = new THREE.Scene()
  scene.environment = G.ENV
  const cam = G.camera(34)
  G.keyLights(scene, { key: 2.2, rim: 1.2, fill: 0.6, keyPos: [-3, 4, 6], rimPos: [4, 3, -3] })
  const warm = new THREE.PointLight(0xffb070, 0, 8)
  warm.position.set(-1.5, 0.5, 2.5)
  scene.add(warm)

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd6bf9c, roughness: 0.9 })
  const pvc = new THREE.MeshPhysicalMaterial({ color: 0xfbfbf9, roughness: 0.28, clearcoat: 0.5 })
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xdff0ff,
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    opacity: 0.18,
    clearcoat: 1,
    envMapIntensity: 1.5,
  })
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe9eef2, metalness: 1, roughness: 0.12 })
  const foam = new THREE.MeshStandardMaterial({ color: 0xe2c36a, roughness: 0.85 })
  const filmMat = new THREE.MeshStandardMaterial({ color: 0xf08a3c, roughness: 0.5, side: THREE.DoubleSide })
  const dustMat = new THREE.MeshStandardMaterial({ color: 0x7d6a52, roughness: 1 })
  const airMat = new THREE.MeshBasicMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.75 })
  const snowMat = new THREE.MeshBasicMaterial({ color: 0xffffff })

  // mur avec ouverture
  const wall = new THREE.Group()
  scene.add(wall)
  const WW = 9,
    WH = 7,
    OX = 1.2,
    OY = 1.5
  ;[
    [-(WW / 2 + OX) / 2 - 0, 0, WW / 2 - OX, WH],
    [(WW / 2 + OX) / 2, 0, WW / 2 - OX, WH],
  ].forEach(([x, y, w, h]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), wallMat)
    m.position.set(x, y, -0.2)
    wall.add(m)
  })
  ;[
    [0, (WH / 2 + OY) / 2, 2 * OX, WH / 2 - OY],
    [0, -(WH / 2 + OY) / 2, 2 * OX, WH / 2 - OY],
  ].forEach(([x, y, w, h]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), wallMat)
    m.position.set(x, y, -0.2)
    wall.add(m)
  })
  const sill = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.5), pvc)
  sill.position.set(0, -OY - 0.04, 0.15)
  scene.add(sill)
  // dormant (cadre fixe)
  const fw = 0.18
  ;[
    [0, OY - fw / 2, 2 * OX, fw],
    [0, -OY + fw / 2, 2 * OX, fw],
    [-OX + fw / 2, 0, fw, 2 * OY],
    [OX - fw / 2, 0, fw, 2 * OY],
  ].forEach(([x, y, w, h]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), pvc)
    m.position.set(x, y, 0.0)
    scene.add(m)
  })
  // extérieur
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(6, 5), new THREE.MeshBasicMaterial({ map: skyTexture() }))
  sky.position.set(0, 0, -2.2)
  scene.add(sky)
  const SN = 90,
    snow = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), snowMat, SN)
  scene.add(snow)

  // ouvrant : pivote sur la gauche
  const sash = new THREE.Group()
  sash.position.set(-FX, 0, 0.14)
  scene.add(sash)
  const sw = 2 * FX,
    sh = 2 * FY,
    sf = 0.15
  ;[
    [sw / 2, FY - sf / 2, sw, sf],
    [sw / 2, -FY + sf / 2, sw, sf],
    [sf / 2, 0, sf, sh],
    [sw - sf / 2, 0, sf, sh],
  ].forEach(([x, y, w, h]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), pvc)
    m.position.set(x, y, 0)
    sash.add(m)
  })
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(sw - 2 * sf, sh - 2 * sf), glass)
  pane.position.set(sw / 2, 0, 0)
  sash.add(pane)
  const handle = new THREE.Group()
  handle.position.set(sw - 0.075, 0, 0.08)
  sash.add(handle)
  handle.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.03), chrome))
  const hArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.22, 6, 16), chrome)
  hArm.position.set(0, -0.13, 0.03)
  handle.add(hArm)

  // poussière sur la feuillure
  const DN = 46,
    dust = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), dustMat, DN)
  scene.add(dust)
  const dustS = Array.from({ length: DN }, (_, i) => M.hash01(i, 21))
  // éponge (jaune + face verte)
  const sponge = new THREE.Group()
  scene.add(sponge)
  const sp1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.18, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.9 }),
  )
  sponge.add(sp1)
  const sp2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.18, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x2f8c5a, roughness: 0.95 }),
  )
  sp2.position.z = -0.08
  sponge.add(sp2)

  // joint en mousse : segments le long de la feuillure
  const JN = 160,
    joint = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), foam, JN)
  scene.add(joint)
  const roll = new THREE.Group()
  scene.add(roll)
  const rollM = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 48), foam)
  rollM.rotation.x = Math.PI / 2
  roll.add(rollM)
  const rollC = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.075, 32),
    new THREE.MeshStandardMaterial({ color: 0xc2520f }),
  )
  rollC.rotation.x = Math.PI / 2
  roll.add(rollC)
  const filmGeo = new THREE.PlaneGeometry(1, 1, 24, 1)
  const film = new THREE.Mesh(filmGeo, filmMat)
  scene.add(film)

  // air froid : traînées qui entrent par la fuite
  const AN = 70,
    air = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1, 1, 4, 8), airMat, AN)
  scene.add(air)

  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    s3 = new THREE.Vector3()
  const hide = new THREE.Matrix4().makeScale(0, 0, 0),
    Z = new THREE.Vector3(0, 0, 1),
    X = new THREE.Vector3(1, 0, 0),
    Y = new THREE.Vector3(0, 1, 0)
  const R = (i, k) => M.hash01(i, k)

  return {
    scene,
    camera: cam,
    update(t, u) {
      const c = kf(
        u,
        [
          [0, [1.5, 0.5, 5.3, 0.1, 0, 0]],
          [3, [1.2, 0.4, 4.9, 0.3, 0.1, 0]],
          [4.4, [2.6, 0.6, 2.6, FX, 0.35, 0]],
          [7.4, [2.4, 0.5, 2.4, FX, 0.35, 0]],
          [8.6, [2.2, 0.5, 5.2, 0.15, 0, 0]],
          [12.6, [1.8, 0.4, 5.0, 0.1, 0, 0]],
          [13.4, [2.6, 0.7, 5.6, 0.15, 0, 0]],
          [18.6, [2.2, 0.3, 5.4, 0.15, 0, 0]],
          [19.6, [1.2, 0.4, 5.2, 0, 0, 0]],
          [25.6, [1.4, 0.5, 5.6, 0, 0, 0]],
        ],
        E.inOutCubic,
      )
      G.lookFrom(cam, c.slice(0, 3), c.slice(3, 6))

      // ouverture de l'ouvrant
      const open = E.inOutCubic(prog(u, 8, 9)) - E.inOutCubic(prog(u, 18.6, 19.4))
      sash.rotation.y = -open * 1.35
      handle.rotation.z =
        open > 0 || (u > 7.5 && u < 19.6) ? (-Math.PI / 2) * clamp(prog(u, 7.5, 8) - prog(u, 19.2, 19.6)) : 0
      warm.intensity = 6 * E.inOutCubic(prog(u, 19.2, 20.5))

      // neige
      for (let i = 0; i < SN; i++) {
        const ph = (t * (0.08 + R(i, 2) * 0.06) + R(i, 3)) % 1
        m4.compose(
          v.set(-1.8 + R(i, 4) * 3.6 + Math.sin(t + i) * 0.05, 1.8 - ph * 3.6, -2.0 + R(i, 5) * 1.6),
          q.identity(),
          s3.setScalar(0.012 + R(i, 6) * 0.018),
        )
        snow.setMatrixAt(i, m4)
      }
      snow.instanceMatrix.needsUpdate = true

      // air froid (s'arrête quand la fenêtre est refermée avec le joint)
      const airOn = 1 - prog(u, 19, 19.8)
      for (let i = 0; i < AN; i++) {
        if (airOn <= 0) {
          air.setMatrixAt(i, hide)
          continue
        }
        const ph = (t * (0.35 + R(i, 7) * 0.25) + R(i, 8)) % 1
        const y0 = LEAK.y + (R(i, 9) - 0.5) * 0.7
        const x = LEAK.x + 0.05 + ph * 1.6,
          z = LEAK.z + 0.1 + ph * ph * 1.4 + Math.sin(ph * 6 + i) * 0.08,
          y = y0 + Math.sin(ph * 5 + i * 1.3) * 0.12 - ph * 0.3
        const fade = Math.sin(Math.PI * ph) * airOn
        q.setFromUnitVectors(Y, new THREE.Vector3(1, -0.1, ph * 1.6).normalize())
        m4.compose(v.set(x, y, z), q, s3.set(0.012 * fade, 0.09 + 0.06 * fade, 0.012 * fade))
        air.setMatrixAt(i, m4)
      }
      air.instanceMatrix.needsUpdate = true

      // éponge qui fait le tour (u 9-12.4), la poussière disparaît derrière elle
      const wipe = prog(u, 9, 12.4)
      sponge.visible = u > 8.7 && u < 12.9
      const sp = per(wipe),
        lift = 1 - E.outCubic(prog(u, 8.7, 9)) + E.inCubic(prog(u, 12.4, 12.9))
      sponge.position
        .copy(sp.p)
        .add(new THREE.Vector3(0, 0, 0.08 + lift * 0.6))
        .add(new THREE.Vector3(Math.sin(t * 22) * 0.02, Math.cos(t * 22) * 0.02, 0))
      sponge.rotation.z = sp.h ? 0 : Math.PI / 2
      sponge.scale.setScalar(1.5)
      for (let i = 0; i < DN; i++) {
        const gone = u > 9 && dustS[i] < wipe
        const k = gone ? Math.max(0, 1 - (wipe - dustS[i]) * 30) : 1
        if (k <= 0) {
          dust.setMatrixAt(i, hide)
          continue
        }
        const P = per(dustS[i]).p
        m4.compose(
          v.set(P.x + (R(i, 22) - 0.5) * 0.05, P.y + (R(i, 23) - 0.5) * 0.05, FZ + 0.01),
          q.identity(),
          s3.set(0.018 * k, 0.018 * k, 0.008),
        )
        dust.setMatrixAt(i, m4)
      }
      dust.instanceMatrix.needsUpdate = true

      // joint posé (u 13.6-18.2)
      const lay = E.inOutSine(prog(u, 13.6, 18.2))
      for (let i = 0; i < JN; i++) {
        const s = (i + 0.5) / JN
        if (s > lay || u < 13.6) {
          joint.setMatrixAt(i, hide)
          continue
        }
        const P = per(s),
          L = (PER / JN) * 1.02,
          pop = clamp((lay - s) * 40)
        m4.compose(
          v.set(P.p.x, P.p.y, FZ + 0.04 * pop),
          q.identity(),
          P.h ? s3.set(L, 0.13, 0.1 * pop) : s3.set(0.13, L, 0.1 * pop),
        )
        joint.setMatrixAt(i, m4)
      }
      joint.instanceMatrix.needsUpdate = true
      roll.visible = film.visible = u > 13.2 && u < 18.6
      const head = per(Math.min(lay, 0.999)),
        inLift = 1 - E.outBack(prog(u, 13.2, 13.6)) + E.inCubic(prog(u, 18.2, 18.6))
      roll.position.copy(head.p).add(new THREE.Vector3(0, 0, 0.25 + inLift * 0.8))
      roll.rotation.z = -lay * 40
      // film orange : ruban qui part de la tête du joint et se recourbe
      const fp = filmGeo.attributes.position
      for (let i = 0; i < fp.count; i++) {
        const a = (i % 25) / 24,
          side = i < 25 ? 1 : -1
        const P = head.p.clone()
        const curl = a * 0.55
        const off = head.h ? new THREE.Vector3(0, side * 0.03, 0) : new THREE.Vector3(side * 0.03, 0, 0)
        P.add(off).add(
          new THREE.Vector3(
            -curl * 0.6 * (head.h ? 1 : 0),
            curl * 0.6 * (head.h ? 0 : 1),
            0.06 + Math.sin(a * Math.PI * 0.9) * 0.35,
          ),
        )
        fp.setXYZ(i, P.x, P.y, P.z)
      }
      fp.needsUpdate = true
      filmGeo.computeVertexNormals()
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

function ringAt(ctx, x, y, k, u) {
  if (k <= 0) return
  const r = 70 + 8 * Math.sin(u * Math.PI * 2)
  ctx.save()
  ctx.globalAlpha = k
  ctx.strokeStyle = C.orange
  ctx.lineWidth = 10
  ctx.beginPath()
  ctx.arc(x, y, r * E.outBack(clamp(k)), 0, Math.PI * 2)
  ctx.stroke()
  ctx.globalAlpha = k * 0.4
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(x, y, r + 22, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}
function sparkles(ctx, pts, u, u0) {
  pts.forEach(([x, y], i) => {
    const p = prog(u, u0 + i * 0.15, u0 + 0.9 + i * 0.15)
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

let SET = null
M.film({
  fonts: [font(46, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  hits: HITS,
  samples: 6,
  async init() {
    await G.initGL({ exposure: 0.85 })
    SET = windowSet()
  },
  draw(ctx, u, t, IMG) {
    background(ctx)
    G.renderSet(ctx, SET, t, u)
    const [lx, ly] = screenOf(SET.camera, LEAK)
    ringAt(ctx, lx, ly, Math.min(prog(u, 4.6, 5.1), 1 - prog(u, 7.4, 7.9)), u)
    if (u > 12 && u < 14)
      sparkles(
        ctx,
        [0.05, 0.3, 0.55, 0.8].map((s) => screenOf(SET.camera, per(s).p)),
        u,
        12.3,
      )
    const step = u < 8 ? 1 : u < 13 ? 2 : 3
    chip(ctx, u, step, u >= 19.5, prog(u, 3.7, 4.2))
    check(ctx, u)
    endCard(ctx, u, IMG)
  },
})
