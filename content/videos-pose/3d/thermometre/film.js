// Thermomètre intérieur : vidéo de pose 3D, sans texte. Pure fonction du temps (window.seek(t)).
// Temps en beats (u), 1 beat = 0,625 s. 16 s = 25,6 beats.
import * as M from './lib/motion.js'
import * as G from './lib/gl.js'
import { C, background, screenOf, arcArrow, chip, check, endCard, sparkles, cross } from './lib/ui.js'
const { THREE } = G
const { W, H, E, prog, lerp, clamp, springU, SPRING, wobble, font, kf } = M

const HITS = [
  [0, 'pièce', 'swell', { len: 0.6 }],
  [4, 'étape 1', 'pop', { pitch: 'A5' }],
  [4.9, 'posé', 'tok', { pitch: 'E5' }],
  [8, 'étape 2', 'pop', { pitch: 'C6' }],
  [9.4, 'pas près du radiateur', 'thud'],
  [11.4, 'pas à la fenêtre', 'thud'],
  [13.3, 'au milieu', 'bell', { pitch: 'A6' }],
  [14, 'étape 3', 'pop', { pitch: 'D6' }],
  [15.2, 'robinet thermostatique', 'tick'],
  [18.6, 'bonne température', 'bell', { pitch: 'E6' }],
  [19.5, 'coche', 'bell', { pitch: 'D6' }],
  [22, 'logo', 'impact'],
]

const FY = -1.3
const TOP = FY + 0.75 // dessus du meuble
const MID = new THREE.Vector3(0, TOP, 0.0)
const RAD = new THREE.Vector3(-1.6, FY + 0.6, -0.38) // radiateur
const KNOB = new THREE.Vector3(-1.02, FY + 0.32, -0.3)
const WIN = new THREE.Vector3(1.6, FY + 1.0, -0.35) // appui de fenêtre
const NEAR_RAD = new THREE.Vector3(-1.6, FY + 1.0, -0.36),
  NEAR_WIN = new THREE.Vector3(1.6, FY + 1.0, -0.28)
const GH = 0.62,
  G0 = 0.18 // hauteur et bas de la jauge sur la carte

function gaugeTex() {
  const tex = G.canvasTexture(128, 512)
  tex.draw((c, w, h) => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, w, h)
    const band = (a, b, col) => {
      c.fillStyle = col
      c.fillRect(0, h * (1 - b), w * 0.32, h * (b - a))
    }
    band(0, 0.4, '#5aa9d6')
    band(0.4, 0.62, '#2F9A5A')
    band(0.62, 1, '#E2621B')
    c.fillStyle = '#123C5A'
    for (let i = 0; i <= 20; i++) {
      const y = (h * i) / 20
      c.fillRect(w * 0.62, y - 2, i % 5 ? w * 0.22 : w * 0.38, 4)
    }
  })
  return tex
}

