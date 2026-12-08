// Kit robinet : vidéo de pose 3D, sans texte. Pure fonction du temps (window.seek(t)).
// Plan : docs/shotlist.md. Temps en beats (u), 1 beat = 0,625 s.
import * as M from './lib/motion.js'
import * as G from './lib/gl.js'
const { THREE } = G
const { W, H, E, prog, lerp, clamp, springU, SPRING, wobble, font, fill, rrect, kf } = M

const C = { navy: '#123C5A', orange: '#E2621B', cream: '#F6F1EA', good: '#2F9A5A' }

const HITS = [
  [0, 'jet large', 'swell', { len: 0.6 }],
  [4, 'eau coupée + étape 1', 'thud'],
  [4.5, 'dévisse', 'tick'],
  [7, 'ancien embout tombe', 'whoosh', { len: 0.4, from: 2400, to: 500 }],
  [8, 'étape 2', 'pop', { pitch: 'A5' }],
  [11.25, 'joint en place', 'tok', { pitch: 'E5' }],
  [14, 'étape 3', 'pop', { pitch: 'D6' }],
  [16.75, 'embout serré', 'click'],
  [17.5, 'eau revient', 'swell', { len: 0.5 }],
  [19.5, 'coche', 'bell', { pitch: 'D6' }],
  [22, 'logo', 'impact'],
]

// ------------------------------------------------------------------ 3-D set
const O = new THREE.Vector3(1.55, 0.3, 0) // bas de la sortie du bec

function knurled(r, h, ridges = 28, depth = 0.05, seg = 112) {
  const g = new THREE.CylinderGeometry(r, r, h, seg, 6, false)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const rr = Math.hypot(x, z)
    if (rr > r * 0.98 && Math.abs(y) < h / 2 - h * 0.12) {
      const a = Math.atan2(z, x),
        k = 1 - depth * (0.5 + 0.5 * Math.cos(a * ridges)) ** 3
      p.setX(i, x * k)
      p.setZ(i, z * k)
    }
  }
  g.computeVertexNormals()
  return g
}

