// Mousseur : comment ça marche. Vue en coupe 3D, sans texte. Pure fonction du temps (window.seek(t)).
// Temps en beats (u), 1 beat = 0,625 s. 16 s = 25,6 beats.
import * as M from './lib/motion.js'
import * as G from './lib/gl.js'
const { THREE } = G
const { W, H, E, prog, lerp, clamp, springU, SPRING, font, kf } = M

const C = { navy: '#123C5A', orange: '#E2621B', cream: '#F6F1EA', good: '#2F9A5A' }

const HITS = [
  [0, 'jet', 'swell', { len: 0.6 }],
  [1.5, 'éclatement', 'whoosh', { len: 0.4, from: 600, to: 2400 }],
  [4, 'pièces en place, coupe', 'tok', { pitch: 'E5' }],
  [5, 'eau entre', 'swell', { len: 0.5 }],
  [8, 'air aspiré', 'whoosh', { len: 0.5, from: 1800, to: 700 }],
  [12.5, 'remontage', 'click'],
  [14, 'jet mousseux', 'swell', { len: 0.6 }],
  [19.5, 'coche', 'bell', { pitch: 'D6' }],
  [22, 'logo', 'impact'],
]

const O = new THREE.Vector3(1.55, 0.3, 0) // bas de la sortie du bec
const AH = 0.2,
  AR = 0.17
const AC = new THREE.Vector3(O.x, O.y - AH / 2, 0) // centre du mousseur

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

function honeycomb(color, bg) {
  const tex = G.canvasTexture(512, 512)
  tex.draw((c, w, h) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.strokeStyle = color
    c.lineWidth = 7
    const r = 26,
      dx = r * Math.sqrt(3),
      dy = r * 1.5
    for (let row = -1; row < h / dy + 1; row++)
      for (let col = -1; col < w / dx + 1; col++) {
        const cx = col * dx + (row % 2 ? dx / 2 : 0),
          cy = row * dy
        c.beginPath()
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + (k * Math.PI) / 3
          c.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
        }
        c.closePath()
        c.stroke()
      }
  })
  return tex
}