function roomSet() {
  const scene = new THREE.Scene()
  scene.environment = G.ENV
  const cam = G.camera(42)
  G.keyLights(scene, { key: 2.1, rim: 1.3, fill: 0.6, keyPos: [-3, 5, 5], rimPos: [4, 3, -2] })
  const white = new THREE.MeshPhysicalMaterial({ color: 0xfbfaf7, roughness: 0.3, clearcoat: 0.4 })
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xd9c4a2, roughness: 0.95 })
  const wood = new THREE.MeshStandardMaterial({ color: 0xb07a4c, roughness: 0.6 })
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd3ac80, roughness: 0.7 })
  const teal = new THREE.MeshPhysicalMaterial({ color: 0x1f8a9a, roughness: 0.35, clearcoat: 0.6 })
  const lime = new THREE.MeshStandardMaterial({ color: 0x9cc83a, roughness: 0.5 })

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), wallMat)
  wall.position.set(0, 1, -0.5)
  scene.add(wall)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, FY, 2)
  scene.add(floor)
  // meuble au milieu
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.75, 0.6), wood)
  cab.position.set(0, FY + 0.375, -0.15)
  scene.add(cab)
  // radiateur + robinet thermostatique
  const rad = new THREE.Group()
  rad.position.copy(RAD)
  scene.add(rad)
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.8, 0.12), white)
    f.position.set(-0.42 + i * 0.12, 0, 0)
    rad.add(f)
  }
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 16), white)
  pipe.position.set(KNOB.x, FY + 0.15, KNOB.z)
  scene.add(pipe)
  const knob = new THREE.Group()
  knob.position.copy(KNOB)
  scene.add(knob)
  const kb = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 32), white)
  knob.add(kb)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2,
      r = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.14, 0.02), white)
    r.position.set(Math.cos(a) * 0.072, 0, Math.sin(a) * 0.072)
    r.rotation.y = -a
    knob.add(r)
  }
  const mark = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.03), new THREE.MeshBasicMaterial({ color: 0xe2621b }))
  mark.position.set(0, 0.085, 0.06)
  knob.add(mark)
  // fenêtre + appui
  const win = new THREE.Group()
  win.position.set(WIN.x, WIN.y + 0.7, -0.48)
  scene.add(win)
  const skyTex = G.canvasTexture(256, 256)
  skyTex.draw((c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#8ec3ea')
    g.addColorStop(1, '#e8f3fa')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffe08a'
    c.beginPath()
    c.arc(w * 0.3, h * 0.3, 30, 0, 7)
    c.fill()
  })
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.3), new THREE.MeshBasicMaterial({ map: skyTex }))
  win.add(glass)
  ;[
    [0, 0.67, 1.02, 0.08],
    [0, -0.67, 1.02, 0.08],
    [-0.48, 0, 0.08, 1.4],
    [0.48, 0, 0.08, 1.4],
    [0, 0, 0.05, 1.3],
  ].forEach(([x, y, w, h]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), white)
    m.position.set(x, y, 0.03)
    win.add(m)
  })
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.36), white)
  sill.position.set(WIN.x, WIN.y - 0.025, -0.3)
  scene.add(sill)

  // carte thermomètre (forme d'accroche-porte) sur un petit pied
  const card = new THREE.Group()
  scene.add(card)
  const shape = new THREE.Shape()
  shape.moveTo(-0.17, 0)
  shape.lineTo(0.17, 0)
  shape.lineTo(0.17, 0.86)
  shape.absarc(0.0, 0.86, 0.17, 0, Math.PI, false)
  shape.lineTo(-0.17, 0)
  const hole = new THREE.Path()
  hole.absarc(0, 0.88, 0.075, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    }),
    teal,
  )
  body.position.z = -0.01
  card.add(body)
  const band = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.08), lime)
  band.position.set(0, 0.07, 0.016)
  card.add(band)
  const gauge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, GH), new THREE.MeshBasicMaterial({ map: gaugeTex() }))
  gauge.position.set(0, G0 + GH / 2, 0.016)
  card.add(gauge)
  const fillMat = new THREE.MeshStandardMaterial({ color: 0xd2321e, roughness: 0.3, emissive: 0x5a0a00 })
  const fill = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1, 0.012), fillMat)
  card.add(fill)
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 12), fillMat)
  bulb.position.set(-0.012, G0 - 0.01, 0.022)
  card.add(bulb)
  const foot = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.02, 0.16),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, roughness: 0.1 }),
  )
  foot.position.y = 0.01
  card.add(foot)

  const P = (u) => {
    // trajectoire de la carte
    const land = springU(u, 4.2, SPRING.gentle)
    const hops = [
      [8.4, 9.2, MID, NEAR_RAD],
      [10.4, 11.2, NEAR_RAD, NEAR_WIN],
      [12.4, 13.2, NEAR_WIN, MID],
    ]
    let p = MID.clone().add(new THREE.Vector3(0, (1 - clamp(land)) * 1.6, 0))
    for (const [a, b, A, B] of hops) {
      if (u >= a) {
        const k = E.inOutCubic(prog(u, a, b))
        p = A.clone().lerp(B, k)
        p.y += Math.sin(k * Math.PI) * 0.45
      }
    }
    return p
  }

  return {
    scene,
    camera: cam,
    P,
    update(t, u) {
      const c = kf(
        u,
        [
          [0, [0.2, 0.2, 5.4, 0, -0.45, 0]],
          [3.6, [0.1, 0.15, 5.2, 0, -0.45, 0]],
          [4.6, [0.4, -0.1, 2.6, 0, -0.25, 0]],
          [7.6, [0.3, -0.1, 2.5, 0, -0.25, 0]],
          [8.6, [0.0, 0.2, 5.0, 0, -0.35, 0]],
          [13.6, [0.0, 0.2, 5.0, 0, -0.35, 0]],
          [14.6, [-0.75, -0.55, 1.4, -1.02, -0.98, -0.3]],
          [16.6, [-0.75, -0.55, 1.35, -1.02, -0.98, -0.3]],
          [17.4, [0.3, -0.05, 2.1, 0, -0.2, 0]],
          [19, [0.3, -0.05, 2.2, 0, -0.2, 0]],
          [25.6, [0.3, 0.05, 3.0, 0, -0.25, 0]],
        ],
        E.inOutCubic,
      )
      G.lookFrom(cam, [c[0], c[1], c[2]], [c[3], c[4], c[5]])
      const p = P(u)
      card.visible = u > 4.1
      card.position.copy(p)
      card.rotation.y = -0.25 + (u < 5 ? (1 - clamp(springU(u, 4.2, SPRING.gentle))) * 3 : 0)
      const squash = u > 4.9 ? 1 - 0.08 * Math.abs(wobble((u - 4.9) * 0.625, 3, 6)) : 1
      card.scale.set(1, squash, 1)
      // niveau : chaud (0,8) ; robinet tourné 15.2-16.4 ; redescend 17-18.6 vers la zone verte (0,52)
      const lvl = lerp(0.8, 0.52, E.inOutCubic(prog(u, 17, 18.6)))
      fill.scale.y = GH * lvl
      fill.position.set(-0.012, G0 + (GH * lvl) / 2, 0.022)
      fillMat.color.setHex(u > 18.2 ? 0x2f9a5a : 0xd2321e)
      fillMat.emissive.setHex(u > 18.2 ? 0x0a3d1f : 0x5a0a00)
      bulb.material = fillMat
      knob.rotation.y = -E.inOutCubic(prog(u, 15.2, 16.4)) * 1.6
    },
  }
}