function tapSet() {
  const scene = new THREE.Scene()
  scene.environment = G.ENV
  const cam = G.camera(32)
  G.keyLights(scene, { key: 2.4, rim: 1.6, fill: 0.55, keyPos: [-3, 6, 5], rimPos: [5, 4, -5] })
  const sun = new THREE.DirectionalLight(0xffffff, 1.2)
  sun.position.set(2, 8, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
  scene.add(sun)

  const chrome = new THREE.MeshPhysicalMaterial({
    color: 0xe9eef2,
    metalness: 1,
    roughness: 0.07,
    envMapIntensity: 1.4,
  })
  const ceramic = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  })
  const counter = new THREE.MeshStandardMaterial({ color: 0xd9c4a3, roughness: 0.55 })
  const oldMat = new THREE.MeshPhysicalMaterial({ color: 0x9d968a, metalness: 0.7, roughness: 0.5 })
  const greenMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f6a33,
    roughness: 0.3,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
  })
  const rubber = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55 })
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x6fb8ea,
    roughness: 0.05,
    metalness: 0,
    transparent: true,
    opacity: 0.7,
    clearcoat: 1,
    envMapIntensity: 1.6,
  })
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: 0x8cc8f0,
    roughness: 0.05,
    transparent: true,
    opacity: 0.85,
    clearcoat: 1,
  })
  const bubbleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, transparent: true, opacity: 0.9 })

  // plan de travail + vasque
  const top = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 5), counter)
  top.position.set(0.8, -1.25, -0.6)
  top.receiveShadow = true
  // trou de la vasque : on pose la vasque par-dessus, le plan reste derrière
  scene.add(top)
  const bowlPts = []
  for (let i = 0; i <= 24; i++) {
    const a = ((i / 24) * Math.PI) / 2
    bowlPts.push(new THREE.Vector2(0.05 + Math.sin(a) * 1.25, -Math.cos(a) * 0.55))
  }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 96), ceramic)
  bowl.material.side = THREE.DoubleSide
  bowl.position.set(O.x, -1.06, 0.35)
  bowl.receiveShadow = true
  scene.add(bowl)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.07, 24, 120), ceramic)
  rim.rotation.x = Math.PI / 2
  rim.position.set(O.x, -1.06, 0.35)
  scene.add(rim)
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 48), chrome)
  drain.position.set(O.x, -1.6, 0.35)
  scene.add(drain)

  // robinet : corps, levier, bec courbe, sortie
  const tap = new THREE.Group()
  scene.add(tap)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.12, 64), chrome)
  base.position.set(0, -1.04, 0)
  tap.add(base)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 1.5, 64), chrome)
  body.position.set(0, -0.25, 0)
  body.castShadow = true
  tap.add(body)
  const lever = new THREE.Group()
  lever.position.set(0, 0.55, 0)
  tap.add(lever)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.25, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), chrome)
  lever.add(cap)
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.7, 8, 24), chrome)
  arm.rotation.z = Math.PI / 2.4
  arm.position.set(-0.32, 0.2, 0)
  lever.add(arm)
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0.3, 0),
    new THREE.Vector3(0, 1.25, 0),
    new THREE.Vector3(O.x, 1.35, 0),
    new THREE.Vector3(O.x, 0.62, 0),
  )
  const spout = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.13, 48, false), chrome)
  spout.castShadow = true
  tap.add(spout)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.32, 64), chrome)
  neck.position.set(O.x, O.y + 0.17, 0)
  tap.add(neck)

  // embouts (aérateurs)
  const AH = 0.2
  const oldA = new THREE.Group()
  oldA.add(new THREE.Mesh(knurled(0.17, AH, 30, 0.05), oldMat))
  const oldFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.13, 48),
    new THREE.MeshStandardMaterial({ color: 0x6f695e, roughness: 0.8 }),
  )
  oldFace.rotation.x = Math.PI / 2
  oldFace.position.y = -AH / 2 - 0.001
  oldA.add(oldFace)
  scene.add(oldA)
  const newA = new THREE.Group()
  newA.add(new THREE.Mesh(knurled(0.17, AH, 30, 0.06), greenMat))
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.125, 48),
    new THREE.MeshStandardMaterial({ color: 0x1b5e36, roughness: 0.4 }),
  )
  mesh.rotation.x = Math.PI / 2
  mesh.position.y = -AH / 2 - 0.001
  newA.add(mesh)
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(
      new THREE.TorusGeometry(0.035 + i * 0.028, 0.006, 8, 48),
      new THREE.MeshStandardMaterial({ color: 0x1f9a52, roughness: 0.3 }),
    )
    b.rotation.x = Math.PI / 2
    b.position.y = -AH / 2 - 0.004
    newA.add(b)
  }
  const seat = new THREE.Mesh(
    new THREE.CircleGeometry(0.115, 48),
    new THREE.MeshStandardMaterial({ color: 0x0a3d1f, roughness: 0.6 }),
  )
  seat.rotation.x = -Math.PI / 2
  seat.position.y = AH / 2 + 0.002
  newA.add(seat)
  const seatRim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 12, 64), greenMat)
  seatRim.rotation.x = Math.PI / 2
  seatRim.position.y = AH / 2
  newA.add(seatRim)
  scene.add(newA)
  const washer = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 24, 96), rubber)
  scene.add(washer)
  ;[oldA, newA, washer].forEach((o) =>
    o.traverse((m) => {
      if (m.isMesh) m.castShadow = true
    }),
  )

  // eau : gerbe (ancien) et jet mousseux (nouveau)
  const N = 16,
    sprayLen = 1.9
  const spray = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.03, 1, 8), waterMat, N)
  scene.add(spray)
  const D = 70,
    drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), dropMat, D)
  scene.add(drops)
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1, 48, 1, true), waterMat)
  scene.add(jet)
  const jetCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.045, 1, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.6 }),
  )
  scene.add(jetCore)
  const B = 60,
    bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), bubbleMat, B)
  scene.add(bubbles)
  const ripple = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.012, 8, 64),
    new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }),
  )
  ripple.rotation.x = Math.PI / 2
  scene.add(ripple)
  const ripple2 = ripple.clone()
  scene.add(ripple2)

  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    s3 = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0)
  const hide = new THREE.Matrix4().makeScale(0, 0, 0)
  const R = (i, k = 1) => M.hash01(i, k)
  const floorY = -1.58

  return {
    scene,
    camera: cam,
    update(t, u, o) {
      // caméra : [u, posX, posY, posZ, tgtX, tgtY, tgtZ]
      const c = kf(
        u,
        [
          [0, [2.9, 0.9, 4.6, 0.9, -0.1, 0]],
          [3.5, [2.3, 0.7, 4.8, 0.9, -0.15, 0]],
          [4.4, [2.2, 0.55, 2.2, O.x, 0.2, 0]],
          [6.6, [2.5, 0.5, 2.1, O.x, 0.18, 0]],
          [8.2, [2.05, -0.02, 1.75, O.x, -0.3, 0]],
          [13, [1.85, -0.02, 1.7, O.x, -0.3, 0]],
          [14.4, [2.3, 0.5, 2.2, O.x, 0.2, 0]],
          [17.4, [2.0, 0.55, 2.3, O.x, 0.2, 0]],
          [19, [2.8, 0.7, 4.6, 0.9, -0.2, 0]],
          [25.6, [3.2, 0.85, 5.0, 0.9, -0.15, 0]],
        ],
        E.inOutCubic,
      )
      G.lookFrom(cam, [c[0], c[1], c[2]], [c[3], c[4], c[5]])

      // levier : ouvert, fermé à 4, rouvert à 17
      const open = 1 - prog(u, 3.5, 4) + prog(u, 17, 17.5)
      lever.rotation.z = lerp(0, 0.45, E.inOutCubic(clamp(open)))

      // ancien embout : dévissé (u 4.5-6.6), descend, tombe (6.8-8)
      const unscrew = E.inOutSine(prog(u, 4.5, 6.6))
      const fall = E.inCubic(prog(u, 6.8, 7.9))
      oldA.visible = u < 8
      oldA.position.set(O.x, O.y - AH / 2 - unscrew * 0.08 - fall * 2.6, 0)
      oldA.rotation.y = -unscrew * Math.PI * 4
      oldA.rotation.z = fall * 0.6

      // nouvel embout : monte dans le cadre (8), joint qui descend (10-11.25), montée vers le bec (13-14), vissé (14.4-16.75)
      const appear = springU(u, 7.3, SPRING.gentle)
      const lift = E.inOutCubic(prog(u, 12.8, 14))
      const screw = E.inOutSine(prog(u, 14.4, 16.75))
      const restY = lerp(-0.35, O.y - AH / 2 - 0.1, lift) + screw * 0.1
      newA.visible = u >= 7.3
      newA.position.set(O.x, lerp(-1.6, restY, appear), 0)
      const spinShow = u < 12.8 ? (u - 8) * 0.35 : (12.8 - 8) * 0.35
      newA.rotation.y = spinShow + screw * Math.PI * 4
      newA.rotation.x = lerp(0.35, 0, E.inOutCubic(prog(u, 12.4, 13.4))) * (u >= 8 ? 1 : 0)
      // le joint : au-dessus, descend, rebondit, se loge
      const drop = E.inQuad(prog(u, 10, 11.25))
      const bounce = 0.05 * Math.abs(wobble((u - 11.25) * 0.625, 2.6, 6))
      washer.visible = u >= 9.4 && u < 14.4
      const wy = lerp(0.55, AH / 2 + 0.005, drop) + (u > 11.25 ? bounce : 0)
      washer.position.copy(newA.position).add(new THREE.Vector3(0, u < 9.4 ? 0.55 : wy, 0))
      washer.scale.setScalar(springU(u, 9.4, SPRING.bouncy) || 0.0001)
      washer.rotation.set(Math.PI / 2 + newA.rotation.x, 0, 0)
      if (u > 12.4) washer.position.y = newA.position.y + AH / 2 + 0.005

      // eau ancienne : gerbe qui éclabousse (u < 4)
      const oldOn = 1 - prog(u, 3.6, 4.05)
      for (let i = 0; i < N; i++) {
        if (oldOn <= 0) {
          spray.setMatrixAt(i, hide)
          continue
        }
        const a = (i / N) * Math.PI * 2 + 0.3 * Math.sin(t * 3 + i),
          spread = 0.17 + 0.09 * R(i) + 0.03 * Math.sin(t * 11 + i * 2)
        const dir = new THREE.Vector3(Math.cos(a) * spread, -1, Math.sin(a) * spread).normalize()
        const len = sprayLen * oldOn
        q.setFromUnitVectors(up, dir.clone().negate())
        v.copy(O)
          .addScaledVector(new THREE.Vector3(0, -AH, 0), 1)
          .addScaledVector(dir, len / 2)
        m4.compose(v, q, s3.set(1, len, 1))
        spray.setMatrixAt(i, m4)
      }
      spray.instanceMatrix.needsUpdate = true
      for (let i = 0; i < D; i++) {
        if (oldOn <= 0.05) {
          drops.setMatrixAt(i, hide)
          continue
        }
        const ph = (t * 1.2 + R(i, 3)) % 1,
          ang = R(i, 4) * Math.PI * 2,
          sp = 0.6 + R(i, 5) * 1.1
        const x = O.x + 0.25 * Math.cos(ang) + Math.cos(ang) * sp * ph,
          z = 0.35 + Math.sin(ang) * sp * ph * 0.7
        const y = floorY + 0.05 + Math.sin(ph * Math.PI) * (0.25 + R(i, 6) * 0.35)
        m4.compose(v.set(x, y, z), q.identity(), s3.setScalar((0.018 + R(i, 7) * 0.02) * oldOn))
        drops.setMatrixAt(i, m4)
      }
      drops.instanceMatrix.needsUpdate = true

      // eau nouvelle : jet régulier et mousseux (u >= 17.5)
      const newOn = E.outCubic(prog(u, 17.5, 18.2))
      const y0 = O.y - AH - 0.0,
        len = (y0 - floorY) * newOn
      jet.visible = jetCore.visible = newOn > 0
      jet.position.set(O.x, y0 - len / 2, 0)
      jet.scale.set(1, Math.max(len, 0.001), 1)
      jetCore.position.copy(jet.position)
      jetCore.scale.copy(jet.scale)
      for (let i = 0; i < B; i++) {
        const ph = (t * 0.9 + R(i, 8)) % 1,
          yy = y0 - ph * (y0 - floorY)
        if (newOn <= 0 || yy < y0 - len) {
          bubbles.setMatrixAt(i, hide)
          continue
        }
        const a = R(i, 9) * Math.PI * 2,
          rr = 0.05 + R(i, 10) * 0.04
        m4.compose(
          v.set(O.x + Math.cos(a) * rr, yy, Math.sin(a) * rr),
          q.identity(),
          s3.setScalar(0.008 + R(i, 11) * 0.012),
        )
        bubbles.setMatrixAt(i, m4)
      }
      bubbles.instanceMatrix.needsUpdate = true
      ;[ripple, ripple2].forEach((r, k) => {
        const ph = (t * 0.8 + k * 0.5) % 1
        r.visible = newOn > 0.95
        r.position.set(O.x, floorY + 0.02, 0)
        r.scale.setScalar(0.12 + ph * 0.5)
        r.material.opacity = 0.6 * (1 - ph)
      })
    },
  }
}

// ------------------------------------------------------------------ 2-D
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

let SET = null
M.film({
  fonts: [font(46, 600, 'Display')],
  images: { logo: 'assets/logo.png' },
  hits: HITS,
  samples: 6,
  async init() {
    await G.initGL({ exposure: 0.82 })
    SET = tapSet()
  },
  draw(ctx, u, t, IMG) {
    background(ctx)
    G.renderSet(ctx, SET, t, u)
    const [ox, oy] = screenOf(SET.camera, new THREE.Vector3(O.x, O.y - 0.1, 0))
    arcArrow(ctx, ox, oy, 150, 52, -1, Math.min(prog(u, 4.4, 4.9), 1 - prog(u, 6.4, 6.8)), u)
    arcArrow(ctx, ox, oy, 150, 52, 1, Math.min(prog(u, 14.4, 14.9), 1 - prog(u, 16.6, 17)), u)
    const step = u < 8 ? 1 : u < 14 ? 2 : 3
    chip(ctx, u, step, u >= 19.5, prog(u, 3.7, 4.2))
    check(ctx, u)
    endCard(ctx, u, IMG)
  },
})