function aeratorSet() {
  const scene = new THREE.Scene()
  scene.environment = G.ENV
  const cam = G.camera(30)
  G.keyLights(scene, { key: 2.4, rim: 1.6, fill: 0.6, keyPos: [-3, 6, 5], rimPos: [5, 4, -5] })
  const sun = new THREE.DirectionalLight(0xffffff, 1.0)
  sun.position.set(2, 8, 4)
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
  const greenMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f6a33,
    roughness: 0.3,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
    transparent: true,
  })
  const insertMat = new THREE.MeshPhysicalMaterial({ color: 0xe8ecef, roughness: 0.35, clearcoat: 0.5 })
  const diskMat = new THREE.MeshStandardMaterial({ color: 0x123c5a, roughness: 0.5 })
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x9fd6ff })
  const winMat = new THREE.MeshStandardMaterial({ color: 0x06351a, roughness: 0.7, transparent: true })
  const meshMat = new THREE.MeshStandardMaterial({
    map: honeycomb('#1f9a52', '#0a3d1f'),
    roughness: 0.4,
    side: THREE.DoubleSide,
  })
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x4fa8e8,
    roughness: 0.05,
    transparent: true,
    opacity: 0.75,
    clearcoat: 1,
    envMapIntensity: 1.6,
  })
  const streamMat = new THREE.MeshStandardMaterial({ color: 0x3d9be0, roughness: 0.1, transparent: true, opacity: 0.9 })
  const airMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.15,
    emissive: 0xffffff,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.95,
  })

  // décor : plan, vasque, robinet (levier ouvert)
  const top = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 5), counter)
  top.position.set(0.8, -1.25, -0.6)
  scene.add(top)
  const bowlPts = []
  for (let i = 0; i <= 24; i++) {
    const a = ((i / 24) * Math.PI) / 2
    bowlPts.push(new THREE.Vector2(0.05 + Math.sin(a) * 1.25, -Math.cos(a) * 0.55))
  }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 96), ceramic)
  bowl.material.side = THREE.DoubleSide
  bowl.position.set(O.x, -1.06, 0.35)
  scene.add(bowl)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.07, 24, 120), ceramic)
  rim.rotation.x = Math.PI / 2
  rim.position.set(O.x, -1.06, 0.35)
  scene.add(rim)
  const tap = new THREE.Group()
  scene.add(tap)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.12, 64), chrome)
  base.position.set(0, -1.04, 0)
  tap.add(base)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 1.5, 64), chrome)
  body.position.set(0, -0.25, 0)
  tap.add(body)
  const lever = new THREE.Group()
  lever.position.set(0, 0.55, 0)
  lever.rotation.z = 0.45
  tap.add(lever)
  lever.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), chrome))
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
  tap.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.13, 48, false), chrome))
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.32, 64), chrome)
  neck.position.set(O.x, O.y + 0.17, 0)
  tap.add(neck)

  // mousseur : coque verte (fenêtres), insert blanc + disque percé, grille nid d'abeille
  const shell = new THREE.Group()
  scene.add(shell)
  const shellMesh = new THREE.Mesh(knurled(AR, AH, 30, 0.06), greenMat)
  shell.add(shellMesh)
  const NW = 8,
    wins = []
  for (let i = 0; i < NW; i++) {
    const a = (i / NW) * Math.PI * 2,
      wgt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.01), winMat)
    wgt.position.set(Math.cos(a) * (AR - 0.002), 0.035, Math.sin(a) * (AR - 0.002))
    wgt.lookAt(Math.cos(a) * 2, 0.035, Math.sin(a) * 2)
    shell.add(wgt)
    wins.push(wgt)
  }
  const insert = new THREE.Group()
  scene.add(insert)
  insert.add(new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.11, 0.1, 64, 1, true), insertMat))
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.126, 0.126, 0.012, 64), diskMat)
  disk.position.y = 0.05
  insert.add(disk)
  const NH = 12
  for (let i = 0; i < NH; i++) {
    const a = (i / NH) * Math.PI * 2
    const h = new THREE.Mesh(new THREE.CircleGeometry(0.011, 16), holeMat)
    h.rotation.x = -Math.PI / 2
    h.position.set(Math.cos(a) * 0.075, 0.0565, Math.sin(a) * 0.075)
    insert.add(h)
  }
  const grid = new THREE.Mesh(new THREE.CircleGeometry(0.135, 64), meshMat)
  grid.rotation.x = Math.PI / 2
  scene.add(grid)
  const gridRim = new THREE.Mesh(new THREE.TorusGeometry(0.137, 0.008, 10, 64), greenMat)
  grid.add(gridRim)

  // eau : colonne dans le bec, filets sous le disque, jet final ; air : bulles
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 40, 1, true), waterMat)
  scene.add(column)
  const streams = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.008, 1, 8), streamMat, NH)
  scene.add(streams)
  const NA = 90,
    air = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), airMat, NA)
  scene.add(air)
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1, 48, 1, true), waterMat)
  scene.add(jet)
  const jetCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 1, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.7 }),
  )
  scene.add(jetCore)
  const B = 80,
    bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), airMat, B)
  scene.add(bubbles)

  ;[streams, air, bubbles].forEach((o) => {
    o.frustumCulled = false
  })
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    v = new THREE.Vector3(),
    s3 = new THREE.Vector3()
  const hide = new THREE.Matrix4().makeScale(0, 0, 0)
  const R = (i, k = 1) => M.hash01(i, k)
  const floorY = -1.58

  return {
    scene,
    camera: cam,
    update(t, u) {
      // caméra : [posX, posY, posZ, cibleX, cibleY, cibleZ]
      const c = kf(
        u,
        [
          [0, [2.7, 0.6, 4.0, 1.0, -0.2, 0]],
          [1.4, [2.2, 0.4, 2.4, O.x, 0.1, 0]],
          [3.5, [1.95, 0.3, 1.5, O.x, 0.02, 0]],
          [6.5, [1.75, 0.25, 1.4, O.x, 0.02, 0]],
          [8, [1.8, -0.02, 0.95, O.x, -0.2, 0]],
          [11.3, [1.3, -0.04, 0.95, O.x, -0.2, 0]],
          [13.2, [2.1, 0.4, 1.6, O.x, 0.0, 0]],
          [15, [2.6, 0.5, 3.4, 1.1, -0.3, 0]],
          [25.6, [2.9, 0.6, 4.0, 1.0, -0.25, 0]],
        ],
        E.inOutCubic,
      )
      G.lookFrom(cam, [c[0], c[1], c[2]], [c[3], c[4], c[5]])

      // éclatement (1.5-3) puis remise en place (3-4) ; dévissé à 1.2, revissé 12.5-13.4
      const out = E.inOutCubic(prog(u, 1.2, 2.8)) - E.inOutCubic(prog(u, 3.0, 4.0))
      const drop = E.inOutCubic(prog(u, 0.8, 1.6)) - E.inOutCubic(prog(u, 12.4, 13.4)) // descente sous le bec
      const base = AC.y - drop * 0.42
      const spin = (u < 4 ? u : 4) * 0.5 + (u > 12.4 ? E.inOutSine(prog(u, 12.4, 13.4)) * Math.PI * 3 : 0)
      shell.position.set(O.x, base, 0)
      shell.rotation.y = spin
      insert.position.set(O.x, base + 0.02 + out * 0.32, 0)
      insert.rotation.y = spin * 1.3
      grid.position.set(O.x, base - AH / 2 - 0.004 - out * 0.3, 0)
      // coupe : la coque devient translucide (4-5) puis redevient pleine (11.6-12.4)
      const ghost = E.inOutCubic(prog(u, 3.8, 4.8)) - E.inOutCubic(prog(u, 11.6, 12.4))
      greenMat.opacity = 1 - ghost * 0.72
      greenMat.depthWrite = ghost < 0.5
      winMat.opacity = 1 - ghost * 0.3

      // eau dans le bec (5-12) : colonne qui descend jusqu'au disque
      const water = E.outCubic(prog(u, 5, 5.8)) * (1 - prog(u, 11.6, 12.2))
      const topY = O.y + 0.3,
        diskY = insert.position.y + 0.06
      column.visible = water > 0.01
      const cl = (topY - diskY) * water
      column.position.set(O.x, topY - cl / 2, 0)
      column.scale.set(1, Math.max(cl, 0.001), 1)
      // filets fins sous le disque (5.8-12)
      const fl = E.outCubic(prog(u, 5.7, 6.5)) * (1 - prog(u, 11.6, 12.2))
      const sl = 0.16 * fl
      for (let i = 0; i < NH; i++) {
        if (fl <= 0.01) {
          streams.setMatrixAt(i, hide)
          continue
        }
        const a = (i / NH) * Math.PI * 2
        m4.compose(
          v.set(O.x + Math.cos(a) * 0.075, diskY - 0.01 - sl / 2, Math.sin(a) * 0.075),
          q.identity(),
          s3.set(1, sl, 1),
        )
        streams.setMatrixAt(i, m4)
      }
      streams.instanceMatrix.needsUpdate = true
      // air : aspiré par les fenêtres (8-12), se mélange aux filets, sort par la grille
      const airOn = prog(u, 7.6, 8.4) * (1 - prog(u, 11.6, 12.2))
      const wy = shell.position.y + 0.035
      for (let i = 0; i < NA; i++) {
        if (airOn <= 0) {
          air.setMatrixAt(i, hide)
          continue
        }
        const ph = (t * 0.55 + R(i, 3)) % 1,
          w = Math.floor(R(i, 4) * NW),
          a = (w / NW) * Math.PI * 2 + spin + (R(i, 5) - 0.5) * 0.25
        let r, y
        if (ph < 0.55) {
          const p = ph / 0.55
          r = lerp(0.3, 0.06 + R(i, 6) * 0.05, E.inQuad(p))
          y = wy + (R(i, 7) - 0.5) * 0.03 * (1 - p)
        } else {
          const p = (ph - 0.55) / 0.45
          r = 0.06 + R(i, 6) * 0.06
          y = wy - p * 0.12
        }
        const aa = a + (ph > 0.55 ? (ph - 0.55) * 2 : 0)
        const sz = (0.006 + R(i, 8) * 0.007) * Math.min(1, ph * 8, (1 - ph) * 10) * airOn
        m4.compose(v.set(O.x + Math.cos(aa) * r, y, Math.sin(aa) * r), q.identity(), s3.setScalar(sz))
        air.setMatrixAt(i, m4)
      }
      air.instanceMatrix.needsUpdate = true

      // jet mousseux (13.6 →)
      const newOn = E.outCubic(prog(u, 13.6, 14.3))
      const y0 = O.y - AH,
        len = (y0 - floorY) * newOn
      jet.visible = jetCore.visible = newOn > 0 || u < 1.2
      const jl = u < 1.2 ? (y0 - floorY) * (1 - prog(u, 0.6, 1.1)) : len
      jet.position.set(O.x, u < 1.2 ? floorY + jl / 2 : y0 - jl / 2, 0)
      jet.scale.set(1, Math.max(jl, 0.001), 1)
      jetCore.position.copy(jet.position)
      jetCore.scale.copy(jet.scale)
      const on = u < 1.2 ? 1 - prog(u, 0.6, 1.1) : newOn
      for (let i = 0; i < B; i++) {
        const ph = (t * 0.9 + R(i, 18)) % 1,
          yy = y0 - ph * (y0 - floorY)
        if (on <= 0 || yy < y0 - jl || yy > jet.position.y + jl / 2) {
          bubbles.setMatrixAt(i, hide)
          continue
        }
        const a = R(i, 19) * Math.PI * 2,
          rr = 0.06 + R(i, 20) * 0.04
        m4.compose(
          v.set(O.x + Math.cos(a) * rr, yy, Math.sin(a) * rr),
          q.identity(),
          s3.setScalar(0.008 + R(i, 21) * 0.012),
        )
        bubbles.setMatrixAt(i, m4)
      }
      bubbles.instanceMatrix.needsUpdate = true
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
    SET = aeratorSet()
  },
  draw(ctx, u, t, IMG) {
    background(ctx)
    G.renderSet(ctx, SET, t, u)
    check(ctx, u)
    endCard(ctx, u, IMG)
  },
})