function waves(ctx, x, y, k, t, col) {
  if (k <= 0.01) return
  ctx.save()
  ctx.globalAlpha = k * 0.85
  ctx.strokeStyle = col
  ctx.lineWidth = 8
  ctx.lineCap = 'round'
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath()
    for (let s = 0; s <= 16; s++) {
      const yy = y - s * 8,
        xx = x + i * 50 + Math.sin(s * 0.6 - t * 6 + i) * 9
      s ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy)
    }
    ctx.stroke()
  }
  ctx.restore()
}
function rays(ctx, x, y, k) {
  if (k <= 0.01) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = 0.22 * k
  const g = ctx.createLinearGradient(x, y, x - 400, y + 500)
  g.addColorStop(0, 'rgba(255,220,130,1)')
  g.addColorStop(1, 'rgba(255,220,130,0)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(x - 60, y - 120)
  ctx.lineTo(x + 90, y - 80)
  ctx.lineTo(x - 150, y + 300)
  ctx.lineTo(x - 300, y + 240)
  ctx.closePath()
  ctx.fill()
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
    SET = roomSet()
  },
  draw(ctx, u, t, IMG) {
    background(ctx)
    G.renderSet(ctx, SET, t, u)
    const cam = SET.camera
    const heatK = 1 - prog(u, 16, 17.5)
    const [rx, ry] = screenOf(cam, RAD.clone().add(new THREE.Vector3(0, 0.5, 0.1)))
    waves(ctx, rx, ry, heatK, t, C.orange)
    const [wx, wy] = screenOf(cam, WIN.clone().add(new THREE.Vector3(-0.2, 0.9, 0)))
    rays(ctx, wx, wy, 1)
    const above = (p) => screenOf(cam, p.clone().add(new THREE.Vector3(0.4, 0.95, 0)))
    const [ax, ay] = above(NEAR_RAD),
      [bx, by] = above(NEAR_WIN),
      [mx, my] = above(MID)
    cross(ctx, ax, ay, Math.min(prog(u, 9.3, 9.8), 1 - prog(u, 13.6, 14)), false)
    cross(ctx, bx, by, Math.min(prog(u, 11.3, 11.8), 1 - prog(u, 13.6, 14)), false)
    cross(ctx, mx, my, Math.min(prog(u, 13.2, 13.7), 1 - prog(u, 13.8, 14.1)), true)
    const [kx, ky] = screenOf(cam, KNOB)
    arcArrow(ctx, kx, ky - 30, 120, 40, 1, Math.min(prog(u, 15.2, 15.7), 1 - prog(u, 16.2, 16.6)), u)
    if (u > 18.5 && u < 19.6) {
      const g = SET.P(u)
      const [gx, gy] = screenOf(cam, g.clone().add(new THREE.Vector3(0, 0.5, 0)))
      sparkles(
        ctx,
        [
          [gx - 120, gy - 40],
          [gx + 120, gy],
          [gx, gy - 160],
        ],
        u,
        18.6,
      )
    }
    const step = u < 8 ? 1 : u < 14 ? 2 : 3
    chip(ctx, u, step, u >= 19.5, prog(u, 3.7, 4.2))
    check(ctx, u)
    endCard(ctx, u, IMG)
  },
})
